(() => {
'use strict';
const tr=(ar,en)=>currentLang()==='ar'?ar:en;
const esc=escapeHtml, E=window.AFAQ_P3, pro=window.AFAQ_PRO.isPro;
const read=(key,def)=>getData(P+'hz_'+key,def), save=(key,val)=>setData(P+'hz_'+key,val);
const native=window.AfaqAndroid;
const btn=(action,label,style='')=>'<button type="button" class="'+style+'" data-hz="'+action+'">'+esc(label)+'</button>';
let sheet=null, preferred='', signed=false;
function close(){if(sheet && sheet.isConnected && sheet===Array.from(document.querySelectorAll('.v2-sheet')).pop())afaqCloseTopSheet();}
function open(html,title){
  const last=document.activeElement;
  const sh=afaqOpenSheet('<div class="hz">'+html+'</div>',()=>{
    sh.stopGarden?.();
    if(sheet===sh)sheet=null;
    if(last?.isConnected)last.focus({preventScroll:true});
    sh.querySelectorAll('input[type=password]').forEach(i=>i.value='');
  });
  sheet=sh;
  sh.classList.add('hz-sheet');
  sh.setAttribute('role','dialog'); sh.setAttribute('aria-modal','true'); sh.setAttribute('aria-label',title);
  sh.tabIndex=-1; sh.focus({preventScroll:true});
  sh.addEventListener('keydown',e=>{
    if(e.key==='Escape'){e.preventDefault();close();}
    if(e.key!=='Tab')return;
    const list=Array.from(sh.querySelectorAll('button,input,select,summary')).filter(x=>x.offsetWidth);
    if((e.shiftKey && (e.target===list[0]||e.target===sh))||(!e.shiftKey&&e.target===list[list.length-1])){
      e.preventDefault();list[e.shiftKey?list.length-1:0]?.focus();
    }
  });
  return sh;
}
function art(tag,title){return '<div class="art"><b dir="auto">'+esc(tag)+'</b><h2 dir="auto">'+esc(title)+'</h2></div>';}
function compare(){
  if(pro()) return;
  const rows=[
    [tr('العادات','Habits'),'5',tr('بلا حدود','Unlimited')],
    [tr('خطة اليوم','Day plan'),tr('دوام وإجازة','Work and days off'),tr('مناوبات متكررة','Rotating shifts')],
    [tr('تجارب على نفسك','Personal trials'),tr('واحدة في الشهر','One a month'),tr('بلا حدود','Unlimited')],
    [tr('قراءة بياناتك','Your insights'),tr('أبرزها','Highlights'),tr('كلها، وتقرير السنة','All, plus the year report')],
    [tr('الإعلانات','Ads'),tr('شريط صغير','Small banner'),tr('بلا إعلانات','None')],
  ];
  const copy='<button type="button" class="hz-close" data-hz="dismiss" aria-label="'+tr('إغلاق','Close')+'">×</button>'+art(tr('آفاق برو','Afaq Pro'),tr('روتين يتكيّف مع يومك','A routine that adapts'))+
    '<p>'+tr('تتبدّل مناوباتك؟ دع آفاق يرتّب عاداتك حول أوقات عملك وراحتك.','Changing shifts? Fit your habits around work and days off.')+'</p>'+
    '<table><thead><tr><th>'+tr('المزايا','Features')+'</th><th>'+tr('مجاني','Free')+'</th><th>'+tr('آفاق برو','Pro')+'</th></tr></thead><tbody>'+
    rows.map(r=>'<tr><th scope="row">'+r[0]+'</th><td>'+r[1]+'</td><td>'+r[2]+'</td></tr>').join('')+'</tbody></table>'+
    btn('subscribe',tr('اشترك في آفاق برو','Get Afaq Pro'),'full gold')+
    '<small>'+tr('راجع الأسعار والخطط قبل التأكيد في Google Play.','Review plans and pricing before confirming in Google Play.')+'</small>'+
    btn('dismiss',tr('المتابعة مجانًا','Continue free'),'full quiet');
  open(copy,tr('قارن الخطط','Compare plans')).id='hzCompare';
}
function appearance(){
  for(const opt of ['simple','large','contrast','oled']) document.documentElement.classList.toggle('hz-'+opt,read(opt,false));
}
function home(){
  const top=document.querySelector('#screen-home .v2-today');
  if(!top)return;
  let box=document.getElementById('hzHome');
  if(!box){box=document.createElement('div');box.id='hzHome';box.className='hz';top.after(box);}
  const day=todayKey(),ids=E.selected(),due=ids.filter(id=>E.isDue(id,day)&&!E.doneOn(id,day));
  const time=id=>{const s=E.sched(id);if(s.tod==='prayer'&&s.prayer){const pt=AFAQ_P4.prayerToday();if(pt&&Number.isFinite(pt[s.prayer.p]))return pt[s.prayer.p]+(+s.prayer.off||0);}
    if(!s.remind)return 1500;const [h,m]=s.remind.split(':').map(Number);return h*60+m;};
  due.sort((a,b)=>time(a)-time(b));
  const next=due.includes(preferred)?preferred:due[0];
  const reminder=next&&time(next)<1440?' · '+AFAQ_P4.fmt(time(next)):'';
  const content=window.AfaqMonth.banner()+(next?btn('tap',tr('التالي · ','Next · ')+E.label(next)+reminder+'  +','full primary'):'')+
    '<div class="row">'+btn('hub',tr('حديقتي وخطتي','Garden & plan'))+btn('dates',tr('مواعيدك','Your reminders'))+'</div>';
  if(box.innerHTML!==content)box.innerHTML=content;
  box.dataset.next=next||'';
  document.querySelectorAll('.v2-habit[onclick],.v2-level[onclick],.v2-chip[onclick]').forEach(el=>{
    el.tabIndex=0;el.setAttribute('role','button');
    if(el.dataset.habit)el.setAttribute('aria-pressed',String(E.doneOn(el.dataset.habit,day)));
  });
}
function details(label,body,expanded=false){return '<details '+(expanded?'open':'')+'><summary>'+esc(label)+'</summary>'+body+'</details>';}
function choices(ids){return ids.map((id,i)=>'<option value="'+i+'">'+esc(E.label(id))+'</option>').join('');}
const dayKey=offset=>{const d=new Date(todayKey()+'T12:00:00');d.setDate(d.getDate()+offset);return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');};
// Use the same local sky and prayer times as Today. The illustration is decorative.
function landscape(){
 const m=SKY.clock(),pt=AFAQ_P4.prayerToday(),s=SkyCore.skyAt(m,pt);
 const sun=s.sun,light=sun?'#fff1c9':'#e8f5ff';
 const stars=Array.from({length:35},(_,i)=>'<circle cx="'+(i*73%360)+'" cy="'+(7+i*41%72)+'" r="'+(i%3===0?1.1:.6)+'"/>').join('');
 const orb=sun?'<circle r="15"/>':'<path d="M6 -14A15 15 0 1 0 14 7A16 16 0 0 1 6 -14"/>';
 return '<svg class="orchard" data-phase="'+(sun?'day':'night')+'" viewBox="0 0 360 190" preserveAspectRatio="none" aria-hidden="true" style="background:linear-gradient('+s.top+','+s.mid+' 35%,'+s.low+' 60%,'+s.near+')">'+
 '<g fill="white" opacity="'+s.stars+'">'+stars+'</g><g fill="'+light+'" transform="translate('+(currentLang()==='ar'?62:298)+' 42)"><circle r="37" opacity=".07"/><circle r="25" opacity=".12"/>'+orb+'</g>'+
 '<path fill="'+s.far+'" d="M0 92Q35 59 68 81L94 68 132 89 179 64 235 94 274 72 316 86 360 65V190H0Z"/>'+
 '<path fill="'+s.near+'" d="M0 74Q39 86 72 96T157 101Q218 81 259 94T360 84V190H0Z"/>'+
 '<path fill="'+SkyCore.mix(s.low,'#307986',.62)+'" d="M0 105H360V151H0Z"/>'+
 '<path fill="'+light+'" opacity=".45" d="M86 109h62v1H86zm65 5h50v1h-50zm50-5h31v1h-31z"/>'+
 '<path fill="'+(sun?'#668969':'#215356')+'" d="M0 94Q80 115 175 121T360 93V190H0Z"/>'+
 '<path fill="'+(sun?'#376855':'#133d3f')+'" d="M0 153Q109 110 231 139T360 133V190H0Z"/>'+
 '<path fill="'+(sun?'#254e45':'#0e3035')+'" d="M0 146Q130 190 246 153T360 151V190H0Z"/>'+
 '<g fill="#ffda83">'+Array.from({length:30},(_,i)=>'<circle cx="'+(i*53%360)+'" cy="'+(145+i*29%44)+'" r="'+(i%2?1:1.45)+'" opacity="'+(i%3?.55:.9)+'"/>').join('')+'</g></svg>';
}

function garden(){
 const ids=E.selected(),prog=getData(K.HABIT_PROG,{}),links=read('links',{});
 const days=ids.map(id=>Object.values(prog[id]?.days||{}).filter(Boolean).length);
 const count=days.reduce((a,b)=>a+b,0);
 const planted=Math.min(12,1+Math.floor(count/3));
 const positions=[[36,21],[59,27],[18,25],[76,22],[49,17],[26,15],[67,13],[9,14],[83,12],[39,9],[56,8],[17,7]];
 const plant=stage=>'<span class="plant p'+stage+'" aria-hidden="true"></span>';
 const view=positions.slice(0,planted).sort((a,b)=>b[1]-a[1]).map(([x,y])=>{
   const i=positions.findIndex(p=>p[0]===x),age=count-3*i;
   return '<span class="plot" style="left:'+x+'%;bottom:'+y+'%;width:'+(age<3?14:age<6?19:24)+'%">'+plant(age<3?0:age<6?1:i%2?3:2)+'</span>';
 }).join('');
 const labels=[tr('برعم','Sprout'),tr('شتلة','Sapling'),tr('شجرة مثمرة','Fruit tree'),tr('شجرة مزهرة','Blossom')];
 const stage=n=>n>=90?3:n>=30?2:n>=7?1:0;
 function duration(n){
   const ar=n===1?'يوم واحد':n===2?'يومان':n+' '+(n%100>=3&&n%100<=10?'أيام':n%100>=11?'يومًا':'يوم');
   return tr(ar,n+(n===1?' day':' days'));
 }
 const beds=ids.map((id,i)=>'<button type="button" class="seed" data-seed="'+i+'" aria-pressed="false">'+plant(stage(days[i]))+'<span>'+esc(E.label(id))+'</span><strong>'+duration(days[i])+'</strong></button>').join('');
 const sh=open('<div class="grove"><header><h2>'+tr('حديقتي','My garden')+'</h2>'+btn('dismiss',tr('إغلاق','Close'))+'</header>'+
    '<div class="scenic meadow">'+landscape()+view+'<b>'+oasisIcon('grow')+'<bdi>'+planted+' / 12</bdi></b></div>'+
    '<div class="harvest"><b>'+tr('الإنجازات','Completions')+' · '+count+'</b><small>'+(planted===12?tr('اكتملت حديقتك!','Your garden is full!'):tr('نحو الشجرة التالية','Next tree')+' <bdi>'+count%3+' / 3</bdi>')+'</small></div>'+
    '<div class="seeds">'+(beds||btn('build',tr('أضف عادتك الأولى','Add a habit'),'full'))+'</div>'+
    '<div class="growth" aria-live="polite"></div></div>',tr('حديقتي','My garden'));
 const meadow=sh.querySelector('.meadow');
 const timer=setInterval(()=>{
   if(!sh.isConnected){clearInterval(timer);return;}
   if(!document.hidden)meadow.querySelector('.orchard').outerHTML=landscape();
 },60000);
 sh.stopGarden=()=>clearInterval(timer);
 if(!ids.length)return;
 function select(i){
   const id=ids[i],n=days[i],st=stage(n),goal=[7,30,90,365][st];
   sh.querySelectorAll('[data-seed]').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.seed===i)));
   const history=Array.from({length:7},(_,k)=>{
     const d=dayKey(k-6),done=!!prog[id]?.days?.[d];
     return '<span class="'+(done?'done':'')+'" aria-label="'+d+' '+(done?tr('مكتمل','Done'):tr('لم يُسجّل','No entry'))+'">'+(done?oasisIcon('check'):Number(d.slice(-2)))+'</span>';
   }).join('');
   sh.querySelector('.growth').innerHTML='<div class="harvest"><b>'+labels[st]+'</b><small><bdi>'+n+' / '+goal+'</bdi> '+tr(goal===7?'أيام':'يومًا','days')+'</small></div>'+
     '<progress value="'+Math.min(n,goal)+'" max="'+goal+'" aria-label="'+esc(E.label(id))+'"></progress>'+
     '<small>'+tr('آخر سبعة أيام','Last seven days')+'</small><div class="week-beads">'+history+'</div>'+
     (ids.includes(links[id])?'<p>'+tr('بعدها · ','Followed by · ')+esc(E.label(links[id]))+'</p>':'')+
     '<button type="button" class="primary full" data-schedule>'+oasisIcon('clock')+tr('تعديل موعد العادة','Edit habit schedule')+'</button>';
   sh.querySelector('[data-schedule]').onclick=()=>afaqP3Schedule(id);
 }
 sh.querySelectorAll('[data-seed]').forEach(b=>b.onclick=()=>select(+b.dataset.seed));
 select(0);
}
const programs=()=>[
  [tr('عودة هادئة','Gentle return'),7,[tr('اختر عادة واحدة وأنجز أصغر خطوة.','Take the smallest step on one habit.'),tr('كرّرها بعد نشاط ثابت في يومك.','Repeat after a daily cue.'),tr('حدّد ما سهّل عودتك واحتفظ به.','Keep what helped you return.')]],
  [tr('صباح هادئ','Calm mornings'),14,[tr('جهّز ليلًا ما تحتاجه صباحًا.','Prepare your morning essentials tonight.'),tr('ابدأ بخمس دقائق دون شاشة.','Start with five minutes away from screens.'),tr('أنجز أولويتك الأولى قبل الرسائل.','Do one priority before messages.')]],
  [tr('استعادة التركيز','Regain focus'),21,[tr('أغلق المشتتات لخمس دقائق.','Remove distractions for five minutes.'),tr('أكمل جلسة تركيز مدتها 15 دقيقة.','Complete a 15-minute focus block.'),tr('أكمل جلسة 25 دقيقة وسجّل النتيجة.','Finish a 25-minute session and log it.')]],
  [tr('العودة للقراءة','Read again'),30,[tr('اقرأ صفحة وسمّ الفكرة الأهم.','Read a page and name its key idea.'),tr('اقرأ خمس صفحات واكتب سؤالًا.','Read five pages and note a question.'),tr('طبّق فكرة من قراءتك اليوم.','Act on one idea you read today.')]],
  [tr('أسبوع التنظيم','A week of order'),7,[tr('رتّب مساحة واحدة لخمس دقائق.','Clear one space for five minutes.'),tr('اختر ثلاث مهام للغد.','Choose three tasks for tomorrow.'),tr('راجع قائمتك واحذف مهمة غير ضرورية.','Remove a task you no longer need.')]],
  [tr('دفتر الامتنان','Gratitude practice'),21,[tr('دوّن لحظة جميلة من يومك.','Write down one good moment.'),tr('اشكر شخصًا على موقف محدد.','Thank someone for a specific kindness.'),tr('اكتب ما تعلّمته من يوم صعب.','Write a lesson from a hard day.')]],
  [tr('مشروعي الصغير','My small project'),30,[tr('حدّد خطوة واحدة واعمل عليها عشر دقائق.','Choose one task and spend ten minutes on it.'),tr('أنجز جزءًا صغيرًا يمكن مراجعته.','Complete a small part you can review.'),tr('راجع ما أنجزته وحسّن تفصيلًا واحدًا.','Review your work and refine one detail.')]]
];
function course(){
  const state=read('course',null),p=programs()[state?.id];
  if(!p)return programs().map(([name,n],i)=>btn('program-'+i,name+' · '+n+' '+tr('يومًا','days'),'full')).join('');
  const n=state.days.length;
  return '<b>'+p[0]+' · '+n+'/'+p[1]+'</b><progress max="'+p[1]+'" value="'+n+'"></progress>'+
    (n>=p[1]?tr('أتممت البرنامج!','Program complete!'):'<p>'+p[2][Math.floor(n*3/p[1])]+'</p>'+
      (state.days.includes(todayKey())?tr('تم اليوم ✓','Done today ✓'):btn('lesson',tr('أنجزت خطوة اليوم','Complete today'),'primary full')))+
    btn('finish',tr('أرشفة البرنامج','Archive program'),'full quiet');
}
function periodSummary(kind){
  const day=todayKey(), ids=E.selected(), monthly=kind==='month';
  const start=monthly?day.slice(0,7)+'-01':day.slice(0,4)+'-01-01';
  const prev=new Date(start+'T12:00:00');
  prev.setMonth(prev.getMonth()-(monthly?1:12));
  const previous=prev.getFullYear()+'-'+String(prev.getMonth()+1).padStart(2,'0')+'-01';
  const moods=getData(K.MOOD_HISTORY,{}),focus=getData(P+'focus_log',{}),stats={};
  const buckets=Array.from({length:4},()=>({done:0,total:0}));
  let minutes=0,days=0;
  for(let i=0;i<735;i++){
    const key=dayKey(-i);if(key<previous)break;
    const active=key>=start;
    if(active){minutes+=Number(focus[key])||0;days++;}
    for(const id of ids){
      const state=E.status(id,key);
      if(state==='rest')continue;
      const done=Number(state==='done');
      const record=buckets[active?0:1];record.total++;record.done+=done;
      if(!active)continue;
      if(!stats[id])stats[id]={done:0,total:0};
      stats[id].total++;stats[id].done+=done;
      const index=['calm','happy','excited','grateful'].includes(moods[key])?2:['tired','sad','anxious','angry'].includes(moods[key])?3:0;
      if(index){buckets[index].total++;buckets[index].done+=done;}
    }
  }
  const percent=r=>r.total?Math.round(100*r.done/r.total)+'%':'—';
  const lines=[monthly?tr('تقرير الشهر حتى اليوم','Month to date'):tr('تقرير السنة حتى اليوم','Year to date'),start+' — '+day,
    tr('نسبة الإنجاز ','Completion ')+percent(buckets[0])+' · '+buckets[0].done+'/'+buckets[0].total,
    (monthly?tr('الشهر السابق ','Previous month '):tr('السنة السابقة ','Previous year '))+percent(buckets[1]),
    tr('دقائق التركيز ','Focus minutes ')+minutes];
  const privateNote=buckets[2].total>=7&&buckets[3].total>=7?
    tr('الإنجاز في أيام الهدوء والبهجة ','Calm and positive days ')+percent(buckets[2])+tr('، وفي أيام الإجهاد ',' · Difficult days ')+percent(buckets[3])+tr('. هذه ملاحظة وليست علاقة سببية.','. This is an association, not a cause.'):'';
  const body=Object.entries(stats).map(([id,r])=>'<div class="bed">'+esc(E.label(id))+' · '+percent(r)+'<progress aria-label="'+esc(E.label(id))+'" value="'+r.done+'" max="'+r.total+'"></progress></div>').join('');
  const sh=open(art(tr('آفاق · ','Afaq · ')+days+tr(' يومًا',' days'),lines[0])+lines.slice(1).map(line=>'<p>'+esc(line)+'</p>').join('')+body+
    '<small>'+esc(privateNote)+'</small>'+btn('periodShare',tr('مشاركة الملخص فقط','Share summary only'),'primary full')+btn('dismiss',tr('إغلاق','Close'),'full'),lines[0]);
  sh.dataset.summary=lines.join('\n');
}

