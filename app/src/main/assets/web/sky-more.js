/* ============================================================
   آفاق 3 — «استكشف» و«أنا» والمكتبة والنصائح ولوحة العادات
   يقرأ البيانات نفسها ويستدعي الأدوات نفسها؛ لا يغيّر أي مفتاح موجود.
   ============================================================ */
(()=>{
'use strict';
const S=window.SKY,C=window.SkyCore||SkyCore,{t,I,esc,sheet,buzz,pro,toast,has,bridge,paintSky,count,fmt}=S;
const E=window.AFAQ_P3,P4=window.AFAQ_P4;
const AR=()=>currentLang()==='ar',$=(s,r)=>(r||document).querySelector(s),$$=(s,r)=>[...(r||document).querySelectorAll(s)];
const top=()=>navStack[navStack.length-1];
const PROTAG=()=>'<em>'+t('برو','Pro')+'</em>';
const row=(d,icon,title,sub,end)=>'<button type="button" '+d+'>'+I(icon)+'<span><b>'+title+'</b>'+(sub?'<small>'+sub+'</small>':'')+'</span>'+(end===undefined?'':end)+I('chevron','flip')+'</button>';
const grad=min=>{const s=C.skyAt(min,P4.prayerToday());return 'background:linear-gradient(180deg,'+s.top+','+s.mid+' 48%,'+s.low+' 80%,'+s.horizon+')';};
/* Arabic search ignores diacritics and the letters people mix up */
const plain=s=>String(s||'').toLowerCase().replace(/[\u064B-\u0652\u0640]/g,'').replace(/[أإآ]/g,'ا').replace(/ى/g,'ي').replace(/ة/g,'ه').replace(/ؤ/g,'و').replace(/ئ/g,'ي');

/* ---------- every tool, in the words people look for ---------- */
const TOOLS=()=>[
  ['open','sun',t('افتتاح اليوم','Open the day'),t('طاقتك ونوع يومك وأهم ما فيه','Energy, day type and one priority'),()=>skyOpenDay()],
  ['routine','list-check',t('روتين الصباح والمساء','Morning and evening routine'),t('خطوات ثابتة تبدأ بها يومك وتنهيه','Set steps to start and end the day'),'routine'],
  ['affirmations','zap',t('عبارات تقوّيك','Affirmations'),t('جملة تقرؤها قبل أن تبدأ','A line to read before you start'),'affirmations'],
  ['daily-tip','sparkle',t('نصيحة اليوم','Tip of the day'),t('فكرة واحدة قابلة للتطبيق','One idea you can use'),'daily-tip'],
  ['water','droplet',t('شرب الماء','Water'),t('أكواب اليوم بلمسة','Today’s cups in a tap'),'water'],
  ['pomodoro','stopwatch',t('مؤقت التركيز','Focus timer'),t('جلسات عمل وفواصل راحة','Work sessions with breaks'),'pomodoro'],
  ['todos','check-circle',t('قائمة المهام','Tasks'),t('ما عليك إنجازه اليوم','What you need to get done'),'todos'],
  ['matrix','grid4',t('مصفوفة الأولويات','Priority matrix'),t('العاجل والمهم وما يمكن تركه','Urgent, important, and what to drop'),'matrix'],
  ['goals','flag',t('أهدافي','My goals'),t('هدف كبير مقسّم إلى خطوات','A big goal split into steps'),'goals'],
  ['challenge','dice',t('تحدٍّ صغير','Small challenge'),t('خطوة خفيفة تفعلها الآن','A light step for right now'),'challenge'],
  ['breathing','bubbles',t('تمرين التنفّس','Breathing'),t('من دقيقة إلى خمس دقائق','One to five minutes'),'breathing'],
  ['mood','leaf',t('مزاجي','Mood'),t('سجّله وشاهد ما يؤثر فيه','Log it and see what moves it'),'mood'],
  ['gratitude','flower',t('دفتر الامتنان','Gratitude journal'),t('أشياء جميلة حدثت اليوم','Good things that happened today'),'gratitude'],
  ['journal','notebook',t('المفكرة','Journal'),t('اكتب ما يدور في ذهنك','Write what is on your mind'),'journal'],
  ['reflection','chat',t('سؤال للتأمل','Reflection question'),t('سؤال واحد تجيب عنه بصدق','One question, answered honestly'),'reflection'],
  ['close','moon',t('ختام اليوم','Close the day'),t('ما أنجزته اليوم وخطوتك الأولى غدًا','What you did, and tomorrow’s first step'),()=>skyCloseDay()],
  ['wheel','wheel',t('عجلة الحياة','Wheel of life'),t('توازن مجالات حياتك في رسم واحد','Your life’s balance in one drawing'),'wheel'],
  ['life-areas','target',t('مجالات الحياة','Life areas'),t('تقييم شامل تعود إليه كل شهر','A full review to revisit monthly'),'life-areas'],
  ['weekly','calendar',t('المراجعة الأسبوعية','Weekly review'),t('ما نجح، وما ستغيّره','What worked, and what to change'),'weekly'],
  ['harvest','trending',t('حصاد الأسبوع','Weekly harvest'),t('قصة أسبوعك من بياناتك','Your week as a story, from your data'),()=>skyHarvest()],
  ['garden','leaf',t('حديقتي','My garden'),t('عاداتك تنمو كلما واظبت','Your habits grow as you keep going'),()=>hzOpen('garden')],
  ['stats','chart',t('إحصاءاتك','Your numbers'),t('أرقامك منذ اليوم الأول','Your numbers since day one'),'stats'],
  ['habit','check',t('لوحة العادات','Habit board'),t('اختر عاداتك وعدّل أيامها','Choose habits and edit their days'),'habit'],
  ['build','today',t('ابنِ يومي','Build my day'),t('روتين كامل من خمسة أسئلة','A full routine from five questions'),()=>afaqP4BuildDay()],
  ['flex-week','swap',t('أسبوعك بطريقتك','Your week, your way'),t('أيام دوام وإجازة وهدف أسبوعي','Work days, days off and weekly goals'),'flex-week'],
  ['shifts','work',t('جدول المناوبات','Shift rotation'),t('نمط يتكرر وحده مهما كان','Any pattern, repeating on its own'),()=>afaqP4ShiftSetup(),1],
  ['chains','chain',t('سلاسل العادات','Habit chains'),t('عادة تذكّرك بالتي تليها','One habit leads to the next'),()=>hzOpen('links')],
  ['habit-builder','pencil',t('عادة مخصّصة','A habit of your own'),t('محفّز وفعل ومكافأة','Cue, action and reward'),'habit-builder'],
  ['habit-stats','chart',t('تحليل العادات','Habit analysis'),t('قوة كل عادة وسلسلتها','Each habit’s strength and streak'),'habit-stats'],
  ['prayer','mosque',t('مواقيت الصلاة','Prayer times'),t('اربط عاداتك بها','Tie your habits to them'),()=>afaqP4PrayerSetup()],
  ['ramadan','moon',t('خطة رمضان','Ramadan plan'),t('ختمتك وصيامك وسحورك','Your khatma, fasting and suhoor'),()=>AfaqMonth.dashboard()],
  ['rescue','shield',t('يوم متعب؟','Rough day?'),t('خفّف يومك دون أن تقطع سلسلتك','Lighten today and keep your streak'),()=>afaqP4Rescue()],
  ['pro-challenges','flag',t('البرامج والتحديات','Programs and challenges'),t('خطوة يومية لمدة أسبوع أو شهر','One step a day, for a week or a month'),'pro-challenges'],
  ['programs','path',t('مسارات قصيرة','Short tracks'),t('تركيز وعادات في أسبوعين','Focus and habits in two weeks'),'programs'],
  ['daily-program','calendar',t('برنامج يومي','Daily program'),t('عودة هادئة أو روتين صباحي','A gentle return or a morning routine'),()=>hzOpen('course')],
  ['library','book-open',t('مكتبة الكتب','Book library'),t('كتب للقراءة والاستماع ومقترحات','Books to read, hear and discover'),'library'],
  ['tips-library','sparkle',t('مكتبة النصائح','Tips library'),t('أفكار قصيرة تتحوّل إلى عادات','Short ideas that become habits'),'tips-library'],
  ['reading','notebook',t('قائمة قراءتي','My reading list'),t('ما تقرؤه الآن وتقييمك له','What you’re reading, and your rating'),'reading'],
  ['achievements','medal',t('الشارات','Badges'),t('ما فتحته وما بقي','Earned, and still to come'),'achievements'],
  ['steps','walk',t('خطواتي ونومي','Steps and sleep'),t('من Health Connect بإذنك','From Health Connect, with your permission'),()=>inHub('[data-hz^=metric-]')],
  ['reports','trending',t('تقارير الشهر والسنة','Month and year reports'),t('إنجازك مقارنًا بما قبله','Your progress against the time before'),()=>inHub('[data-hz=month],[data-hz=compare]'),1],
  ['partner','share',t('شارك إنجازًا','Share a result'),t('عادة واحدة مع شخص يشجّعك','One habit, with someone who cheers you on'),()=>inHub('#hzShare')],
  ['onboarding','compass',t('مجالات تهمّك','Your focus areas'),t('نقترح عليك على أساسها','We suggest things based on them'),'onboarding'],
  ['widget','widget',t('ودجات الشاشة الرئيسية','Home-screen widgets'),t('عاداتك وماؤك ومهامك خارج التطبيق','Habits, water and tasks outside the app'),()=>widgets()],
  ['dates','bell',t('مواعيد التذكير','Reminder times'),t('متى نذكّرك، وهل تصلك','When we remind you, and whether it arrives'),()=>afaqDates()],
  ['rhythm','bed',t('أوقات يومي','My hours'),t('استيقاظك ونومك ودوامك','Waking, sleep and work'),()=>skyRhythm()]
].filter(x=>x[0]!=='steps'||bridge()?.supportsSteps?.());
const WORLDS=()=>[
  ['dawn',402,t('ابدأ','Begin'),t('صباح تعرف فيه وجهتك','A morning with direction'),['open','routine','daily-tip','affirmations','water']],
  ['noon',760,t('أنجز','Do'),t('وقت صافٍ لما يهم','Clear time for what matters'),['pomodoro','todos','matrix','goals','challenge']],
  ['dusk',1052,t('اهدأ','Ease'),t('أعد يومك إلى إيقاعه','Bring the day back to its pace'),['breathing','mood','gratitude','journal','reflection','close']],
  ['night',1290,t('تأمّل','Look back'),t('حياتك من مسافة أبعد','Your life from further away'),['wheel','life-areas','weekly','harvest','garden','stats']]
];
const inHub=q=>{hzOpen('hub');const d=$$('.hz-sheet details').find(x=>x.querySelector(q));if(d){d.open=true;d.scrollIntoView({block:'start'});}};
const SYSTEM=['habit','build','flex-week','shifts','chains','habit-builder','habit-stats'];
const run=id=>{const x=TOOLS().find(y=>y[0]===id);if(!x)return;buzz('tap');typeof x[4]==='string'?go(x[4]):x[4]();};
const toolRows=ids=>{const all=TOOLS();return ids.map(id=>all.find(x=>x[0]===id)).filter(Boolean).map(x=>row('data-x="tool" data-id="'+x[0]+'"',x[1],esc(x[2]),esc(x[3]),x[5]&&!pro()?PROTAG():'')).join('');};
function worldNow(){const k=todayKey(),w=S.rhythm(k),p=C.pos(C.norm(S.clock(),w),w);return p<.22?'dawn':p<.6?'noon':p<.84?'dusk':'night';}

/* ---------- books ---------- */
const INK=[['#123F52','#3F7F86'],['#5A3D5E','#C95F57'],['#0F4A4C','#5E9A7F'],['#7A3E2C','#E39A5C'],['#1B2F55','#5B7BA6'],['#4A4A26','#A79A55'],['#3A293C','#8A6070'],['#8A5D2B','#E0B363']];
const hash=s=>{let h=7;for(const c of String(s))h=(h*31+c.charCodeAt(0))>>>0;return h;};
const cover=(b,big)=>{const h=hash(b.title),[a,z]=INK[h%INK.length],y=58+h%17;return '<span class="bk'+(big?' big':'')+'" style="--a:'+a+';--z:'+z+'" aria-hidden="true"><svg viewBox="0 0 100 60" preserveAspectRatio="xMidYMax slice"><circle cx="'+(22+h%56)+'" cy="'+(y-36)+'" r="8"/><path d="M0 '+(y-24)+'C24 '+(y-40)+' 44 '+(y-34)+' 66 '+(y-24)+'S92 '+(y-18)+' 100 '+(y-28)+'V60H0Z"/></svg><i>'+esc(b.title.replace(/\s*\([^)]*[A-Za-z][^)]*\)/,'')||b.title)+'</i></span>';};
function books(lang,type){
  if(type==='picks')return ((window.AFAQ_BOOKS||{})[lang]||[]).map(([title,author,cat,desc],i)=>({title,author,cat,desc,pick:i,lang}));
  return ((AFAQ_LIBRARY[lang]||{})[type]||[]).map(b=>({title:b.title,author:b.author,cat:b.cat,desc:b.desc,url:b.embedUrl||b.url,source:b.source,audio:type==='audio',lang}));
}
const allBooks=lang=>[...books(lang,'books'),...books(lang,'audio'),...books(lang,'picks')];
let shown=[];
const bookBtn=b=>{shown.push(b);return '<button type="button" class="bk-btn" data-x="book" data-i="'+(shown.length-1)+'" aria-label="'+esc(b.title+(b.author?' · '+b.author:''))+'">'+cover(b)+'<small>'+esc(b.author||'')+'</small></button>';};
function openBook(b){
  const mine=(getData(K.BOOKS,[])||[]).some(x=>(x.title||'').trim()===b.title.trim()),shelf=/hindawi\.org\/books\/?$/.test(b.url||'');
  const sh=sheet('<div class="bk-open">'+cover(b,true)+'<div><h3>'+esc(b.title)+'</h3><p>'+esc(b.author||'')+'</p><small>'+esc(b.cat||'')+(b.source?' · '+esc(b.source):'')+'</small></div></div><p class="bk-desc">'+esc(b.desc||'')+'</p>'+
    (b.url?(shelf?'<p class="sk-fine">'+t('يفتح موقع مكتبة هنداوي، وتبحث فيه عن العنوان.','Opens the Hindawi library site, where you search for the title.')+'</p>':''):'<p class="sk-fine">'+t('ملخص كتبناه بأنفسنا. الكتاب نفسه ليس داخل التطبيق.','A summary we wrote. The book itself is not in the app.')+'</p>')+
    '<div class="btn-row">'+(b.url?'<button type="button" class="btn btn-primary" data-read>'+(b.audio?t('استمع','Listen'):shelf?t('افتح المكتبة','Open the library'):t('اقرأ الآن','Read now'))+'</button>':'')+
    '<button type="button" class="btn '+(b.url?'btn-outline':'btn-primary')+'" data-add '+(mine?'disabled':'')+'>'+(mine?t('في قائمة قراءتك','On your list'):t('أضفه إلى قراءتي','Add to my list'))+'</button></div>');
  const r=sh.querySelector('[data-read]');if(r)r.onclick=()=>{if(navigator.onLine===false)return toast(t('يحتاج الكتاب إلى اتصال بالإنترنت.','This book needs an internet connection.'));afaqCloseTopSheet();afaqOpenViewer(b.url,b.title);};
  sh.querySelector('[data-add]').onclick=()=>{const l=getData(K.BOOKS,[])||[];if(!l.some(x=>(x.title||'').trim()===b.title.trim())){l.push({title:b.title,author:b.author,status:'reading',rating:0});setData(K.BOOKS,l);}buzz('success');afaqCloseTopSheet();toast(t('أُضيف إلى قائمة قراءتك','Added to your reading list'));};
}

