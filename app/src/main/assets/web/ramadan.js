'use strict';
const RamadanPlan=(()=>{
  const serial=k=>Date.parse(k+'T00:00:00Z')/86400000;
  function valid(k){
    return typeof k==='string'&&/^\d{4}-\d\d-\d\d$/.test(k)&&Number.isInteger(serial(k))&&shift(k,0)===k;
  }
  const shift=(k,n)=>new Date((serial(k)+n)*86400000).toISOString().slice(0,10);
  function day(c,k){
    if(!c?.enabled||!valid(c.start)||![29,30].includes(c.length)||!valid(k))return 0;
    const n=serial(k)-serial(c.start)+1;
    return n>0&&n<=c.length?n:0;
  }
  function reading(c,log,k){
    const n=day(c,k);
    let before=0,total=0;
    for(let i=0;i<c.length;i++){
      const date=shift(c.start,i);
      const pages=Number(log[date]?.pages)||0;
      total+=pages;
      if(date<k)before+=pages;
    }
    const today=Number(log[k]?.pages)||0;
    return {total,today,goal:n?Math.max(0,Math.ceil((c.pages-before)/(c.length-n+1))):0};
  }
  function alerts(c,k,pt){
    if(!day(c,k)||!c.alerts||!pt||!(pt.fajr>=0&&pt.maghrib>pt.fajr&&pt.maghrib<1440))return [];
    return [['suhoor',pt.fajr-45],['iftar',pt.maghrib-10],['reading',pt.maghrib+75]].filter(a=>a[1]>=0&&a[1]<1440);
  }
  return {valid,shift,day,reading,alerts};
})();
if(typeof module!=='undefined')module.exports=RamadanPlan;
if(typeof window!=='undefined')window.AfaqMonth=(()=>{
 const R=RamadanPlan, key=P+'ramadan_v1', records=P+'ramadan_log';
 const cfg=()=>getData(key,{}),logs=()=>getData(records,{});
 const tr=(ar,en)=>currentLang()==='ar'?ar:en;
 const local=()=>{const d=new Date();return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');};
 const day=k=>R.day(cfg(),k);
 const quiet=()=>{const c=cfg();return c.enabled&&c.quiet&&R.valid(c.start)&&local()<=R.shift(c.start,c.length-1);};
 const fmt=m=>window.AFAQ_P4.fmt(m);
 const slot=(id,name,css='')=>'<button type="button" data-rm="'+id+'" class="'+css+'">'+escapeHtml(name)+'</button>';
 const title=(tag,name)=>'<div class="art rm-art"><b dir="auto">'+tag+'</b><h2 dir="auto">'+name+'</h2></div>';
 const close=()=>window.afaqCloseTopSheet();
 function present(html){
   const el=window.afaqOpenSheet('<div class="hz rm" dir="'+(currentLang()==='ar'?'rtl':'ltr')+'">'+html+'</div>');
   el.classList.add('hz-sheet','rm-sheet');el.setAttribute('role','dialog');el.setAttribute('aria-label',tr('رمضان','Ramadan'));
   el.tabIndex=-1;el.focus({preventScroll:true});
   return el;
 }
 function banner(){
   const c=cfg(),k=local(),n=day(k);
   if(!n)return '';
   const p=R.reading(c,logs(),k);
   return '<button class="rm-banner full" type="button" data-rm="open"><strong>'+tr('رمضان · اليوم ','Ramadan · Day ')+n+'</strong><span>'+tr('ورد اليوم ','Reading ')+p.today+' / '+p.goal+' '+tr('صفحة','pages')+'</span></button>';
 }
 function form(){
   const c=cfg(),guess=R.valid(c.start)?'':window.skyRamadanStart?.()||'',start=R.valid(c.start)?c.start:guess;
   const body=title(tr('آفاق · رمضان','Afaq · Ramadan'),tr('خطتي الرمضانية','My Ramadan plan'))+
     '<p>'+(guess?tr('وضعنا الموعد المتوقع حسب تقويم أم القرى. عدّله عند إعلان بلدك.','We filled in the expected date from the Umm al-Qura calendar. Change it when your country announces.'):tr('اختر أول يوم صيام وفق الإعلان المحلي. يمكنك تصحيح التاريخ والمدة لاحقًا.','Use the locally announced first day of fasting. You can change the dates later.'))+'</p>'+
     '<label>'+tr('أول يوم صيام','First fast')+'<input id="rmStart" type="date" required value="'+start+'"></label>'+
     '<div class="row"><label>'+tr('مدة الشهر','Month length')+'<select id="rmLength"><option>30</option><option '+(c.length===29?'selected':'')+'>29</option></select></label>'+
     '<label>'+tr('هدف الصفحات','Page target')+'<input id="rmTarget" type="number" min="1" max="6000" value="'+(Number(c.pages)||604)+'"></label></div>'+
     '<p>'+tr('عدّل الهدف حسب عدد صفحات مصحفك. يتوزّع المتبقي على الأيام الباقية.','Choose the page count of your edition. Remaining pages are spread over the days left.')+'</p>'+
     '<label class="rm-check"><input type="checkbox" id="rmQuiet" '+(c.quiet!==false?'checked':'')+'>'+tr('إيقاف رسائل الماء الذكية من الآن لنهاية الشهر وتأجيل تذكير عادة الماء إلى المساء في أيام الصيام','Pause smart water prompts now through month end and move daytime water habit reminders to the evening on fasting days')+'</label>'+
     '<label class="rm-check"><input type="checkbox" id="rmAlerts" '+(c.alerts?'checked':'')+'>'+tr('تذكيرات السحور والإفطار والورد','Suhoor, iftar and reading reminders')+'</label>'+
     '<small>'+tr('تُحسب الأوقات تقريبياً بحسب المدينة وتوقيت الهاتف. راجع التقويم الرسمي المحلي.','Estimates use your selected city and phone time zone. Check your local official calendar.')+'</small>'+
     slot('city',tr('إعداد مواقيت الصلاة','Prayer time settings'),'full')+
     '<div role="alert" class="rm-error"></div>'+slot('save',tr('حفظ الخطة','Save plan'),'full primary')+
     (c.enabled?slot('pause',tr('إيقاف الوضع والاحتفاظ بالسجل','Turn off and keep history'),'full quiet'):'')+slot('close',tr('إغلاق','Close'),'full quiet');
   present(body);
 }
 function refresh(){
   window.AFAQ_P3.bust();window.AFAQ_P3.refreshAll();window.AFAQ_P4.syncAlarms();window.afaqSyncNativeReminders?.();
 }
 function save(el){
   const val=id=>el.querySelector('#rm'+id);
   const c={enabled:true,start:val('Start').value,length:Number(val('Length').value),pages:Number(val('Target').value),quiet:val('Quiet').checked,alerts:val('Alerts').checked};
   const fail=s=>{el.querySelector('.rm-error').textContent=s;};
   if(!R.valid(c.start)||!Number.isInteger(c.pages)||c.pages<1||c.pages>6000)return fail(tr('تحقّق من التاريخ وعدد الصفحات.','Check date and page count.'));
   if(c.alerts&&!AFAQ_P4.prayerOn(c.start))return fail(tr('اختر مدينة الصلاة أولاً أو أوقف التذكيرات.','Choose a prayer city first or turn reminders off.'));
   try{localStorage.setItem(key,JSON.stringify(c));}catch{return fail(tr('تعذّر الحفظ','Could not save'));}
   if(c.alerts)window.AfaqAndroid?.requestNotificationPermission?.();
   close();refresh();dashboard();
 }
 function dashboard(chosen){
   const c=cfg(),today=local();
   if(!c.enabled||!R.valid(c.start))return form();
   const end=R.shift(c.start,c.length-1);
   const k=chosen||(today<c.start?c.start:today>end?end:today);
   const n=day(k),log=logs(),row=log[k]||{},p=R.reading(c,log,k);
   const pt=AFAQ_P4.prayerOn(k),future=k>today;
   const note=today<c.start?tr('تبدأ خطتك في ','Your plan starts ')+c.start:today>end?tr('حصاد رمضان','Ramadan recap'):tr('اليوم ','Day ')+n+' / '+c.length;
   const fields=[['fast',tr('الصيام','Fast')],['prayer',tr('الصلاة','Prayer')],['dhikr',tr('الأذكار','Dhikr')],['give',tr('صدقة أو إحسان','Kindness')],['night',tr('قيام الليل','Night prayer')],['rest',tr('يوم بعذر','Excused day')]];
   let active=0;
   const calendar=Array.from({length:c.length},(_,i)=>{
     const date=R.shift(c.start,i),r=log[date]||{};
     const done=r.pages>0||fields.some(([id])=>r[id]&&id!=='rest');
     if(done)active++;
     return '<button type="button" data-rm="date-'+(i+1)+'" aria-pressed="'+(date===k)+'" class="'+(done?'marked ':'')+(date===k?'primary':'')+'">'+(i+1)+'</button>';
   }).join('');
   const body=title(tr('آفاق · رمضان','Afaq · Ramadan'),escapeHtml(note))+
     '<div class="row"><b><bdi>'+k+'</bdi></b>'+slot('edit',tr('تعديل الخطة','Edit plan'))+'</div>'+
     (pt?'<div class="rm-times">'+[['fajr',tr('الفجر','Fajr')],['maghrib',tr('المغرب','Maghrib')],['isha',tr('العشاء','Isha')]].map(([id,t])=>'<div>'+t+'<br><bdi>'+fmt(pt[id])+'</bdi></div>').join('')+'</div><small>'+tr('أوقات تقديرية حسب توقيت الجهاز. تحقّق من التقويم المحلي.','Estimated with device time. Check your local calendar.')+'</small>':slot('city',tr('اختر مدينة الصلاة','Set prayer city'),'full'))+
     '<div class="panel"><b>'+tr('الختمة','Reading goal')+' · <bdi>'+p.total+' / '+c.pages+'</bdi></b><progress aria-label="'+tr('التقدم','Progress')+'" value="'+Math.min(p.total,c.pages)+'" max="'+c.pages+'"></progress>'+
     '<p>'+tr('ورد اليوم ','Today’s reading ')+p.today+' / '+p.goal+' '+tr('صفحة','pages')+'</p>'+
     (!future?'<div class="row">'+slot('minus','− 1')+slot('plus','+ 1','primary')+slot('five','+ 5')+'</div>':'')+'</div>'+
     (n>=21?'<p>'+tr('العشر الأواخر · خصّص وقتًا للدعاء والقيام.','Final nights · Set aside time for prayer and reflection.')+'</p>':'')+
     (!future?'<div class="rm-grid">'+fields.map(([id,name])=>'<button type="button" aria-pressed="'+!!row[id]+'" data-rm="tick-'+id+'" class="'+(row[id]?'primary':'')+'">'+(row[id]?'✓ ':'')+name+'</button>').join('')+'</div>':'')+
     '<p>'+tr('أيام النشاط · ','Active days · ')+active+'</p><div class="rm-days">'+calendar+'</div>'+
     slot('close',tr('إغلاق','Close'),'full');
   const el=present(body);el.dataset.date=k;
 }
 document.addEventListener('click',e=>{
   const b=e.target.closest('[data-rm]');if(!b)return;
   const a=b.dataset.rm,el=b.closest('.rm-sheet'),k=el?.dataset.date;
   if(a==='open')return dashboard();
   if(a==='save')return save(el);
   if(a==='close')return close();
   if(a==='edit'){close();form();return;}
   if(a==='city'){window.afaqP4PrayerSetup();return;}
   if(a==='pause'){setData(key,{...cfg(),enabled:false});close();refresh();return;}
   if(a.startsWith('date-')){close();dashboard(R.shift(cfg().start,Number(a.slice(5))-1));return;}
   if(!k||k>local()||!day(k))return;
   const log=logs(),row=log[k]||{};
   if(a.startsWith('tick-')){
     const id=a.slice(5);row[id]=!row[id];
     if(id==='rest'&&row.rest)row.fast=false;
     if(id==='fast'&&row.fast)row.rest=false;
   }else row.pages=Math.max(0,Math.min(6000,(Number(row.pages)||0)+(a==='minus'?-1:a==='five'?5:1)));
   log[k]=row;
   try{localStorage.setItem(records,JSON.stringify(log));}catch{return showToast(tr('تعذّر الحفظ','Could not save'));}
   const y=el.scrollTop;close();dashboard(k);document.querySelectorAll('.rm-sheet')[document.querySelectorAll('.rm-sheet').length-1].scrollTop=y;
   window.dispatchEvent(new Event('afaq:month'));
 });
 return {day,quiet,banner,dashboard,local,alerts:(k,pt)=>R.alerts(cfg(),k,pt)};
})();