function report(ids){
  const times=getData(E.KM.TIMES,{});
  return ids.map(id=>{
    const buckets=[0,0,0,0];
    for(let i=0;i<28;i++){
      const k=dayKey(-i),v=times[id]?.[k];
      if(v && E.doneOn(id,k))buckets[Math.floor(parseInt(v,10)/6)]++;
    }
    const period=buckets.indexOf(Math.max(...buckets))*6;
    const rate=E.rate(id,28),prev=E.rate(id,28,k=>E.isWork(k)),off=E.rate(id,28,k=>!E.isWork(k));
    const pct=x=>x.pct===null?'—':x.pct+'%';
    return '<p><b>'+esc(E.label(id))+' · '+pct(rate)+'</b><br>'+tr('الدوام ','Work ')+pct(prev)+' · '+tr('الإجازة ','Rest ')+pct(off)+
      (Math.max(...buckets)>=3?'<br>'+tr('أكثر أوقات التسجيل ','Most frequent log time ')+'<bdi>'+period+':00 – '+(period+6)+':00</bdi>':'')+'</p>';
  }).join('');
}
function hub(section=''){
  const ids=E.selected(),opts=choices(ids),coach=pro()?E.coach():{},links=read('links',{});
  const prefs=[['simple',tr('واجهة مبسطة','Simple home')],['large',tr('نص أكبر','Larger text')],['contrast',tr('تباين أعلى','High contrast')],['oled',tr('أسود ليلي','OLED dark')],['hide',tr('إخفاء عرض برو بعد الإنجاز','Hide Pro after milestones')]];
  const content='<button type="button" class="scenic garden-entry full" data-hz="garden"><b>'+tr('حديقتي','My garden')+'</b><span>'+tr('شاهد نموّ عاداتك','See your habits grow')+' '+oasisIcon('arrow')+'</span></button>'+
    '<div class="row">'+btn('build',tr('ابنِ يومي','Build my day'),'primary')+btn('weekly',tr('حصاد الأسبوع','Weekly report'))+'</div>'+
    btn('ramadan',tr('رمضان · خطتي ووردي','Ramadan · My plan'),'full rm-link')+
    (coach.tip?'<div class="panel">'+esc(coach.tip.text)+btn('coach',tr('مراجعة الجدول','Review schedule'),'full')+'</div>':'')+
    details(tr('جدول اليوم','Day profile'),'<p>'+tr('تُخفّف الأهداف الكمية عند الانشغال أو الامتحانات. خصّص باقي الأهداف من لوحة العادات.','Busy and exam days reduce amount goals. Customize other targets on the habit board.')+'</p><div class="row">'+
      [['morning','دوام صباحي','Morning'],['evening','دوام مسائي','Evening'],['night','مناوبة ليلية','Night'],['busy','مزدحم','Busy'],['exam','امتحانات','Exams'],['ramadan','رمضان','Ramadan'],['work','دوام','Work'],['off','إجازة','Rest']].map(([key,ar,en])=>btn('mode-'+key,tr(ar,en),E.dayMode(todayKey())===key?'primary':'')).join('')+'</div>')+
    details(tr('ودجة العادات','Habit widget'),'<div class="row">'+[1,3,5].map(n=>btn('rows-'+n,tr('صفوف الودجة · ','Widget rows · ')+n,read('rows',5)===n?'primary':'')).join('')+'</div>'+btn('widget',tr('إضافة ودجة العادات','Add habits widget'),'full'),section==='widget')+
    details(tr('سلاسل العادات','Habit chains'),ids.length<2?tr('أضف عادتين أولًا.','Add two habits first.'):
      '<label>'+tr('بعد إنجاز','After')+'<select id="hzFrom">'+opts+'</select></label><label>'+tr('اقترح','Suggest')+'<select id="hzTo"><option value="">'+tr('دون رابط','No link')+'</option>'+opts+'</select></label>'+btn('link',tr('حفظ الرابط','Save link'),'full primary'),section==='links')+
    details(tr('برامج يومية','Daily programs'),course()+btn('challenges',tr('كل التحديات','All challenges'),'full'),section==='course')+
    btn('learn',tr('من فكرة إلى عادة','Turn a tip into a habit'),'full')+
    details(tr('آخر 28 يومًا','Last 28 days'),pro()?report(ids)+'<div class="row">'+btn('month',tr('تقرير الشهر','Monthly'))+btn('year',tr('تقرير السنة','Yearly'))+'</div>':btn('compare',tr('اكتشف برو','Explore Pro'),'full'))+
    details(tr('شريك الالتزام','Accountability partner'),(native?.vaultEnabled?.()?btn('partner',tr('تحدّي سبعة أيام مع شريك','Seven-day partner challenge'),'full primary'):'')+'<p>'+tr('شارك نتيجة عادة واحدة فقط عبر تطبيق تختاره.','Share one habit result through an app of your choice.')+'</p><select aria-label="Habit" id="hzShare">'+opts+'</select>'+btn('share',tr('معاينة الرسالة','Preview message'),'full'))+
    (native?.supportsSteps?.()?healthPanel():'')+
    details(tr('المظهر والتفضيلات','Appearance & preferences'),prefs.map(([key,label])=>btn('pref-'+key,(read(key,false)?'✓ ':'○ ')+label,'full')).join(''),section==='prefs')+
    (native?.vaultEnabled?.()?btn('vault',tr('حسابي ومزامنة أجهزتي','Account & sync'),'full'):'')+btn('dismiss',tr('إغلاق','Close'),'full quiet');
  const sh=open(content,tr('حديقتي وخطتي','Garden & plan'));
  const from=sh.querySelector('#hzFrom');
  if(from){from.onchange=()=>{const index=ids.indexOf(links[ids[from.value]]);sh.querySelector('#hzTo').value=index<0?'':String(index);};from.onchange();}
  if(section)sh.querySelector('details[open]')?.scrollIntoView({block:'nearest'});
}
// Active-session sync. Never pass the journal, personal labels, counters or health metrics.
let syncing=false, pendingDays=null, timer=0, lastSync='', pairCode='';
const eligible=()=>E.selected().filter(id=>/^[a-zA-Z0-9_-]{1,96}$/.test(id)&&!id.startsWith('c_')&&!E.sched(id).goal);
function statusText(text){
  const el=document.getElementById('hzStatus');
  if(el)el.textContent=text;
}
function scheduleSync(ms=60000){
  clearTimeout(timer);
  if(syncing&&signed&&pro()&&!document.hidden)timer=setTimeout(()=>syncNow(),ms);
}
function stopSync(){
  clearTimeout(timer);syncing=false;pendingDays=null;lastSync='';
}
function syncNow(phrase){
  if(!signed||!pro()||pendingDays||(!syncing&&!phrase))return;
  pendingDays=HorizonCore.progress(getData(K.HABIT_PROG,{}),eligible());
  statusText(tr('جارٍ مزامنة الإنجاز…','Syncing completions…'));
  native.vaultAction('sync',JSON.stringify({phrase,days:pendingDays}));
}
function applyProgress(text){
  if(!pendingDays||!signed)return;
  const snapshot=pendingDays;pendingDays=null;
  try{
    const progress=getData(K.HABIT_PROG,{}), remote=JSON.parse(text);
    const updated=HorizonCore.reconcile(progress,eligible(),snapshot,remote);
    if(updated){
      localStorage.setItem(K.HABIT_PROG,JSON.stringify(progress));
      E.bust();E.refreshAll();AFAQ_P4.syncAlarms();
    }
    const current=HorizonCore.progress(progress,eligible());
    const retry=Object.keys(current).some(k=>current[k]!==remote[k]);
    syncing=true;
    lastSync=new Date().toLocaleTimeString(currentLang()==='ar'?'ar-AE':'en-GB');
    scheduleSync(retry?3000:60000);
    if(sheet?.id==='hzVault'&&!sheet.querySelector('[data-hz=auth-stopSync]')){close();vault();}
    statusText(tr('آخر مزامنة ','Last sync ')+lastSync);
  }catch{stopSync();showToast(tr('توقفت المزامنة. راجع مساحة التخزين.','Sync paused. Check free storage.'));}
}
document.addEventListener('visibilitychange',()=>scheduleSync(1200));
window.addEventListener('online',()=>scheduleSync(1200));
function pairRequest(op,code){
  native.vaultAction('pair',JSON.stringify({op,code}));
}
function partner(){
  if(!signed){vault();return;}
  pairCode='';
  open(art(tr('آفاق','Afaq'),tr('سبعة أيام معًا','Seven days together'))+
    '<p>'+tr('اتفقا على هدف. يرى شريكك عدد الأيام والتشجيعات فقط. تُحتسب الأيام من ساعة إنشاء التحدّي.','Agree on a goal. Your partner sees only day and cheer totals. Each day starts at the challenge creation hour.')+'</p><div id="hzPairBody" aria-live="polite"></div>'+
    btn('pair-status',tr('تحديث','Refresh'),'full')+btn('dismiss',tr('إغلاق','Close'),'full quiet'),tr('شريك الالتزام','Partner')).id='hzPair';
  pairRequest('status');
}
function showPair(p){
  if(sheet?.id!=='hzPair')return;
  let html='';
  if(p.state==='active'){
    html='<b>'+tr('اليوم ','Day ')+Number(p.day)+'/7</b>'+
      [[tr('أنت','You'),p.mine],[tr('شريكك','Partner'),p.other]].map(([label,n])=>'<div class="bed">'+label+' · '+Number(n)+'/7<progress aria-label="'+label+'" value="'+Number(n)+'" max="7"></progress></div>').join('')+
      '<p>'+tr('تشجيعات وصلتك · ','Cheers received · ')+Number(p.cheers)+'</p>'+
      (p.checked?'<b>'+tr('سجّلت إنجاز اليوم ✓','Checked in ✓')+'</b>':btn('pair-check',tr('أنجزت هدف اليوم','I met today’s goal'),'primary full'))+
      (p.cheered?'<p>'+tr('أرسلت تشجيع اليوم ✓','Cheer sent ✓')+'</p>':btn('pair-cheer',tr('شجّع شريكك','Cheer your partner'),'gold full'));
  }else if(p.state==='waiting'){
    pairCode=String(p.code);
    html='<p>'+tr('دعوة واحدة صالحة لمدة 24 ساعة من إنشائها. أرسل الرمز لشريكك فقط.','One use within 24 hours. Share only with your partner.')+'</p><bdi>'+esc(pairCode)+'</bdi>'+btn('invite',tr('مشاركة الرمز','Share code'),'full primary');
  }else if(p.state==='expired'){
    html=tr('انتهت صلاحية الدعوة. أنهِ التحدي لبدء آخر.','Invite expired. End this challenge to start again.');
  }else{
    html=(p.state==='invalid'?'<p>'+tr('الرمز غير صالح أو مستخدم.','Invalid or used code.')+'</p>':'')+
      btn('pair-new',tr('إنشاء تحدٍّ','Create challenge'),'primary full')+
      '<label>'+tr('لديك دعوة؟','Have an invitation?')+'<input id="hzCode" autocomplete="off" dir="ltr" maxlength="36"></label>'+btn('pair-join',tr('الانضمام بالرمز','Join by code'),'full');
  }
  if(['active','waiting','expired'].includes(p.state))html+=btn('pair-leave',tr('إنهاء التحدي','End challenge'),'quiet full');
  sheet.querySelector('#hzPairBody').innerHTML=html;
}
async function pairClick(op){
  if(op==='leave'&&!await afaqConfirm(tr('إنهاء التحدّي؟','End challenge?'),tr('سينتهي للطرفين وتُمسح نتائج التحدّي فقط.','This ends the challenge for both people and clears only challenge results.'),tr('إنهاء','End'),true))return;
  const code=op==='join'?document.getElementById('hzCode')?.value.trim():undefined;
  if(op==='join'&&!/^[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(code||''))return showToast(tr('تحقق من رمز الدعوة','Check invite code'));
  pairRequest(op,code);
}
const measurements=()=>({
  steps:[tr('الخطوات','Steps'),tr('خطوة','steps')],
  distance:[tr('المسافة','Distance'),tr('متر','m')],
  exercise:[tr('التمارين','Exercise'),tr('دقيقة','min')],
  sleep:[tr('النوم','Sleep'),tr('دقيقة','min')]
});
function healthPanel(){
  return details(tr('نشاطي ونومي','Activity & sleep'),'<p>'+tr('من منتصف الليل حتى الآن. يُطلب إذن المؤشر الذي تختاره فقط. لا تُحفظ القياسات ولا تُرفع.','Since local midnight. Only the selected permission is requested. Values stay on this screen.')+'</p>'+
    Object.entries(measurements()).map(([k,v])=>'<div class="row">'+btn('metric-'+k,v[0])+'<output aria-live="polite" id="metric-'+k+'">—</output></div>').join(''));
}
window.hzMetric=(key,n)=>{
  const out=document.getElementById('metric-'+key);
  if(!out)return;
  const result=n===-3?tr('لا توجد بيانات','No data'):n===-2?tr('لم يُمنح الإذن','Permission declined'):n<0?tr('غير متاح','Unavailable'):n+' '+measurements()[key][1];
  out.textContent=result;
};

function vault(){
  const field=(id,label,type='password')=>'<label>'+label+'<input dir="auto" type="'+type+'" id="'+id+'" autocomplete="off"></label>';
  const content=art('AFAQ  /  SYNC',tr('بياناتك بين أجهزتك','Your devices'))+
    '<p>'+tr('مزامنة تجريبية عبر Supabase. النسخ الكامل إجراء يدوي منفصل يشمل اليوميات. يتم التشفير على الهاتف.','Experimental Supabase sync. Manual full backups include journals. Encryption happens on this device.')+'</p>'+
    (!native?.vaultAction || !native?.vaultEnabled?.()?tr('النقل التجريبي متاح في نسخة الاختبار. استخدم النسخ المشفّر من الإعدادات.','Device transfer is in testing. Use encrypted backups in Settings.'):!signed?
    field('hzEmail',tr('البريد الإلكتروني','Email'),'email')+field('hzPassword',tr('كلمة مرور الحساب','Account password'))+
    '<div class="row">'+btn('auth-login',tr('دخول','Sign in'),'primary')+btn('auth-register',tr('حساب جديد','Register'))+'</div>':
    '<p>'+tr('احتفظ بعبارة مستقلة من 12 حرفًا أو أكثر. لا يمكن استعادتها.','Keep a separate phrase of 12+ characters. It cannot be recovered.')+'</p>'+
    field('hzPhrase',tr('عبارة التشفير','Passphrase'))+
    (pro()?field('hzRepeat',tr('تأكيد العبارة للرفع والمزامنة','Repeat for upload or sync')):'')+
    (pro()?'<div class="panel"><b>'+tr('مزامنة الإنجاز','Completion sync')+'</b><p>'+tr('تُدمج أيام العادات الأساسية المحددة دون عدّادات أو يوميات. عند أول اتصال نحتفظ بالإنجاز عند الاختلاف. التحديث كل دقيقة أثناء الاستخدام حتى الخروج أو إغلاق الجلسة.','Only selected standard yes/no habits sync. Initial ties keep completions. Updates run every minute during this foreground session.')+'</p>'+
      (syncing?btn('auth-stopSync',tr('إيقاف المزامنة','Stop syncing'),'full'):btn('auth-sync',tr('بدء المزامنة المشفّرة','Start encrypted sync'),'primary full'))+'</div>':'')+
    btn('partner',tr('شريك الالتزام','Accountability partner'),'full')+
    btn('auth-pull',tr('معاينة النسخة السحابية','Preview cloud copy'),'full')+
    (pro()?btn('auth-push',tr('رفع نسخة مشفّرة','Upload encrypted copy'),'primary full'):btn('compare',tr('الرفع مع برو','Upload with Pro'),'full'))+
    btn('auth-delete',tr('حذف النسخة السحابية','Delete cloud copy'),'quiet full')+btn('auth-logout',tr('خروج من الجهاز','Sign out locally'),'full'))+
    '<div id="hzStatus" role="status"></div>'+btn('dismiss',tr('إغلاق','Close'),'full quiet');
  open(content,tr('أجهزتي','Devices')).id='hzVault';
}
async function send(action){
  const val=id=>document.getElementById(id)?.value||'';
  const input={};
  if(action==='login'||action==='register'){
    input.email=val('hzEmail').trim();input.password=val('hzPassword');
    if(!input.email.includes('@')||input.password.length<8)return showToast(tr('أدخل بريدًا وكلمة مرور من 8 أحرف على الأقل.','Enter email and a password of 8+ characters.'));
  }
  if(action==='sync'||['push','pull'].includes(action)){
    input.phrase=val('hzPhrase');
    if(input.phrase.length<12||['push','sync'].includes(action)&&input.phrase!==val('hzRepeat'))return showToast(tr('تحقق من طول العبارة وتطابقها.','Check passphrase length and confirmation.'));
  }
  if(action==='sync')return syncNow(input.phrase);
  if(action==='logout'||action==='stopSync')stopSync();
  if(['push','delete'].includes(action)){
    if(!await afaqConfirm(tr('تأكيد','Confirm'),action==='push'?tr('رفع بيانات هذا الجهاز واستبدال النسخة السابقة إن وجدت؟','Upload this device and replace the previous snapshot if present?'):tr('حذف النسخة السحابية نهائيًا؟','Permanently delete the cloud copy?'),tr('متابعة','Continue'),true))return;
    if(action==='push')input.backup=AFAQ_PRO.test.collectBackup();
  }
  const status=document.getElementById('hzStatus');
  if(status)status.textContent=tr('جارٍ الاتصال…','Connecting…');
  native.vaultAction(action,JSON.stringify(input));
}
window.hzVaultResult=(status,data)=>{
  if(['ready','out','verify'].includes(status))signed=status==='ready';
  if(['ready','out','verify'].includes(status))stopSync();
  if(status==='synced')return applyProgress(data);
  if(status==='stopped'){stopSync();if(sheet?.id==='hzVault'){close();vault();}return;}
  if(status==='pair'){showPair(JSON.parse(data));return;}
  if(status==='syncRace'){pendingDays=null;syncing=true;scheduleSync(3000);return;}
  if(status==='busy'&&data==='sync'){pendingDays=null;scheduleSync(4000);return;}
  if(status==='error'&&data==='sync'||status==='syncPhrase')stopSync();
  if(data==='pair'&&['error','busy'].includes(status))return showToast(tr('تعذّر الاتصال. أعد المحاولة.','Could not connect. Retry.'));
  const msg={
    busy:tr('يوجد طلب قيد التنفيذ. حاول مجددًا.','Request in progress. Try again.'),
    syncPhrase:tr('تعذّر فتح التقدّم. تحقّق من عبارة المزامنة.','Check your sync passphrase.'),
    verify:tr('تحقّق من بريدك ثم سجّل الدخول.','Verify your email, then sign in.'),
    saved:tr('تم حفظ النسخة المشفّرة.','Encrypted snapshot saved.'),
    empty:tr('لا توجد نسخة بعد.','No snapshot yet.'),
    conflict:tr('توجد نسخة أخرى. عاينها قبل الرفع.','Another copy exists. Preview it before uploading.'),
    deleted:tr('حُذفت النسخة.','Snapshot deleted.'),
    phrase:tr('تعذّر فك التشفير. راجع العبارة.','Could not open backup. Check the phrase.'),
    error:tr('تعذّر الاتصال أو التحقق. جرّب تسجيل الدخول مجددًا.','Request failed. Check your connection or sign in again.')
  };
  if(sheet?.id!=='hzVault')return;
  if(status==='preview'){close();afaqOnBackupImported(data);return;}
  if(status==='ready'||status==='out'){close();vault();return;}
  sheet.querySelector('#hzStatus').textContent=msg[status]||'';
};
document.addEventListener('click',e=>{
  const button=e.target.closest('[data-hz]'); if(!button)return;
  const a=button.dataset.hz,ids=E.selected(),val=id=>document.getElementById(id)?.value;
  if(a.startsWith('metric-')){native.healthMetric(a.slice(7));return;}
  if(a.startsWith('pair-')){pairClick(a.slice(5));return;}
  if(a==='partner'){close();partner();return;}
  if(a==='invite'){if(pairCode)native?.shareText(pairCode);return;}
  if(a==='dates')return window.afaqDates();
  if(a==='tap'){
    const id=button.closest('#hzHome').dataset.next;
    if(ids.includes(id)&&!E.doneOn(id,todayKey()))afaqP3Tap(id,button);
    return;
  }
  if(a.startsWith('auth-')){send(a.slice(5));return;}
  if(a==='periodShare'){const msg=sheet.dataset.summary;afaqConfirm(tr('مشاركة','Share'),esc(msg),tr('مشاركة','Share')).then(ok=>{if(ok)native?.shareText(msg);});return;}
  if(a==='share'){
    const id=ids[val('hzShare')];if(!id)return;
    const message=E.label(id)+' · '+tr('سلسلتي الحالية ','My streak ')+E.streak(id)+' · '+tr('هل تنضم إليّ هذا الأسبوع؟','Join me this week?');
    afaqConfirm(tr('مشاركة','Share'),esc(message),tr('مشاركة','Share')).then(ok=>{if(ok)native?.shareText(message);});return;
  }
  if(a==='link'){
    const from=ids[val('hzFrom')],to=ids[val('hzTo')];
    if(!from)return;
    try{save('links',HorizonCore.link(read('links',{}),from,to));}
    catch{showToast(tr('اختر رابطًا لا يعيدك إلى نقطة البداية.','Choose a link that does not form a loop.'));return;}
    showToast(tr('حُفظ الرابط','Link saved'));
    close();garden();return;
  }
  close();
  if(a==='dismiss')return;
  if(a==='subscribe')return afaqOpenPaywall('launch');
  if(a==='compare')return compare();
  if(a==='vault')return vault();
  if(a==='hub')return hub();
  if(a==='garden')return garden();
  if(a==='build')return afaqP4BuildDay();
  if((a==='month'||a==='year')&&pro())return periodSummary(a);
  if(a==='learn')return go('tips-library');
  if(a.startsWith('mode-'))return afaqP4Mode(a.slice(5));
  if(a.startsWith('rows-')){save('rows',Number(a.slice(5)));E.refreshAll();hub('widget');return;}
  if(a==='ramadan')return AfaqMonth.dashboard();
  if(a==='weekly')return afaqP4Report();
  if(a==='challenges')return go('pro-challenges');
  if(a==='widget')return afaqP3PinWidget();
  if(a==='coach'){const id=E.coach().tip?.id;if(id)afaqP3Schedule(id);return;}
  if(a.startsWith('pref-')){const k=a.slice(5);save(k,!read(k,false));appearance();hub('prefs');return;}
  if(a.startsWith('program-'))save('course',{id:Number(a.slice(8)),days:[]});
  if(a==='lesson'){
    const state=read('course',null);if(!state)return;
    if(!state.days.includes(todayKey()))state.days.push(todayKey());
    save('course',state);
  }
  if(a==='finish'){save('history',[...read('history',[]),read('course',null)]);save('course',null);}
  hub('course');
});
window.hzOpen=name=>({hub,garden,compare,prefs:()=>hub('prefs'),course:()=>hub('course'),links:()=>hub('links'),widget:()=>hub('widget')}[name]||hub)();
let milestone;
window.addEventListener('afaq:done',e=>{
  const today=todayKey();
  const allDone=k=>{
    const due=E.selected().filter(id=>E.isDue(id,k));
    return due.length>0&&due.every(id=>E.doneOn(id,k));
  };
  const week=()=>Array.from({length:7},(_,i)=>dayKey(-i)).every(allDone);
  clearTimeout(milestone);
  const id=e.detail,origin=navStack[navStack.length-1];
  milestone=setTimeout(()=>{
    if(document.hidden||today!==todayKey()||navStack[navStack.length-1]!==origin||document.querySelector('.v2-sheet.show,.sk-stage,#start26')||!E.doneOn(id,today))return;
    if(!read('reviewed',false)&&native?.requestWeekReview&&week()){
      save('reviewed',true);save('reviewDay',today);native.requestWeekReview();return;
    }
    if(read('reviewDay','')===today||pro()||read('hide',false)||read('first',today)>=today||
       read('offer','')>dayKey(-7)||Date.now()-Number(read('offerTime',0))<604800000)return;
    save('offer',today);save('offerTime',Date.now());compare();
  },1800);
  scheduleSync(2200);
  preferred=read('links',{})[e.detail]||'';
  home();
  if(preferred&&document.getElementById('hzHome')?.dataset.next===preferred)showToast(tr('خطوتك التالية · ','Up next · ')+E.label(preferred));
});
document.addEventListener('keydown',e=>{
  if(['Enter',' '].includes(e.key)&&e.target.matches('.v2-habit[role=button],.v2-level[role=button],.v2-chip[role=button]')){
    e.preventDefault();e.target.click();
  }
});
window.addEventListener('afaq:subscription',()=>{if(pro()&&sheet?.id==='hzCompare')close();home();});
window.addEventListener('afaq:month',home);
let calendarDate=AfaqMonth.local();
function checkDate(){
  if(document.hidden||calendarDate===AfaqMonth.local())return;
  calendarDate=AfaqMonth.local();E.bust();E.refreshAll();AFAQ_P4.syncAlarms();window.afaqSyncNativeReminders?.();
}
document.addEventListener('visibilitychange',checkDate);
setInterval(checkDate,60000);
function boot(){
  appearance();
  const root=document.getElementById('screen-home');
  if(!root)return;
  let pending=false;
  new MutationObserver(records=>{
    if(pending||records.every(r=>r.target.closest?.('#hzHome')))return;
    if(document.querySelector('#hzCompare.show')&&pro())close();
    if(document.getElementById('hzHome')&&root.querySelector('.v2-habit[role=button]'))return;
    pending=true;requestAnimationFrame(()=>{pending=false;home();});
  }).observe(root,{childList:true,subtree:true});
  home();
  requestAnimationFrame(()=>requestAnimationFrame(()=>{
    if(root.querySelector('.v2-today')&&root.querySelector('#hzHome'))native?.homePainted?.();
  }));
  const last=read('last',''),returning=last&&last<dayKey(-6);
  save('last',todayKey());
  // Pro offer: never on the first day the app is used, and at most once every 7 days.
  let first=read('first','');
  if(!first){first=last||todayKey();save('first',first);}

  setTimeout(()=>{
    if(document.hidden||navStack[navStack.length-1]!=='home'||document.querySelector('.v2-sheet.show,.sk-stage,#start26'))return;
    if(returning&&!read('course',null)){
      open(art(tr('آفاق','Afaq'),tr('أهلًا بعودتك','Welcome back'))+'<p>'+tr('ما أنجزته محفوظ. نبدأ بسبعة أيام خفيفة؟','Your progress is here. Try a gentle week?')+'</p>'+btn('program-0',tr('ابدأ العودة','Start again'),'primary full')+btn('dismiss',tr('لاحقًا','Later'),'full'),tr('عودة','Return'));

    }
  },950);
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot);else boot();
})();
