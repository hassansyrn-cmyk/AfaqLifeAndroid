// The real app on a phone: 2.6.0 with two months of data, then this version installed over it.
// Usage: node tests/device.cjs old.apk new.apk   (an emulator or a phone must be connected)
const {execFileSync}=require('node:child_process'),fs=require('node:fs');
const [OLD,NEW]=process.argv.slice(2),PKG='com.hassansyrn.afaqlife',ACT=PKG+'/com.afaq.life.MainActivity';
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
      const ws=new WebSocket(p.webSocketDebuggerUrl);await new Promise((r,j)=>{ws.onopen=r;ws.onerror=j;});
      let n=0;const wait=new Map(),errors=[];
      ws.onmessage=m=>{const d=JSON.parse(m.data);if(d.id){wait.get(d.id)?.(d);wait.delete(d.id);}else if(d.method==='Runtime.exceptionThrown')errors.push(d.params.exceptionDetails.exception?.description||d.params.exceptionDetails.text);};
      const call=(method,params={})=>new Promise(r=>{const id=++n;wait.set(id,r);ws.send(JSON.stringify({id,method,params}));});
      await call('Runtime.enable');
      const run=async(f,...args)=>{const src='('+f+')('+args.map(a=>JSON.stringify(a)).join(',')+')';const d=await call('Runtime.evaluate',{expression:src,awaitPromise:true,returnByValue:true});if(d.result?.exceptionDetails)throw Error(d.result.exceptionDetails.exception?.description||'page error');return d.result?.result?.value;};
      return {run,errors,close:()=>ws.close()};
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
/* two months of an ordinary user, in the exact shapes 2.6.0 saves */
const seed=()=>{
  const d0=new Date(),key=n=>{const d=new Date(d0);d.setDate(d.getDate()-n);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');};
  const days=f=>{const o={};for(let i=1;i<=58;i++)if(f(i))o[key(i)]=true;return {days:o};},log={},moods={},focus={},M=['happy','calm','busy','tired','calm','grateful','anxious'];
  for(let i=1;i<=58;i++){if(i%6)log[key(i)]=1+i%6;if(i%3)moods[key(i)]=M[i%7];if(i%2)focus[key(i)]=25*(1+i%3);}
  const data={lang:'ar',start26:true,start_profile:{chosen:[0,1],wake:'06:30',mode:'work',start:'08:00',end:'16:00'},
    habits_sel:['water','reading','walk','quran'],habit_prog:{water:days(i=>i!==13&&i!==31),reading:days(i=>i<9||i%3),walk:days(i=>i%2),quran:days(i=>i<22||i%4)},
    habit_sched:{water:{freq:'daily',tod:'any',remind:'09:00'},reading:{freq:'daily',tod:'evening',remind:'21:00'},walk:{freq:'daily',tod:'morning',remind:'07:00'},quran:{freq:'daily',tod:'any',remind:''}},
    xp:340,streak:{last:key(1),count:12,longest:21},checkin:key(1),activity_log:log,mood_history:moods,focus_log:focus,water:{date:key(0),cups:3},hz_first:key(58),hz_last:key(1),hz_offer:'2099-01-01',
    todos_v14:[{id:1,text:'تجديد رخصة القيادة',done:false},{id:2,text:'الاتصال بالوالدة',done:true}],
    goals:[{title:'قراءة 12 كتابًا هذا العام',date:'2027-12',milestones:[{text:'كتاب يناير',done:true},{text:'كتاب فبراير',done:false}]}],
    journal:[{date:key(2),text:'كان يومًا هادئًا ومثمرًا.'}],gratitude:[{date:key(1),text:'قهوة الصباح مع العائلة'}],
    books:[{title:'العادات الذرية',author:'جيمس كلير',status:'reading',rating:4}],prayer:{city:'dubai',lat:25.2048,lng:55.2708,method:'uae',asr:1}};
  for(const k in data)localStorage.setItem('afaq3_'+k,JSON.stringify(data[k]));
  return Object.keys(data).length;
};
const snapshot=()=>{const E=AFAQ_P3,all={};for(const k of Object.keys(localStorage).sort())all[k]=localStorage.getItem(k);
  return {all,ids:E.selected(),streak:E.selected().map(E.streak),best:E.selected().map(E.bestStreak),strength:E.selected().map(E.strength),today:E.selected().map(id=>!!E.doneOn(id,dateKeyOffset(0))),pro:typeof afaqIsPro==='function'&&afaqIsPro()};};
(async()=>{
  adb('wait-for-device');quiet('root');await sleep(3000);adb('wait-for-device');quiet('shell','setprop','persist.sys.timezone','Asia/Dubai');quiet('shell','input','keyevent','82');
  quiet('uninstall',PKG);
  /* ---- 2.6.0 ---- */
  console.log(adb('install',OLD).trim());start();let p=await page();await sleep(4000);
  check('old version is 2.6.0',/versionName=2\.6\.0/.test(adb('shell','dumpsys','package',PKG)));
  await p.run(seed);await p.run(()=>{location.reload();return 1;});await sleep(1500);p.close();p=await page();await until(p,()=>!!window.AFAQ_P3&&AFAQ_P3.selected().length===4);await sleep(3000);
  /* the old version writes by itself: a habit done today and a notification plan */
  await p.run(()=>{AFAQ_P3.setDone('water',dateKeyOffset(0),true);AFAQ_P3.refreshAll();return 1;});await sleep(1500);
  const before=await p.run(snapshot);shot('old-home');p.close();
  console.log('OLD '+JSON.stringify({ids:before.ids,streak:before.streak,best:before.best,today:before.today,keys:Object.keys(before.all).length}));
  quiet('shell','am','force-stop',PKG);
  const prefs=quiet('shell','run-as',PKG,'ls','shared_prefs');
  /* ---- this version over it ---- */
  adb('logcat','-c');console.log(adb('install','-r',NEW).trim());
  check('installed over the old one',/versionCode=25 /.test(adb('shell','dumpsys','package',PKG)),(adb('shell','dumpsys','package',PKG).match(/versionName=\S+/)||[''])[0]);
  start();await sleep(900);shot('new-first-frame');p=await page();
  check('today screen opens, no first meeting',await until(p,()=>!!document.querySelector('#skHero .a-dot, #skHero svg')&&!document.querySelector('#start26.show, .st26')));await sleep(3500);shot('new-home');
  const after=await p.run(snapshot);
  console.log('NEW '+JSON.stringify({ids:after.ids,streak:after.streak,best:after.best,today:after.today,keys:Object.keys(after.all).length}));
  const lost=Object.keys(before.all).filter(k=>!(k in after.all)),changed=Object.keys(before.all).filter(k=>k in after.all&&after.all[k]!==before.all[k]);
  check('no saved key is lost',!lost.length,lost.join(','));
  console.log('CHANGED '+changed.map(k=>k+' '+before.all[k].slice(0,80)+' -> '+after.all[k].slice(0,80)).join(' | '));
  for(const k of ['habits_sel','habit_prog','habit_sched','xp','activity_log','mood_history','focus_log','goals','journal','gratitude','books','prayer','todos_v14'])check('same '+k,after.all['afaq3_'+k]===before.all['afaq3_'+k]);
  check('same habits',String(after.ids)===String(before.ids));check('same streaks',String(after.streak)===String(before.streak),after.streak.join());check('same best streaks',String(after.best)===String(before.best),after.best.join());check('same strength',String(after.strength)===String(before.strength),after.strength.join());check('today’s tick is kept',String(after.today)===String(before.today));
  check('native settings kept',prefs.trim().split(/\s+/).every(f=>quiet('shell','run-as',PKG,'ls','shared_prefs').includes(f)));
  const reminders=quiet('shell','dumpsys','alarm').split('\n').filter(l=>l.includes(PKG)).length;check('reminders are set again after the update',reminders>0,reminders);
  /* the main screens on a real screen */
  for(const [n,f] of [['path',()=>{goTab('insights');return 1;}],['explore',()=>{goTab('tools');return 1;}],['me',()=>{goTab('settings');return 1;}]]){await p.run(f);await sleep(1300);shot('new-'+n);}
  await p.run(()=>{afaqOpenPaywall('settings');return 1;});await sleep(1500);shot('new-paywall');quiet('shell','input','keyevent','4');await sleep(900);
  check('back closes the paywall',await p.run(()=>!document.querySelector('.pw-sheet.show')));
  await p.run(()=>{goTab('tools');go('habit');return 1;});await sleep(900);quiet('shell','input','keyevent','4');await sleep(900);
  check('back leaves an inner screen',await p.run(()=>navStack[navStack.length-1]==='tools'));
  await p.run(()=>{goTab('home');window.skyOpenDay();return 1;});await sleep(1500);shot('new-open-day');quiet('shell','input','keyevent','4');await sleep(800);
  await p.run(()=>{window.skyHarvest();return 1;});await sleep(1800);shot('new-harvest');quiet('shell','input','keyevent','4');await sleep(800);
  await p.run(()=>{applyTheme('dark');return 1;});await sleep(900);shot('new-dark');await p.run(()=>{applyTheme('light');return 1;});
  /* widget */
  const pin=await p.run(()=>AfaqAndroid.pinHabitsWidget());await sleep(2500);shot('pin');
  const hit=pin?await tapText('Add to home screen','Add automatically','Add to Home screen','Add'):'';await sleep(2500);quiet('shell','input','keyevent','3');await sleep(3000);shot('widget');console.log('WIDGET '+pin+' '+hit);
  quiet('shell','cmd','uimode','night','yes');await sleep(4000);shot('widget-night');quiet('shell','cmd','uimode','night','no');
  /* share picture */
  start();p.close();p=await page();await until(p,()=>!!document.querySelector('#skHero svg'));await sleep(1500);
  await p.run(()=>{const c=document.createElement('canvas');c.width=c.height=400;const g=c.getContext('2d');g.fillStyle='#0F4A4C';g.fillRect(0,0,400,400);AfaqAndroid.shareImage(c.toDataURL('image/png').split(',')[1],'آفاق');return 1;});await sleep(3500);shot('share');
  check('share sheet opens',/ChooserActivity|ResolverActivity|intentresolver/i.test(quiet('shell','dumpsys','activity','activities')));quiet('shell','input','keyevent','4');
  console.log('ERRORS-IN-PAGE '+JSON.stringify(p.errors));check('no script errors',!p.errors.length);p.close();
  /* speed without network */
  quiet('shell','svc','wifi','disable');quiet('shell','svc','data','disable');
  const times=[];for(let i=0;i<4;i++){const o=start();times.push(+(o.match(/TotalTime: (\d+)/)||[])[1]);await sleep(3500);}
  console.log('START-MS '+times.join(' '));p=await page();check('opens without network',await until(p,()=>!!document.querySelector('#skHero svg')));
  const perf=await p.run(()=>{const n=performance.getEntriesByType('navigation')[0];return {dom:Math.round(n.domContentLoadedEventEnd),load:Math.round(n.loadEventEnd),nodes:document.querySelectorAll('*').length,ua:navigator.userAgent.match(/Chrome\/\d+/)?.[0]};});console.log('PAGE '+JSON.stringify(perf));
  quiet('shell','dumpsys','gfxinfo',PKG,'reset');for(let i=0;i<5;i++){quiet('shell','input','swipe','500','1700','500','600','250');await sleep(350);}for(let i=0;i<5;i++){quiet('shell','input','swipe','500','600','500','1700','250');await sleep(350);}
  const gfx=quiet('shell','dumpsys','gfxinfo',PKG);console.log('FRAMES '+(gfx.match(/Total frames rendered: \d+|Janky frames: [^\n]+|\d+th percentile: \d+ms/g)||[]).slice(0,6).join(' | '));
  console.log('MEMORY '+(quiet('shell','dumpsys','meminfo',PKG).match(/TOTAL PSS:\s+\d+/)||[''])[0]);p.close();
  /* a brand new person */
  quiet('shell','pm','clear',PKG);start();p=await page();check('first meeting shows on a new phone',await until(p,()=>!!document.querySelector('#start26, .st26')));await sleep(2500);shot('fresh');p.close();
  const crash=quiet('logcat','-d','-b','crash');check('no crash',!crash.includes('Process: '+PKG),crash.split('\n').filter(l=>/FATAL|Exception/.test(l)).slice(0,3).join(' '));
  console.log(failed?'DEVICE FAILED '+failed:'DEVICE OK');process.exit(failed?1:0);
})().catch(e=>{console.log('DEVICE ERROR '+(e.stack||e));try{shot('error');}catch(_){ }process.exit(1);});
