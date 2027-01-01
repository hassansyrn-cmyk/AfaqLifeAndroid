// The real app on a phone: 2.6.0 with two months of data, then this version installed over it.
// Usage: node tests/device.cjs old.apk new.apk upgrade|screens|outside|speed   (an emulator must be connected; the app on it is erased)
const {execFileSync}=require('node:child_process'),fs=require('node:fs');
const [OLD,NEW,PART='upgrade']=process.argv.slice(2),PKG='com.hassansyrn.afaqlife',ACT=PKG+'/com.afaq.life.MainActivity';
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const adb=(...a)=>execFileSync('adb',a,{encoding:'utf8',maxBuffer:1<<28,stdio:['ignore','pipe','pipe']});
const quiet=(...a)=>{try{return adb(...a);}catch(e){return String(e.stdout||'')+String(e.stderr||'');}};
let failed=0;const check=(name,ok,more='')=>{console.log((ok?'PASS ':'FAIL ')+name+(more!==''?' :: '+more:''));if(!ok)failed++;};
fs.mkdirSync('device',{recursive:true});execFileSync('javac',['-d','device','tests/Shot.java']);
function shot(name){
  fs.writeFileSync('device/s.png',execFileSync('adb',['exec-out','screencap','-p'],{maxBuffer:1<<28}));
  execFileSync('java',['-cp','device','Shot','device/s.png','device/'+name+'.jpg']);
  console.log('SHOT '+name+' '+fs.readFileSync('device/'+name+'.jpg').toString('base64'));
}
async function page(){
  for(let i=0;i<60;i++){
    try{
      const pid=adb('shell','pidof',PKG).trim().split(' ')[0];if(!pid)throw 0;
      adb('forward','tcp:9333','localabstract:webview_devtools_remote_'+pid);
      const list=await (await fetch('http://127.0.0.1:9333/json')).json(),p=list.find(x=>/index\.html/.test(x.url));if(!p)throw 0;
      const ws=new WebSocket(p.webSocketDebuggerUrl);await new Promise((r,j)=>{ws.onopen=r;ws.onerror=j;setTimeout(()=>j(Error('no answer')),5000);});
      let n=0;const wait=new Map(),errors=[];
      ws.onmessage=m=>{const d=JSON.parse(m.data);if(d.id){wait.get(d.id)?.(d);wait.delete(d.id);}else if(d.method==='Runtime.exceptionThrown')errors.push(d.params.exceptionDetails.exception?.description||d.params.exceptionDetails.text);};
      const call=(method,params={})=>new Promise((r,j)=>{const id=++n,t=setTimeout(()=>j(Error('the page did not answer '+method)),30000);wait.set(id,d=>{clearTimeout(t);r(d);});ws.send(JSON.stringify({id,method,params}));});
      await call('Runtime.enable');
      const run=async(f,...args)=>{const src='('+f+')('+args.map(a=>JSON.stringify(a)).join(',')+')';const d=await call('Runtime.evaluate',{expression:src,awaitPromise:true,returnByValue:true});if(d.result?.exceptionDetails)throw Error(d.result.exceptionDetails.exception?.description||'page error');return d.result?.result?.value;};
      return {run,call,errors,close:()=>ws.close()};
    }catch(e){await sleep(1000);}
  }
  throw Error('the page did not open');
}
const start=()=>adb('shell','am','start','-S','-W','-n',ACT);
const until=async(p,f,ms=30000)=>{const t=Date.now();while(Date.now()-t<ms){if(await p.run(f).catch(()=>0))return true;await sleep(300);}return false;};
const tapText=async(...words)=>{
  for(let i=0;i<8;i++){
    quiet('shell','uiautomator','dump','/sdcard/u.xml');const x=quiet('shell','cat','/sdcard/u.xml');
    for(const w of words){const m=x.match(new RegExp('text="'+w+'"[^>]*?bounds="\\[(\\d+),(\\d+)\\]\\[(\\d+),(\\d+)\\]"','i'));
      if(m){quiet('shell','input','tap',String((+m[1]+ +m[3])>>1),String((+m[2]+ +m[4])>>1));return w;}}
    await sleep(1000);
  }
  return '';
};
/* the slow emulator's own home screen sometimes stops answering, and its dialog then covers the app and takes the presses.
   That dialog is put away. If the app that stopped is ours, the run fails. */