/* ---------- Ramadan ---------- */
let ramCache=null;
function toRamadan(){
  const k=todayKey();if(ramCache?.k===k)return ramCache.n;let n=null;
  try{
    const f=new Intl.DateTimeFormat('en-u-ca-islamic-umalqura-nu-latn',{month:'numeric',day:'numeric'});
    if(/^islamic/.test(f.resolvedOptions().calendar))for(let i=0;i<=75;i++){const p=f.formatToParts(S.dateOf(S.keyAdd(k,i)));if(p.find(x=>x.type==='month').value==='9'){n=i;break;}}
  }catch{}
  ramCache={k,n};return n;
}
window.skyRamadanStart=()=>{const n=toRamadan();return n>0?S.keyAdd(todayKey(),n):'';};
function season(){
  const day=window.AfaqMonth?.day(todayKey()),n=toRamadan();if(!day&&n===null)return '';
  const title=day?t('اليوم ','Day ')+day+t(' من رمضان',' of Ramadan'):n===0?t('رمضان بدأ','Ramadan has begun'):t('رمضان بعد ','Ramadan in ')+count(n,'يوم واحد','يومين','أيام','يومًا','day');
  return '<button type="button" class="sk-season" data-x="tool" data-id="ramadan" style="'+grad(1096)+'"><svg viewBox="0 0 360 60" preserveAspectRatio="none" aria-hidden="true"><path d="M0 40C60 12 120 14 176 32S286 52 360 20V60H0Z"/></svg><i aria-hidden="true">'+I('moon')+'</i><span><b>'+title+'</b><small>'+(day?t('افتح ختمتك وخطة يومك.','Open your khatma and today’s plan.'):t('جهّز ختمتك ونومك من الآن. الموعد حسب تقويم أم القرى، وقد يختلف يومًا.','Prepare your khatma and sleep now. Date by the Umm al-Qura calendar, give or take a day.'))+'</small></span></button>';
}

