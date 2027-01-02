/* ============================================================
   آفاق 3 — «الأفق»
   شاشة اليوم كسماء حيّة، وخط اليوم، والآن، وافتتاح اليوم وختامه.
   يُحمَّل بعد كل الملفات السابقة ويبني فوق محركاتها نفسها؛
   لا يغيّر أي مفتاح موجود، والمفاتيح الجديدة تبدأ بـ afaq3_sky_.
   ============================================================ */
(()=>{
'use strict';
const C=window.SkyCore||SkyCore,I=window.skyIcon,E=window.AFAQ_P3,P4=window.AFAQ_P4;
const AR=()=>currentLang()==='ar',t=(a,b)=>AR()?a:b,esc=escapeHtml;
const bridge=()=>window.AfaqAndroid||null,has=f=>typeof bridge()?.[f]==='function';
const pro=()=>!!window.afaqIsPro?.(),buzz=k=>window.afaqHaptic?.(k);
const calm=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
const KS={today:P+'sky_today',rite:P+'sky_rite',next:P+'sky_next'};
const $=(s,r)=>(r||document).querySelector(s);

/* ---------- time ---------- */
const clock=()=>{const d=new Date();return d.getHours()*60+d.getMinutes()+d.getSeconds()/60;};
const fmt=m=>{m=C.mod(Math.round(m));const h=Math.floor(m/60),n=String(m%60).padStart(2,'0');return (h%12||12)+':'+n+(AR()?(h<12?' ص':' م'):(h<12?' AM':' PM'));};
const span=m=>{m=Math.max(0,Math.round(m));return Math.floor(m/60)+':'+String(m%60).padStart(2,'0');};
const dateOf=k=>{const [y,m,d]=k.split('-').map(Number);return new Date(y,m-1,d,12);};
const keyAdd=(k,n)=>{const d=dateOf(k);d.setDate(d.getDate()+n);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');};
const loc=()=>AR()?'ar-EG-u-nu-latn':'en-GB';
/* making a formatter is the slow part on a weak phone, so each one is made once */
const FMT=new Map(),HIJ=new Map();
const dayName=(k,o)=>{const id=loc()+JSON.stringify(o);if(!FMT.has(id))FMT.set(id,new Intl.DateTimeFormat(loc(),o));return FMT.get(id).format(dateOf(k));};
function hijri(k){const id=loc()+k;if(!HIJ.has(id))HIJ.set(id,hijriOf(k));return HIJ.get(id);}
function hijriOf(k){
  try{const f=new Intl.DateTimeFormat((AR()?'ar-SA':'en-GB')+'-u-ca-islamic-umalqura-nu-latn',{day:'numeric',month:'long'});
    return /^islamic/.test(f.resolvedOptions().calendar)?f.format(dateOf(k)).replace(/\s*(هـ|AH)\s*$/,''):'';}catch{return '';}
}

/* ---------- the person's day: waking, sleeping, work, prayers ---------- */
function rhythm(k){
  const p=getData(P+'start_profile',null)||{},mode=p.mode||'',mo=E.dayMode(k),kind=E.rotationKind(k);
  const night=(kind==='night'||mo==='night')&&p.night?p.night:null;
  const base=night?{...p,...night}:p;
  const works=mode!=='none'&&!!base.start&&!!base.end&&E.isWork(k)&&!['excused','off'].includes(mo);
  return {...C.dayWindow({wake:base.wake,sleep:base.sleep,start:base.start,end:base.end,works}),known:!!p.wake,sleepKnown:!!base.sleep};
}
const PREF={reading:'evening',write:'evening',gratitude:'evening',nophone:'evening',sleep:'evening',family:'evening',exercise:'evening',breathe:'noon',tidy:'noon',english:'noon',walk:'noon',quran:'morning',dhikr:'morning',water:'morning'};
function planFor(k){
  const w=rhythm(k),pt=P4.prayerOn(k),moved=getData(KS.today,{}),at=moved.date===k?moved.at||{}:{};
  const items=E.selected().filter(id=>E.isDue(id,k)).map(id=>{
    const s=E.sched(id),it={id,done:E.doneOn(id,k),at:null,pref:'any',fixed:false};
    if(at[id]!==undefined){it.at=C.toMin(at[id]);it.fixed=it.at!==null;it.moved=true;}
    else if(s.tod==='prayer'&&s.prayer&&pt){it.at=C.mod(pt[s.prayer.p]+(+s.prayer.off||0));it.fixed=true;it.prayer=s.prayer.p;}
    else if(s.remind&&C.toMin(s.remind)!==null){it.at=C.toMin(s.remind);it.fixed=true;}
    else it.pref=['morning','noon','evening'].includes(s.tod)?s.tod:PREF[id]||'any';
    return it;
  });
  return {k,w,pt,items:C.arrange(items,w),rest:E.selected().filter(id=>!E.isDue(id,k))};
}
const qty=(id,k)=>((getData(P+'habit_qty',{})[id]||{})[k])||0;
const OWN={quran:'rehal',dhikr:'beads',sleep:'bed',english:'globe'};
const iconOf=id=>{if(OWN[id])return OWN[id];const h=afaqHabitPool(currentLang()).find(x=>x.id===id);return h?h.icon:'sparkle';};
const count=(n,one,two,few,many,en)=>AR()?C.arCount(n,one,two,few,many):n+' '+(n===1?en:en+'s');
const steps=n=>count(n,'خطوة واحدة','خطوتان','خطوات','خطوة','step');

/* ---------- sky colours on the page and on the system bars ---------- */
const lum=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255).map(n=>n<=.04045?n/12.92:((n+.055)/1.055)**2.4).reduce((s,v,i)=>s+v*[.2126,.7152,.0722][i],0);
let barTop='';
function paintSky(el,min,pt){
  const s=C.skyAt(min,pt),low=C.mix(s.mid,s.low,.55),dark=lum(low)>.2;
  for(const k of ['top','mid','low','horizon','far','near'])el.style.setProperty('--'+k,s[k]);
  el.style.setProperty('--stars',s.stars.toFixed(2));
  el.style.setProperty('--on-low',dark?'#0B1F22':'#F6FAF8');
  el.dataset.low=dark?'day':'night';
  return s;
}
const isDark=()=>document.documentElement.dataset.theme==='dark';
function bars(top,floor){
  const ground=floor||(isDark()?(document.documentElement.classList.contains('hz-oled')?'#000000':'#071316'):'#F1F5F3');
  const want=top||ground;if(barTop===want+ground)return;barTop=want+ground;
  document.querySelector('meta[name=theme-color]')?.setAttribute('content',want);
  if(has('setBarColors'))bridge().setBarColors(want,ground,lum(want)<.3,lum(ground)<.3);
}
window.skyBars=bars;
/* the bar takes the sky of the page under it, or the plain ground */
function barsBack(){const first=$('#start26');if(first){first.sky?.();return;}const n=navStack[navStack.length-1];bars((n==='home'&&$('#skHero'))||(n==='settings'&&$('#skMeHero'))?C.skyAt(clock(),P4.prayerToday()).top:'');}
window.skyBarsBack=barsBack;
/* a star behind Arabic words reads as a letter dot, so stars near any text or button are hidden */
function clearStars(root){
  const sky=root.querySelector('.sk-stars,.st-sky');if(!sky||+getComputedStyle(sky).opacity<.03)return;
  const boxes=[],r=document.createRange(),w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT,{acceptNode:n=>n.nodeValue.trim()&&!n.parentElement.closest('svg,script,style')?1:2});
  while(w.nextNode()){r.selectNodeContents(w.currentNode);boxes.push(...r.getClientRects());}
  root.querySelectorAll('button,input,.sk-tile,canvas,.a-dot,#skSun').forEach(e=>boxes.push(e.getBoundingClientRect()));
  // Read geometry as one batch before changing any visibility styles.
  const hidden=Array.from(sky.children,star=>{
    const a=star.getBoundingClientRect(),x=(a.left+a.right)/2,y=(a.top+a.bottom)/2;
    return boxes.some(b=>x>b.left-12&&x<b.right+12&&y>b.top-9&&y<b.bottom+9);
  });
  hidden.forEach((hide,i)=>{sky.children[i].style.visibility=hide?'hidden':'';});
}

/* ---------- the arc ---------- */
const W=360,H=188,CX=180,BASE=170,RX=160,RY=132,SAFE=13*Math.PI/180;
function onArc(p,out=0){const a=SAFE+(Math.PI-2*SAFE)*p,x=Math.cos(a)*(RX+out),y=Math.sin(a)*(RY+out);return [AR()?CX+x:CX-x,BASE-y];}
const arcPath=(a,b)=>{const pts=[];for(let i=0;i<=40;i++){const [x,y]=onArc(a+(b-a)*i/40);pts.push(x.toFixed(1)+' '+y.toFixed(1));}return 'M'+pts.join('L');};
const STARS=Array.from({length:34},(_,i)=>{const r=n=>{const x=Math.sin(i*12.9898+n*78.233)*43758.5453;return x-Math.floor(x);};return [r(1)*100,r(2)*62,.6+r(3)*1.1,.35+r(4)*.6];});
/* the two back dunes end under the front one: cut at the same edge, they would show there as a thin line */
function dunes(){return '<svg class="sk-dunes" viewBox="0 0 360 96" preserveAspectRatio="none" aria-hidden="true"><path fill="var(--far)" d="M0 46C48 22 92 20 142 40S232 64 284 38C318 22 342 24 360 30V90H0Z"/><path fill="var(--near)" d="M0 66C40 44 84 46 128 62S216 88 262 64C304 42 338 50 360 58V90H0Z"/><path fill="var(--bg)" d="M0 82C62 66 118 70 176 80S298 92 360 74V100H0Z"/></svg>';}
function arcSvg(p,now,asleep){
  const w=p.w,cur=C.pos(now,w);let g='';
  g+='<path class="a-rest" d="'+arcPath(0,1)+'"/>';
  if(w.work){const a=C.pos(Math.max(w.work[0],w.wake),w),b=C.pos(Math.min(w.work[1],w.sleep),w);if(b>a)g+='<path class="a-work" d="'+arcPath(a,b)+'"/>';}
  if(cur>0)g+='<path class="a-past" d="'+arcPath(0,asleep?1:cur)+'"/>';
  if(p.pt)for(const n of ['fajr','dhuhr','asr','maghrib','isha']){const m=C.norm(p.pt[n],w);if(m<w.wake-5||m>w.sleep+5)continue;const q=C.pos(m,w),[x1,y1]=onArc(q,11),[x2,y2]=onArc(q,17);g+='<line class="a-tick" x1="'+x1.toFixed(1)+'" y1="'+y1.toFixed(1)+'" x2="'+x2.toFixed(1)+'" y2="'+y2.toFixed(1)+'"/>';}
  /* steps that share a moment sit side by side instead of hiding each other */
  let last=-1;for(const it of p.items){let q=C.pos(it.min,w);if(q-last<.045)q=last+.045;last=q;const [x,y]=onArc(Math.min(1,q));
    g+='<g class="a-dot'+(it.done?' on':'')+'" data-dot="'+esc(it.id)+'" transform="translate('+x.toFixed(1)+' '+y.toFixed(1)+')"><circle class="halo" r="13"/><circle class="core" r="6.5"/></g>';}
  const s=C.skyAt(now,p.pt),[sx,sy]=asleep?[AR()?52:308,BASE-16]:onArc(cur);
  g+='<g id="skSun" data-at="'+cur.toFixed(4)+'" transform="translate('+sx.toFixed(1)+' '+sy.toFixed(1)+')"><circle r="46" fill="url(#skGlow)"/>'+
    (s.sun?'<circle r="15" fill="#FFF3D2"/><circle r="15" fill="url(#skDisc)"/>':'<g transform="rotate(-24)"><path d="M6-12.500A13.500 13.500 0 1 0 6 12.500 11 11 0 0 1 6-12.500Z" fill="#F4F1E2"/></g>')+'</g>';
  return '<svg class="sk-arc" viewBox="0 0 '+W+' '+H+'" role="img" aria-label="'+esc(t('قوس يومك من الاستيقاظ إلى النوم','Your day from waking to sleep'))+'"><defs><radialGradient id="skGlow"><stop offset="0" stop-color="'+(s.sun?'#FFE3A6':'#DCEBF2')+'" stop-opacity="'+(s.sun?.75:.34)+'"/><stop offset=".45" stop-color="'+(s.sun?'#FFD58A':'#CFE2EC')+'" stop-opacity="'+(s.sun?.24:.12)+'"/><stop offset="1" stop-color="#FFE3A6" stop-opacity="0"/></radialGradient><radialGradient id="skDisc" cx=".35" cy=".3"><stop offset="0" stop-color="#FFFDF4"/><stop offset="1" stop-color="#FFD079"/></radialGradient></defs>'+g+'</svg>';
}

/* ---------- words for this moment ---------- */
function greet(now){const h=C.mod(now)/60;return h>=4&&h<12?t('صباح الخير','Good morning'):h>=12&&h<17?t('نهارك سعيد','Good afternoon'):h>=17&&h<23?t('مساء الخير','Good evening'):t('ليلة هادئة','A quiet night');}
function headline(p,left,asleep){
  const n=p.items.length;
  if(!n)return t('اختر بداية يومك','Your day is open');
  if(!left.length)return t('اكتمل يومك','Your day is complete');
  if(asleep)return t('نم مرتاحًا، وغدًا نكمل','Rest now, more tomorrow');
  if(left.length===n)return t('أمامك ','You have ')+steps(n)+t('',' ahead');
  return t('بقيت لك ','')+steps(left.length)+t('',' to go');
}
function nextEvent(p,now,asleep){
  const pt=p.pt,w=p.w;
  if(pt){
    const ram=window.AfaqMonth?.day(p.k),abs=C.mod(now),names=ram?[['fajr',t('حتى الإمساك','until the fast')],['maghrib',t('حتى الإفطار','until iftar')]]:['fajr','dhuhr','asr','maghrib','isha'].map(n=>[n,t('حتى ','until ')+(AR()?'':'')+P4.prayerName(n)]);
    const list=names.map(([n,l])=>[C.mod(pt[n]-abs),l]).sort((a,b)=>a[0]-b[0]);
    return {big:span(list[0][0]),small:list[0][1]};
  }
  if(asleep)return {big:fmt(w.wake),small:t('موعد استيقاظك','Your waking time')};
  return {big:span(w.sleep-now),small:t('حتى موعد نومك','until your bedtime')};
}
const MODES=()=>({work:[t('يوم دوام','Work day'),'work'],off:[t('يوم إجازة','Day off'),'sun'],tired:[t('يوم مخفّف','Light day'),'leaf'],travel:[t('يوم سفر','Travel day'),'plane'],excused:[t('يوم راحة بعذر','Excused day'),'shield'],ramadan:[t('رمضان','Ramadan'),'moon'],night:[t('مناوبة ليلية','Night shift'),'moon'],morning:[t('دوام صباحي','Morning shift'),'work'],evening:[t('دوام مسائي','Evening shift'),'work'],busy:[t('يوم مزدحم','Busy day'),'zap'],exam:[t('يوم امتحان','Exam day'),'book-open']});

/* ---------- Today ---------- */
let arrived=false,justDone='',hintNext='';
function state(){
  const k=todayKey(),p=planFor(k),now=C.norm(clock(),p.w);
  const asleep=now>=p.w.sleep||now<p.w.wake-5,left=p.items.filter(x=>!x.done);
  return {p,now,asleep,left,k};
}
function hero(s){
  const {p,now,asleep,left}=s,ev=nextEvent(p,now,asleep),[mode,mi]=MODES()[E.dayMode(s.k)]||MODES().work,hj=hijri(s.k);
  return '<header class="sk-hero" id="skHero"><div class="sk-stars" aria-hidden="true">'+STARS.map(([x,y,r,o])=>'<i style="left:'+x.toFixed(1)+'%;top:'+y.toFixed(1)+'%;width:'+(r*2).toFixed(1)+'px;height:'+(r*2).toFixed(1)+'px;opacity:'+o.toFixed(2)+'"></i>').join('')+'</div>'+
    '<div class="sk-top"><div class="sk-date"><b>'+esc(dayName(s.k,{weekday:'long',day:'numeric',month:'long'}))+'</b>'+(hj?'<span>'+esc(hj)+'</span>':'')+'</div>'+
    '<button type="button" class="sk-mode" data-sky="mode" aria-label="'+esc(t('نوع يومك: ','Day type: ')+mode)+'">'+I(mi)+'<span>'+esc(mode)+'</span>'+I('down')+'</button></div>'+
    '<div class="sk-say"><p>'+esc(greet(now))+'</p><h1>'+esc(headline(p,left,asleep))+'</h1></div>'+
    '<div class="sk-dome">'+arcSvg(p,now,asleep)+'<div class="sk-mid"><b class="num">'+esc(ev.big)+'</b><span>'+esc(ev.small)+'</span></div></div>'+dunes()+
    '</header><div class="sk-ends"><span>'+I('sun')+'<bdi>'+fmt(p.w.wake)+'</bdi></span>'+(p.w.sleepKnown?'':'<button type="button" data-sky="rhythm">'+t('اضبط أوقات يومك','Set your day')+'</button>')+'<span><bdi>'+fmt(p.w.sleep)+'</bdi>'+I('moon')+'</span></div>';
}
function sub(it,k){
  const g=E.goalFor(it.id,k),st=E.streak(it.id),wk=E.sched(it.id).freq==='weekly';
  const a=[];
  if(g&&g.amount>1)a.push('<bdi>'+qty(it.id,k)+'/'+g.amount+'</bdi> '+esc(g.unit));
  else if(E.dayMode(k)==='tired'&&!it.done)a.push(t('تكفي دقيقتان اليوم','Two minutes is enough today'));
  if(st>=2)a.push(wk?count(st,'أسبوع متتالٍ','أسبوعان متتاليان','أسابيع متتالية','أسبوعًا متتاليًا','week')+t('',' in a row'):count(st,'يوم متتالٍ','يومان متتاليان','أيام متتالية','يومًا متتاليًا','day')+t('',' in a row'));
  if(!a.length)a.push(it.fixed?t('ابدأ بخطوة بسيطة','Start with the smallest version'):t('وقت مقترح','Suggested time'));
  return a.join(' · ');
}
function nowCard(s){
  const {p,now,asleep,left,k}=s;
  if(!p.items.length)return '<section class="sk-now"><div class="n-body"><small>'+t('ابدأ من هنا','Start here')+'</small><h2>'+t('أضف خطوتك الأولى','Add your first step')+'</h2><p>'+t('عادة واحدة صغيرة تكفي لليوم.','One small habit is enough for today.')+'</p></div><button type="button" class="n-go" data-sky="habits" aria-label="'+t('أضف عادة','Add a habit')+'">'+I('plus')+'</button></section>';
  if(!left.length)return '<section class="sk-now all"><div class="n-body"><small>'+t('أنجزت كل خطواتك','All steps done')+'</small><h2>'+(rite('close')?t('حُفظت إنجازات اليوم','Your day is in your sky'):t('اختم يومك بلحظة هدوء','Close your day calmly'))+'</h2><p>'+(rite('close')?t('نراك غدًا بإذن الله.','See you tomorrow.'):t('نصف دقيقة: مزاجك، وشيء جميل، وأولوية الغد.','Half a minute: your mood, one good thing, tomorrow’s priority.'))+'</p></div>'+(rite('close')?'<span class="n-go lit">'+I('check')+'</span>':'<button type="button" class="n-go" data-sky="close" aria-label="'+t('اختم يومك','Close your day')+'">'+I('moon')+'</button>')+'</section>';
  const ahead=left.filter(x=>x.min>=now-45),it=left.find(x=>x.id===hintNext)||ahead[0]||left[0],late=it.min<now-45,g=E.goalFor(it.id,k);
  const near=Math.abs(it.min-now)<=45,when=asleep?t('عادتك التالية','Next habit'):late?t('ما زال بإمكانك إنجازها','Still possible today'):near?t('الآن','Now'):t('خطوتك التالية · ','Next · ')+fmt(it.min);
  const q=g&&g.amount>1?qty(it.id,k):0;
  return '<section class="sk-now" data-now="'+esc(it.id)+'"><div class="n-body"><small class="'+(near||late?'live':'')+'">'+esc(when)+'</small><h2>'+esc(E.label(it.id))+'</h2><p>'+sub(it,k)+'</p></div>'+
    '<button type="button" class="n-go" data-tap="'+esc(it.id)+'" aria-label="'+esc(t('أنجزت: ','Done: ')+E.label(it.id))+'">'+(g&&g.amount>1?'<svg class="n-ring" viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="29"/><circle class="v" cx="32" cy="32" r="29" stroke-dasharray="182.2" stroke-dashoffset="'+(182.2*(1-q/g.amount)).toFixed(1)+'"/></svg>'+I('plus'):I('check'))+'</button>'+
    '<div class="n-acts"><button type="button" data-two="'+esc(it.id)+'">'+I('stopwatch')+t('دقيقتان فقط','Just two minutes')+'</button><button type="button" data-later="'+esc(it.id)+'">'+I('clock')+t('لاحقًا','Later')+'</button></div></section>';
}
const rite=n=>getData(KS.rite,{})[n]===todayKey();
function riteCard(s){
  const {p,now,asleep,left}=s,day=p.w.sleep-p.w.wake,intent=getData(P+'v2_intent',{}),mine=intent.date===s.k?intent.text:'';
  const end=asleep||now>p.w.sleep-210,open=!rite('open')&&!end&&now<p.w.wake+day*.6;
  let out='';
  if(mine&&!end)out+='<button type="button" class="sk-intent" data-sky="intent">'+I('target')+'<span><small>'+t('أهم ما لديك اليوم','What matters most today')+'</small><b>'+esc(mine)+'</b></span>'+I('pencil')+'</button>';
  if(open&&!mine)out+='<button type="button" class="sk-rite open" data-sky="open"><span class="r-art" aria-hidden="true"></span><span><b>'+t('افتتح يومك','Open your day')+'</b><small>'+t('طاقتك، ونوع يومك، وأهم ما فيه','Your energy, your day, what matters most')+'</small></span>'+I('chevron','flip')+'</button>';
  else if(end&&!rite('close')&&left.length)out+='<button type="button" class="sk-rite close" data-sky="close"><span class="r-art" aria-hidden="true"></span><span><b>'+t('اختم يومك','Close your day')+'</b><small>'+t('سجّل ما فاتك، واترك أولوية واحدة للغد','Log what you missed, leave one priority for tomorrow')+'</small></span>'+I('chevron','flip')+'</button>';
  return out;
}
function line(s){
  const {p,now,asleep,k}=s,w=p.w,rows=[];
  p.items.forEach(x=>rows.push([x.min,'h',x]));
  if(w.work)rows.push([w.work[0],'w',w.work]);
  if(p.pt)['fajr','dhuhr','asr','maghrib','isha'].forEach(n=>{const m=C.norm(p.pt[n],w);if(m>=w.wake-30&&m<=w.sleep)rows.push([m,'p',n]);});
  rows.push([w.sleep,'s']);
  if(!asleep)rows.push([now,'n']);
  const ord={n:0,p:1,w:2,h:3,s:4};rows.sort((a,b)=>a[0]-b[0]||ord[a[1]]-ord[b[1]]);
  const late=p.items.filter(x=>!x.done&&x.min<now-45).length;
  const html=rows.map(([m,kind,x])=>{
    const past=m<now;
    if(kind==='n')return '<li class="l-now" id="skNowRow"><time>'+t('الآن','Now')+'</time><i></i><span></span></li>';
    if(kind==='p')return '<li class="l-p'+(past?' past':'')+'"><time><bdi>'+fmt(m)+'</bdi></time><i></i><span>'+esc(P4.prayerName(x))+'</span></li>';
    if(kind==='w')return '<li class="l-w'+(now>=x[1]?' past':'')+'"><time><bdi>'+fmt(m)+'</bdi></time><i></i><span>'+I('work')+'<b>'+t('الدوام','Work')+'</b><small>'+t('حتى ','until ')+'<bdi>'+fmt(x[1])+'</bdi></small></span></li>';
    if(kind==='s')return '<li class="l-s"><time><bdi>'+fmt(m)+'</bdi></time><i></i><span>'+I('bed')+t('وقت النوم','Bedtime')+'</span></li>';
    return '<li class="l-h'+(x.done?' done':'')+(past&&!x.done?' late':'')+(justDone===x.id?' just':'')+(x.fixed?'':' soft')+'" data-habit="'+esc(x.id)+'"><time><bdi>'+fmt(m)+'</bdi></time><i></i>'+
      '<button type="button" class="l-main" data-open="'+esc(x.id)+'"><span class="l-ic">'+I(iconOf(x.id))+'</span><span class="l-tx"><b>'+esc(E.label(x.id))+'</b><small>'+sub(x,k)+'</small></span></button>'+
      '<button type="button" class="l-ck" role="checkbox" aria-checked="'+x.done+'" data-tap="'+esc(x.id)+'" aria-label="'+esc(E.label(x.id))+'">'+I('check')+'</button></li>';
  }).join('');
  return '<section class="sk-line"><div class="sk-h"><h2>'+t('خط يومك','Your day')+'</h2>'+(late?'<button type="button" class="sk-link" data-sky="replan">'+I('swap')+t('أعد ترتيب ما بقي','Rearrange the rest')+'</button>':'<button type="button" class="sk-link" data-sky="habits">'+I('gear')+t('عاداتي','My habits')+'</button>')+'</div><ol>'+html+'</ol>'+
    (p.rest.length?'<p class="sk-rest">'+t('غير مطلوبة اليوم: ','Not due today: ')+p.rest.map(id=>esc(E.label(id))).join(t('، ',', '))+'</p>':'')+'</section>';
}
function quick(s){
  const wa=getData(K.WATER,{date:s.k,cups:0}),cups=wa.date===s.k?wa.cups||0:0,mo=getData(K.MOOD_HISTORY,{})[s.k],f=getData(P+'focus_log',{})[s.k]||0;
  const ml=mo&&MOODS_DATA[currentLang()].find(x=>x.id===mo);
  return '<section class="sk-trio"><button type="button" data-sky="water"><span class="q-ic">'+I('droplet')+'</span><b class="num"><bdi>'+cups+'<small>/8</small></bdi></b><span>'+t('أكواب ماء','Cups of water')+'</span><em class="q-bar"><i style="transform:scaleX('+Math.min(1,cups/8)+')"></i></em></button>'+
    '<button type="button" data-sky="mood"><span class="q-ic">'+I('leaf')+'</span><b>'+(ml?esc(ml.label):t('كيف أنت؟','How are you?'))+'</b><span>'+t('مزاجك اليوم','Your mood')+'</span></button>'+
    '<button type="button" data-sky="focus"><span class="q-ic">'+I('stopwatch')+'</span><b class="num">'+(f?'<bdi>'+f+'</bdi> <small>'+t('د','min')+'</small>':t('ابدأ','Start'))+'</b><span>'+t('جلسة تركيز','Focus')+'</span></button></section>';
}
function weekTiles(s){
  const out=[];
  for(let i=6;i>=0;i--){const k=keyAdd(s.k,-i);out.push('<button type="button" data-day="'+k+'" class="'+(i?'':'now')+'">'+window.skyTile(k)+'<span>'+esc(dayName(k,{weekday:'short'}))+'</span></button>');}
  return '<section class="sk-week"><div class="sk-h"><h2>'+t('سماء أسبوعك','Your week’s sky')+'</h2><button type="button" class="sk-link" data-sky="path">'+t('مساري','My path')+I('chevron','flip')+'</button></div><div class="w-row">'+out.join('')+'</div></section>';
}
function tasks(){
  const list=getTodos(),open=list.map((x,i)=>({...x,i})).filter(x=>!x.done).slice(-4).reverse(),done=list.filter(x=>x.done).length;
  return '<section class="sk-tasks"><div class="sk-h"><h2>'+t('مهامك','Tasks')+'</h2>'+(list.length?'<button type="button" class="sk-link" data-sky="todos">'+t('الكل','All')+' <bdi>'+(list.length-done)+'</bdi></button>':'')+'</div>'+
    (open.length?'<ul>'+open.map(x=>'<li><button type="button" class="l-ck" role="checkbox" aria-checked="false" data-todo="'+x.i+'" aria-label="'+esc(x.text)+'">'+I('check')+'</button><span>'+esc(x.text)+'</span></li>').join('')+'</ul>':'')+
    '<form data-sky-form="todo"><input type="text" id="skTodo" maxlength="160" autocomplete="off" placeholder="'+t('أضف مهمة…','Add a task…')+'"><button type="submit" aria-label="'+t('إضافة','Add')+'">'+I('plus')+'</button></form></section>';
}
function daily(){
  const tips=AR()?AR_DAILY_TIPS:EN_DAILY_TIPS,tip=window.afaqTipOfDay?window.afaqTipOfDay(tips):tips[new Date().getDate()%tips.length];
  const book=typeof afaqDailyBookPick==='function'?afaqDailyBookPick():null;
  return '<section class="sk-quote"><p>'+esc(tip)+'</p><div><button type="button" class="sk-link" data-sky="tips">'+I('sparkle')+t('نصيحة أخرى','Another tip')+'</button><button type="button" class="sk-link" data-sky="sharetip">'+I('share')+t('مشاركة','Share')+'</button></div></section>'+
    (book?'<button type="button" class="sk-book" data-sky="book"><span class="b-cover" aria-hidden="true">'+I('book-open')+'</span><span><small>'+t('كتاب اليوم','Book of the day')+'</small><b>'+esc(book.title)+'</b><em>'+esc(book.author||'')+'</em></span>'+I('chevron','flip')+'</button>':'');
}
function quickRoutes(){
  return '<div class="sky-routes"><button type="button" data-sky="dates">'+I('bell')+t('مواعيدك','Reminders')+'</button><button type="button" data-sky="garden">'+I('leaf')+t('حديقتي','My garden')+'</button></div>';
}
function firstWeek(s){
  const start=getData(P+'hz_first','');
  if(typeof start!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(start)||getData(P+'week_hidden',false))return '';
  const offset=Math.round((dateOf(s.k)-dateOf(start))/86400000);
  if(!(offset>=0&&offset<7))return '';
  const ids=E.selected(),days=Array.from({length:7},(_,i)=>keyAdd(start,i));
  const marked=days.map(k=>k<=s.k&&ids.some(id=>E.doneOn(id,k)));
  const prompts=[
    ['ابدأ بعادة واحدة اليوم، وسجّلها حين تنتهي.','Start with one habit and mark it when you finish.'],
    ['اختر وقتًا يسهل عليك الالتزام به غدًا.','Pick a time you can keep tomorrow.'],
    ['هل يومك مزدحم؟ جرّب دقيقتين من عادتك.','Busy day? Try two minutes of your habit.'],
    ['راقب نموّ شجرتك مع كل إنجاز.','See how each check-in grows your garden.'],
    ['اختر عادة تودّ تكرارها في يوم إجازتك.','Pick a habit to keep on your day off.'],
    ['راجع مواعيدك وعدّل ما لم يناسبك.','Adjust any reminders that did not work for you.'],
    ['راجع أسبوعك واختر عادة تستمرّ عليها.','Look back and choose a habit to carry forward.']
  ];
  const text=!ids.length?t('اختر عادة بسيطة لتبدأ أسبوعك.','Choose one simple habit to start.'):
    marked[offset]&&offset===0?t('سجّلت أول إنجاز لك. ظهرت نبتتك في الحديقة.','First check-in saved. Visit your garden.'):
    offset&&!marked[offset-1]&&!marked[offset]?t('يمكنك العودة بخطوة صغيرة اليوم.','Start again with one small step today.'):t(...prompts[offset]);
  const short=offset===2&&s.left.length&&!marked[offset]&&marked[offset-1];
  const route=short?'short':!ids.length?'habits':offset===6?'path':marked[offset]||offset===3?'garden':offset===1||offset===5?'dates':'habits';
  const labels={short:t('ابدأ بدقيقتين','Start two minutes'),habits:t('عاداتي','My habits'),path:t('مساري','My path'),garden:t('حديقتي','My garden'),dates:t('مواعيدك','Reminders')};
  return '<section class="sky-week"><div><b>'+t('أسبوعك الأول','Your first week')+' · '+t('اليوم ','Day ')+(offset+1)+'</b><button type="button" data-sky="hideWeek" aria-label="'+t('إخفاء دليل الأسبوع الأول','Dismiss first week guide')+'">'+oasisIcon('close')+'</button></div>'+
    '<div class="sky-days">'+days.map((k,i)=>'<span class="'+(marked[i]?'checked':'')+'" '+(i===offset?'aria-current="date"':'')+' aria-label="'+k+' '+(marked[i]?t('سجّلت إنجازًا','Checked in'):t('دون تسجيل','No entry'))+'">'+(marked[i]?I('check'):i+1)+'</span>').join('')+'</div><p>'+text+'</p><button type="button" class="sk-link" data-sky="'+route+'">'+labels[route]+I('chevron','flip')+'</button></section>';
}

function render(){
  const scr=$('#screen-home');if(!scr)return;
  if(typeof afaqMarkDailyVisit==='function')afaqMarkDailyVisit();
  adoptTomorrow();
  const s=state(),keep=$('#skTodo')?.value||'';
  const ram=window.AfaqMonth?.banner?.()||'';
  scr.innerHTML='<div class="sk-today'+(arrived||calm()?'':' arrive')+'">'+hero(s)+'<div class="sk-flow"><div class="sk-col">'+nowCard(s)+quickRoutes()+firstWeek(s)+(ram?'<div class="hz sk-ram">'+ram+'</div>':'')+riteCard(s)+line(s)+'</div><div class="sk-col">'+quick(s)+(window.skyInsightCard?.()||'')+weekTiles(s)+(window.skyHarvestCard?.()||'')+tasks()+daily()+'</div></div></div>';
  if(keep)$('#skTodo').value=keep;
  const sky=paintSky($('#skHero'),s.now,s.p.pt);if(navStack.length===1&&navStack[0]==='home'&&!$('#start26'))bars(sky.top);
  clearStars($('#skHero'));
  if(!arrived&&!calm())sunrise(s);
  arrived=true;justDone='';
  E.syncWidget?.();
}
/* the sun travels from the start of the day to now, once per launch */
function sunrise(s){
  const el=$('#skSun');if(!el||s.asleep)return;const to=+el.dataset.at,t0=performance.now(),ms=1100;
  const step=n=>{if(!el.isConnected)return;const p=Math.min(1,(n-t0)/ms),q=to*(1-Math.pow(1-p,4)),[x,y]=onArc(q);el.setAttribute('transform','translate('+x.toFixed(1)+' '+y.toFixed(1)+')');if(p<1)requestAnimationFrame(step);};
  requestAnimationFrame(step);
}
window.renderHome=renderHome=render;
window.skyRender=()=>{if(navStack[navStack.length-1]==='home')render();};

/* ---------- actions on a step ---------- */
function tap(id){
  const was=E.doneOn(id,todayKey());justDone=was?'':id;
  window.afaqP3Tap(id);
  if(was||!E.doneOn(id,todayKey()))return;
  const dot=[...document.querySelectorAll('[data-dot]')].find(x=>x.dataset.dot===id);dot?.classList.add('lit');
  const s=state();if(s.p.items.length&&!s.left.length)celebrate();
}
function celebrate(){
  const k=todayKey();if(getData(P+'v2_celebrated','')===k)return;setData(P+'v2_celebrated',k);
  buzz('success');document.querySelector('.sk-hero')?.classList.add('full');
  setTimeout(()=>window.afaqConfetti?.(70),350);
}
function later(id){
  const s=state(),it=s.p.items.find(x=>x.id===id);if(!it)return;
  const others=s.p.items.filter(x=>x.id!==id).map(x=>({...x,at:C.mod(x.min)}));
  const from=Math.max(s.now+60,it.min+60);
  if(from>s.p.w.sleep-25){toast(t('لم يبقَ وقت بعدها اليوم. جرّب «دقيقتان فقط».','No room left today. Try “Just two minutes”.'));return;}
  const slot=C.arrange([...others,{id,at:null,pref:'any'}],s.p.w,from).find(x=>x.id===id);
  move({[id]:slot.min});buzz('tap');toast(t('نقلناها إلى ','Moved to ')+fmt(slot.min));
}
function move(map){
  const k=todayKey(),cur=getData(KS.today,{}),at=cur.date===k?{...cur.at}:{};
  for(const [id,m] of Object.entries(map))at[id]=C.toHm(m);
  setData(KS.today,{date:k,at});render();
}
function replan(){
  const s=state(),late=s.p.items.filter(x=>!x.done&&x.min<s.now-45);
  if(!late.length)return;
  const next=C.rearrange(s.p.items,s.p.w,s.now),moved=next.filter(x=>x.moved);
  if(s.p.w.sleep-s.now<30){toast(t('اقترب موعد نومك. اختم يومك، وغدًا بداية جديدة.','Bedtime is close. Close your day and start fresh tomorrow.'));return;}
  const sh=sheet('<h3>'+t('ترتيب جديد لما بقي','A new plan for what’s left')+'</h3><p class="sub">'+t('وزّعنا خطواتك على وقت فراغك من الآن حتى نومك. ','We spread your steps over the free time between now and bedtime. The day isn’t lost.')+'</p><ol class="sk-plan">'+next.map(x=>'<li><bdi>'+fmt(x.min)+'</bdi><span>'+I(iconOf(x.id))+esc(E.label(x.id))+'</span>'+(x.moved?'<em>'+t('نُقلت','moved')+'</em>':'')+'</li>').join('')+'</ol><div class="btn-row"><button type="button" class="btn btn-primary" data-ok>'+t('اعتمد الترتيب','Use this plan')+'</button></div><button type="button" class="sk-quiet" data-rescue>'+t('يومي صعب، خفّف خطواتي','Hard day, lighten my steps')+'</button>');
  sh.querySelector('[data-ok]').onclick=()=>{afaqCloseTopSheet();move(Object.fromEntries(moved.map(x=>[x.id,x.min])));buzz('success');};
  sh.querySelector('[data-rescue]').onclick=()=>{afaqCloseTopSheet();afaqP4Rescue();};
}
const toast=m=>showToast(m);
function sheet(html,cls=''){const sh=afaqOpenSheet(html);sh.classList.add('sk-sheet');if(cls)sh.classList.add(cls);sh.setAttribute('role','dialog');sh.setAttribute('aria-modal','true');sh.tabIndex=-1;sh.focus({preventScroll:true});return sh;}
window.skySheet=sheet;

/* ---------- a step, opened ---------- */
function openHabit(id){
  const k=todayKey(),s=state(),it=s.p.items.find(x=>x.id===id),r=E.rate(id,30),str=E.strength(id),best=E.bestStreak(id),st=E.streak(id),done=E.doneOn(id,k);
  const days=Array.from({length:14},(_,i)=>{const d=keyAdd(k,i-13),x=E.status(id,d);return '<i class="'+(E.doneOn(id,d)?'d':x==='missed'?'m':'r')+(i===13?' t':'')+'"></i>';}).join('');
  const sh=sheet('<div class="h-head"><span class="l-ic">'+I(iconOf(id))+'</span><div><h3>'+esc(E.label(id))+'</h3><small>'+esc(E.freqText?.(E.sched(id))||'')+(it?' · <bdi>'+fmt(it.min)+'</bdi>':'')+'</small></div></div>'+
    '<div class="h-14" role="img" aria-label="'+esc(t('آخر 14 يومًا','Last 14 days'))+'">'+days+'</div>'+
    '<div class="h-num"><div><b class="num">'+st+'</b><span>'+t('السلسلة الآن','Streak now')+'</span></div><div><b class="num">'+best+'</b><span>'+t('أطول سلسلة','Longest')+'</span></div><div><b class="num">'+(r.pct===null?'–':r.pct+'<small>%</small>')+'</b><span>'+t('آخر 30 يومًا','Last 30 days')+'</span></div><div><b class="num">'+str+'</b><span>'+t('قوة العادة','Strength')+'</span></div></div>'+
    (it&&!done?'<label class="h-time"><span>'+t('موعدها لهذا اليوم فقط','Time, today only')+'</span><input type="time" value="'+C.toHm(it.min)+'"></label>':'')+
    '<div class="btn-row"><button type="button" class="btn btn-primary" data-do>'+(done?t('تراجع عن الإنجاز','Undo'):t('أنجزتها','Done'))+'</button>'+(done?'':'<button type="button" class="btn btn-outline" data-two2>'+t('دقيقتان فقط','Two minutes')+'</button>')+'</div>'+
    '<div class="h-more"><button type="button" data-sched>'+I('calendar')+'<span>'+t('التكرار والتذكير','Repeat and reminder')+'</span>'+I('chevron','flip')+'</button><button type="button" data-stats>'+I('chart')+'<span>'+t('تحليل العادة','Habit analysis')+'</span>'+I('chevron','flip')+'</button></div>');
  sh.querySelector('[data-do]').onclick=()=>{afaqCloseTopSheet();tap(id);};
  const two=sh.querySelector('[data-two2]');if(two)two.onclick=()=>{afaqCloseTopSheet();twoMinutes(id);};
  const ti=sh.querySelector('input[type=time]');if(ti)ti.onchange=()=>{const m=C.toMin(ti.value);if(m===null)return;afaqCloseTopSheet();move({[id]:m});toast(t('تغيّر موعدها لهذا اليوم فقط','Changed for today only'));};
  sh.querySelector('[data-sched]').onclick=()=>{afaqCloseTopSheet();afaqP3Schedule(id);};
  sh.querySelector('[data-stats]').onclick=()=>{afaqCloseTopSheet();go('habit-stats');window.afaqP3StatsPick?.(id);};
}
window.skyHabit=openHabit;

/* ---------- full-screen moments ---------- */
function stage(cls,min){
  const el=document.createElement('section');el.className='sk-stage '+cls;el.setAttribute('role','dialog');el.setAttribute('aria-modal','true');el.tabIndex=-1;
  document.body.append(el);const s=paintSky(el,min,P4.prayerToday());bars(s.top,s.near);
  const others=[...document.body.children].filter(e=>e!==el&&!['SCRIPT','STYLE'].includes(e.tagName)&&!e.inert);others.forEach(e=>e.inert=true);
  history.state;
  let closed=false;
  el.close=()=>{if(closed)return;closed=true;others.forEach(e=>e.inert=false);el.classList.add('bye');setTimeout(()=>el.remove(),calm()?0:320);stages.splice(stages.indexOf(el),1);el.onleave?.();
    barsBack();};
  new MutationObserver(()=>clearStars(el)).observe(el,{childList:true});
  stages.push(el);el.focus({preventScroll:true});requestAnimationFrame(()=>el.classList.add('in'));
  return el;
}
const stages=[];
window.skyStage=stage;
window.skyCloseStage=()=>{const el=stages[stages.length-1];if(!el)return false;el.close();return true;};
/* the back button closes a moment before it leaves the screen */
const _closeTop=window.afaqCloseTopSheet;
window.afaqCloseTopSheet=()=>_closeTop()||window.skyCloseStage();
const stDunes='<svg class="st-dunes" viewBox="0 0 360 150" preserveAspectRatio="none" aria-hidden="true"><path fill="var(--far)" d="M0 52C60 14 120 16 176 44S286 70 360 26V150H0Z"/><path fill="var(--near)" d="M0 88C52 58 104 62 158 82S276 108 360 66V150H0Z"/></svg>';
const shell=(body,back=true)=>stDunes+'<div class="st-sky" aria-hidden="true">'+STARS.map(([x,y,r,o])=>'<i style="left:'+x.toFixed(1)+'%;top:'+y.toFixed(1)+'%;width:'+(r*2).toFixed(1)+'px;height:'+(r*2).toFixed(1)+'px;opacity:'+o.toFixed(2)+'"></i>').join('')+'</div>'+(back?'<button type="button" class="st-x" data-x aria-label="'+t('إغلاق','Close')+'">'+I('close')+'</button>':'')+'<div class="st-body">'+body+'</div>';
window.skyShell=shell;

/* two minutes: the smallest version of a step, with the sun rising over it */
function twoMinutes(id){
  const el=stage('two',C.DEFAULT_PT.fajr+40),total=120;let left=total,timer=0,start=Date.now();
  el.innerHTML=shell('<div class="two-ring"><svg viewBox="0 0 220 220" aria-hidden="true"><circle cx="110" cy="110" r="100"/><circle class="v" cx="110" cy="110" r="100" stroke-dasharray="628.3" stroke-dashoffset="628.3"/></svg><b class="num" role="timer">2:00</b></div><h2>'+esc(E.label(id))+'</h2><p>'+t('دقيقتان فقط. ابدأ، ولك أن تتوقف بعدها أو تكمل.','Just two minutes. Start, then stop or keep going.')+'</p><button type="button" class="st-go" data-done>'+t('أنجزتها','I did it')+'</button>');
  const ring=el.querySelector('.v'),num=el.querySelector('.num');
  const finish=()=>{clearInterval(timer);el.close();if(!E.doneOn(id,todayKey())){const g=E.goalFor(id,todayKey());if(g&&g.amount>1)E.setDone(id,todayKey(),true);else return tap(id);justDone=id;render();window.dispatchEvent(new CustomEvent('afaq:done',{detail:id}));P4.syncAlarms();}};
  timer=setInterval(()=>{left=total-Math.floor((Date.now()-start)/1000);if(left<0)left=0;num.textContent=Math.floor(left/60)+':'+String(left%60).padStart(2,'0');ring.style.strokeDashoffset=(628.3*left/total).toFixed(1);paintSky(el,C.DEFAULT_PT.fajr+40+(1-left/total)*190);if(!left){clearInterval(timer);buzz('success');el.querySelector('p').textContent=t('انتهت الدقيقتان. أحسنت البداية.','Two minutes are up. Well begun.');}},500);
  el.onleave=()=>clearInterval(timer);
  el.querySelector('[data-x]').onclick=()=>el.close();el.querySelector('[data-done]').onclick=finish;
}

/* opening and closing the day */
const checkin=()=>{if(getData(K.CHECKIN,null)!==todayKey()){setData(K.CHECKIN,todayKey());reward(20);}};
const setRite=n=>setData(KS.rite,{...getData(KS.rite,{}),[n]:todayKey()});
function adoptTomorrow(){
  const n=getData(KS.next,null),k=todayKey(),cur=getData(P+'v2_intent',{});
  if(n&&n.date===k&&n.text&&cur.date!==k)setData(P+'v2_intent',{date:k,text:n.text});
}
function openDay(){
  const k=todayKey(),el=stage('dawn',Math.round((C.DEFAULT_PT.sunrise+C.DEFAULT_PT.fajr)/2)+50);let step=0,energy=getData(P+'v2_energy',{})[k]||0;
  const cur=getData(P+'v2_intent',{}),todo=getTodos().filter(x=>!x.done).slice(-3).map(x=>x.text);let text=cur.date===k?cur.text:'';
  const save=()=>{const v=(el.querySelector('#skIntent')?.value||'').trim();if(v){const first=cur.date!==k;setData(P+'v2_intent',{date:k,text:v});if(first)reward(5);text=v;}};
  const ES=()=>[t('منهك','Drained'),t('منخفضة','Low'),t('متوسطة','Steady'),t('جيدة','Good'),t('عالية','High')];
  const paint=()=>{
    const s=planFor(k);
    const body=step===0?'<h2>'+t('كيف طاقتك الآن؟','How is your energy?')+'</h2><p>'+t('تساعدك على اختيار يومك في الخطوة التالية، ثم نريك كيف ترتبط بإنجازك.','It helps you choose your day next, and later we show how it links to what you get done.')+'</p><div class="st-energy">'+ES().map((l,i)=>'<button type="button" data-e="'+(i+1)+'" aria-pressed="'+(energy===i+1)+'"><i style="--r:'+(12+i*5)+'px"></i><span>'+l+'</span></button>').join('')+'</div>'
      :step===1?'<h2>'+t('ما نوع يومك؟','What kind of day is it?')+'</h2><p>'+t('نرتّب خطواتك حول دوامك وراحتك.','Steps are placed around your work and rest.')+'</p><div class="st-pick">'+[['work',t('يوم دوام','Work day'),'work'],['off',t('يوم إجازة','Day off'),'sun'],['tired',t('أريده يومًا خفيفًا','Keep it light'),'leaf']].map(([m,l,i])=>'<button type="button" data-m="'+m+'" aria-pressed="'+(E.dayMode(k)===m)+'">'+I(i)+'<span>'+l+'</span></button>').join('')+'</div>'+(energy&&energy<=2?'<p class="st-hint">'+t('طاقتك منخفضة اليوم، والخطوات الصغيرة تُحتسب كاملة في سلسلتك.','Your energy is low. Small steps still keep your streak.')+'</p>':'')
      :step===2?'<h2>'+t('ما أهم شيء اليوم؟','What matters most today?')+'</h2><p>'+t('أمر واحد فقط. إن أنجزته، فقد نجح يومك.','One thing only. If it’s done, the day is a success.')+'</p><input id="skIntent" maxlength="90" value="'+esc(text)+'" placeholder="'+t('اكتب أولويتك…','Write your priority…')+'" autocomplete="off">'+(todo.length?'<div class="st-chips">'+todo.map(x=>'<button type="button" data-fill>'+esc(x)+'</button>').join('')+'</div>':'')
      :'<h2>'+t('هذا يومك','This is your day')+'</h2><p>'+(text?t('الأهم: ','First: ')+esc(text):t('رتّبنا خطواتك على وقت فراغك.','Your steps are placed in your free time.'))+'</p><ol class="sk-plan light">'+s.items.map((x,i)=>'<li style="--i:'+i+'"><bdi>'+fmt(x.min)+'</bdi><span>'+I(iconOf(x.id))+esc(E.label(x.id))+'</span></li>').join('')+'</ol>';
    el.innerHTML=shell('<div class="st-dots" aria-hidden="true">'+[0,1,2,3].map(i=>'<i class="'+(i<=step?'on':'')+'"></i>').join('')+'</div>'+body+'<button type="button" class="st-go" data-next>'+(step===3?t('لنبدأ','Let’s begin'):step===0&&!energy?t('تخطَّ','Skip'):t('التالي','Next'))+'</button>');
    el.querySelector('[data-x]').onclick=()=>{save();el.close();render();};
    el.querySelectorAll('[data-e]').forEach(b=>b.onclick=()=>{energy=+b.dataset.e;const m=getData(P+'v2_energy',{});m[k]=energy;setData(P+'v2_energy',m);buzz('tap');paint();});
    el.querySelectorAll('[data-m]').forEach(b=>b.onclick=()=>{const m=b.dataset.m;buzz('tap');
      if(m==='tired'&&E.dayMode(k)!=='tired'){if(P4.rescuesLeft()<=0){toast(t('استخدمت اليومين المخفّفين لهذا الشهر. «دقيقتان فقط» متاحة دائمًا.','Both light days are used this month. “Two minutes” is always available.'));return;}if(!pro()){const u=getData(P+'rescue_uses',{}),mk=k.slice(0,7);u[mk]=(u[mk]||0)+1;setData(P+'rescue_uses',u);}}
      P4.setMode(k,m);P4.syncAlarms();paint();});
    el.querySelectorAll('[data-fill]').forEach(b=>b.onclick=()=>{el.querySelector('#skIntent').value=b.textContent;buzz('tap');});
    el.querySelector('[data-next]').onclick=()=>{if(step===2)save();if(step===3){setRite('open');checkin();el.close();buzz('success');arrived=false;render();return;}step++;paint();};
    const h=el.querySelector('h2');h.tabIndex=-1;h.focus({preventScroll:true});
  };
  paint();
}
function closeDay(){
  const k=todayKey(),el=stage('dusk',C.DEFAULT_PT.maghrib+38);let step=0,good='',plan='',mood=getData(K.MOOD_HISTORY,{})[k]||'';
  const nx=getData(KS.next,{}),tom=keyAdd(k,1);if(nx.date===tom)plan=nx.text;
  const MO=['happy','grateful','calm','busy','tired','anxious','sad','angry'],names=()=>MO.map(id=>MOODS_DATA[currentLang()].find(x=>x.id===id)).filter(Boolean);
  const missed=()=>planFor(k).items.filter(x=>!x.done);const first=missed().map(x=>x.id);
  const keep=()=>{good=(el.querySelector('#skGood')?.value??good);plan=(el.querySelector('#skPlan')?.value??plan);};
  const paint=()=>{
    const s=planFor(k),d=s.items.filter(x=>x.done).length;
    const body=step===0?'<h2>'+(first.length?t('هل أنجزت شيئًا ولم تسجّله؟','Did you do any of these?'):t('أنجزت كل خطواتك','You did every step'))+'</h2><p>'+(first.length?t('اضغط على ما أنجزته اليوم. يمكنك البدء من جديد غدًا.','Tap what you did. The rest waits for tomorrow, no blame.'):t('أتممت جميع عادات اليوم.','A full day joins your sky.'))+'</p><div class="st-pick">'+first.map(id=>'<button type="button" data-h="'+esc(id)+'" aria-pressed="'+E.doneOn(id,k)+'">'+I(iconOf(id))+'<span>'+esc(E.label(id))+'</span></button>').join('')+'</div>'
      :step===1?'<h2>'+t('كيف كان يومك؟','How was your day?')+'</h2><div class="st-moods">'+names().map(m=>'<button type="button" data-mood="'+m.id+'" aria-pressed="'+(mood===m.id)+'"><span aria-hidden="true">'+(window.AFAQ_MOOD_EMOJI?.[m.id]||'')+'</span>'+esc(m.label)+'</button>').join('')+'</div>'
      :step===2?'<h2>'+t('شيء جميل حدث اليوم','One good thing today')+'</h2><p>'+t('يُحفظ في دفتر امتنانك.','Saved in your gratitude journal.')+'</p><input id="skGood" maxlength="160" value="'+esc(good)+'" autocomplete="off" placeholder="'+t('مهما كان صغيرًا…','However small…')+'"><h2 class="two">'+t('وأهم ما في غدك؟','And tomorrow’s priority?')+'</h2><input id="skPlan" maxlength="90" value="'+esc(plan)+'" autocomplete="off" placeholder="'+t('أمر واحد تبدأ به…','One thing to start with…')+'">'
      :'<div class="st-end"><div class="st-tile">'+window.skyTile(k)+'</div><h2>'+t('حُفظ ملخّص يومك','Your day joined your sky')+'</h2><p>'+(s.items.length?t('أنجزت ','You did ')+d+t(' من ',' of ')+s.items.length+t('. نم مرتاحًا.','. Rest well.'):t('نم مرتاحًا.','Rest well.'))+'</p></div>';
    el.innerHTML=shell('<div class="st-dots" aria-hidden="true">'+[0,1,2,3].map(i=>'<i class="'+(i<=step?'on':'')+'"></i>').join('')+'</div>'+body+'<button type="button" class="st-go" data-next>'+(step===3?t('تصبح على خير','Good night'):t('التالي','Next'))+'</button>');
    el.querySelector('[data-x]').onclick=()=>{keep();save();el.close();render();};
    el.querySelectorAll('[data-h]').forEach(b=>b.onclick=()=>{const id=b.dataset.h,on=!E.doneOn(id,k);E.setDone(id,k,on);buzz(on?'success':'tap');b.setAttribute('aria-pressed',String(on));});
    el.querySelectorAll('[data-mood]').forEach(b=>b.onclick=()=>{mood=b.dataset.mood;const h=getData(K.MOOD_HISTORY,{}),f=!h[k];h[k]=mood;setData(K.MOOD_HISTORY,h);if(f)reward(5);buzz('tap');paint();});
    el.querySelector('[data-next]').onclick=()=>{keep();if(step===2){save();setRite('close');checkin();P4.syncAlarms();}if(step===3){el.close();buzz('success');render();return;}step++;paint();};
    const h=el.querySelector('h2');h.tabIndex=-1;h.focus({preventScroll:true});
  };
  let saved=false;
  const save=()=>{if(good.trim()&&!saved){const g=getData(K.GRATITUDE,[]);g.unshift({date:k,text:good.trim()});setData(K.GRATITUDE,g);window.updateGratitudeStreak?.();reward(5);saved=true;}if(plan.trim())setData(KS.next,{date:tom,text:plan.trim()});};
  paint();
}
window.skyOpenDay=openDay;window.skyCloseDay=closeDay;

/* ---------- day type ---------- */
function modeSheet(){
  const cur=E.dayMode(todayKey()),M=MODES(),row=(m,note,lock)=>'<button type="button" data-set="'+m+'" aria-pressed="'+(cur===m)+'">'+I(M[m][1])+'<span><b>'+esc(M[m][0])+'</b><small>'+note+'</small></span>'+(cur===m?I('check'):lock&&!pro()?'<em>'+t('برو','Pro')+'</em>':'')+'</button>';
  const sh=sheet('<h3>'+t('ما نوع يومك؟','What kind of day is it?')+'</h3><p class="sub">'+t('تتغيّر خطواتك وأوقاتها بحسب يومك.','Your steps and their times follow your day.')+'</p><div class="sk-opts">'+
    row('work',t('تُرتَّب الخطوات حول ساعات دوامك','Steps go around your working hours'))+row('off',t('وقتك كله لك','All your time is yours'))+
    row('tired',pro()?t('أهداف أبسط لعاداتك، وتُحتسب كاملة','Smaller versions that still count'):t('أهداف أبسط لعاداتك، مرتان في الشهر مجانًا','Smaller versions, twice a month free'))+
    row('excused',t('مرض أو ظرف: لا شيء مطلوب، وسلاسلك محفوظة','Sick or an emergency: nothing due, streaks safe'))+
    row('travel',t('ما تختاره للسفر فقط','Only what you chose for travel'),true)+row('night',t('يومك يتبع مناوبتك الليلية','Your day follows the night shift'),true)+row('busy',t('أهداف أخف في الأيام المزدحمة','Lighter targets on busy days'),true)+
    '</div><div class="h-more"><button type="button" data-rh>'+I('clock')+'<span>'+t('أوقات استيقاظي ونومي ودوامي','My waking, sleep and work hours')+'</span>'+I('chevron','flip')+'</button><button type="button" data-shift>'+I('swap')+'<span>'+t('جدول المناوبات','Shift rotation')+'</span>'+(pro()?'':'<em>'+t('برو','Pro')+'</em>')+I('chevron','flip')+'</button></div>');
  sh.querySelectorAll('[data-set]').forEach(b=>b.onclick=()=>{const m=b.dataset.set;afaqCloseTopSheet();if(m===cur)return;
    if(m==='excused'){P4.setMode(todayKey(),'excused');toast(t('سجّلنا عذر اليوم، وسلاسلك في أمان.','Excused today. Your streaks are safe.'));E.refreshAll();P4.syncAlarms();return;}
    if(['excused','tired'].includes(cur)&&(m==='work'||m==='off')){P4.setMode(todayKey(),m);E.refreshAll();P4.syncAlarms();return;}
    afaqP4Mode(m);});
  sh.querySelector('[data-rh]').onclick=()=>{afaqCloseTopSheet();rhythmSheet();};
  sh.querySelector('[data-shift]').onclick=()=>{afaqCloseTopSheet();afaqP4ShiftSetup();};
}
/* ---------- waking, sleep and work ---------- */
function rhythmSheet(){
  const p={chosen:[],wake:'06:30',mode:'work',start:'08:00',end:'16:00',...getData(P+'start_profile',{})};if(!p.sleep)p.sleep=C.toHm((C.toMin(p.wake)??390)+960);
  const n={wake:'15:00',sleep:'08:30',start:'19:00',end:'07:00',...(p.night||{})};let nights=!!p.night;
  const f=(id,l,v)=>'<label class="h-time"><span>'+l+'</span><input type="time" id="'+id+'" value="'+esc(v)+'"></label>';
  const sh=sheet('<div id="skRh"></div>');
  const paint=()=>{sh.querySelector('#skRh').innerHTML='<h3>'+t('أوقات يومك','Your day’s hours')+'</h3><p class="sub">'+t('من هذه الأوقات يُرسم قوس يومك، وحولها تُوزَّع خطواتك.','They draw your arc, and your steps are placed around them.')+'</p>'+f('rW',t('أستيقظ','I wake up'),p.wake)+f('rS',t('أنام','I go to sleep'),p.sleep)+
    '<div class="sk-seg" role="group">'+[['work',t('دوام ثابت','Fixed hours')],['shifts',t('مناوبات','Shifts')],['none',t('دون دوام','No work')]].map(([m,l])=>'<button type="button" data-w="'+m+'" aria-pressed="'+(p.mode===m)+'">'+l+'</button>').join('')+'</div>'+
    (p.mode==='none'?'':f('rA',t('يبدأ الدوام','Work starts'),p.start)+f('rB',t('ينتهي الدوام','Work ends'),p.end))+
    (p.mode==='shifts'?'<button type="button" class="sk-opt1" data-n aria-pressed="'+nights+'">'+I('moon')+'<span>'+t('أعمل في مناوبات ليلية بأوقات مختلفة','I also work nights, at other hours')+'</span>'+(nights?I('check'):'')+'</button>'+(nights?f('nW',t('الاستيقاظ قبل المناوبة','Wake before a night shift'),n.wake)+f('nA',t('بداية المناوبة الليلية','Night shift starts'),n.start)+f('nB',t('نهاية المناوبة الليلية','Night shift ends'),n.end)+f('nS',t('النوم بعد المناوبة','Sleep after it'),n.sleep):''):'')+
    '<p class="sk-err" role="alert"></p><div class="btn-row"><button type="button" class="btn btn-primary" data-ok>'+t('حفظ','Save')+'</button></div>';
    sh.querySelectorAll('[data-w]').forEach(b=>b.onclick=()=>{read();p.mode=b.dataset.w;buzz('tap');paint();});
    const nb=sh.querySelector('[data-n]');if(nb)nb.onclick=()=>{read();nights=!nights;buzz('tap');paint();};
    sh.querySelector('[data-ok]').onclick=save;};
  const v=id=>sh.querySelector('#'+id)?.value;
  const read=()=>{p.wake=v('rW')||p.wake;p.sleep=v('rS')||p.sleep;p.start=v('rA')||p.start;p.end=v('rB')||p.end;n.wake=v('nW')||n.wake;n.start=v('nA')||n.start;n.end=v('nB')||n.end;n.sleep=v('nS')||n.sleep;};
  const save=()=>{read();const err=sh.querySelector('.sk-err');
    if(p.wake===p.sleep){err.textContent=t('اختر وقتين مختلفين للنوم والاستيقاظ.','Waking and sleep times are the same.');return;}
    if(p.mode!=='none'&&p.start===p.end){err.textContent=t('اختر وقتين مختلفين لبداية الدوام ونهايته.','Work starts and ends at the same time.');return;}
    const q={...p};if(nights&&p.mode==='shifts')q.night=n;else delete q.night;
    setData(P+'start_profile',q);afaqCloseTopSheet();buzz('success');arrived=false;E.refreshAll();toast(t('حُفظت أوقات يومك','Your hours are saved'));};
  paint();
}
window.skyRhythm=rhythmSheet;

function moodSheet(){
  const k=todayKey(),list=MOODS_DATA[currentLang()];let cur=getData(K.MOOD_HISTORY,{})[k],en=getData(P+'v2_energy',{})[k]||0;
  const sh=sheet('<div id="skMood"></div>');
  const paint=()=>{const m=list.find(x=>x.id===cur),ad=m?(Array.isArray(m.advice)?m.advice[new Date().getDate()%m.advice.length]:m.advice):'';
    sh.querySelector('#skMood').innerHTML='<h3>'+t('كيف تشعر الآن؟','How do you feel?')+'</h3><div class="sk-moods">'+list.slice(0,10).map(x=>'<button type="button" data-mood="'+x.id+'" aria-pressed="'+(cur===x.id)+'"><span aria-hidden="true">'+(AFAQ_MOOD_EMOJI[x.id]||'🙂')+'</span>'+esc(x.label)+'</button>').join('')+'</div>'+
    '<h4>'+t('وطاقتك؟','And your energy?')+'</h4><div class="sk-en">'+[1,2,3,4,5].map(n=>'<button type="button" data-en="'+n+'" aria-pressed="'+(en===n)+'" aria-label="'+n+'/5"><i style="--r:'+(8+n*3)+'px"></i></button>').join('')+'</div>'+(ad?'<p class="sk-adv">'+esc(ad)+'</p>':'')+'<div class="btn-row"><button type="button" class="btn btn-primary" data-ok>'+t('تم','Done')+'</button></div>';
    sh.querySelectorAll('[data-mood]').forEach(b=>b.onclick=()=>{const h=getData(K.MOOD_HISTORY,{}),f=!h[k];cur=b.dataset.mood;h[k]=cur;setData(K.MOOD_HISTORY,h);if(f)reward(5);buzz('tap');paint();});
    sh.querySelectorAll('[data-en]').forEach(b=>b.onclick=()=>{const h=getData(P+'v2_energy',{});en=+b.dataset.en;h[k]=en;setData(P+'v2_energy',h);buzz('tap');paint();});
    sh.querySelector('[data-ok]').onclick=()=>{afaqCloseTopSheet();skyRender();};};
  paint();
}
window.skyMood=moodSheet;
function intentSheet(){
  const k=todayKey(),cur=getData(P+'v2_intent',{}),v=cur.date===k?cur.text:'';
  const sh=sheet('<h3>'+t('أهم ما لديك اليوم','What matters most today')+'</h3><input id="skInt" type="text" maxlength="90" value="'+esc(v)+'" autocomplete="off"><div class="btn-row"><button type="button" class="btn btn-primary" data-ok>'+t('حفظ','Save')+'</button>'+(v?'<button type="button" class="btn btn-outline" data-del>'+t('إزالة','Remove')+'</button>':'')+'</div>');
  sh.querySelector('[data-ok]').onclick=()=>{const x=sh.querySelector('#skInt').value.trim();if(x)setData(P+'v2_intent',{date:k,text:x});afaqCloseTopSheet();skyRender();};
  const d=sh.querySelector('[data-del]');if(d)d.onclick=()=>{setData(P+'v2_intent',{});setData(KS.next,null);afaqCloseTopSheet();skyRender();};
}

/* ---------- taps ---------- */
document.addEventListener('click',e=>{
  const b=e.target.closest('[data-sky],[data-tap],[data-later],[data-two],[data-open],[data-todo],[data-dot],[data-day]');if(!b||b.closest('#p3Hub'))return;
  const d=b.dataset;
  if(d.tap)return tap(d.tap);if(d.later)return later(d.later);if(d.two)return twoMinutes(d.two);if(d.open)return openHabit(d.open);if(d.dot)return openHabit(d.dot);
  if(d.day)return window.skyDay?.(d.day);
  if(d.todo){if(b.dataset.busy)return;b.dataset.busy='1';const li=b.closest('li');b.setAttribute('aria-checked','true');buzz('success');li?.classList.add('gone');setTimeout(()=>{toggleTodo(+d.todo);skyRender();},calm()?0:260);return;}
  const f={short:()=>{const it=state().left[0];if(it)twoMinutes(it.id);else skyRender();},dates:()=>window.afaqDates(),garden:()=>window.hzOpen('garden'),hideWeek:()=>{setData(P+'week_hidden',true);b.closest('.sky-week')?.remove();},mode:modeSheet,rhythm:rhythmSheet,habits:()=>go('habit'),close:closeDay,open:openDay,replan,intent:intentSheet,mood:moodSheet,focus:()=>go('pomodoro'),path:()=>goTab('insights'),todos:()=>go('todos'),tips:()=>go('tips-library'),book:()=>afaqOpenDailyBook(),
    sharetip:()=>afaqV2ShareText($('.sk-quote p')?.textContent||''),water:()=>{const w=getData(K.WATER,{date:todayKey(),cups:0}),n=w.date===todayKey()?w.cups||0:0;if(n>=8)return go('water');buzz('tap');if(w.date!==todayKey())setData(K.WATER,{date:todayKey(),cups:0});triggerWaterCup(n+1);skyRender();if(n+1===8)toast(t('اكتملت أكواب اليوم','All eight cups done'));}}[d.sky];
  f?.();
});
document.addEventListener('submit',e=>{
  if(e.target.dataset.skyForm!=='todo')return;e.preventDefault();
  const i=$('#skTodo'),v=i.value.trim();if(!v){i.focus();return;}
  const l=getTodos();l.push({text:v,done:false,createdAt:Date.now()});setTodos(l);i.value='';reward(2);render();$('#skTodo').focus();
});
window.addEventListener('afaq:done',e=>{hintNext=getData(P+'hz_links',{})[e.detail]||'';if(hintNext&&E.doneOn(hintNext,todayKey()))hintNext='';if(hintNext)skyRender();});
window.addEventListener('afaq:month',()=>skyRender());
/* keep the sky in step with the clock while the screen is open */
setInterval(()=>{if(!document.hidden&&navStack[navStack.length-1]==='home'&&!document.querySelector('.v2-sheet.show,.sk-stage')&&document.activeElement?.id!=='skTodo')render();},60000);

/* ---------- navigation ---------- */
function nav(){
  const n=$('#bottomNav');if(!n)return;n.className='bottom-nav sk-nav';
  const b=(tab,i,l)=>'<button type="button" class="nav-btn" data-tab="'+tab+'" onclick="goTab(\''+tab+'\')">'+I(i)+'<span>'+l+'</span></button>';
  n.innerHTML=b('home','today',t('اليوم','Today'))+b('insights','path',t('مساري','My path'))+'<button type="button" class="v2-fab" id="v2Fab" onclick="skyAdd()" aria-label="'+t('إضافة سريعة','Quick add')+'">'+I('plus')+'</button>'+b('tools','explore',t('استكشف','Explore'))+b('settings','me',t('أنا','Me'));
  const cur=navStack[0];n.querySelectorAll('.nav-btn').forEach(x=>{const on=x.dataset.tab===cur;x.classList.toggle('active',on);if(on)x.setAttribute('aria-current','page');});
}
window.skyAdd=()=>{
  buzz('tap');const a=[['mood','leaf',t('مزاجي','Mood'),moodSheet],['water','droplet',t('كوب ماء','Water'),()=>{const cup=document.querySelector('[data-sky=water]');if(cup)cup.click();else afaqV2AddWater();}],['task','list-check',t('مهمة','Task'),()=>{goTab('home');setTimeout(()=>{$('#skTodo')?.scrollIntoView({block:'center'});$('#skTodo')?.focus();},80);}],
    ['focus','stopwatch',t('تركيز','Focus'),()=>go('pomodoro')],['breathe','bubbles',t('تنفّس','Breathe'),()=>go('breathing')],['grat','flower',t('امتنان','Gratitude'),()=>go('gratitude')],
    ['journal','notebook',t('مذكرة','Journal'),()=>go('journal')],['habit','plus',t('عادة جديدة','New habit'),()=>go('habit')],['rite',rite('open')?'moon':'sun',rite('open')?t('ختام اليوم','Close day'):t('افتتاح اليوم','Open day'),()=>rite('open')?closeDay():openDay()]];
  const sh=sheet('<h3>'+t('ماذا تريد أن تسجّل؟','What would you like to log?')+'</h3><div class="sk-adds">'+a.map(([id,i,l])=>'<button type="button" data-a="'+id+'"><span>'+I(i)+'</span>'+l+'</button>').join('')+'</div>');
  a.forEach(([id,,,f])=>sh.querySelector('[data-a='+id+']').onclick=()=>{afaqCloseTopSheet();f();});
};
window.afaqV2QuickAdd=window.skyAdd;
const TABS=['home','insights','tools','settings'];
const _show=showScreen;
window.showScreen=showScreen=function(name){
  _show(name);const top=TABS.includes(name);
  document.body.classList.toggle('sk-tab',top);document.body.dataset.screen=name;
  barsBack();
};
const _lang=toggleLanguage;
window.toggleLanguage=toggleLanguage=function(){_lang();nav();skyRender();};
const _theme=applyTheme;
window.applyTheme=applyTheme=function(m){_theme(m);barTop='';barsBack();};

/* ---------- boot ---------- */
window.SKY={t,I,PREF,arcSvg,clearStars,dunes,fmt,span,keyAdd,dayName,dateOf,hijri,planFor,rhythm,paintSky,sheet,stage,shell,buzz,pro,toast,iconOf,count,steps,clock,isDark,esc,rite,calm,has,bridge};
function boot(){
  nav();document.body.classList.add('sk','sk-tab');document.body.dataset.screen='home';
  try{if(navStack[navStack.length-1]==='home')render();}finally{document.documentElement.classList.add('rdy');}
  requestAnimationFrame(()=>requestAnimationFrame(()=>bridge()?.homePainted?.()));
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)setTimeout(()=>skyRender(),0);});
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>setTimeout(boot,0));else boot();
})();
