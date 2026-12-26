const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs');
(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--allow-file-access-from-files']});
 try{
 fs.mkdirSync('captures',{recursive:true});
 for(const lang of ['ar','en']){
  const page=await browser.newPage({viewport:{width:390,height:844},timezoneId:'Asia/Dubai'});
  const errors=[];page.on('pageerror',e=>{console.error(e);errors.push(e.message)});
  page.setDefaultTimeout(6000);
  await page.route('https://**/*',r=>r.abort());
  await page.addInitScript(lang=>{
    localStorage.setItem('afaq3_lang',JSON.stringify(lang));
    if(lang==='en')localStorage.setItem('afaq3_theme','"dark"');
    window.AfaqAndroid={requestNotificationPermission(){},reminderStatus:()=>JSON.stringify({notifications:true,battery:true,exact:false})};
  },lang);
  await page.goto('file://'+process.cwd()+'/app/src/main/assets/web/index.html');
  const shot=async name=>{await page.waitForTimeout(650);await page.screenshot({path:'captures/'+lang+'-'+name+'.png'})};
  const click=s=>page.click(s);
  await click('[data-start=area0]');await click('[data-start=area1]');await shot('welcome');
  await click('[data-start=next]');await shot('habits');await click('[data-start=next]');await shot('schedule');
  assert.equal(await page.locator('#preview bdi').count(),3);
  await click('[data-start=next]');
  await click('[data-hz=dates]');await shot('dates');await click('[data-dates-close]');await page.waitForTimeout(500);
  await page.evaluate(()=>{
   const prog={};AFAQ_P3.selected().forEach((id,i)=>{const days={};for(let j=1;j<=[8,4,2][i];j++)days[dateKeyOffset(j)]=true;prog[id]={days};});
   setData(K.HABIT_PROG,prog);AFAQ_P3.bust();AFAQ_P3.refreshAll();
  });
  await click('[data-hz=hub]');await click('[data-hz=garden]');await shot('garden');
  assert.equal(await page.locator('.plot').count(),5);
  if(lang==='ar')assert.deepEqual(await page.locator('.seed strong').allTextContents(),['8 أيام','4 أيام','يومان']);
  await click('[data-seed="1"]');assert.equal(await page.locator('.growth progress').getAttribute('value'),'4');
  await click('[data-schedule]');await page.waitForSelector('#p3SchedBody');
  await page.evaluate(()=>{afaqCloseTopSheet();afaqCloseTopSheet()});await page.waitForTimeout(550);
  const timings=await page.evaluate(async()=>{
    const tabs=['tools','settings','home','insights'],times=[];
    for(let i=0;i<28;i++){
      const tab=tabs[i%4];
      await new Promise(requestAnimationFrame);
      const t=performance.now();
      document.querySelector('#bottomNav [data-tab="'+tab+'"]').click();
      if(!document.querySelector('#screen-'+tab+'.active')||document.querySelector('#bottomNav .active')?.dataset.tab!==tab)throw Error(tab);
      if(i>=8)times.push(performance.now()-t);
    }
    return times;
  });
  console.log('Warm tab handlers ms',lang,timings.sort((a,b)=>a-b));
  await page.evaluate(()=>{goTab('home');window.afaqP3Tap('water');goTab('insights');goTab('home')});
  await page.waitForSelector('[data-habit="water"].done');
  assert.deepEqual(errors,[]);await page.close();
 }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
