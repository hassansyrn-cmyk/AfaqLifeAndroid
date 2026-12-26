const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs');
(async()=>{
 const b=await chromium.launch({channel:'chrome',args:['--allow-file-access-from-files']});
 try{
 fs.mkdirSync('captures',{recursive:true});
 for(const width of [360,412]){
 const p=await b.newPage({viewport:{width,height:800},locale:'ar-AE',timezoneId:'Asia/Dubai'});
 p.setDefaultTimeout(7000);
 const errors=[];p.on('pageerror',e=>{console.error(e);errors.push(e.message)});
 await p.route('https://**/*',route=>route.abort());
 await p.goto('file://'+process.cwd()+'/app/src/main/assets/web/index.html');
 const shot=async n=>{await p.waitForTimeout(600);await p.screenshot({path:'captures/'+n+width+'.png'});};
 await p.waitForTimeout(1500);await shot('launch');
 assert.equal(await p.locator('#hzCompare').count(),1);
 assert.ok(await p.locator('#hzCompare').evaluate(e=>e.scrollWidth<=e.clientWidth+1));
 await p.click('[data-hz=subscribe]');await shot('plans');
 assert.equal(await p.locator('.pw-sheet').count(),1);
 await p.evaluate(()=>afaqCloseTopSheet());await shot('home');
 await p.click('[data-hz=hub]');await shot('garden');
 await p.click('.hz-sheet [data-hz=dismiss]');await p.reload();await p.waitForTimeout(1300);
 assert.equal(await p.locator('#hzCompare').count(),0);
 await p.click('[data-hz=tap]');
 await p.waitForTimeout(450);
 assert.equal(await p.evaluate(()=>AFAQ_P3.doneOn('water',todayKey())),true);
 await p.click('[data-hz=hub]');await p.click('details:has(#hzFrom) summary');
 await p.selectOption('#hzTo','1');await p.click('[data-hz=link]');await shot('trees');
 assert.equal(await p.evaluate(()=>getData('afaq3_hz_links',{}).water),'reading');
 await p.evaluate(()=>{setData(K.LANG,'en');setData(K.THEME,'dark');localStorage.removeItem('afaq3_hz_offer')});
 await p.reload();await p.waitForTimeout(1400);await shot('english');
 await p.addInitScript(()=>{window.AfaqAndroid=window.AfaqAndroid||{getProState:()=>JSON.stringify({active:true})};localStorage.removeItem('afaq3_hz_offer')});
 await p.reload();await p.waitForTimeout(1450);
 assert.equal(await p.locator('#hzCompare').count(),0);
 assert.equal(await p.locator('[data-hz=compare]').count(),0);
 await p.addInitScript(()=>{
   const mock={getProState:()=>JSON.stringify({active:true}),supportsSteps:()=>true,vaultEnabled:()=>true,
     healthMetric:key=>setTimeout(()=>hzMetric(key,key==='sleep'?367:4100),30),
     vaultAction:(action,raw)=>{
       const payload=JSON.parse(raw);
       if(action==='login')setTimeout(()=>hzVaultResult('ready',''),40);
       if(action==='sync')setTimeout(()=>hzVaultResult('synced',JSON.stringify({...payload.days,['reading:'+todayKey()]:true})),40);
       if(action==='pair')setTimeout(()=>hzVaultResult('pair',JSON.stringify({state:'active',day:3,mine:2,other:3,cheers:1,checked:payload.op==='check'})),40);
     }
   };window.AfaqAndroid=mock;setDataForTest();
   function setDataForTest(){localStorage.setItem('afaq3_lang','"ar"');}
 });
 await p.reload();await p.waitForTimeout(850);
 await p.click('[data-hz=hub]');
 await p.click('details:has(#metric-sleep) summary');
 await p.click('[data-hz=metric-sleep]');
 await p.waitForFunction(()=>document.getElementById('metric-sleep').textContent.includes('367'));
 await p.click('[data-hz=vault]');await p.fill('#hzEmail','demo@example.invalid');await p.fill('#hzPassword','example-only');
 await p.click('[data-hz=auth-login]');await p.waitForSelector('#hzPhrase');await p.waitForTimeout(500);
 await p.fill('#hzPhrase','temporary-test-value');await p.fill('#hzRepeat','temporary-test-value');
 await p.click('[data-hz=auth-sync]');
 await p.waitForSelector('[data-hz=auth-stopSync]');
 await p.waitForFunction(()=>AFAQ_P3.doneOn('reading',todayKey()));
 await p.click('#hzVault.show [data-hz=partner]');
 await p.click('[data-hz=pair-check]');await p.waitForSelector('[data-hz=pair-check]',{state:'detached'});
 await shot('partner-simulated');
 assert.deepEqual(errors,[]);await p.close();
 }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