/* ---------- Explore ---------- */
let world='',query='',drawn='';
function programs(){
  const x=E.activeCh(),li=AR()?'ar':'en';
  const list=[...E.CH].sort((a,b)=>(x?.c.id===b.id)-(x?.c.id===a.id)||(b.free?1:0)-(a.free?1:0)||a.days-b.days);
  return list.map(c=>'<button type="button" class="pg" data-x="tool" data-id="pro-challenges" style="'+grad(c.days<=7?402:c.days<=21?880:1062)+'"><strong class="num">'+c.days+'<small>'+t(c.days<=10?'أيام':'يومًا','days')+'</small></strong><b>'+esc(c[li][0])+'</b><span>'+(x?.c.id===c.id?t('جارٍ الآن','In progress'):c.free?t('مجاني','Free'):t('برو','Pro'))+'</span></button>').join('');
}
function explore(){
  const scr=$('#screen-tools');if(!scr)return;const box=holder(scr,'skExplore','sk-explore');
  drawn=currentLang();if(!world)world=worldNow();
  box.innerHTML='<div class="sk-title"><h1>'+t('استكشف','Explore')+'</h1></div><div class="sk-find"><label>'+I('search')+'<input type="search" id="skFind" value="'+esc(query)+'" placeholder="'+t('أداة أو نصيحة أو كتاب','Find a tool, tip or book')+'" autocomplete="off" enterkeyhint="search" aria-label="'+t('بحث','Search')+'"></label></div><div id="skFound" class="sk-flow"></div>';
  found();
}
function found(){
  const el=$('#skFound');if(!el)return;shown=[];
  el.innerHTML=query.trim().length>1?results(plain(query.trim())):shelves();
}
function shelves(){
  const w=WORLDS(),cur=w.find(x=>x[0]===world)||w[0],lang=AR()?'ar':'en',v=TIPS_VAULT[lang],nb=allBooks(lang).length;
  const tips=AR()?AR_DAILY_TIPS:EN_DAILY_TIPS,tip=tips[(hash(todayKey())+3)%tips.length];
  const off=hash(todayKey())%12,shelf=allBooks(lang).filter(b=>!/تصفح|مجموعة|search/.test(b.title)),pick=Array.from({length:Math.min(10,shelf.length)},(_,i)=>shelf[(off*7+i*11)%shelf.length]).filter((b,i,a)=>a.indexOf(b)===i);
  return '<section><div class="wd-grid">'+w.map(([id,m,a,b])=>'<button type="button" class="wd" data-x="world" data-id="'+id+'" aria-pressed="'+(id===cur[0])+'" style="'+grad(m)+'"><svg viewBox="0 0 160 40" preserveAspectRatio="none" aria-hidden="true"><path d="M0 26C28 8 54 10 84 20S134 34 160 14V40H0Z"/></svg><b>'+a+'</b><small>'+b+'</small></button>').join('')+'</div>'+
    '<div class="sk-set" id="skWorld">'+toolRows(cur[4])+'</div></section>'+season()+
    '<section><div class="sk-h"><h2>'+t('برامج خطوة بخطوة','Step-by-step programs')+'</h2>'+link('pro-challenges')+'</div><div class="sk-shelf">'+programs()+'</div></section>'+
    '<section><div class="sk-h"><h2>'+t('المكتبة','Library')+'</h2>'+link('library')+'</div><div class="sk-shelf books">'+pick.map(bookBtn).join('')+'</div><button type="button" class="sk-more" data-x="tool" data-id="library">'+I('book-open')+'<span>'+t(nb+' كتابًا للقراءة والاستماع والاكتشاف',nb+' books to read, hear and discover')+'</span>'+I('chevron','flip')+'</button></section>'+
    '<section class="sk-quote"><div class="sk-h"><h2>'+t('نصائح تصير عادات','Tips that become habits')+'</h2>'+link('tips-library')+'</div><p>'+esc(tip)+'</p><button type="button" class="sk-more" data-x="tool" data-id="tips-library">'+I('sparkle')+'<span>'+(v.items.length>50?t(v.items.length+' نصيحة في '+v.cats.length+' بابًا',v.items.length+' tips in '+v.cats.length+' topics'):t('كل النصائح حسب الباب','All tips by topic'))+'</span>'+I('chevron','flip')+'</button></section>'+
    '<section><div class="sk-h"><h2>'+t('نظام عاداتك','Your habit system')+'</h2></div><div class="sk-set">'+toolRows(SYSTEM)+'</div></section>'+
    '<section><div class="sk-h"><h2>'+t('حولك','Around you')+'</h2></div><div class="sk-set">'+toolRows(['prayer','rescue','steps','reading','reports','achievements','partner','widget','programs','daily-program','onboarding'])+'</div></section>';
}
const link=id=>'<button type="button" class="sk-link" data-x="tool" data-id="'+id+'">'+t('الكل','All')+I('chevron','flip')+'</button>';
function results(q){
  const words=q.split(/\s+/),hit=s=>{const p=plain(s);return words.every(w=>p.includes(w));},lang=AR()?'ar':'en';
  const tl=TOOLS().filter(x=>hit(x[2]+' '+x[3])),bk=allBooks(lang).filter(b=>hit(b.title+' '+b.author+' '+b.cat)),tp=TIPS_VAULT[lang].items.filter(x=>hit(x.text+' '+x.cat));
  if(!tl.length&&!bk.length&&!tp.length)return '<p class="sk-empty">'+t('لا نتائج لهذه الكلمات. جرّب كلمة أقصر، مثل «نوم» أو «تركيز».','Nothing found. Try a shorter word, such as “sleep” or “focus”.')+'</p>';
  return (tl.length?'<section><div class="sk-h"><h2>'+t('أدوات','Tools')+'</h2></div><div class="sk-set">'+toolRows(tl.slice(0,8).map(x=>x[0]))+'</div></section>':'')+
    (bk.length?'<section><div class="sk-h"><h2>'+t('كتب','Books')+' <span class="n">'+bk.length+'</span></h2></div><div class="sk-shelf books">'+bk.slice(0,20).map(bookBtn).join('')+'</div></section>':'')+
    (tp.length?'<section><div class="sk-h"><h2>'+t('نصائح','Tips')+' <span class="n">'+tp.length+'</span></h2></div>'+tp.slice(0,20).map(tipRow).join('')+'</section>':'');
}

