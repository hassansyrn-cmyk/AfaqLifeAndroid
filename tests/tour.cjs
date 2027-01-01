// A picture of every screen plus simple automatic checks (names, overflow, small text, contrast, mixed languages).
// Usage: node tests/tour.cjs [set,set] — WEB=path to the web folder, TAG=prefix for the picture names, LOGSHOTS=1 prints pictures to the log.
const {chromium}=require('playwright'),fs=require('node:fs'),path=require('node:path');
const WEB=path.resolve(process.env.WEB||'app/src/main/assets/web'),TAG=process.env.TAG||'',LOG=process.env.LOGSHOTS==='1';
const want=(process.argv[2]||'fresh-ar,used-ar,used-en,used-dark').split(',');
const NOW=process.env.NOW||'2027-01-05T09:30:00+04:00';
const key=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const ago=n=>{const d=new Date(new Date(NOW).getTime()+4*3600000);return new Date(d.getTime()-n*86400000).toISOString().slice(0,10);};
function seed(lang){
  const ar=lang==='ar',days=f=>{const o={};for(let i=1;i<=45;i++)if(f(i))o[ago(i)]=true;return {days:o};};
  const log={},moods={},focus={},M=['happy','calm','busy','tired','calm','grateful','anxious'];
  for(let i=1;i<=60;i++){if(i%6)log[ago(i)]=1+i%6;if(i<26&&i%3)moods[ago(i)]=M[i%7];if(i<20&&i%2)focus[ago(i)]=25*(1+i%2+i%3);}
  return {
    lang,start26:true,start_profile:{chosen:[0,1],wake:'06:30',mode:'work',start:'08:00',end:'16:00'},
    habits_sel:['water','reading','walk','quran'],
    habit_prog:{water:days(i=>i%7!==5),reading:days(i=>i<9||i%3),walk:days(i=>i%2),quran:days(i=>i<5||i%4!==0)},
    habit_sched:{water:{freq:'daily',tod:'any',remind:'09:00'},reading:{freq:'daily',tod:'evening',remind:'21:00'},walk:{freq:'daily',tod:'morning',remind:'07:00'},quran:{freq:'daily',tod:'any',remind:''}},
    xp:340,daily_visits_v2:Object.fromEntries(Array.from({length:30},(_,i)=>i+1).filter(i=>i!==12).map(i=>[ago(i),true])),daily_visit_xp_v2:{[ago(0)]:true},streak:{last:ago(1),count:11,longest:18},checkin:ago(1),activity_log:log,mood_history:moods,focus_log:focus,stat_focus_min:Object.values(focus).reduce((x,y)=>x+y,0),
    water:{date:ago(0),cups:3},hz_first:ago(40),hz_last:ago(1),hz_offer:'2099-01-01',v2_last_level:9,
    todos_v14:ar?[{id:1,text:'تجديد رخصة القيادة',done:false},{id:2,text:'الاتصال بالوالدة',done:true}]:[{id:1,text:'Renew driving licence',done:false},{id:2,text:'Call mum',done:true}],
    goals:[{title:ar?'قراءة 12 كتابًا هذا العام':'Read 12 books this year',date:'2027-12',milestones:[{text:ar?'كتاب يناير':'January book',done:true},{text:ar?'كتاب فبراير':'February book',done:false}]}],
    journal:[{date:ago(2),text:ar?'كان يومًا هادئًا ومثمرًا.':'A calm and productive day.'}],
    gratitude:[{date:ago(1),text:ar?'قهوة الصباح مع العائلة':'Morning coffee with family'}],
    books:[{title:ar?'العادات الذرية':'Atomic Habits',author:ar?'جيمس كلير':'James Clear',status:'reading',rating:4}],
    prayer:{city:'dubai',lat:25.2048,lng:55.2708,method:'uae',asr:1}
  };
}
const SETS={
  'fresh-ar':{lang:'ar',fresh:true},'fresh-en':{lang:'en',fresh:true},'fresh-dark':{lang:'ar',fresh:true,theme:'dark'},'fresh-small':{lang:'ar',fresh:true,w:320,h:640},
  'used-ar':{lang:'ar'},'used-en':{lang:'en'},'used-dark':{lang:'ar',theme:'dark'},'used-small':{lang:'ar',w:320,h:640,main:true},
  'used-tablet':{lang:'ar',w:924,h:1400,dpr:1,main:true},'used-font':{lang:'ar',zoom:140,main:true},'used-font-en':{lang:'en',zoom:140,main:true},
  'pro-ar':{lang:'ar',pro:true,main:true},'pro-en':{lang:'en',pro:true,main:true}
};
const DUSK='2027-01-05T18:05:00+04:00',LATE='2027-01-05T21:40:00+04:00',NIGHT='2027-01-05T01:30:00+04:00';
Object.assign(SETS,{
  'quick':{lang:'ar',quick:true},'quick-dark':{lang:'ar',theme:'dark',quick:true},'quick-en':{lang:'en',quick:true},
  'dusk-ar':{lang:'ar',now:DUSK,quick:true,half:true},'late-ar':{lang:'ar',now:LATE,quick:true,done:true},'nightshift':{lang:'ar',now:NIGHT,quick:true,night:true,half:true},
  'inner-ar':{lang:'ar',inner:true},'inner-dark':{lang:'ar',theme:'dark',inner:true},
  'ramadan-ar':{lang:'ar',now:'2027-02-12T15:20:00+04:00',quick:true,ramadan:true},'nocity':{lang:'ar',quick:true,nocity:true}
});
const SCREENS=['habit','habit-stats','pro-challenges','flex-week','mood','water','pomodoro','breathing','todos','routine','journal','gratitude','reflection','goals','weekly','reading','library','tips-library','daily-tip','affirmations','challenge','wheel','life-areas','matrix','programs','habit-builder','onboarding','stats','achievements'];
const SHEETS=[['quickadd',()=>skyAdd()],['mode',()=>document.querySelector('[data-sky=mode]').click()],['rhythm',()=>skyRhythm()],['mood',()=>skyMood()],['habit',()=>skyHabit('reading')],['day',()=>skyDay(dateKeyOffset(1))],['trial',()=>document.querySelector('[data-lab=new]')?.click()||(goTab('insights'),document.querySelector('[data-lab=new]').click())],
  ['hub',()=>hzOpen('hub')],['garden',()=>hzOpen('garden')],['dates',()=>afaqDates()],['rescue',()=>afaqP4Rescue()],['schedule',()=>afaqP3Schedule('reading')],['prayer',()=>afaqP4PrayerSetup()],['buildday',()=>afaqP4BuildDay()],['shifts',()=>afaqP4ShiftSetup()],
  ['paywall',()=>afaqOpenPaywall('settings')],['paywall-habits',()=>afaqOpenPaywall('habits')],['paywall-shift',()=>afaqOpenPaywall('shifts')],['paywall-launch',()=>afaqOpenPaywall('launch')],['ramadan',()=>AfaqMonth.dashboard()],['compare',()=>hzOpen('compare')],['widgets',()=>goTab('settings'),()=>document.querySelector('[data-x=tool][data-id=widget]').click()]];
