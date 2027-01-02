// What a person can do in the app, pressed the way a person presses it. Every rule that 2.6.0 kept is checked here too.
// Usage: node tests/flows.cjs [first|daily|offers|screens|odd]
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const URL='file://'+process.cwd()+'/app/src/main/assets/web/index.html',only=process.argv[2];
const parts={};
parts.horizon=async b=>{
 const fs=require('node:fs');fs.mkdirSync('review',{recursive:true});
 for(const lang of ['ar','en']){
  const s=await open(b,{lang}),{p,tap}=s;
  const noon=await p.evaluate(()=>{const d=new Date();d.setHours(12,0,0,0);return d.getTime()});
  await p.clock.setFixedTime(noon);
  const shot=async name=>{await p.waitForTimeout(620);await p.screenshot({path:'review/'+lang+'-'+name+'.png'});};
  assert.equal(await p.locator('.sky-week').count(),0);
  await p.evaluate(()=>{setData(P+'hz_first',dateKeyOffset(2));SKY.clock=()=>720;skyRender()});
  await p.evaluate(`setData(K.HABIT_PROG,{water:${days(1,34,i=>i<=8||i===34)},reading:${days(1,4)},walk:${days(1,2)}});AFAQ_P3.bust();AFAQ_P3.refreshAll();skyRender()`);
  await p.evaluate(()=>document.fonts.ready);
  await shot('today');await p.locator('.sky-week').evaluate(e=>e.scrollIntoView({block:'center'}));await shot('week');
  assert.equal(await p.locator('.sky-days span').count(),7);
  await tap('.sky-routes [data-sky=garden]');await shot('garden');
  assert.equal(await p.locator('.orchard').getAttribute('data-phase'),'day');
  await tap('[data-seed="1"]');assert.equal(await p.locator('.growth progress').getAttribute('value'),'4');await s.closeAll();
  await p.evaluate(()=>{SKY.clock=()=>1380;applyTheme('dark');skyRender()});
  await tap('.sky-routes [data-sky=garden]');await shot('night');
  assert.equal(await p.locator('.orchard').getAttribute('data-phase'),'night');await s.closeAll();
  await tap('.sky-routes [data-sky=dates]');await shot('dates');await s.closeAll();
  await tap('[data-sky=hideWeek]');await p.evaluate(()=>{goTab('insights');if(!document.querySelector('.sk-month')||document.querySelectorAll('.y-grid i').length!==7)throw Error('calendar must paint first')});await p.waitForSelector('.y-grid i:nth-child(105)',{state:'attached'});await shot('path');
  await p.evaluate(()=>{const grid=document.querySelector('.sk-month'),charts=document.querySelector('.sk-trendbox');
    grid.querySelector('[data-mo="1"]').click();
    if(grid.isConnected||!charts?.isConnected)throw Error('month-only refresh');
    goTab('home');setData(K.HABIT_PROG,{});AFAQ_P3.bust();goTab('insights');
    if(document.querySelector('.sk-trendbox'))throw Error('stale progress');
    goTab('home');skyRender()});assert.equal(await p.locator('.sky-week').count(),0);
  await s.done();
 }
 const fresh=await open(b,{fresh:true});await fresh.p.waitForTimeout(700);
 await fresh.p.screenshot({path:'review/welcome.png'});await fresh.done();
};
parts.recovery=async b=>{
  const s=await open(b,{pro:true,data:{hz_links:{water:'walk',walk:'water'}}}),{p,tap}=s;
  await p.evaluate(()=>{setData(K.WATER,{date:todayKey(),cups:3});skyAdd();});
  await tap('[data-a=water]');
  assert.equal(await p.evaluate(()=>getData(K.WATER,{}).cups),4);
  await s.closeAll();
  await p.evaluate(`setData(K.HABIT_PROG,{water:${days(1,10)},reading:${days(1,6)},walk:${days(1,7)}});AFAQ_P3.bust();goTab('insights')`);
  const stop=async()=>{
    await s.closeAll();await tap('[data-lab=stop]');await tap('.v2-sheet.show .btn-primary');await s.closeAll();
  };
  await tap('[data-lab=new]');await tap('#skLab [data-i=reading]');await tap('#skLab [data-c=after]');await tap('#skLab [data-ok]');
  assert.equal(await p.evaluate(()=>Object.values(getData(P+'hz_links',{})).includes('reading')),true);
  await stop();
  assert.deepEqual(await p.evaluate(()=>getData(P+'hz_links',{})),{water:'walk',walk:'water'});
  await tap('[data-lab=new]');await tap('#skLab [data-i=reading]');await tap('#skLab [data-c=morning]');await tap('#skLab [data-ok]');
  await p.evaluate(()=>AFAQ_P3.setSched('reading',{...AFAQ_P3.sched('reading'),remind:'17:31'}));
  await stop();
  assert.equal(await p.evaluate(()=>AFAQ_P3.sched('reading').remind),'17:31');await s.done();
};
async function open(b,{lang='ar',data={},w=390,h=844,zoom=0,pro=false,fresh=false}={}){
  const ctx=await b.newContext({viewport:{width:w,height:h},timezoneId:'Asia/Dubai',locale:'ar-AE',hasTouch:true}),p=await ctx.newPage(),errors=[];
  p.setDefaultTimeout(6000);p.on('pageerror',e=>{console.error(e);errors.push(e.message);});await p.route('https://**/*',r=>r.abort());
  await p.addInitScript(([d,lang,pro,fresh])=>{
    if(!sessionStorage.seeded){sessionStorage.seeded=1;localStorage.setItem('afaq3_lang',JSON.stringify(lang));
      if(!fresh){const day=n=>{const x=new Date();x.setDate(x.getDate()-n);return x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0');};
        localStorage.setItem('afaq3_start26','true');localStorage.setItem('afaq3_hz_first',JSON.stringify(day(40)));localStorage.setItem('afaq3_hz_last',JSON.stringify(day(1)));localStorage.setItem('afaq3_habits_sel','["water","reading","walk"]');}
      for(const k in d)localStorage.setItem('afaq3_'+k,JSON.stringify(d[k]));}
    window.calls=[];const on=n=>(...a)=>{window.calls.push([n,...a]);};
    window.AfaqAndroid={getProState:()=>JSON.stringify({active:pro}),requestNotificationPermission:on('ask'),requestWeekReview:on('review'),buyPro:on('buy'),setBarColors:on('bars'),shareImage:on('share'),appVersion:()=>'3.0.0',
      reminderStatus:()=>JSON.stringify({notifications:true,exact:false,battery:false}),updateHabitsWidget:on('widget'),
      getProPrices:()=>JSON.stringify({ready:true,yearly:{micros:59990000,currency:'AED',price:'AED 59.99',trialPeriod:'P1W'},monthly:{micros:9990000,currency:'AED',price:'AED 9.99',trialPeriod:'P1W'}})};
  },[data,lang,pro,fresh]);
  await p.goto(URL);await p.waitForTimeout(900);
  if(zoom)await p.addStyleTag({content:'html{-webkit-text-size-adjust:'+zoom+'%!important;text-size-adjust:'+zoom+'%!important} body *{text-size-adjust:'+zoom+'%}'});
  const done=async()=>{assert.deepEqual(errors,[]);await ctx.close();};
  const tap=s=>p.locator(s).first().click(),calls=n=>p.evaluate(n=>calls.filter(c=>c[0]===n).length,n),top=()=>p.evaluate(()=>navStack[navStack.length-1]);
  return {p,done,tap,calls,top,back:()=>p.evaluate(()=>handleAndroidBackButton()),closeAll:async()=>{await p.evaluate(()=>{while(document.querySelector('.v2-sheet')&&afaqCloseTopSheet());});await p.waitForTimeout(450);}};
}
const days=(from,to,f=()=>true)=>`(()=>{const o={};for(let i=${from};i<=${to};i++)if((${f})(i))o[dateKeyOffset(i)]=true;return {days:o};})()`;

parts.first=async b=>{
  for(const [lang,w,h,zoom,silent] of [['ar',320,640,0,false],['en',360,760,150,true],['ar',412,900,130,false]]){
    const s=await open(b,{lang,w,h,zoom,fresh:true}),{p,tap}=s;
    /* Today is drawn under the first meeting; the phone's bar must keep the meeting's own sky */
    await p.evaluate(()=>{applyTheme('light');skyRender();});
    assert.deepEqual(await p.evaluate(()=>[document.querySelector('meta[name=theme-color]').content]),await p.evaluate(()=>[document.querySelector('#start26').style.getPropertyValue('--top').trim()]),'the bar matches the first meeting');
    await tap('[data-start=next]');
    await tap('[data-start=next]');assert.ok((await p.locator('.s-err').innerText()).length>3,'asks for an area');
    await tap('[data-start=area0]');await tap('[data-start=area1]');await tap('[data-start=next]');
    await tap('[data-start=mode-shifts]');const f=p.locator('#start26 input[type=time]');
    await p.fill('#wake','17:00');await p.fill('#sleep','09:00');await p.fill('#begin','21:00');await p.fill('#end','06:00');
    await tap('[data-start=next]');assert.ok(await p.locator('[data-start^=city-]').count()>=40);await tap('[data-start=city-dubai]');await tap('[data-start=next]');
    assert.equal(await s.calls('ask'),0,'no permission question before the last step');
    for(const q of ['[data-start=next]','[data-start=silent]']){const r=await p.locator(q).boundingBox();await p.locator(q).scrollIntoViewIfNeeded();const r2=await p.locator(q).boundingBox();assert.ok(r2.y+r2.height<=h+1&&r2.x>=0&&r2.x+r2.width<=w+1,q+JSON.stringify(r2));}
    await tap(silent?'[data-start=silent]':'[data-start=next]');await p.waitForTimeout(500);
    assert.equal(await s.calls('ask'),silent?0:1);assert.equal(await p.locator('#start26').count(),0);
    const at=await p.evaluate(()=>AFAQ_P3.selected().map(id=>AFAQ_P3.sched(id).remind));assert.ok(at.length>=3);
    /* a night worker: awake 17:00 to 09:00, at work 21:00 to 06:00, so reminders are outside both */
    assert.ok(at.every(v=>silent?v==='':(v>='17:00'&&v<'21:00')||(v>='06:00'&&v<'09:00')),at.join());
    await p.reload();await p.waitForTimeout(900);assert.equal(await p.locator('#start26').count(),0,'asked once only');
    assert.equal(await p.evaluate(()=>getData('afaq3_prayer',{}).city),'dubai');await s.done();
  }
  const s=await open(b,{fresh:true});await s.tap('[data-start=skip]');await s.p.waitForTimeout(400);assert.equal(await s.p.locator('#skHero svg').count()>0,true);assert.equal(await s.calls('ask'),0);
  assert.ok(await s.p.evaluate(()=>AR_DAILY_TIPS.length>5));await s.done();
  /* someone who already has data is never sent through the first meeting */
  const u=await open(b,{fresh:true,data:{habits_sel:['water'],habit_prog:{water:{days:{'2026-12-01':true}}},xp:20}});assert.equal(await u.p.locator('#start26').count(),0);await u.done();
};
parts.daily=async b=>{
  for(const lang of ['ar','en']){
    const s=await open(b,{lang}),{p,tap}=s;
    await p.evaluate(`setData(K.HABIT_PROG,{water:${days(1,8)},reading:${days(1,4)},walk:${days(1,2)}});AFAQ_P3.bust();AFAQ_P3.refreshAll()`);
    assert.deepEqual(await p.evaluate(()=>['water','reading','walk'].map(AFAQ_P3.streak)),[8,4,2]);
    const first=await p.locator('#screen-home [data-tap]').first().getAttribute('data-tap');await tap('#screen-home [data-tap]');
    assert.equal(await p.evaluate(id=>AFAQ_P3.doneOn(id,todayKey()),first),true);
    await p.reload();await p.waitForTimeout(900);assert.equal(await p.evaluate(id=>AFAQ_P3.doneOn(id,todayKey()),first),true,'kept after closing');
    await p.evaluate(id=>afaqP3Tap(id),first);assert.equal(await p.evaluate(id=>AFAQ_P3.doneOn(id,todayKey()),first),false,'can be undone');
    for(const id of ['water','reading','walk'])await p.evaluate(id=>{if(!AFAQ_P3.doneOn(id,todayKey()))afaqP3Tap(id);},id);
    assert.equal(await p.locator('#screen-home [role=checkbox][data-tap]:not([aria-checked=true])').count(),0);
    /* the widget gets the arc of this person's day */
    const w=await p.evaluate(()=>JSON.parse(calls.filter(c=>c[0]==='widget').pop()[1]));assert.ok(w.length===3&&w.every(x=>x.done&&x.at>=0&&x.at<1440&&x.wake===390&&x.sleep===1350),JSON.stringify(w));
    /* add a task, water, mood */
    await p.evaluate(()=>skyAdd());await p.waitForTimeout(400);await s.closeAll();
    await p.evaluate(()=>skyMood());await p.waitForTimeout(300);await s.closeAll();
    /* open and close the day, then the week story */
    for(const [f,end] of [['skyOpenDay','open'],['skyCloseDay','close']]){await p.evaluate(f=>window[f](),f);await p.waitForTimeout(350);
      for(let i=0;i<8&&await p.locator('.sk-stage [data-next]').count();i++){await p.locator('.sk-stage [data-next]').first().click();await p.waitForTimeout(520);}await p.evaluate(()=>document.querySelector('.sk-stage')?.close());await p.waitForTimeout(600);
      assert.equal(await p.locator('.sk-stage').count(),0);}
    await p.evaluate(()=>skyHarvest());await p.waitForTimeout(400);assert.equal(await p.locator('.sk-stage').count(),1);assert.equal(await s.back(),true,'back closes the story');await p.waitForTimeout(600);assert.equal(await p.locator('.sk-stage').count(),0);
    /* tabs answer at once and mark the right one */
    const t=await p.evaluate(async()=>{const tabs=['tools','settings','home','insights'],out=[];for(let i=0;i<24;i++){const tab=tabs[i%4];await new Promise(requestAnimationFrame);const a=performance.now();document.querySelector('#bottomNav [data-tab="'+tab+'"]').click();
      if(!document.querySelector('#screen-'+tab+'.active')||document.querySelector('#bottomNav .active')?.dataset.tab!==tab)throw Error(tab);if(i>7)out.push(performance.now()-a);}return out.sort((x,y)=>x-y);});
    console.log('tab ms',lang,'median',t[8].toFixed(1),'worst',t[15].toFixed(1));assert.ok(t[8]<60);await s.done();
  }
  /* Ramadan: first day, five pages, pause */
  const s=await open(b),{p,tap}=s;
  await p.evaluate(()=>AfaqMonth.dashboard());await p.waitForTimeout(450);await p.fill('#rmStart',await p.evaluate(()=>AfaqMonth.local()));await tap('[data-rm=save]');await p.waitForTimeout(600);
  await p.evaluate(()=>{if(!document.querySelector('.rm-sheet.show [data-rm=five]'))AfaqMonth.dashboard();});await p.waitForTimeout(450);await tap('.rm-sheet.show [data-rm=five]');
  assert.equal(await p.evaluate(()=>getData('afaq3_ramadan_log',{})[AfaqMonth.local()].pages),5);await p.reload();await p.waitForTimeout(900);
  assert.equal(await p.evaluate(()=>getData('afaq3_ramadan_v1',{}).enabled),true);assert.ok(/رمضان/.test(await p.locator('#screen-home').innerText()));
  await p.evaluate(()=>AfaqMonth.dashboard());await p.waitForTimeout(450);await tap('[data-rm=edit]');await p.waitForTimeout(400);await tap('[data-rm=pause]');assert.equal(await p.evaluate(()=>getData('afaq3_ramadan_v1',{}).enabled),false);await s.done();
  /* habit links still work */
  const g=await open(b);await g.p.evaluate(()=>hzOpen('links'));await g.p.waitForTimeout(450);await g.p.evaluate(()=>{document.querySelectorAll('details').forEach(d=>d.open=true);});await g.p.selectOption('#hzFrom','0').catch(()=>{});await g.p.selectOption('#hzTo','1');await g.tap('[data-hz=link]');
  assert.equal(Object.keys(await g.p.evaluate(()=>getData('afaq3_hz_links',{}))).length,1);await g.done();
};
parts.offers=async b=>{
  /* nothing that was free in 2.6.0 asks for money */
  const s=await open(b),{p,tap}=s;
  const free=['habit','habit-stats','pro-challenges','flex-week','mood','water','pomodoro','breathing','todos','routine','journal','gratitude','reflection','goals','weekly','reading','library','tips-library','daily-tip','affirmations','challenge','wheel','life-areas','matrix','programs','habit-builder','stats','achievements'];
  for(const x of free){await p.evaluate(x=>{goTab('home');go(x);},x);await p.waitForTimeout(40);assert.equal(await p.locator('.pw-sheet').count(),0,x);}
  for(const f of ['afaqP4BuildDay','afaqP4PrayerSetup','afaqP4Rescue','afaqP4Report','skyOpenDay','skyCloseDay','skyHarvest','skyRhythm']){await p.evaluate(f=>window[f](),f);await p.waitForTimeout(250);assert.equal(await p.locator('.pw-sheet').count(),0,f);await p.evaluate(()=>document.querySelector('.sk-stage')?.close());await s.closeAll();}
  assert.equal(await p.evaluate(()=>{const a=afaqHabitPool('ar').map(x=>x.id).slice(0,8);setData(K.HABITS_SEL,a.slice(0,5));AFAQ_P3.bust();return AFAQ_P3.selected().length;}),5,'five habits are free');
  /* the plans page: both plans, an honest saving, what happens when, and a way out */
  await p.evaluate(()=>{goTab('home');afaqOpenPaywall('settings');});await p.waitForTimeout(500);
  const t=await p.locator('.pw-sheet').innerText();assert.ok(t.includes('59.99')&&t.includes('9.99')&&t.includes('50')&&/5\.00/.test(t),t.slice(0,300));assert.ok(/Google Play/.test(t));
  await tap('#pwPlans button:nth-child(2)');assert.ok(/9\.99/.test(await p.locator('#pwFine').innerText()));await tap('#pwCta');
  assert.equal(await p.evaluate(()=>calls.filter(c=>c[0]==='buy').map(c=>c[1]).join()),'monthly');assert.equal(await s.back(),true);await p.waitForTimeout(500);assert.equal(await p.locator('.pw-sheet').count(),0);await s.done();
  /* the offer after a success: not on the first day, at most once a week, never for a subscriber or when hidden */
  for(const [name,data,pro,want] of [['quiet user',{},false,1],['first day',{hz_first:null},false,0],['this week already',{hz_offer:'recent'},false,0],['hidden',{hz_hide:true},false,0],['subscriber',{},true,0]]){
    const o=await open(b,{data:Object.fromEntries(Object.entries(data).filter(([,v])=>v!==null&&v!=='recent')),pro});
    await o.p.evaluate(d=>{if(d==='first day')setData(P+'hz_first',todayKey());if(d==='this week already')setData(P+'hz_offer',dateKeyOffset(3));},name);
    await o.tap('#screen-home [data-tap]');await o.p.waitForTimeout(2300);assert.equal(await o.p.locator('#hzCompare').count(),want,name);
    if(want)assert.ok(await o.p.locator('#hzCompare').evaluate(e=>e.scrollWidth<=e.clientWidth+1));await o.done();
  }
  /* Google's rating window: only after seven full days, and once */
  const r=await open(b,{data:{habits_sel:['water'],hz_hide:true}});
  await r.p.evaluate(`setData(K.HABIT_PROG,{water:${days(2,6)}});AFAQ_P3.bust();AFAQ_P3.refreshAll()`);await r.p.evaluate(()=>afaqP3Tap('water'));await r.p.waitForTimeout(2100);assert.equal(await r.calls('review'),0);
  await r.p.evaluate(()=>{AFAQ_P3.setDone('water',dateKeyOffset(1),true);afaqP3Tap('water');afaqP3Tap('water');});await r.p.waitForTimeout(2100);assert.equal(await r.calls('review'),1);
  await r.p.evaluate(()=>{afaqP3Tap('water');afaqP3Tap('water');});await r.p.waitForTimeout(2100);assert.equal(await r.calls('review'),1);
  /* the coach's suggestion for a hard work day, and its undo */
  assert.deepEqual(await r.p.evaluate(()=>{afaqOnProState({active:true});const h={};for(let i=41;i>=1;i--){const k=dateKeyOffset(i);h[k]=i===41||!AFAQ_P3.isWork(k);}setData(K.HABIT_PROG,{water:{days:h}});AFAQ_P3.setSched('water',{freq:'daily',goal:{amount:8,unit:'cups'}});
    const tip=AFAQ_P3.coach().tip;afaqP3ApplyTip();const g=[AFAQ_P3.sched('water').goal.amount,AFAQ_P3.sched('water').modes?.work.amount];afaqUndoCoach();return [tip?.kind,...g,!!AFAQ_P3.sched('water').modes];}),['lighter',8,4,false]);await r.done();
};
parts.screens=async b=>{
  const list=['home','tools','insights','settings','habit','water','goals','journal','reading','weekly','stats','gratitude','habit-stats','breathing','todos','pomodoro','mood','library','tips-library','matrix','routine','flex-week','wheel','affirmations','daily-tip','pro-challenges','programs','life-areas','habit-builder','achievements','reflection','challenge'];
  for(const [lang,w,zoom,theme,pro] of [['ar',320,0,'light'],['en',360,150,'light'],['ar',390,130,'dark'],['ar',360,0,'light',true]]){
    const s=await open(b,{lang,w,h:760,zoom,pro,data:{theme,...(pro?{habits_sel:['water','reading','walk','quran','write','tidy','exercise']}:{})}}),{p}=s,bad=[];
    for(const x of list){
      await p.evaluate(x=>['home','insights','tools','settings'].includes(x)?goTab(x):(goTab('tools'),go(x)),x);await p.waitForTimeout(70);
      bad.push(...await p.evaluate(x=>{const out=[...document.querySelectorAll('button,[role=button]')].filter(e=>e.offsetWidth&&!e.getAttribute('aria-label')&&!e.getAttribute('aria-labelledby')&&!e.textContent.trim()).map(e=>x+' unnamed '+e.outerHTML.slice(0,120));
        if(document.documentElement.scrollWidth>innerWidth+1)out.push(x+' wide '+document.documentElement.scrollWidth);return out;},x));
      if(!['home','insights','tools','settings'].includes(x)){assert.equal(await s.back(),true,x);assert.equal(await s.top(),'tools','back from '+x);}
    }
    assert.deepEqual(bad,[]);
    /* the bar stays above the phone's own bar, inside the page, and never covers the last row */
    for(const tab of ['home','insights','tools','settings']){await p.evaluate(t=>{goTab(t);scrollTo(0,1e6);},tab);await p.waitForTimeout(120);
      const r=await p.evaluate(()=>{const n=document.getElementById('bottomNav').getBoundingClientRect(),a=document.querySelector('#bottomNav .active').getBoundingClientRect(),v=[...document.querySelectorAll('.screen.active button,.screen.active p')].filter(e=>e.offsetWidth).map(e=>e.getBoundingClientRect().bottom);return {ok:a.left>=n.left-.5&&a.right<=n.right+.5&&Math.abs(n.bottom-innerHeight)<2,last:Math.max(...v),top:n.top};});
      assert.ok(r.ok&&r.last<=r.top+1,tab+JSON.stringify(r));}
    /* system bars follow the page */
    const bars=await p.evaluate(()=>calls.filter(c=>c[0]==='bars').pop());assert.ok(/^#[0-9a-f]{6}$/i.test(bars[1])&&bars[4]===(theme==='dark'),JSON.stringify(bars));
    if(pro){await p.evaluate(`setData(K.HABIT_PROG,{water:${days(0,9)}});AFAQ_P3.bust();goTab('home');goTab('insights')`);await p.waitForTimeout(200);
      assert.ok(await p.evaluate(()=>{const r=document.querySelector('.y-wrap').getBoundingClientRect();return [...document.querySelectorAll('.y-grid i[style*=background]')].filter(e=>{const c=e.getBoundingClientRect();return c.left>=r.left-1&&c.right<=r.right+1;}).length>=9;}),'the year opens on the latest days');}
    await s.done();
  }
};
/* people whose saved data is not tidy: nothing breaks and nothing is invented */
parts.odd=async b=>{
  const cases={
    'no habits at all':{habits_sel:[],habit_prog:{}},
    'broken hours':{start_profile:{chosen:[],wake:'',mode:'work',start:'x',end:null},prayer:{city:'gone',lat:null,lng:null}},
    'unknown habit ids':{habits_sel:['water','deleted_one','custom_9'],habit_prog:{deleted_one:{days:{'2026-11-01':true}},water:{}}},
    'wrong types':{habit_prog:[],mood_history:[],focus_log:[],activity_log:'x',todos_v14:null,sky_today:5,sky_trial:'x',sky_rite:null,streak:null},
    'many habits':{habits_sel:['water','reading','walk','quran','write','tidy','exercise','sleep','english','gratitude','family','breathe'],habit_sched:{water:{freq:'weekly',times:3},reading:{freq:'days',days:[0,2]},walk:{freq:'daily',tod:'prayer',prayer:{p:'fajr',off:10}}},shift:{type:'x'}},
    'night worker':{start_profile:{chosen:[0],wake:'16:00',sleep:'08:30',mode:'shifts',start:'19:00',end:'07:00'},prayer:{city:'dubai',lat:25.2,lng:55.27,method:'uae',asr:1}},
    'far north':{prayer:{city:'x',lat:69.6,lng:18.9,method:'mwl',asr:1}}
  };
  for(const [name,data] of Object.entries(cases)){
    const s=await open(b,{data}),{p}=s;
    for(const t of ['home','insights','tools','settings','home']){await p.evaluate(t=>goTab(t),t);await p.waitForTimeout(60);}
    for(const x of ['habit','habit-stats','stats','mood','todos','weekly','flex-week']){await p.evaluate(x=>go(x),x);await p.waitForTimeout(40);}
    await p.evaluate(()=>goTab('home'));
    for(const f of ['skyOpenDay','skyCloseDay','skyHarvest','skyRhythm','skyAdd','skyMood','afaqP4Report']){await p.evaluate(f=>window[f](),f);await p.waitForTimeout(120);await p.evaluate(()=>document.querySelector('.sk-stage')?.close());await p.evaluate(()=>{while(document.querySelector('.v2-sheet')&&afaqCloseTopSheet());});await p.waitForTimeout(60);}
    const text=await p.evaluate(()=>['home','insights','tools','settings'].map(t=>{goTab(t);return document.querySelector('.screen.active').innerText;}).join(' '));
    assert.ok(!/NaN|undefined|null|Infinity|\[object/.test(text),name+' :: '+(text.match(/.{0,40}(NaN|undefined|null|Infinity|\[object).{0,40}/)||[])[0]);console.log('odd ok:',name);await s.done();
  }
};
(async()=>{
  const b=await chromium.launch({channel:'chrome',args:['--allow-file-access-from-files']});
  try{for(const n of only?[only]:Object.keys(parts)){const t=Date.now();await parts[n](b);console.log('flows '+n+': ok in '+((Date.now()-t)/1000).toFixed(0)+' s');}}
  finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