/* ---------- tips ---------- */
const saved=()=>{const s=getData(K.SAVED_TIPS,[]);return Array.isArray(s)?s:[];};
const tipRow=x=>{const on=saved().includes(x.text);return '<article class="tp"><p>'+esc(x.text)+'</p><div><small>'+esc(x.cat||'')+'</small><button type="button" data-x="tipsave" aria-pressed="'+on+'" aria-label="'+t('حفظ النصيحة','Save tip')+'">'+I('flower')+'</button><button type="button" class="sk-link" data-x="tipuse">'+I('plus')+t('اجعلها عادة','Make it a habit')+'</button></div></article>';};
let tipCat='',tipQ='',tipN=24;
function tipsScreen(){
  const scr=$('#screen-tips-library'),v=TIPS_VAULT[currentLang()],s=saved();let box=$('#skTips');
  if(!box){const h=scr.querySelector('.hero-title');box=document.createElement('div');box.id='skTips';h.after(box);scr.querySelector('.hero-sub')?.remove();$('#tipsFilterRow').hidden=true;$('#tipsLibraryList').hidden=true;}
  if(tipCat!=='*'&&tipCat&&!v.cats.includes(tipCat))tipCat='';
  if(!$('#skTipFind',box)||box.dataset.l!==currentLang()){box.dataset.l=currentLang();box.innerHTML='<div class="sk-find in"><label>'+I('search')+'<input type="search" id="skTipFind" value="'+esc(tipQ)+'" placeholder="'+t('ابحث في النصائح','Search the tips')+'" autocomplete="off" aria-label="'+t('بحث','Search')+'"></label></div><div class="sk-chips" id="skTipCats"></div><div id="skTipList"></div>';}
  $('#skTipCats').innerHTML=[['',t('الكل','All')],['*',t('محفوظاتي','Saved')],...v.cats.map(c=>[c,c])].map(([id,l])=>'<button type="button" data-x="tipcat" data-id="'+esc(id)+'" aria-pressed="'+(tipCat===id)+'">'+esc(l)+'</button>').join('');
  const q=plain(tipQ.trim()),src=tipCat==='*'?s.slice().reverse().map(text=>v.items.find(i=>i.text===text)||{text,cat:''}):v.items.filter(i=>!tipCat||i.cat===tipCat),list=q.length>1?src.filter(i=>plain(i.text).includes(q)):src;
  $('#skTipList').innerHTML='<p class="sk-fine">'+(list.length?count(list.length,'نصيحة واحدة','نصيحتان','نصائح','نصيحة','tip'):tipCat==='*'?t('المس القلب في أي نصيحة لتجدها هنا.','Tap the heart on any tip to keep it here.'):t('لا نتائج لهذه الكلمات.','Nothing found.'))+'</p>'+list.slice(0,tipN).map(tipRow).join('')+(list.length>tipN?'<button type="button" class="btn btn-outline btn-block" data-x="tipmore">'+t('المزيد','More')+'</button>':'');
}
window.renderTipsLibrary=renderTipsLibrary=tipsScreen;
function useTip(text,cat){
  let name=text.split(/[:؛،.!؟?,;]/)[0].trim();if(name.length>42)name=name.slice(0,42).replace(/\s+\S*$/,'');
  go('habit-builder');$('#customHabitName').value=name;$('#customHabitCategory').value=cat||'';$('#customHabitCue').value=t('بعد الاستيقاظ','After waking up');$('#customHabitName').focus();
}