/* full-screen moments: each step is pressed like a person would */
const MOMENTS=[['open',()=>skyOpenDay(),['[data-next]','[data-next]','[data-next]']],['close',()=>skyCloseDay(),['[data-next]','[data-next]','[data-next]']],['harvest',()=>skyHarvest(),['.next','.next','.next','.next','.next']],['two',()=>document.querySelector('[data-two]')?.click(),[]]];
const audit=lang=>{
  const out=[],vis=e=>{const r=e.getBoundingClientRect(),s=getComputedStyle(e);return r.width>1&&r.height>1&&s.visibility!=='hidden'&&+s.opacity>.05&&!e.closest('[aria-hidden=true],[inert]');};
  const top=document.querySelector('.sk-stage')||[...document.querySelectorAll('.v2-sheet.show')].pop()||document.getElementById('start26')||document.body;
  const lum=c=>{const v=c.slice(0,3).map(x=>x/255).map(n=>n<=.04045?n/12.92:((n+.055)/1.055)**2.4);return v[0]*.2126+v[1]*.7152+v[2]*.0722;};
  const rgb=s=>{const m=s.match(/[\d.]+/g);return m?m.map(Number):[0,0,0,0];};
  const bgOf=e=>{let c=[];for(let n=e;n;n=n.parentElement){const s=getComputedStyle(n);if(s.backgroundImage!=='none')return null;const b=rgb(s.backgroundColor);const a=b.length>3?b[3]:1;if(a>.02)c.push([b,a]);if(a>.98)break;}if(!c.length)return null;let r=c.pop()[0].slice(0,3);while(c.length){const [b,a]=c.pop();r=r.map((v,i)=>v*(1-a)+b[i]*a);}return r;};
  const name=e=>(e.id?'#'+e.id:e.tagName.toLowerCase()+(e.className&&e.className.baseVal===undefined?'.'+String(e.className).trim().split(/\s+/).slice(0,2).join('.'):''));
  if(document.documentElement.scrollWidth>innerWidth+1)out.push('PAGE-WIDE '+document.documentElement.scrollWidth);
  const seen=new Set();
  top.querySelectorAll('*').forEach(e=>{
    if(!vis(e))return;const s=getComputedStyle(e);
    const own=[...e.childNodes].filter(n=>n.nodeType===3&&n.textContent.trim()).map(n=>n.textContent.trim()).join(' ');
    if(e.matches('button,[role=button],[onclick],input,select')){
      const r=e.getBoundingClientRect();
      if(!(e.getAttribute('aria-label')||e.textContent.trim()||e.labels?.length||e.placeholder||e.title))out.push('UNNAMED '+name(e));
      if(r.height<32||r.width<32){const k='SMALL-TARGET '+name(e)+' '+Math.round(r.width)+'x'+Math.round(r.height);if(!seen.has(k)){seen.add(k);out.push(k);}}
    }
    if(!own)return;
    const fs=parseFloat(s.fontSize);if(fs<11){const k='TINY '+fs+' '+name(e)+' «'+own.slice(0,30)+'»';if(!seen.has(k)){seen.add(k);out.push(k);}}
    if((s.overflowX==='hidden'||s.overflowX==='clip')&&e.scrollWidth>e.clientWidth+2&&s.textOverflow!=='ellipsis')out.push('CUT '+name(e)+' «'+own.slice(0,40)+'»');
    const bg=bgOf(e);if(bg){const f=rgb(s.color),a=f.length>3?f[3]:1,c=f.slice(0,3).map((v,i)=>v*a+bg[i]*(1-a)),x=lum(c),y=lum(bg),ratio=(Math.max(x,y)+.05)/(Math.min(x,y)+.05);
      const need=fs>=18.5||(fs>=14&&+s.fontWeight>=700)?3:4.5;if(ratio<need){const k='CONTRAST '+ratio.toFixed(1)+' '+name(e)+' «'+own.slice(0,30)+'»';if(!seen.has(k)){seen.add(k);out.push(k);}}}
    if(lang==='ar'&&/[A-Za-z]{3,}/.test(own)&&!/Google|Afaq|AFAQ|Drive|Play/.test(own))out.push('LATIN «'+own.slice(0,60)+'»');
    if(lang==='en'&&/[\u0600-\u06FF]{3,}/.test(own))out.push('ARABIC «'+own.slice(0,60)+'»');
  });
  return [...new Set(out)];
};
(async()=>{
  const b=await chromium.launch({channel:'chrome',args:['--allow-file-access-from-files']});let fail=0;
  fs.mkdirSync('captures',{recursive:true});
  try{for(const set of want){
    const o=SETS[set];if(!o)throw Error('unknown set '+set);
    const ctx=await b.newContext({viewport:{width:o.w||360,height:o.h||740},deviceScaleFactor:o.dpr||1.5,hasTouch:true,...(o.zoom?{isMobile:true}:{}),timezoneId:'Asia/Dubai',locale:o.lang==='ar'?'ar-AE':'en-AE',reducedMotion:'reduce'});
    const p=await ctx.newPage(),errs=[];p.on('pageerror',e=>errs.push(e.message));
    await p.clock.setFixedTime(new Date(o.now||NOW));
    await p.route('https://**/*',r=>r.abort());
    const data=o.fresh?{lang:o.lang}:seed(o.lang);if(o.theme)data.theme=o.theme;
    if(o.half)Object.values(data.habit_prog).slice(0,2).forEach(h=>h.days[(o.now||NOW).slice(0,10)]=true);
    if(o.done)Object.values(data.habit_prog).forEach(h=>h.days[(o.now||NOW).slice(0,10)]=true);
    if(o.night)Object.assign(data,{start_profile:{chosen:[0],wake:'16:00',sleep:'08:30',mode:'work',start:'19:00',end:'07:00'},flex_days:{'2027-01-05':'work'}});
    if(o.nocity)delete data.prayer;
    if(o.ramadan)Object.assign(data,{ramadan_v1:{enabled:true,start:'2027-02-08',length:30,pages:604,quiet:true,alerts:true}});
    if(o.pro)Object.assign(data,{habits_sel:['water','reading','walk','quran','write','tidy','exercise'],shift:undefined});
    await p.addInitScript(([d,pro])=>{
      if(!sessionStorage.seeded){sessionStorage.seeded=1;for(const [k,v] of Object.entries(d))if(v!==undefined)localStorage.setItem('afaq3_'+k,JSON.stringify(v));}
      window.AfaqAndroid={getProState:()=>JSON.stringify({active:pro,plan:'yearly',autoRenewing:true}),
        getProPrices:()=>JSON.stringify({ready:true,yearly:{price:'AED 59.99',micros:59990000,currency:'AED',trialPeriod:'P1W'},monthly:{price:'AED 9.99',micros:9990000,currency:'AED',trialPeriod:'P1W'}}),
        reminderStatus:()=>JSON.stringify({notifications:true,exact:false,battery:false}),supportsSteps:()=>true,cloudBackupStatus:()=>JSON.stringify({linked:false}),pinHabitsWidget:()=>true,setBarColors(){},
        vaultEnabled:()=>false,appVersion:()=>'2.7.0',buyPro(){},restorePro(){},manageProSubscription(){},testReminder(){},reminderSettings(){},requestNotificationPermission(){},setSystemTheme(){},exportBackup(){},importBackup(){}};
    },[data,!!o.pro]);
    await p.goto('file://'+WEB+'/index.html');await p.waitForTimeout(1500);
    if(o.zoom)await p.addStyleTag({content:'html{-webkit-text-size-adjust:'+o.zoom+'%!important;text-size-adjust:'+o.zoom+'%!important} body *{text-size-adjust:'+o.zoom+'%}'});
    const shot=async(name,full)=>{
      await p.waitForTimeout(260);const id=TAG+set+'__'+name;
      const buf=await p.screenshot({type:'jpeg',quality:LOG?58:80,fullPage:!!full,path:'captures/'+id+'.jpg'});
      if(LOG)console.log('SHOT '+id+' '+buf.toString('base64'));
      const a=await p.evaluate(audit,o.lang);for(const x of a){console.log('AUDIT '+id+' '+x);if(/^PAGE-WIDE/.test(x))fail++;}
    };
    const closeAll=async()=>{await p.evaluate(()=>{for(let i=0;i<5&&document.querySelector('.v2-sheet');i++)if(!afaqCloseTopSheet())break;});await p.waitForTimeout(460);};
    await shot('00-launch');
    const moments=async()=>{for(const [n,f,seq] of MOMENTS){try{await p.evaluate(f);await p.waitForTimeout(420);if(!await p.locator('.sk-stage').count())continue;await shot('40-'+n+'-0');let i=0;
      for(const q of seq){const b=p.locator('.sk-stage '+q).first();if(!await b.count()||!await b.isEnabled())break;await b.click({timeout:1500});await p.waitForTimeout(200);await shot('40-'+n+'-'+(++i));}
      await p.evaluate(()=>document.querySelector('.sk-stage')?.close());await p.waitForTimeout(80);}catch(e){console.log('SHEET-FAIL '+set+' '+n+' '+e.message.split('\n')[0]);fail++;await p.evaluate(()=>document.querySelector('.sk-stage')?.close());}}};
    if(o.fresh){
      const click=async s=>{try{await p.click(s,{timeout:2500});return true;}catch{console.log('NOCLICK '+set+' '+s);return false;}};
      if(await p.locator('#start26').count()){
        for(let s=1;s<=6&&await p.locator('#start26').count();s++){
          if(await p.locator('[data-start=area0]').count()){await click('[data-start=area0]');await click('[data-start=area4]');}
          if(await p.locator('[data-start=city-dubai]').count())await click('[data-start=city-dubai]');
          await shot('0'+s+'-welcome');await click('[data-start=next]');
        }
      }
      await shot('06-home');await shot('06-home-full',true);
      for(const t of ['insights','tools','settings']){await p.evaluate(x=>goTab(x),t);await shot('07-'+t,true);}
      await p.evaluate(()=>goTab('home'));
      for(const s of ['habit','habit-stats','mood','water','todos','goals','journal','stats','achievements','reading','weekly']){await p.evaluate(x=>go(x),s);await shot('08-'+s,true);await p.evaluate(()=>goTab('home'));}
      await p.evaluate(()=>afaqP4Report());await shot('09-report');await closeAll();
    }else if(o.inner){
      for(const s of SCREENS){await p.evaluate(x=>{goTab('home');go(x);},s);await shot('20-'+s,true);}
      await p.evaluate(()=>goTab('home'));await p.waitForTimeout(150);
      for(const [n,...fns] of SHEETS.slice(7)){try{for(const f of fns){await p.evaluate(f);await p.waitForTimeout(480);}await shot('30-'+n);}catch(e){console.log('SHEET-FAIL '+set+' '+n+' '+e.message.split('\n')[0]);fail++;}await closeAll();await p.evaluate(()=>goTab('home'));}
    }else if(o.quick){
      await shot('10-home');await shot('10-home-full',true);await p.evaluate(()=>goTab('insights'));await shot('11-insights',true);await p.evaluate(()=>goTab('home'));
      if(/^quick/.test(set)){
        for(const t of ['tools','settings']){await p.evaluate(x=>goTab(x),t);await shot('11-'+t);await shot('11-'+t+'-full',true);}
        await p.evaluate(()=>goTab('tools'));await p.fill('#skFind',o.lang==='ar'?'نوم':'sleep');await p.waitForTimeout(260);await shot('12-search');await p.fill('#skFind','');await p.waitForTimeout(260);
        await p.locator('.bk-btn').first().click();await p.waitForTimeout(460);await shot('12-book');await closeAll();await p.evaluate(()=>goTab('home'));
        for(const [n,f] of SHEETS.filter((x,i)=>i<7||/paywall/.test(x[0]))){try{await p.evaluate(f);await p.waitForTimeout(480);await shot('30-'+n);}catch(e){console.log('SHEET-FAIL '+set+' '+n+' '+e.message.split('\n')[0]);fail++;}await closeAll();await p.evaluate(()=>goTab('home'));}
      }
      await moments();
    }else{
      await closeAll();await shot('10-home');await shot('10-home-full',true);
      for(const t of ['insights','tools','settings']){await p.evaluate(x=>goTab(x),t);await shot('11-'+t,true);}
      await p.evaluate(()=>goTab('home'));
      if(!o.main||o.pro)for(const s of (o.pro?['habit','habit-stats','pro-challenges']:SCREENS)){await p.evaluate(x=>{goTab('home');go(x);},s);await shot('20-'+s,true);}
      else for(const s of ['habit','habit-stats','flex-week','pomodoro']){await p.evaluate(x=>{goTab('home');go(x);},s);await shot('20-'+s,true);}
      await p.evaluate(()=>goTab('home'));await p.waitForTimeout(200);
      for(const [n,...fns] of SHEETS){if(o.pro&&/paywall/.test(n))continue;
        try{for(const f of fns){await p.evaluate(f);await p.waitForTimeout(480);}await shot('30-'+n);}catch(e){console.log('SHEET-FAIL '+set+' '+n+' '+e.message.split('\n')[0]);fail++;}
        await closeAll();
      }
    }
    console.log('ERRORS '+set+' '+JSON.stringify(errs.slice(0,8)));fail+=errs.length;
    await ctx.close();
  }}finally{await b.close();}
  process.exitCode=fail?1:0;
})().catch(e=>{console.error(e);process.exitCode=1;});
