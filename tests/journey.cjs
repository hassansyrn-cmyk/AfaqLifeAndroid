const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs');
(async()=>{
 const b=await chromium.launch({channel:'chrome',args:['--allow-file-access-from-files']});
 const errors=[];
 try{
 fs.mkdirSync('captures',{recursive:true});
 for(const [lang,scale] of [['ar',130],['en',150]]){
   const p=await b.newPage({viewport:{width:360,height:760},timezoneId:'Asia/Dubai'});
   p.on('pageerror',e=>{console.error(e);errors.push(e.message)});
   p.setDefaultTimeout(5000);
   await p.route('https://**/*',r=>r.abort());
   await p.addInitScript(lang=>{
     localStorage.setItem('afaq3_lang',JSON.stringify(lang));
     window.requests=0;window.reviews=0;
     window.AfaqAndroid={
       requestNotificationPermission(){window.requests++},
       requestWeekReview(){window.reviews++},
       reminderStatus:()=>JSON.stringify({notifications:true,exact:false,battery:false}),
       getProPrices:()=>JSON.stringify({ready:true,yearly:{micros:59990000,currency:'AED',price:'AED 59.99'},monthly:{price:'AED 9.99'}})
     };
   },lang);
   await p.goto('file://'+process.cwd()+'/app/src/main/assets/web/index.html');
   await p.addStyleTag({content:'html{font-size:'+scale+'%!important} body *{text-size-adjust:'+scale+'%}'});
   const shot=async name=>{await p.waitForTimeout(450);await p.screenshot({path:'captures/'+lang+'-'+scale+'-'+name+'.png'})};
   const start=a=>p.click('[data-start="'+a+'"]');
   await start('area0');await shot('welcome');await start('next');
   assert.equal(await p.locator('#start26 [aria-pressed=true]').count(),3);
   await start('next');await p.selectOption('#workMode','shifts');
   await p.fill('#wake','17:00');await p.fill('#begin','21:00');await p.fill('#end','06:00');await shot('shift');
   assert.equal(await p.evaluate(()=>requests),0);
   await start(lang==='ar'?'next':'silent');await shot('home');
   assert.equal(await p.evaluate(()=>requests),lang==='ar'?1:0);
   const times=await p.evaluate(()=>AFAQ_P3.selected().map(id=>AFAQ_P3.sched(id).remind));
   assert.ok(times.length===3&&times.every(v=>lang==='ar'?v>='06:00'&&v<'21:00':v===''));
   await p.click('[data-hz=tap]');await p.waitForTimeout(2000);
   assert.equal(await p.locator('#hzCompare').count(),0);
   await p.reload();await p.waitForTimeout(900);
   assert.equal(await p.locator('#start26').count(),0);
   assert.ok(await p.evaluate(()=>AR_DAILY_TIPS.length>5&&window.AFAQ_BOOKS&&window.AFAQ_TIPS&&true));
   for(const tab of ['home','tools','insights','settings','habit','water','goals','journal','reading','weekly','stats','gratitude','habit-stats','breathing','todos','pomodoro','mood','library','matrix','routine','flex-week','wheel','affirmations','daily-tip','pro-challenges']){
     await p.evaluate(x=>['home','insights','tools','settings'].includes(x)?goTab(x):go(x),tab);
     await p.waitForTimeout(75);
     const bad=await p.evaluate(()=>[...document.querySelectorAll('button,[role=button]')].filter(e=>e.offsetWidth&&!e.getAttribute('aria-label')&&!e.getAttribute('aria-labelledby')&&!e.textContent.trim()).map(e=>e.outerHTML.slice(0,150)));
     if(bad.length)console.log('unnamed',tab,bad);
     errors.push(...bad);
   }
   await p.evaluate(()=>{goTab('home');afaqOpenPaywall('settings')});await shot('prices');
   assert.equal(await p.locator('.pw-feat').count(),3);
   assert.match(await p.locator('#pwPlans .pw-plan-txt small').first().innerText(),/[5٥]/);
   await p.evaluate(()=>{afaqCloseTopSheet();setData(K.HABITS_SEL,['water']);setData(P+'hz_hide',true);
     const days={};for(let i=2;i<=6;i++)days[dateKeyOffset(i)]=true;
     setData(K.HABIT_PROG,{water:{days}});AFAQ_P3.bust();AFAQ_P3.refreshAll();
   });
   await p.waitForTimeout(500);await p.click('[data-hz=tap]');await p.waitForTimeout(2050);
   assert.equal(await p.evaluate(()=>reviews),0);
   await p.evaluate(()=>{AFAQ_P3.setDone('water',dateKeyOffset(1),true);afaqP3Tap('water');afaqP3Tap('water')});
   await p.waitForTimeout(2100);assert.equal(await p.evaluate(()=>reviews),1);
   await p.evaluate(()=>{afaqP3Tap('water');afaqP3Tap('water')});
   await p.waitForTimeout(2100);assert.equal(await p.evaluate(()=>reviews),1);
   const proposal=await p.evaluate(()=>{
     afaqOnProState({active:true});
     const history={};
     for(let i=41;i>=1;i--){const k=dateKeyOffset(i);history[k]=i===41||!AFAQ_P3.isWork(k);}
     setData(K.HABIT_PROG,{water:{days:history}});
     AFAQ_P3.setSched('water',{freq:'daily',goal:{amount:8,unit:'cups'}});
     const tip=AFAQ_P3.coach().tip;
     afaqP3ApplyTip();
     const goals=[AFAQ_P3.sched('water').goal.amount,AFAQ_P3.sched('water').modes?.work.amount];
     afaqUndoCoach();
     return [tip?.kind,...goals,!!AFAQ_P3.sched('water').modes];
   });
   assert.deepEqual(proposal,['lighter',8,4,false]);
   await p.close();
 }
 assert.deepEqual(errors,[]);
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