/* ---------- the library screen ---------- */
let libCat='',libQ='',libN=30;
window.renderLibrary=renderLibrary=function(type){
  if(type&&type!==currentLibraryType){libCat='';libN=30;}
  type=type||currentLibraryType||'books';currentLibraryType=type;setData(P+'library_opened',true);
  const scr=$('#screen-library');let box=$('#skLib');
  if(!box){[...scr.children].forEach(e=>{if(!e.matches('.hero-title'))e.hidden=true;});box=document.createElement('div');box.id='skLib';scr.append(box);}
  $('#libraryTitle').textContent=t('مكتبة آفاق','Afaq library');
  const ui=currentLang()+currentLibraryLang+type;
  if(box.dataset.ui!==ui){box.dataset.ui=ui;box.innerHTML='<div class="sk-seg" role="group">'+[['books',t('للقراءة','Read')],['audio',t('للاستماع','Listen')],['picks',t('مقترحات','Suggested')]].map(([id,l])=>'<button type="button" data-x="lib" data-id="'+id+'" aria-pressed="'+(type===id)+'">'+l+'</button>').join('')+'</div>'+
    '<div class="sk-find in"><label>'+I('search')+'<input type="search" id="skLibFind" value="'+esc(libQ)+'" placeholder="'+t('عنوان أو مؤلف','Title or author')+'" autocomplete="off" aria-label="'+t('بحث في الكتب','Search books')+'"></label><button type="button" class="sk-pill" data-x="liblang">'+I('globe')+(currentLibraryLang==='ar'?t('كتب عربية','Arabic books'):t('كتب إنكليزية','English books'))+'</button></div><div id="skLibList"></div>';}
  libList();
};
function libList(){
  const el=$('#skLibList');if(!el)return;shown=[];const all=books(currentLibraryLang==='en'?'en':'ar',currentLibraryType),cats=[...new Set(all.map(b=>b.cat).filter(Boolean))],q=plain(libQ.trim());
  const list=all.filter(b=>(!libCat||b.cat===libCat)&&(q.length<2||plain(b.title+' '+b.author).includes(q)));
  el.innerHTML=(cats.length>1?'<div class="sk-chips">'+[['',t('الكل','All')],...cats.map(c=>[c,c])].map(([id,l])=>'<button type="button" data-x="libcat" data-id="'+esc(id)+'" aria-pressed="'+(libCat===id)+'">'+esc(l)+'</button>').join('')+'</div>':'')+
    '<p class="sk-fine">'+(currentLibraryType==='picks'?t('عناوين نقترحها مع ملخص كتبناه بأنفسنا. الكتب نفسها ليست داخل التطبيق.','Titles we suggest, with our own summaries. The books are not in the app.'):t('كتب مجانية وقانونية تفتح من مصدرها، وتحتاج إلى اتصال بالإنترنت.','Free, legal books opened from their source. They need an internet connection.'))+'</p>'+
    (list.length?'<div class="bk-grid">'+list.slice(0,libN).map(bookBtn).join('')+'</div>'+(list.length>libN?'<button type="button" class="btn btn-outline btn-block" data-x="libmore">'+t('المزيد','More')+'</button>':''):'<p class="sk-empty">'+(all.length?t('لا نتائج لهذه الكلمات.','Nothing found.'):t('لا كتب في هذا القسم بعد.','No books here yet.'))+'</p>');
}

/* ---------- the habit board ---------- */
let adding=false;
function board(){
  const scr=$('#screen-habit'),lang=currentLang(),pool=afaqHabitPool(lang),sel=E.selected(),free=window.AFAQ_PRO.freeHabits,full=!pro()&&sel.length>=free;
  let box=$('#skBoard');if(!box){[...scr.children].forEach(e=>{if(!e.matches('.hero-title'))e.hidden=true;});box=document.createElement('div');box.id='skBoard';scr.append(box);}
  const day=i=>dateKeyOffset(i);
  box.innerHTML='<p class="sk-sub">'+(pro()?count(sel.length,'عادة واحدة','عادتان','عادات','عادة','habit'):t(Math.min(sel.length,free)+' من '+free+' عادات',Math.min(sel.length,free)+' of '+free+' habits'))+(pro()?'':' · <button type="button" class="sk-link" data-x="pay" data-id="habits">'+t('بلا حدّ مع برو','No limit with Pro')+'</button>')+'</p>'+
    sel.map(id=>{const s=E.sched(id),when=s.tod==='prayer'&&s.prayer?P4.prayerName(s.prayer.p)+(s.prayer.off?' + '+s.prayer.off+t(' د',' min'):''):s.remind?fmt(C.toMin(s.remind)):'',n=E.streak(id);
      return '<section class="hb"><div class="hb-top"><button type="button" class="hb-main" data-x="habit" data-id="'+esc(id)+'"><span class="l-ic">'+I(S.iconOf(id))+'</span><span><b>'+esc(E.label(id))+'</b><small>'+esc(E.freqText(s))+(when?' · '+esc(when):'')+(n>1?' · '+t('سلسلة ','streak ')+n:'')+'</small></span></button><button type="button" class="hb-ed" data-x="sched" data-id="'+esc(id)+'" aria-label="'+t('ضبط الأيام والوقت: ','Days and time: ')+esc(E.label(id))+'">'+I('gear')+'</button></div>'+
        '<div class="hb-week">'+[6,5,4,3,2,1,0].map(i=>{const k=day(i),st=E.status(id,k),on=E.doneOn(id,k);return '<button type="button" data-x="log" data-id="'+esc(id)+'" data-k="'+k+'" aria-pressed="'+on+'" class="'+(on?'on':st==='rest'?'rest':'')+(i?'':' now')+'" aria-label="'+esc(E.label(id)+' · '+S.dayName(k,{weekday:'long',day:'numeric',month:'long'}))+'"><i>'+I('check')+'</i><span>'+esc(S.dayName(k,{weekday:'narrow'}))+'</span></button>';}).join('')+'</div></section>';}).join('')+
    '<div class="sk-h hb-add"><h2>'+t('أضف عادة','Add a habit')+'</h2></div><div class="hb-pool">'+pool.filter(h=>!sel.includes(h.id)).map(h=>'<button type="button" data-x="pick" data-id="'+esc(h.id)+'">'+I(S.iconOf(h.id))+'<span>'+esc(h.label)+'</span></button>').join('')+'<button type="button" class="own" data-x="tool" data-id="habit-builder">'+I('plus')+'<span>'+t('عادة مخصّصة','Your own habit')+'</span></button></div>'+
    (full?'<p class="sk-fine">'+t('وصلت إلى خمس عادات. أوقف واحدة لتضيف غيرها، أو أضف بلا حدّ مع برو.','You have five habits. Drop one to add another, or go unlimited with Pro.')+'</p>':'')+
    '<div class="sk-set">'+toolRows(['flex-week','habit-stats','chains'])+'</div>';
}
window.renderHabitScreen=renderHabitScreen=board;

