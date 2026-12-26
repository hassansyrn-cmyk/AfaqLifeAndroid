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
    [tr('إنقاذ اليوم','Rough days'),tr('مرتان شهريًا','2 per month'),tr('بلا حدود','Unlimited')],
    [tr('الجدول','Schedule'),tr('دوام وإجازة','Work & rest'),tr('مناوبات متكررة','Rotating shifts')],
    [tr('التقدّم','Progress'),tr('أساسي','Basic'),tr('تحليل معمّق','Deep insights')],
    [tr('الإعلانات','Ads'),tr('تظهر','Included'),tr('بلا إعلانات','Ad-free')],
    [tr('النسخ الاحتياطي','Backups'),tr('محلي','Local'),tr('سحابي مشفّر','Encrypted cloud')]
  ];
  const copy='<button type="button" class="hz-close" data-hz="dismiss" aria-label="'+tr('إغلاق','Close')+'">×</button>'+art('AFAQ  ✦  PRO',tr('روتين يتكيّف مع يومك','A routine that adapts'))+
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
  const content=(next?btn('tap',tr('التالي · ','Next · ')+E.label(next)+reminder+'  +','full primary'):'')+
    '<div class="row">'+btn('hub',tr('حديقتي وخطتي','Garden & plan'))+(!pro()?btn('compare',tr('✦ آفاق برو','✦ Afaq Pro'),'gold'):btn('weekly',tr('حصاد الأسبوع','Weekly review')))+'</div>';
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
function garden(ids){
  const prog=getData(K.HABIT_PROG,{}),links=read('links',{});
  return ids.map(id=>{
    const n=Object.values(prog[id]?.days||{}).filter(Boolean).length;
    const levels=[0,7,30,90,365],stage=levels.filter(x=>n>=x).length-1;
    const target=levels[stage+1]||365;
    const link=ids.includes(links[id])?' ← '+esc(E.label(links[id])):'';
    return '<div class="bed"><span class="tree">'+['🌱','🌿','🌳','🌸','🌴'][stage]+'</span> '+esc(E.label(id))+link+' · '+n+' '+tr(n===1?'يوم':n>=3&&n<=10?'أيام':'يومًا',n===1?'day':'days')+'<progress aria-label="'+esc(E.label(id))+'" max="'+target+'" value="'+Math.min(n,target)+'"></progress></div>';
  }).join('')||btn('build',tr('أنشئ روتينك','Build your routine'));
}
const programs=()=>[
  [tr('عودة هادئة','Gentle return'),7,[tr('اختر عادة واحدة وأنجز أصغر خطوة.','Take the smallest step on one habit.'),tr('كرّرها بعد نشاط ثابت في يومك.','Repeat after a daily cue.'),tr('حدّد ما سهّل عودتك واحتفظ به.','Keep what helped you return.')]],
  [tr('صباح هادئ','Calm mornings'),14,[tr('جهّز ليلًا ما تحتاجه صباحًا.','Prepare your morning essentials tonight.'),tr('ابدأ بخمس دقائق دون شاشة.','Start with five minutes away from screens.'),tr('أنجز أولويتك الأولى قبل الرسائل.','Do one priority before messages.')]],
  [tr('استعادة التركيز','Regain focus'),21,[tr('أغلق المشتتات لخمس دقائق.','Remove distractions for five minutes.'),tr('أكمل جلسة تركيز مدتها 15 دقيقة.','Complete a 15-minute focus block.'),tr('أكمل جلسة 25 دقيقة وسجّل النتيجة.','Finish a 25-minute session and log it.')]],
  [tr('العودة للقراءة','Read again'),30,[tr('اقرأ صفحة وسمّ الفكرة الأهم.','Read a page and name its key idea.'),tr('اقرأ خمس صفحات واكتب سؤالًا.','Read five pages and note a question.'),tr('طبّق فكرة من قراءتك اليوم.','Act on one idea you read today.')]]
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
  const sh=open(art('AFAQ  /  '+days,lines[0])+lines.slice(1).map(line=>'<p>'+esc(line)+'</p>').join('')+body+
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
  const prefs=[['simple',tr('واجهة مبسطة','Simple home')],['large',tr('نص أكبر','Larger text')],['contrast',tr('تباين أعلى','High contrast')],['oled',tr('أسود ليلي','OLED dark')],['hide',tr('إخفاء عرض برو عند الفتح','Hide startup offer')]];
  const content=art(tr('آفاق  /  اليوم','AFAQ  /  TODAY'),tr('كل خطوة تنمو معك','Every step grows'))+
    '<div class="row">'+btn('build',tr('ابنِ يومي','Build my day'),'primary')+btn('weekly',tr('حصاد الأسبوع','Weekly report'))+'</div>'+
    (coach.tip?'<div class="panel">'+esc(coach.tip.text)+btn('coach',tr('مراجعة الجدول','Review schedule'),'full')+'</div>':'')+
    details(tr('جدول اليوم','Day profile'),'<p>'+tr('تُخفّف الأهداف الكمية عند الانشغال أو الامتحانات. خصّص باقي الأهداف من لوحة العادات.','Busy and exam days reduce amount goals. Customize other targets on the habit board.')+'</p><div class="row">'+
      [['morning','دوام صباحي','Morning'],['evening','دوام مسائي','Evening'],['night','مناوبة ليلية','Night'],['busy','مزدحم','Busy'],['exam','امتحانات','Exams'],['ramadan','رمضان','Ramadan'],['work','دوام','Work'],['off','إجازة','Rest']].map(([key,ar,en])=>btn('mode-'+key,tr(ar,en),E.dayMode(todayKey())===key?'primary':'')).join('')+'</div>')+
    details(tr('حديقتي','My garden'),garden(ids)+'<div class="row">'+[1,3,5].map(n=>btn('rows-'+n,tr('صفوف الودجة · ','Widget rows · ')+n,read('rows',5)===n?'primary':'')).join('')+'</div>'+btn('widget',tr('إضافة ودجة العادات','Add habits widget'),'full'),section==='garden')+
    details(tr('سلاسل العادات','Habit chains'),ids.length<2?tr('أضف عادتين أولًا.','Add two habits first.'):
      '<label>'+tr('بعد إنجاز','After')+'<select id="hzFrom">'+opts+'</select></label><label>'+tr('اقترح','Suggest')+'<select id="hzTo"><option value="">'+tr('بدون رابط','No link')+'</option>'+opts+'</select></label>'+btn('link',tr('حفظ الرابط','Save link'),'full primary'),section==='links')+
    details(tr('برامج يومية','Daily programs'),course()+btn('challenges',tr('كل التحديات','All challenges'),'full'),section==='course')+
    btn('learn',tr('من فكرة إلى عادة','Turn a tip into a habit'),'full')+
    details(tr('آخر 28 يومًا','Last 28 days'),pro()?report(ids)+'<div class="row">'+btn('month',tr('تقرير الشهر','Monthly'))+btn('year',tr('تقرير السنة','Yearly'))+'</div>':btn('compare',tr('اكتشف برو','Explore Pro'),'full'))+
    details(tr('شريك الالتزام','Accountability partner'),'<p>'+tr('شارك نتيجة عادة واحدة فقط عبر تطبيق تختاره.','Share one habit result through an app of your choice.')+'</p><select aria-label="Habit" id="hzShare">'+opts+'</select>'+btn('share',tr('معاينة الرسالة','Preview message'),'full'))+
    (native?.supportsSteps?.()?details(tr('خطوات اليوم','Today’s steps'),'<p>'+tr('قراءة من Health Connect لهذا اليوم فقط، دون حفظ العدد أو رفعه.','Read today’s total from Health Connect without storing or uploading the count.')+'</p><output id="hzSteps" aria-live="polite"></output>'+btn('steps',tr('قراءة خطواتي','Read steps'),'full')):'')+
    details(tr('المظهر والتفضيلات','Appearance & preferences'),prefs.map(([key,label])=>btn('pref-'+key,(read(key,false)?'✓ ':'○ ')+label,'full')).join(''),section==='prefs')+
    (native?.vaultEnabled?.()?btn('vault',tr('نقل مشفّر بين أجهزتي','Encrypted device transfer'),'full'):'')+btn('dismiss',tr('إغلاق','Close'),'full quiet');
  const sh=open(content,tr('حديقتي وخطتي','Garden & plan'));
  const from=sh.querySelector('#hzFrom');
  if(from){from.onchange=()=>{const index=ids.indexOf(links[ids[from.value]]);sh.querySelector('#hzTo').value=index<0?'':String(index);};from.onchange();}
  if(section)sh.querySelector('details[open]')?.scrollIntoView({block:'nearest'});
}
function vault(){
  const field=(id,label,type='password')=>'<label>'+label+'<input dir="auto" type="'+type+'" id="'+id+'" autocomplete="off"></label>';
  const content=art('AFAQ  /  SYNC',tr('بياناتك بين أجهزتك','Your devices'))+
    '<p>'+tr('نقل يدوي اختياري عبر Supabase. تُشفَّر نسخة كاملة على الهاتف قبل رفعها، ولا تندمج التغييرات تلقائيًا.','Optional manual transfer via Supabase. A full snapshot is encrypted on your phone. Changes do not merge automatically.')+'</p>'+
    (!native?.vaultAction || !native?.vaultEnabled?.()?tr('النقل التجريبي متاح في نسخة الاختبار. استخدم النسخ المشفّر من الإعدادات.','Device transfer is in testing. Use encrypted backups in Settings.'):!signed?
    field('hzEmail',tr('البريد الإلكتروني','Email'),'email')+field('hzPassword',tr('كلمة مرور الحساب','Account password'))+
    '<div class="row">'+btn('auth-login',tr('دخول','Sign in'),'primary')+btn('auth-register',tr('حساب جديد','Register'))+'</div>':
    '<p>'+tr('احتفظ بعبارة مستقلة من 12 حرفًا أو أكثر. لا يمكن استعادتها.','Keep a separate phrase of 12+ characters. It cannot be recovered.')+'</p>'+
    field('hzPhrase',tr('عبارة تشفير النسخة','Backup passphrase'))+
    btn('auth-pull',tr('معاينة النسخة السحابية','Preview cloud copy'),'full')+
    (pro()?field('hzRepeat',tr('تأكيد العبارة للرفع','Repeat phrase for upload'))+btn('auth-push',tr('رفع نسخة مشفّرة','Upload encrypted copy'),'primary full'):btn('compare',tr('الرفع مع برو','Upload with Pro'),'full'))+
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
  if(['push','pull'].includes(action)){
    input.phrase=val('hzPhrase');
    if(input.phrase.length<12||action==='push'&&input.phrase!==val('hzRepeat'))return showToast(tr('تحقق من طول العبارة وتطابقها.','Check passphrase length and confirmation.'));
  }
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
  const msg={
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
  if(a==='steps'){native.readTodaySteps();return;}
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
    close();hub('garden');return;
  }
  close();
  if(a==='dismiss')return;
  if(a==='subscribe')return afaqOpenPaywall('launch');
  if(a==='compare')return compare();
  if(a==='vault')return vault();
  if(a==='hub')return hub();
  if(a==='build')return afaqP4BuildDay();
  if((a==='month'||a==='year')&&pro())return periodSummary(a);
  if(a==='learn')return go('tips-library');
  if(a.startsWith('mode-'))return afaqP4Mode(a.slice(5));
  if(a.startsWith('rows-')){save('rows',Number(a.slice(5)));E.refreshAll();hub('garden');return;}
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
window.addEventListener('afaq:done',e=>{
  preferred=read('links',{})[e.detail]||'';
  home();
  if(preferred&&document.getElementById('hzHome')?.dataset.next===preferred)showToast(tr('خطوتك التالية · ','Up next · ')+E.label(preferred));
});
document.addEventListener('keydown',e=>{
  if(['Enter',' '].includes(e.key)&&e.target.matches('.v2-habit[role=button],.v2-level[role=button],.v2-chip[role=button]')){
    e.preventDefault();e.target.click();
  }
});
window.hzSteps=n=>{
  const out=document.getElementById('hzSteps');
  if(out)out.textContent=n===-2?tr('لم يُمنح الإذن','Permission declined'):n<0?tr('الخدمة غير متاحة','Service unavailable'):n+' '+tr('خطوة','steps');
};
window.addEventListener('afaq:subscription',()=>{if(pro()&&sheet?.id==='hzCompare')close();home();});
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
  const last=read('last',''),returning=last&&last<dayKey(-6);
  save('last',todayKey());
  setTimeout(()=>{
    if(document.hidden||navStack[navStack.length-1]!=='home'||document.querySelector('.v2-sheet.show'))return;
    if(returning&&!read('course',null)){
      open(art('AFAQ',tr('أهلًا بعودتك','Welcome back'))+'<p>'+tr('ما أنجزته محفوظ. نبدأ بسبعة أيام خفيفة؟','Your progress is here. Try a gentle week?')+'</p>'+btn('program-0',tr('ابدأ العودة','Start again'),'primary full')+btn('dismiss',tr('لاحقًا','Later'),'full'),tr('عودة','Return'));
    } else if(!pro()&&!read('hide',false)&&read('offer','')!==todayKey()){
      save('offer',todayKey());compare();
    }
  },950);
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot);else boot();
})();
