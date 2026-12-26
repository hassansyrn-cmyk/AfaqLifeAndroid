const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs');
(async()=>{
 const b=await chromium.launch({channel:'chrome',args:['--allow-file-access-from-files']});
 try{
 fs.mkdirSync('captures',{recursive:true});
 for(const width of [320,360,412]){
 const p=await b.newPage({viewport:{width,height:800},locale:'ar-AE',timezoneId:'Asia/Dubai'});
 p.setDefaultTimeout(7000);
 const errors=[];p.on('pageerror',e=>{console.error(e);errors.push(e.message)});
 await p.route('https://**/*',route=>route.abort());
 await p.goto('file://'+process.cwd()+'/app/src/main/assets/web/index.html');
 const shot=async n=>{await p.waitForTimeout(600);await p.screenshot({path:'captures/'+n+width+'.png'});};
 await p.waitForTimeout(1400);await shot('first');
 assert.equal(await p.locator('#hzCompare').count(),0);
 await p.click('[data-start=skip]');
 if(width===320){
   await p.setViewportSize({width,height:640});await shot('compact');
   const bounds=await p.evaluate(()=>({
     rows:new Set([...document.querySelectorAll('.v2-plan-item')].map(el=>el.offsetTop)).size,
     next:document.querySelector('[data-hz=tap]').getBoundingClientRect().bottom,
     nav:document.querySelector('#v2Fab').getBoundingClientRect().top
   }));
   assert.equal(bounds.rows,1);assert.ok(bounds.next<bounds.nav,JSON.stringify(bounds));
   await p.setViewportSize({width,height:800});
 }
 await p.click('[data-hz=dates]');await shot('dates');await p.click('[data-dates-close]');await p.waitForTimeout(500);
 await p.click('[data-hz=hub]');await p.click('[data-hz=ramadan]');await shot('setup');
 await p.fill('#rmStart',await p.evaluate(()=>AfaqMonth.local()));
 await p.click('[data-rm=save]');await p.waitForTimeout(500);
 await p.click('.rm-sheet.show [data-rm=five]');await shot('ramadan');
 assert.equal(await p.evaluate(()=>getData('afaq3_ramadan_log',{})[AfaqMonth.local()].pages),5);
 await p.reload();await p.waitForTimeout(1400);
 assert.equal(await p.locator('.rm-banner').count(),1);
 await p.click('.rm-banner');await p.click('[data-rm=edit]');await p.click('[data-rm=pause]');
 await p.evaluate(()=>{setData('afaq3_hz_first',dateKeyOffset(9));setData('afaq3_hz_offer',dateKeyOffset(6))});
 await p.reload();await p.waitForTimeout(1300);assert.equal(await p.locator('#hzCompare').count(),0);
 await p.evaluate(()=>setData('afaq3_hz_offer',dateKeyOffset(7)));
 await p.reload();await p.waitForTimeout(1400);await shot('launch');
 assert.equal(await p.locator('#hzCompare').count(),0);
 await p.click('[data-hz=tap]');await p.waitForTimeout(2100);await shot('success');
 assert.equal(await p.locator('#hzCompare').count(),1);
 assert.ok(await p.locator('#hzCompare').evaluate(e=>e.scrollWidth<=e.clientWidth+1));
 await p.click('[data-hz=subscribe]');await shot('plans');
 assert.equal(await p.locator('.pw-sheet').count(),1);
 await p.evaluate(()=>afaqCloseTopSheet());await shot('home');
 await p.click('[data-hz=hub]');await shot('garden');
 await p.click('.hz-sheet [data-hz=dismiss]');await p.reload();await p.waitForTimeout(1300);
 assert.equal(await p.locator('#hzCompare').count(),0);
 await p.waitForTimeout(450);
 assert.equal(await p.evaluate(()=>AFAQ_P3.doneOn('water',todayKey())),true);
 await p.click('[data-hz=hub]');await p.click('details:has(#hzFrom) summary');
 await p.selectOption('#hzTo','1');await p.click('[data-hz=link]');await shot('trees');
 assert.equal(await p.evaluate(()=>getData('afaq3_hz_links',{}).water),'reading');
 await p.evaluate(()=>{setData(K.LANG,'en');setData(K.THEME,'dark');localStorage.removeItem('afaq3_hz_offer')});
 await p.reload();await p.waitForTimeout(1400);await shot('english');
 const contrast=await p.evaluate(()=>{
   const luminance=color=>{
     const rgb=color.match(/\d+/g).slice(0,3).map(x=>+x/255).map(n=>n<=0.04045?n/12.92:((n+0.055)/1.055)**2.4);
     return rgb[0]*.2126+rgb[1]*.7152+rgb[2]*.0722;
   };
   const bg=getComputedStyle(document.body).backgroundColor;
   if(bg.includes('rgba'))return 0;
   return (luminance(getComputedStyle(document.querySelector('.v2-hello h1')).color)+.05)/(luminance(bg)+.05);
 });
 console.log('Dark greeting contrast',contrast);assert.ok(contrast>4.5);
 await p.addInitScript(()=>{window.AfaqAndroid=window.AfaqAndroid||{getProState:()=>JSON.stringify({active:true})};localStorage.removeItem('afaq3_hz_offer')});
 await p.reload();await p.waitForTimeout(1450);
 assert.equal(await p.locator('#hzCompare').count(),0);
 assert.equal(await p.locator('[data-hz=compare]').count(),0);
 assert.equal(await p.locator('[data-hz=partner]').count(),0);
 assert.deepEqual(errors,[]);await p.close();
 }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