const clearDialogs=async()=>{
  for(let i=0;i<4;i++){
    const w=(quiet('shell','dumpsys','window','windows').match(/(?:Application Not Responding|Application Error): \S+/)||[])[0];if(!w)return;
    if(w.includes(PKG))check('the app answers',false,w);
    console.log('DIALOG '+w);if(!await tapText('Wait','Close app'))return;await sleep(1200);
  }
};
const back=async()=>{await clearDialogs();quiet('shell','input','keyevent','4');};
/* two months of an ordinary user, in the exact shapes 2.6.0 saves */
const seed=()=>{
  const d0=new Date(),key=n=>{const d=new Date(d0);d.setDate(d.getDate()-n);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');};
  const days=f=>{const o={};for(let i=1;i<=58;i++)if(f(i))o[key(i)]=true;return {days:o};},log={},moods={},focus={},M=['happy','calm','busy','tired','calm','grateful','anxious'];
  for(let i=1;i<=58;i++){if(i%6)log[key(i)]=1+i%6;if(i%3)moods[key(i)]=M[i%7];if(i%2)focus[key(i)]=25*(1+i%3);}
  const data={lang:'ar',start26:true,start_profile:{chosen:[0,1],wake:'06:30',mode:'work',start:'08:00',end:'16:00'},
    habits_sel:['water','reading','walk','quran'],habit_prog:{water:days(i=>i!==13&&i!==31),reading:days(i=>i<9||i%3),walk:days(i=>i%2),quran:days(i=>i<22||i%4)},
    habit_sched:{water:{freq:'daily',tod:'any',remind:'09:00'},reading:{freq:'daily',tod:'evening',remind:'21:00'},walk:{freq:'daily',tod:'morning',remind:'07:00'},quran:{freq:'daily',tod:'any',remind:''}},
    xp:340,daily_visits_v2:Object.fromEntries(Array.from({length:58},(_,i)=>i+1).filter(i=>i!==20&&i!==41).map(i=>[key(i),true])),streak:{last:key(1),count:19,longest:20},checkin:key(1),activity_log:log,mood_history:moods,focus_log:focus,stat_focus_min:Object.values(focus).reduce((x,y)=>x+y,0),water:{date:key(0),cups:3},hz_first:key(58),hz_last:key(1),hz_offer:'2099-01-01',
    todos_v14:[{id:1,text:'تجديد رخصة القيادة',done:false},{id:2,text:'الاتصال بالوالدة',done:true}],
    goals:[{title:'قراءة 12 كتابًا هذا العام',date:'2027-12',milestones:[{text:'كتاب يناير',done:true},{text:'كتاب فبراير',done:false}]}],
    journal:[{date:key(2),text:'كان يومًا هادئًا ومثمرًا.'}],gratitude:[{date:key(1),text:'قهوة الصباح مع العائلة'}],
    books:[{title:'العادات الذرية',author:'جيمس كلير',status:'reading',rating:4}],prayer:{city:'dubai',lat:25.2048,lng:55.2708,method:'uae',asr:1}};
  for(const k in data)localStorage.setItem('afaq3_'+k,JSON.stringify(data[k]));
  return Object.keys(data).length;
};
const snapshot=()=>{const E=AFAQ_P3,all={};for(const k of Object.keys(localStorage).sort())all[k]=localStorage.getItem(k);
  return {all,ids:E.selected(),streak:E.selected().map(E.streak),best:E.selected().map(E.bestStreak),strength:E.selected().map(E.strength),today:E.selected().map(id=>!!E.doneOn(id,dateKeyOffset(0))),visits:getData('afaq3_streak',{}),level:levelInfo(getData('afaq3_xp',0)).level,pro:typeof afaqIsPro==='function'&&afaqIsPro()};};
const freshStart=async apk=>{
  adb('wait-for-device');quiet('root');await sleep(3000);adb('wait-for-device');quiet('shell','setprop','persist.sys.timezone','Asia/Dubai');quiet('shell','input','keyevent','82');
  /* no network: the app is offline by nature, and Google's test ads and questions stay out of the pictures */
  quiet('shell','settings','put','global','hide_error_dialogs','1');quiet('shell','cmd','connectivity','airplane-mode','enable');quiet('shell','svc','wifi','disable');quiet('shell','svc','data','disable');await sleep(1500);
  quiet('uninstall',PKG);console.log(adb('install',apk).trim());start();const p=await page();await sleep(4000);return p;
};
/* an ordinary person's data, then a fresh page that reads it */
const withData=async p=>{
  await p.run(seed);await p.run(()=>{location.reload();return 1;});await sleep(1500);p.close();p=await page();
  check('saved habits are read',await until(p,()=>!!window.AFAQ_P3&&AFAQ_P3.selected().length===4));await sleep(3000);return p;
};
const parts={};

parts.upgrade=async()=>{
  let p=await freshStart(OLD);check('old version is 2.6.0',/versionName=2\.6\.0/.test(adb('shell','dumpsys','package',PKG)));
  p=await withData(p);
  /* the old version writes by itself: a habit done today and a notification plan */
  await p.run(()=>{AFAQ_P3.setDone('water',dateKeyOffset(0),true);AFAQ_P3.refreshAll();return 1;});await sleep(1500);
  const before=await p.run(snapshot);p.close();shot('old-home');
  console.log('OLD '+JSON.stringify({ids:before.ids,streak:before.streak,best:before.best,today:before.today,visits:before.visits,level:before.level,keys:Object.keys(before.all).length}));
  quiet('shell','am','force-stop',PKG);const prefs=quiet('shell','run-as',PKG,'ls','shared_prefs');
  adb('logcat','-c');console.log(adb('install','-r',NEW).trim());
  check('installed over the old one',/versionCode=25 /.test(adb('shell','dumpsys','package',PKG)),(adb('shell','dumpsys','package',PKG).match(/versionName=\S+/)||[''])[0]);
  start();await sleep(700);shot('new-first-frame');p=await page();
  check('today screen opens, no first meeting',await until(p,()=>!!document.querySelector('#skHero svg')&&!document.querySelector('#start26')));await sleep(3000);shot('new-home');
  const after=await p.run(snapshot);
  console.log('NEW '+JSON.stringify({ids:after.ids,streak:after.streak,best:after.best,today:after.today,visits:after.visits,level:after.level,keys:Object.keys(after.all).length}));
  const lost=Object.keys(before.all).filter(k=>!(k in after.all)),changed=Object.keys(before.all).filter(k=>k in after.all&&after.all[k]!==before.all[k]);
  check('no saved key is lost',!lost.length,lost.join(','));
  console.log('CHANGED '+changed.map(k=>k+' '+before.all[k].slice(0,80)+' -> '+after.all[k].slice(0,80)).join(' | '));
  for(const k of ['habits_sel','habit_prog','habit_sched','xp','activity_log','mood_history','focus_log','goals','journal','gratitude','books','prayer','todos_v14','daily_visits_v2'])check('same '+k,after.all['afaq3_'+k]===before.all['afaq3_'+k]);
  check('same habits',String(after.ids)===String(before.ids));check('same streaks',String(after.streak)===String(before.streak),after.streak.join());check('same best streaks',String(after.best)===String(before.best),after.best.join());
  check('same daily streak and level',JSON.stringify([after.visits,after.level])===JSON.stringify([before.visits,before.level]),JSON.stringify([after.visits,after.level]));
  check('same strength',String(after.strength)===String(before.strength),after.strength.join());check('today’s tick is kept',String(after.today)===String(before.today));
  check('native settings kept',prefs.trim().split(/\s+/).every(f=>quiet('shell','run-as',PKG,'ls','shared_prefs').includes(f)));
  const reminders=quiet('shell','dumpsys','alarm').split('\n').filter(l=>l.includes(PKG)).length;check('reminders are set again after the update',reminders>0,reminders);
  check('no script errors',!p.errors.length,p.errors.join(' '));p.close();
};

parts.screens=async()=>{
  let p=await freshStart(NEW);shot('fresh');check('first meeting shows on a new phone',await until(p,()=>!!document.querySelector('#start26')));p=await withData(p);shot('home');
  for(const [n,f] of [['path',()=>{goTab('insights');return 1;}],['explore',()=>{goTab('tools');return 1;}],['me',()=>{goTab('settings');return 1;}]]){await p.run(f);await sleep(1100);await clearDialogs();shot(n);}
  await p.run(()=>{goTab('tools');go('habit');return 1;});await sleep(900);await back();await sleep(900);check('back leaves an inner screen',await p.run(()=>navStack[navStack.length-1]==='tools'));
  await p.run(()=>{goTab('home');window.skyOpenDay();return 1;});await sleep(1300);shot('open-day');await back();await sleep(800);check('back closes the opening',await p.run(()=>!document.querySelector('.sk-stage')));
  await p.run(()=>{window.skyHarvest();return 1;});await sleep(1600);shot('harvest');await back();await sleep(800);
  await p.run(()=>{afaqOpenPaywall('settings');return 1;});await sleep(1300);shot('paywall');await back();await sleep(900);check('back closes the plans',await p.run(()=>!document.querySelector('.pw-sheet')));
  await p.run(()=>{applyTheme('dark');return 1;});await sleep(900);shot('dark');await p.run(()=>{applyTheme('light');return 1;});
  /* typing: the keyboard must not cover the field */
  await p.run(()=>{goTab('tools');document.getElementById('skFind').focus();return 1;});quiet('shell','input','tap','500','420');await sleep(2200);shot('typing');await back();await sleep(600);
  console.log('ERRORS-IN-PAGE '+JSON.stringify(p.errors));check('no script errors',!p.errors.length);p.close();
  /* speed without network */
  quiet('shell','svc','wifi','disable');quiet('shell','svc','data','disable');
  const times=[];for(let i=0;i<4;i++){const o=start();times.push(+(o.match(/TotalTime: (\d+)/)||[])[1]);await sleep(3000);}
  console.log('START-MS '+times.join(' '));p=await page();check('opens without network',await until(p,()=>!!document.querySelector('#skHero svg')));
  console.log('PAGE '+JSON.stringify(await p.run(()=>{const n=performance.timing;return {dom:n.domContentLoadedEventEnd-n.navigationStart,load:n.loadEventEnd-n.navigationStart,nodes:document.querySelectorAll('*').length,ua:navigator.userAgent.match(/Chrome\/\d+/)?.[0]};})));
  const smooth=await p.run(async()=>{const el=document.scrollingElement,t=[];let last=performance.now();await new Promise(r=>{let i=0;const f=n=>{t.push(n-last);last=n;el.scrollTop+=i<60?14:-14;if(++i<120)requestAnimationFrame(f);else r();};requestAnimationFrame(f);});t.sort((a,b)=>a-b);return {median:Math.round(t[60]),p90:Math.round(t[108])};});console.log('SCROLL-MS '+JSON.stringify(smooth));
  console.log('MEMORY '+(quiet('shell','dumpsys','meminfo',PKG).match(/TOTAL PSS:\s+\d+/)||[''])[0]);p.close();
};

parts.outside=async()=>{
  let p=await freshStart(NEW);p=await withData(p);await p.run(()=>{AFAQ_P3.setDone('water',dateKeyOffset(0),true);AFAQ_P3.setDone('quran',dateKeyOffset(0),true);AFAQ_P3.refreshAll();return 1;});
  const pin=await p.run(()=>AfaqAndroid.pinHabitsWidget());await sleep(2500);shot('pin');
  const hit=pin?await tapText('Add to home screen','Add automatically','Add'):'';await sleep(2500);quiet('shell','input','keyevent','3');await sleep(3000);shot('widget');check('widget is on the home screen',new RegExp('HabitsWidgetProvider').test(quiet('shell','dumpsys','appwidget').split('Hosts:')[0].split('Widgets:')[1]||''),hit);
  quiet('shell','cmd','uimode','night','yes');await sleep(3500);shot('widget-night');quiet('shell','cmd','uimode','night','no');p.close();
  start();p=await page();await until(p,()=>!!document.querySelector('#skHero svg'));await sleep(1500);
  await p.run(()=>{const c=document.createElement('canvas');c.width=c.height=400;const g=c.getContext('2d');g.fillStyle='#0F4A4C';g.fillRect(0,0,400,400);AfaqAndroid.shareImage(c.toDataURL('image/png').split(',')[1],'آفاق');return 1;});await sleep(3500);shot('share');
  check('share sheet opens',/ChooserActivity|ResolverActivity|intentresolver/i.test(quiet('shell','dumpsys','activity','activities')));quiet('shell','input','keyevent','4');await sleep(800);
  /* a reminder, as the phone shows it */
  quiet('shell','pm','grant',PKG,'android.permission.POST_NOTIFICATIONS');await p.run(()=>{AfaqAndroid.testReminder(true);return 1;});await sleep(2500);quiet('shell','cmd','statusbar','expand-notifications');await sleep(1800);shot('notification');check('notification arrives',quiet('shell','dumpsys','notification','--noredact').includes('pkg='+PKG));quiet('shell','cmd','statusbar','collapse');p.close();
};

/* the same presses on 2.6.0 and on this version, on the same slow machine */
parts.speed=async()=>{
  const sum={};
  for(const [name,apk] of [['2.6.0',OLD],['this',NEW]]){
    let p=await freshStart(apk);p=await withData(p);await sleep(1500);
    const tabs=await p.run(async()=>{const out={};const two=()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
      for(const round of ['first','again'])for(const tab of ['tools','settings','insights','home']){if(round==='first')window.invalidateAfaqTabs?.();await two();const t=performance.now();goTab(tab);const js=performance.now()-t;await two();out[tab+' '+round]=Math.round(js)+'/'+Math.round(performance.now()-t);await new Promise(r=>setTimeout(r,250));}return out;});
    const tap=await p.run(async()=>{const two=()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));const o=[];for(let i=0;i<4;i++){const t=performance.now();afaqP3Tap('walk');const js=performance.now()-t;await two();o.push(Math.round(js)+'/'+Math.round(performance.now()-t));await new Promise(r=>setTimeout(r,500));}return o;});
    if(name==='this'){await p.call('Profiler.enable');await p.call('Profiler.start');await p.run(async()=>{for(const t of ['tools','settings','insights','home','tools','settings','insights','home']){window.invalidateAfaqTabs?.();goTab(t);await new Promise(r=>setTimeout(r,120));}return 1;});
      const {profile}=(await p.call('Profiler.stop')).result,by={},dt=profile.timeDeltas,node=new Map(profile.nodes.map(n=>[n.id,n]));profile.samples.forEach((id,i)=>{const f=node.get(id).callFrame,k=(f.functionName||'(anon)')+' '+f.url.split('/').pop()+':'+(f.lineNumber+1);by[k]=(by[k]||0)+dt[i]/1000;});
      console.log('PROFILE '+Object.entries(by).sort((a,b)=>b[1]-a[1]).slice(0,22).map(([k,v])=>k+'='+Math.round(v)).join(' | '));}
    console.log('SPEED '+name+' '+JSON.stringify({tabs,tap}));p.close();const starts=[];for(let i=0;i<3;i++){const o=start();p=await page();await until(p,()=>document.readyState==='complete');await sleep(600);
      starts.push((o.match(/TotalTime: (\d+)/)||[])[1]+' '+await p.run(()=>{const n=performance.timing,f=performance.getEntriesByName('first-contentful-paint')[0];return 'paint '+Math.round(f?.startTime||0)+' dom '+(n.domContentLoadedEventEnd-n.navigationStart)+' load '+(n.loadEventEnd-n.navigationStart);}));p.close();}
    sum[name]=starts;console.log('SPEED start '+name+' '+JSON.stringify(starts));
  }
};