/* ---------- me ---------- */
const hz=(k,d=false)=>getData(P+'hz_'+k,d);
function setHz(k,v){setData(P+'hz_'+k,v);document.documentElement.classList.toggle('hz-'+k,v);}
const THEMES=()=>[['sage',t('الأفق','Horizon'),'#0F4A4C'],['sea',t('بحر','Sea'),'#1F5C80'],['night',t('ليل','Night'),'#3B4A78'],['rose',t('ورد','Rose'),'#8F3F57'],['sand',t('رمل','Sand'),'#8A5520'],['olive',t('زيتون','Olive'),'#55602B']];
const sw=(id,icon,title,sub,on)=>'<label class="sw">'+I(icon)+'<span><b>'+title+'</b>'+(sub?'<small>'+sub+'</small>':'')+'</span><input type="checkbox" role="switch" data-sw="'+id+'" '+(on?'checked':'')+'><i aria-hidden="true"></i></label>';
const seg=(id,list,cur)=>'<div class="sk-seg" role="group">'+list.map(([v,l])=>'<button type="button" data-x="'+id+'" data-id="'+v+'" aria-pressed="'+(cur===v)+'">'+l+'</button>').join('')+'</div>';
let adChoices=false;
window.updatePrivacyOptionsVisibility=v=>{adChoices=!!v;if(top()==='settings')me();};
function holder(scr,id,cls){
  let box=document.getElementById(id);if(box)return box;
  const old=document.createElement('div');old.id=id+'Old';old.hidden=true;old.append(...scr.childNodes);
  box=document.createElement('div');box.id=id;box.className=cls;scr.append(old,box);return box;
}
function me(){
  const scr=$('#screen-settings');if(!scr)return;const box=holder(scr,'skMe','sk-me');
  const s=afaqStatsSnapshot(),{level,progress}=levelInfo(s.xp),bd=afaqBadgeState(),got=bd.filter(b=>b.unlocked).length,w=S.rhythm(todayKey()),pr=getData(P+'prayer',null),city=pr&&(P4.CITIES.find(c=>c[0]===pr.city)||[])[AR()?1:2];
  const shift=getData(P+'shift',null),dark=getData(K.THEME,'light')==='dark',cur=pro()?getData(P+'pro_theme','sage'):'sage';
  const hours=Math.floor(s.focusMin/60),next=100-progress;
  box.innerHTML='<header class="me-hero" id="skMeHero"><div class="sk-stars" aria-hidden="true"></div><p>'+t('رحلتك حتى اليوم','Your journey so far')+'</p><h1>'+t('المستوى ','Level ')+level+'</h1>'+
      '<div class="me-road" role="img" aria-label="'+progress+'%"><svg viewBox="0 0 320 74" aria-hidden="true"><path class="r0" d="'+road(1)+'"/><path class="r1" d="'+road(progress/100)+'"/>'+sunAt(progress/100)+'</svg></div><small>'+t('بقيت ','')+count(next,'نقطة واحدة','نقطتان','نقاط','نقطة','point')+t(' للمستوى ',' to level ')+(level+1)+'</small>'+S.dunes()+'</header>'+
    '<div class="sk-flow"><div class="me-nums"><button type="button" data-x="tool" data-id="stats"><b class="num">'+s.streak+'</b><span>'+t('سلسلة الأيام','day streak')+'</span></button><button type="button" data-x="tool" data-id="stats"><b class="num">'+s.habitDone+'</b><span>'+t('خطوة منجزة','steps done')+'</span></button><button type="button" data-x="tool" data-id="stats"><b class="num">'+(hours||s.focusMin)+'</b><span>'+(hours?t('ساعات تركيز','focus hours'):t('دقائق تركيز','focus minutes'))+'</span></button></div>'+
    '<section><div class="sk-h"><h2>'+t('شاراتك','Badges')+' <span class="n">'+got+'/'+bd.length+'</span></h2>'+link('achievements')+'</div><div class="sk-shelf bdg">'+[...bd].sort((a,b)=>b.unlocked-a.unlocked).map(b=>'<button type="button" data-x="tool" data-id="achievements" class="'+(b.unlocked?'on':'')+'"><i>'+I(b.icon)+'</i><span>'+esc(b.title)+'</span></button>').join('')+'</div></section>'+
    (pro()?'<button type="button" class="sk-rite harvest" data-x="procard"><span class="r-art" aria-hidden="true"></span><span><b>'+t('آفاق برو مفعّل','Afaq Pro is on')+'</b><small>'+t('إدارة اشتراكك واستعادة المشتريات','Manage your plan and restore purchases')+'</small></span>'+I('chevron','flip')+'</button>'
      :'<button type="button" class="sk-rite close" data-x="pay" data-id="settings"><span class="r-art" aria-hidden="true"></span><span><b>'+t('افتح آفاق برو','Open Afaq Pro')+'</b><small>'+t('خطة تتبع مناوباتك، وقراءة كاملة لأيامك','A plan that follows your shifts, and a full reading of your days')+'</small></span>'+I('chevron','flip')+'</button>')+
    group(t('يومي','My day'),row('data-x="tool" data-id="rhythm"','bed',t('أوقات يومي','My hours'),'<bdi>'+fmt(w.wake)+'</bdi> – <bdi>'+fmt(w.sleep)+'</bdi>')+row('data-x="tool" data-id="prayer"','mosque',t('مواقيت الصلاة','Prayer times'),city?esc(city):t('اختر مدينتك','Choose your city'))+row('data-x="tool" data-id="shifts"','work',t('جدول المناوبات','Shift rotation'),shift&&pro()?t('نمط من ','A pattern of ')+count(shift.pattern.length,'يوم','يومين','أيام','يومًا','day'):t('صباحي وليلي وراحة، أو نمطك الخاص','Days, nights and rest, or your own'),pro()?'':PROTAG())+row('data-x="tool" data-id="dates"','bell',t('التذكيرات','Reminders'),t('المواعيد، وفحص وصولها','Times, and whether they arrive')))+
    group(t('المظهر واللغة','Look and language'),'<div class="me-seg">'+seg('theme',[['light',t('نهاري','Light')],['dark',t('ليلي','Dark')]],dark?'dark':'light')+seg('lang',[['ar','العربية'],['en','English']],currentLang())+'</div>'+
      '<div class="me-sw" role="group" aria-label="'+t('ألوان التطبيق','App colours')+'"><span>'+t('اللون','Colour')+(pro()?'':PROTAG())+'</span>'+THEMES().map(([id,l,c])=>'<button type="button" data-x="tint" data-id="'+id+'" aria-label="'+l+'" aria-pressed="'+(cur===id)+'" style="--c:'+c+'"></button>').join('')+'</div>'+
      sw('large','pencil',t('نص أكبر','Larger text'),'',hz('large'))+sw('contrast','sun',t('تباين أعلى','Higher contrast'),'',hz('contrast'))+(dark?sw('oled','moon',t('أسود تام','True black'),t('يوفّر بطارية الشاشات الداكنة','Saves battery on OLED screens'),hz('oled')):'')+sw('simple','grid4',t('شاشة يوم مبسّطة','Simpler Today screen'),t('الخطوات وخط اليوم فقط','Only your steps and the day line'),hz('simple')))+
    group(t('خارج التطبيق','Outside the app'),row('data-x="tool" data-id="widget"','widget',t('ودجات الشاشة الرئيسية','Home-screen widgets'),t('عاداتك وماؤك ومهامك وتركيزك','Habits, water, tasks and focus')))+
    group(t('بياناتك','Your data'),row('data-x="backup"','notebook',t('نسخة في ملف','Backup file'),t('احفظ كل شيء، واسترجعه على أي هاتف','Save everything and restore it on any phone'))+row('data-x="cloud"','cloud',t('نسخة سحابية مشفّرة','Encrypted cloud backup'),t('يومية وتلقائية','Daily and automatic'),pro()?'':PROTAG())+row('data-x="wipe"','trash',t('حذف كل البيانات','Delete all data'),t('من هذا الهاتف فقط','From this phone only')))+
    group(t('عن آفاق','About Afaq'),'<a href="privacy.html" target="_self" rel="noopener">'+I('shield')+'<span><b>'+t('سياسة الخصوصية','Privacy policy')+'</b><small>'+t('بياناتك على هاتفك، ولا تغادره إلا بنسخة تطلبها','Your data stays on your phone unless you ask for a backup')+'</small></span>'+I('chevron','flip')+'</a>'+(adChoices?row('data-x="ads"','info',t('خيارات الإعلانات','Ad choices'),''):'')+(pro()?'':sw('hide','flag',t('إخفاء عروض برو','Hide Pro offers'),t('لا نعرض برو بعد الإنجازات','No Pro offer after milestones'),hz('hide')))+row('data-x="legal"','question',t('تنويه','Disclaimer'),'')+(window.isAfaqDebug?sw('trypro','sun',t('تجربة برو','Try Pro'),t('في نسخة الاختبار فقط','In the test copy only'),pro()):''))+
    '<p class="me-ver">'+t('آفاق | تطوير الحياة','Afaq | Life development')+'<br><bdi>'+(has('appVersion')?esc(bridge().appVersion()):'3.0')+'</bdi></p></div>';
  const h=$('#skMeHero');h.querySelector('.sk-stars').innerHTML=$('#skHero .sk-stars')?.innerHTML||'';
  const sky=paintSky(h,S.clock(),P4.prayerToday());S.clearStars(h);if(top()==='settings')window.skyBars(sky.top);
}
const group=(title,body)=>'<section><div class="sk-h"><h2>'+title+'</h2></div><div class="sk-set">'+body+'</div></section>';
/* a small road over the dunes; the sun stands where this level's points have reached */
const roadPt=p=>{const q=AR()?1-p:p,x=10+300*q;return [x,52-30*Math.sin(Math.PI*(.12+.76*p))-8*p];};
const road=to=>{const a=[];for(let i=0;i<=30;i++){const [x,y]=roadPt(to*i/30);a.push(x.toFixed(1)+' '+y.toFixed(1));}return 'M'+a.join('L');};
const sunAt=p=>{const [x,y]=roadPt(p);return '<circle class="g" cx="'+x.toFixed(1)+'" cy="'+y.toFixed(1)+'" r="17"/><circle class="s" cx="'+x.toFixed(1)+'" cy="'+y.toFixed(1)+'" r="8.5"/>';};
/* the older cards keep their logic; they open inside a sheet and go back when it closes */
function cards(title,sub,ids){
  const keep=$('#skMeOld'),els=ids.map(id=>document.getElementById(id)).filter(Boolean);
  const sh=sheet('<h3>'+title+'</h3>'+(sub?'<p class="sub">'+sub+'</p>':'')+'<div class="me-cards"></div>',()=>setTimeout(()=>els.forEach(e=>{if(!e.isConnected||e.closest('.v2-sheet')===sh)keep.append(e);}),440));
  sh.querySelector('.me-cards').append(...els);
}
function widgets(){
  const list=[['habits','check',t('عادات اليوم','Today’s habits'),t('تعلّم على العادة من خارج التطبيق','Tick habits without opening the app')],['water','droplet',t('الماء','Water'),t('كوب جديد بلمسة','A new cup in one tap')],['todos','list-check',t('المهام','Tasks'),t('ما بقي عليك اليوم','What is left today')],['focus','stopwatch',t('التركيز','Focus'),t('ابدأ الجلسة من الشاشة الرئيسية','Start a session from the home screen')]];
  const rows=hz('rows',5);
  const sh=sheet('<h3>'+t('ودجات الشاشة الرئيسية','Home-screen widgets')+'</h3><p class="sub">'+t('اختر ودجة، ثم ضعها حيث تراها كل يوم.','Pick one and place it where you’ll see it.')+'</p><div class="sk-set">'+list.map(([id,i,a,b])=>row('data-w="'+id+'"',i,a,b)).join('')+'</div><h4>'+t('عدد العادات في الودجة','Habits shown in the widget')+'</h4><div class="sk-seg">'+[1,3,5].map(n=>'<button type="button" data-rows="'+n+'" aria-pressed="'+(rows===n)+'">'+n+'</button>').join('')+'</div>');
  sh.querySelectorAll('[data-w]').forEach(b=>b.onclick=()=>{buzz('tap');b.dataset.w==='habits'?afaqP3PinWidget():afaqOpenWidgetPicker(b.dataset.w);});
  sh.querySelectorAll('[data-rows]').forEach(b=>b.onclick=()=>{setData(P+'hz_rows',+b.dataset.rows);E.syncWidget();sh.querySelectorAll('[data-rows]').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));buzz('tap');});
}

/* ---------- taps ---------- */
document.addEventListener('click',e=>{
  const b=e.target.closest('[data-x]');if(!b)return;const {x,id}=b.dataset;
  if(x==='tool'){if(b.closest('.v2-sheet'))afaqCloseTopSheet();return run(id);}
  if(x==='world'){world=id;buzz('tap');const w=WORLDS().find(y=>y[0]===id);$$('.wd').forEach(n=>n.setAttribute('aria-pressed',String(n===b)));const l=$('#skWorld');l.innerHTML=toolRows(w[4]);l.classList.remove('in');void l.offsetWidth;l.classList.add('in');return;}
  if(x==='book')return openBook(shown[+b.dataset.i]);
  if(x==='tipcat'){tipCat=id;tipN=24;return tipsScreen();}
  if(x==='tipmore'){tipN+=40;return tipsScreen();}
  if(x==='tipuse'||x==='tipsave'){
    const a=b.closest('.tp'),text=a.querySelector('p').textContent;if(x==='tipuse')return useTip(text,a.querySelector('small').textContent);
    const s=saved(),on=!s.includes(text);setData(K.SAVED_TIPS,on?[...s,text]:s.filter(y=>y!==text));b.setAttribute('aria-pressed',String(on));buzz('tap');return toast(on?t('حُفظت النصيحة','Tip saved'):t('أُزيلت من محفوظاتك','Removed from saved'));}
  if(x==='lib')return renderLibrary(id);
  if(x==='liblang'){currentLibraryLang=currentLibraryLang==='ar'?'en':'ar';libCat='';libN=30;return renderLibrary();}
  if(x==='libcat'){libCat=id;libN=30;return libList();}
  if(x==='libmore'){libN+=30;return libList();}
  if(x==='habit')return window.skyHabit(id);
  if(x==='sched')return afaqP3Schedule(id);
  if(x==='log'){buzz('tap');return toggleHabitsLogDay(id,b.dataset.k);}
  if(x==='pick'){const n=E.selected().length;toggleSelectHabitRow(id);if(E.selected().length>n){buzz('success');E.bust();P4.syncAlarms();toast(t('أُضيفت. اضبط أيامها ووقتها.','Added. Set its days and time.'));}return;}
  if(x==='pay')return afaqOpenPaywall(id);
  if(x==='theme'){if((getData(K.THEME,'light')==='dark'?'dark':'light')!==id){toggleTheme();me();}return;}
  if(x==='lang'){if(currentLang()!==id)toggleLanguage();return;}
  if(x==='tint'){if(!pro())return afaqOpenPaywall('themes');afaqP3Theme(id);return me();}
  if(x==='procard')return cards(t('آفاق برو','Afaq Pro'),'',['proCard']);
  if(x==='backup')return cards(t('نسخة في ملف','Backup file'),'',['v2BackupCard']);
  if(x==='cloud')return cards(t('النسخة السحابية','Cloud backup'),'',['proCloudCard']);
  if(x==='wipe')return clearAllData();
  if(x==='ads')return bridge()?.showPrivacyOptions?.();
  if(x==='legal')return sheet('<h3>'+t('تنويه','Disclaimer')+'</h3><p class="bk-desc">'+t('آفاق لتطوير نمط الحياة وبناء العادات والتأمل الذاتي. لا يقدّم تشخيصًا طبيًا ولا علاجًا نفسيًا، ولا يغني عن استشارة مختص. الأرقام والملاحظات محسوبة من تسجيلك أنت، وهي ارتباطات لا أسباب.','Afaq is for lifestyle, habits and self-reflection. It gives no medical diagnosis or therapy and does not replace a professional. Numbers and notes come from your own log and show links, not causes.')+'</p>');
});
document.addEventListener('change',e=>{const k=e.target.dataset?.sw;if(!k)return;buzz('tap');if(k==='trypro')return window.afaqProDebug(e.target.checked);k==='hide'?setData(P+'hz_hide',e.target.checked):setHz(k,e.target.checked);});
let wait=0;
document.addEventListener('input',e=>{
  const id=e.target.id;if(!['skFind','skTipFind','skLibFind'].includes(id))return;
  clearTimeout(wait);wait=setTimeout(()=>{const v=e.target.value;if(id==='skFind'){query=v;found();}else if(id==='skTipFind'){tipQ=v;tipN=24;tipsScreen();}else{libQ=v;libN=30;libList();}},160);
});

/* ---------- keep the two tabs current ---------- */
const _go=window.go;
window.go=go=function(name){_go(name);if(name==='daily-tip'&&typeof revealTip==='function')revealTip();};
const _show=showScreen;
window.showScreen=showScreen=function(name){
  _show(name);
  if(name==='tools'){if(!$('#skExplore')||drawn!==currentLang()||!query)explore();}
  if(name==='settings')me();
};
const _refresh=E.refreshAll;
E.refreshAll=function(){_refresh();if(top()==='settings')me();};
const _lang=toggleLanguage;
window.toggleLanguage=toggleLanguage=function(){
  _lang();world='';const n=top();
  if(n==='settings')me();else if(n==='tools')explore();else if(n==='library')renderLibrary();else if(n==='habit')board();
};
window.addEventListener('afaq:subscription',()=>{const n=top();if(n==='settings')me();else if(n==='tools')explore();else if(n==='habit')board();});
window.afaqLibraryReady=()=>{const n=top();if(n==='tools'&&!query)found();else if(n==='library')renderLibrary();};
})();