/* the same screens again and again: does one of them stop the phone? */
const loop=async(list,look=true,apk=NEW)=>{
  let p=await freshStart(apk);p=await withData(p);const mem=()=>(quiet('shell','dumpsys','meminfo',PKG).match(/Graphics:\s+\d+|TOTAL PSS:\s+\d+/g)||[]).join(' ');
  console.log('LOOP start '+mem());
  for(let i=1;i<=15;i++)for(const [n,f] of list){
    const up=await p.run(f);if(!up)console.log('NOT-OPEN '+n);await sleep(1300);if(look)execFileSync('adb',['exec-out','screencap','-p'],{maxBuffer:1<<28});await back();await sleep(900);
    adb('shell','true');console.log('LOOP '+i+' '+n+(i%5?'':' '+mem()));
  }
  check('no script errors',!p.errors.length);p.close();
};
const PLANS=[['plans',()=>{afaqOpenPaywall('settings');return 1;}]];
parts.plans=()=>loop(PLANS);parts.plansblind=()=>loop(PLANS,false);
/* the same tall windows in both versions, opened by the same press (2.6.0 has them too) */
const PRESS=['compare','hub','garden'].map(n=>[n,`()=>{const b=document.createElement('button');b.dataset.hz='${n}';document.body.append(b);b.click();b.remove();return document.querySelector('.v2-sheet')?1:0;}`]);
parts.tall=()=>loop(PRESS);parts.oldtall=()=>loop(PRESS,true,OLD);
/* the new stylesheet with a part of its rules left out */
const RULES=(()=>{const t=fs.readFileSync('app/src/main/assets/web/sky.css','utf8').replace(/\/\*[\s\S]*?\*\//g,''),out=[];let d=0,from=0;for(let i=0;i<t.length;i++){if(t[i]==='{')d++;else if(t[i]==='}'&&--d===0){out.push(t.slice(from,i+1).trim());from=i+1;}}return out;})();
const cut=(x,y)=>async()=>{
  const n=RULES.length,css=RULES.filter((r,i)=>i<Math.floor(n*x)||i>=Math.floor(n*y)).join('\n');console.log('RULES '+n+' without '+Math.floor(n*x)+'..'+Math.floor(n*y));
  let p=await freshStart(NEW);p=await withData(p);
  console.log('SWAP '+await p.run(c=>{const l=[...document.querySelectorAll('link[rel=stylesheet]')].find(e=>/sky\.css/.test(e.href));const s=document.createElement('style');s.textContent=c;l.after(s);l.disabled=true;return l.disabled&&s.sheet.cssRules.length;},css));await sleep(1200);
  for(let i=1;i<=10;i++)for(const [w,f] of PRESS){await p.run(f);await sleep(1300);execFileSync('adb',['exec-out','screencap','-p'],{maxBuffer:1<<28});await p.run(()=>{for(let i=0;i<5&&afaqCloseTopSheet();i++);return 1;});await sleep(800);adb('shell','true');console.log('LOOP '+i+' '+w);}
  p.close();
};
const m=/^cut(\d+)-(\d+)$/.exec(PART);if(m)parts[PART]=cut(m[1]/1000,m[2]/1000);
/* one rule, or one line of a rule, left out: [start of the rule, start of the line] */
const LINE={bd:['.v2-backdrop{'],sheet:['.v2-sheet{'],shbg:['.v2-sheet{','background:'],shborder:['.v2-sheet{','border:0'],shround:['.v2-sheet{','border-radius'],shpad:['.v2-sheet{','padding'],shmax:['.v2-sheet{','max-height'],shshadow:['.v2-sheet{','box-shadow'],
  btns:['.btn'],hzfont:['.hz{'],hzbutton:['.hz button{'],hzgold:['.hz .primary'],art:['.hz .art,.hz .scenic{'],artiso:['.hz .art,.hz .scenic{','isolation'],artround:['.hz .art,.hz .scenic{','border-radius'],arthide:['.hz .art,.hz .scenic{','overflow'],
  dune:['.hz .art:after'],duneclip:['.hz .art:after','clip-path'],duneop:['.hz .art:after','opacity'],panels:['.hz :is(.bed']};
if(LINE[PART]){const [r,line]=LINE[PART];let hit=0;for(let i=0;i<RULES.length;i++)if(RULES[i].startsWith(r)){const k=RULES[i].indexOf('{');
  if(!line){RULES[i]='';hit++;}else{const body=RULES[i].slice(k+1,-1).split(';'),rest=body.filter(x=>!x.startsWith(line));hit+=body.length-rest.length;RULES[i]=RULES[i].slice(0,k+1)+rest.join(';')+'}';}}
  console.log('LEFT OUT '+PART+' '+hit);if(!hit)throw Error('nothing left out');parts[PART]=cut(0,0);}
/* every sheet of the app, three times: closed with the back button, then by pulling it down */
parts.sheets=async()=>{
  const list=require('./sheets.cjs');let p=await freshStart(NEW);p=await withData(p);
  for(let round=1;round<=3;round++)for(const [n,...fns] of list){
    let open=false;try{for(const f of fns){await p.run(f);await sleep(900);}open=await p.run(()=>!!document.querySelector('.v2-sheet.show,.sk-stage'));}catch(e){console.log('SHEET '+n+' '+String(e.message).split('\n')[0]);}
    execFileSync('adb',['exec-out','screencap','-p'],{maxBuffer:1<<28});
    /* pulled down from just under its top edge, by touch */
    const at=round===2&&open?await p.run(()=>{const e=[...document.querySelectorAll('.v2-sheet.show')].pop();if(!e||e.classList.contains('pw-sheet'))return 0;e.scrollTop=0;const r=e.getBoundingClientRect();return [r.left+r.width/2,r.top+14];}):0;
    if(at){const touch=(type,y)=>p.call('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x:at[0],y}]});
      await clearDialogs();await touch('touchStart',at[1]);for(let i=1;i<=8;i++){await touch('touchMove',at[1]+i*20);await sleep(30);}await touch('touchEnd');await sleep(800);
      const gone=await p.run(()=>!document.querySelector('.v2-sheet'));if(!gone){console.log('SHEET pull '+n+' stayed');failed++;}}
    for(let i=0;i<3&&await p.run(()=>!!document.querySelector('.v2-sheet.show,.sk-stage'));i++){await back();await sleep(800);}
    const shut=await p.run(()=>!document.querySelector('.v2-sheet.show,.sk-stage'));console.log('SHEET '+round+' '+n+(open?' opened':' NOT-OPEN')+(shut?' closed':' NOT-CLOSED'));if(!shut)failed++;
    await p.run(()=>{for(let i=0;i<5&&afaqCloseTopSheet();i++);goTab('home');return 1;});await sleep(500);
  }
  check('no script errors',!p.errors.length,p.errors[0]||'');p.close();
};

let finished=false;process.on('exit',()=>{if(!finished){console.log('DEVICE ERROR stopped early');process.exitCode=1;}});
(async()=>{
  await parts[PART]();finished=true;
  check('the app never stopped answering',!quiet('logcat','-d','-b','events','-s','am_anr').includes(PKG));
  const crash=quiet('logcat','-d','-b','crash');check('no crash',!crash.includes('Process: '+PKG),crash.split('\n').filter(l=>/FATAL|Exception/.test(l)).slice(0,3).join(' '));
  console.log(failed?'DEVICE FAILED '+failed:'DEVICE OK '+PART);process.exit(failed?1:0);
})().catch(e=>{finished=true;console.log('DEVICE ERROR '+(e.stack||e));try{shot('error');}catch(_){ }process.exit(1);});
