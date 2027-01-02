(() => {
'use strict';
const icon=window.oasisIcon;
const E=window.AFAQ_P3, N=window.AfaqAndroid;
const t=(a,b)=>currentLang()==='ar'?a:b;
const key=P+'start26', esc=escapeHtml;
const categories=[
 ['water','الصحة والحركة','Wellness','walk','breathe'],
 ['reading','القراءة والتعلّم','Learning','write','tidy'],
 ['breathe','الهدوء والتوازن','Balance','walk','write'],
 ['tidy','التركيز والتنظيم','Focus','write','reading'],
 ['quran','العبادة والذكر','Spirituality','dhikr','gratitude'],
 ['family','الأسرة والتواصل','Family','gratitude','nophone']
];
/* first meeting: the day is drawn while the person answers, and every answer can be skipped */
function welcome(){
 const S=window.SKY,C=window.SkyCore||SkyCore,I=S.I,P4=window.AFAQ_P4,box=document.createElement('section');
 box.id='start26';box.className='sk-stage st26 in';box.setAttribute('role','dialog');box.setAttribute('aria-modal','true');box.setAttribute('aria-labelledby','startTitle');
 document.body.append(box);
 const background=[...document.body.children].filter(e=>e!==box&&!['SCRIPT','STYLE'].includes(e.tagName)&&!e.inert);
 background.forEach(e=>e.inert=true);
 const LAST=4,zone=(()=>{try{return Intl.DateTimeFormat().resolvedOptions().timeZone||'';}catch{return '';}})();
 const near={'Asia/Dubai':['dubai','abudhabi','sharjah','ajman','alain','rak','fujairah'],'Asia/Riyadh':['riyadh','jeddah','makkah','madinah','dammam','taif','tabuk','abha'],'Asia/Kuwait':['kuwait'],'Asia/Qatar':['doha'],'Africa/Cairo':['cairo','alexandria'],'Asia/Amman':['amman','irbid'],'Asia/Beirut':['beirut'],'Asia/Baghdad':['baghdad','basra','mosul','erbil'],'Asia/Muscat':['muscat'],'Asia/Bahrain':['manama'],'Asia/Damascus':['damascus','aleppo','homs','latakia'],'Asia/Hebron':['jerusalem','gaza'],'Asia/Gaza':['gaza','jerusalem'],'Asia/Jerusalem':['jerusalem'],'Asia/Aden':['sanaa','aden'],'Africa/Khartoum':['khartoum'],'Africa/Tripoli':['tripoli','benghazi'],'Africa/Casablanca':['casablanca','rabat'],'Africa/Algiers':['algiers','oran'],'Africa/Tunis':['tunis'],'Europe/Istanbul':['istanbul']}[zone]||[];
 const rank=c=>{const i=near.indexOf(c[0]);return i<0?99:i;},cities=[...P4.CITIES].sort((a,b)=>rank(a)-rank(b));
 let step=0,chosen=[],ids=[],mode='work',wake='06:30',sleep='22:30',start='08:00',end='16:00',city=getData(P+'prayer',null)?.city||'';
 const win=()=>C.dayWindow({wake,sleep,start,end,works:mode!=='none'});
 const pt=()=>P4.prayerOn(todayKey());
 const plan=()=>C.arrange(ids.filter(x=>x.on).map(x=>({id:x.id,done:false,at:null,pref:S.PREF[x.id]||'any'})),win());
 const btn=(id,text,cls,on)=>'<button type="button" data-start="'+id+'" class="'+(cls||'')+'"'+(on===undefined?'':' aria-pressed="'+on+'"')+'>'+text+'</button>';
 const time=(id,name,v)=>'<label class="s-time"><span>'+name+'</span><input type="time" id="'+id+'" value="'+v+'"></label>';
 const arc=(items,now)=>{const w=win();return '<div class="sk-dome s-dome">'+S.arcSvg({w,pt:city?pt():null,items},now===undefined?w.wake+(w.sleep-w.wake)*.3:now,false)+'</div>';};
 const sky=()=>{const w=win(),m=step===0?402:step===1?470:step===2?w.wake+35:step===3?1060:w.wake+(w.sleep-w.wake)*.3;const s=S.paintSky(box,m,city?pt():null);window.skyBars?.(s.top,s.near);};
 const body=()=>step===0?'<div class="s-hello">'+arc([{id:'a',min:470,done:true},{id:'b',min:690,done:true},{id:'c',min:1130,done:false}],800)+'<h1 id="startTitle" tabindex="-1">'+t('ليومك أفق','Your day has a horizon')+'</h1><p>'+t('نظّم عاداتك بما يناسب أوقات نومك ودوامك وصلاتك، وتابع تقدّمك يومًا بيوم.','Afaq places your habits around your sleep, work and prayers, then shows you from your own data what really helps.')+'</p></div>'
  :step===1?'<h1 id="startTitle" tabindex="-1">'+t('ما الذي تودّ تطويره؟','What would you like to grow?')+'</h1><p>'+t('اختر مجالًا أو أكثر.','Pick one or more.')+'</p><div class="s-areas">'+categories.map(([id,a,b],i)=>btn('area'+i,I(AREA[i])+'<span>'+t(a,b)+'</span>','',chosen.includes(i))).join('')+'</div>'
  :step===2?'<h1 id="startTitle" tabindex="-1">'+t('حدّد أوقات يومك','Draw your day')+'</h1><div id="sArc">'+arc([])+'</div><div class="s-form">'+time('wake',t('أستيقظ','I wake'),wake)+time('sleep',t('أنام','I sleep'),sleep)+'<div class="s-seg" role="group" aria-label="'+t('نظام العمل','Work pattern')+'">'+[['work',t('دوام ثابت','Fixed hours')],['shifts',t('مناوبات','Shifts')],['none',t('بلا دوام','No work')]].map(([id,n])=>btn('mode-'+id,n,'',mode===id)).join('')+'</div>'+(mode==='none'?'':time('begin',t('يبدأ الدوام','Work starts'),start)+time('end',t('ينتهي الدوام','Work ends'),end))+'</div><p class="s-note">'+(mode==='shifts'?t('أدخل أوقات مناوبتك الحالية. يمكنك تخصيص المناوبة الليلية لاحقًا.','Enter your current shift. You can set nights separately later.'):t('إذا كنت تعمل ليلًا، يمكنك تحديد نهاية الدوام في اليوم التالي.','Night work is welcome: it may end the next day.'))+'</p>'
  :step===3?'<h1 id="startTitle" tabindex="-1">'+t('في أي مدينة أنت؟','Which city are you in?')+'</h1><p>'+t('نستخدم المدينة لتحديد مواقيت الصلاة وتغيير ألوان السماء. لا نطلب موقع جهازك.','For your prayer times, which also colour the sky. We don’t use your location.')+'</p><div class="s-cities">'+cities.map(c=>btn('city-'+c[0],esc(AR()?c[1]:c[2]),'',city===c[0])).join('')+'</div>'
  :'<h1 id="startTitle" tabindex="-1">'+t('هذه بدايتك','This is your start')+'</h1><p>'+t('اقترحنا مواعيد تناسب يومك. اضغط على أي عادة لاستبعادها.','Each step sits in a free part of your day. Tap one to remove it.')+'</p>'+arc(plan())+'<div class="s-plan">'+rows()+'</div>';
 const rows=()=>{const at=new Map(plan().map(x=>[x.id,x.min]));return [...ids].sort((a,b)=>(at.get(a.id)??9e9)-(at.get(b.id)??9e9)).map(x=>btn(x.id,'<bdi>'+(x.on?S.fmt(at.get(x.id)):'—')+'</bdi>'+I(S.iconOf(x.id))+'<span>'+esc(E.label(x.id))+'</span><i>'+I('check')+'</i>','',x.on)).join('');};
 const AR=()=>currentLang()==='ar';
 function paint(focus=true){
   box.dataset.step=step;sky();
   box.innerHTML='<svg class="st-dunes" viewBox="0 0 360 150" preserveAspectRatio="none" aria-hidden="true"><path fill="var(--far)" d="M0 52C60 14 120 16 176 44S286 70 360 26V150H0Z"/><path fill="var(--near)" d="M0 88C52 58 104 62 158 82S276 108 360 66V150H0Z"/></svg>'+
    '<div class="s-top">'+(step?btn('back',I('chevron','back')+'<span class="sr">'+t('السابق','Back')+'</span>','s-ic'):btn('lang',AR()?'English':'العربية'))+'<div class="st-dots" aria-hidden="true">'+(step?[1,2,3,4].map(i=>'<i class="'+(i<=step?'on':'')+'"></i>').join(''):'')+'</div>'+btn('skip',t('تخطَّ','Skip'))+'</div>'+
    '<div class="st-body">'+body()+'<p class="s-err" role="alert"></p><div class="s-foot">'+btn('next',step===0?t('لنرسم يومك','Let’s draw your day'):step===LAST?t('ابدأ مع التذكيرات','Start with reminders'):step===3&&!city?t('لاحقًا','Later'):t('التالي','Next'),'st-go')+(step===LAST?btn('silent',t('ابدأ دون إشعارات','Start without notifications'),'s-quiet'):'')+'</div></div>';
   box.scrollTop=0;if(focus)box.querySelector('h1').focus({preventScroll:true});
 }
 function read(){const v=id=>box.querySelector('#'+id)?.value;wake=v('wake')||wake;sleep=v('sleep')||sleep;start=v('begin')||start;end=v('end')||end;}
 function finish(){
   setData(key,true);try{localStorage.removeItem('startPending26');}catch{}box.remove();background.forEach(e=>e.inert=false);
   E.bust();E.refreshAll();AFAQ_P4.syncAlarms();window.afaqSyncNativeReminders?.();window.skyRender?.();
   document.querySelector('.n-go')?.focus({preventScroll:true});
 }
 box.onchange=()=>{if(step!==2)return;read();sky();const a=box.querySelector('#sArc');if(a)a.innerHTML=arc([]);};
 box.onclick=e=>{
   const b=e.target.closest('button');if(!b)return;
   const id=b.dataset.start,fail=m=>box.querySelector('.s-err').textContent=m;
   if(id==='skip')return finish();
   if(id==='lang'){toggleLanguage();return paint();}
   if(id==='back'){read();step--;return paint();}
   if(id.startsWith('area')){const i=+id.slice(4);chosen=chosen.includes(i)?chosen.filter(j=>j!==i):[...chosen,i];b.setAttribute('aria-pressed',String(chosen.includes(i)));return fail('');}
   if(id.startsWith('mode-')){read();mode=id.slice(5);return paint(false);}
   if(id.startsWith('city-')){const c=cities.find(x=>x[0]===id.slice(5));city=city===c[0]?'':c[0];if(city)setData(P+'prayer',{city,lat:c[3],lng:c[4],method:c[5],asr:1});else localStorage.removeItem(P+'prayer');const y=box.scrollTop;paint(false);box.scrollTop=y;return;}
   if(id!=='next'&&id!=='silent'){const item=ids.find(x=>x.id===id);if(item){item.on=!item.on;const y=box.scrollTop;paint(false);box.scrollTop=y;}return;}
   if(step===1){
     if(!chosen.length)return fail(t('اختر مجالًا واحدًا على الأقل.','Choose at least one area.'));
     const was=new Map(ids.map(x=>[x.id,x.on]));
     ids=[...new Set([...chosen.map(i=>categories[i][0]),...chosen.map(i=>categories[i][3]),...chosen.map(i=>categories[i][4])])].slice(0,Math.max(3,Math.min(5,chosen.length))).map(id=>({id,on:was.get(id)??true}));
   }
   if(step===2){read();if(wake===sleep)return fail(t('اختر وقتين مختلفين للنوم والاستيقاظ.','Waking and sleep are at the same time.'));if(mode!=='none'&&start===end)return fail(t('اختر وقتين مختلفين لبداية الدوام ونهايته.','Work starts and ends at the same time.'));}
   if(step<LAST){step++;return paint();}
   const sel=ids.filter(x=>x.on).map(x=>x.id);if(!sel.length)return fail(t('أبقِ خطوة واحدة على الأقل.','Keep at least one step.'));
   const alerts=id==='next',at=new Map(plan().map(x=>[x.id,C.toHm(x.min)]));
   setData(P+'start_profile',{chosen,wake,mode,start,end,sleep});
   setData(K.HABITS_SEL,sel);
   sel.forEach(h=>E.setSched(h,{...E.sched(h),freq:'daily',tod:'any',remind:alerts?at.get(h):''}));
   setData(K.SMART_NOTIFY,false);setData(P+'built_day',todayKey());finish();
   if(alerts)N?.requestNotificationPermission?.();
 };
 box.sky=sky;paint();
}
const AREA=['walk','book-open','leaf','target','rehal','me'];
function schedules(){
 const title=t('مواعيدك','Your reminders');
 const sh=afaqOpenSheet('<div class="hz appointment"><div class="twilight scenic"><button data-dates-close aria-label="'+t('إغلاق','Close')+'">'+icon('close')+'</button><h2>'+title+'</h2></div><div id="dateHabits"></div><div id="dateStatus"></div><div id="dateOptions"></div></div>',()=>{
   for(const c of cards)c.anchor.after(c.el);
 });
 sh.classList.add('hz-sheet');sh.setAttribute('role','dialog');sh.setAttribute('aria-label',title);
 sh.querySelector('[data-dates-close]').onclick=()=>afaqCloseTopSheet();
 sh.tabIndex=-1;sh.focus();
 for(const c of cards)sh.querySelector('#dateOptions').append(c.el);
 translateLabels('#dateOptions [data-i18n]');
 initReminder();window.afaqRefreshDates();
}
window.afaqRefreshDates=()=>{
 const status=document.getElementById('dateStatus');if(!status)return;
 let s={};try{s=JSON.parse(N.reminderStatus());}catch{}
 const line=(id,text,on)=>'<button type="button" class="schedule-row" data-setting="'+id+'"><span class="gem">'+icon(id)+'</span><b>'+text+'</b><span class="state '+(on===undefined?'':on?'on':'off')+'">'+(on===undefined?t('غير متاح','Unavailable'):on?t('مفعّل','On'):t('متوقف','Off'))+'</span></button>';
 status.innerHTML='<h3>'+t('فحص التذكيرات','Reminder check')+'</h3><div class="checks">'+
    line('notifications',t('الإشعارات','Notifications'),s.notifications)+line('exact',t('التنبيه الدقيق','Exact alarms'),s.exact)+
    line('battery',t('العمل دون قيود البطارية','Unrestricted battery'),s.battery)+'</div>'+
    '<button class="primary full send" data-setting="test">'+icon('test')+t('إرسال إشعار تجريبي','Send test notification')+'</button>'+
    '<details><summary>'+t('هل تتأخّر التذكيرات؟','Are reminders late?')+'</summary><p>'+t('راجع إعدادات التشغيل في الخلفية والتشغيل التلقائي، خاصة على أجهزة شاومي وأوبو وهواوي.','Check background activity and auto-start, especially on Xiaomi, Oppo and Huawei.')+'</p><button data-setting="info">'+t('معلومات التطبيق','App info')+'</button></details>';
 status.onclick=e=>{
   const a=e.target.closest('button')?.dataset.setting;if(!a)return;
   if(!N?.reminderSettings)return showToast(t('متاح في تطبيق أندرويد.','Available on Android.'));
   if(a==='test'){
     if(!s.notifications)return showToast(t('فعّل الإشعارات أولًا.','Enable notifications first.'));
     N.testReminder(currentLang()==='ar');
   }else N.reminderSettings(a);
 };
 const ids=E.selected(),list=document.getElementById('dateHabits');
 list.innerHTML='<h3>'+t('مواعيد العادات','Habit schedule')+'</h3>'+ids.map((id,i)=>{
   const f=E.sched(id),time=f.tod==='prayer'?(f.remindPrayer?t('بحسب مواقيت الصلاة','Prayer time'):''):f.remind;
   return '<button class="schedule-row" data-index="'+i+'"><span class="gem">'+icon(id)+'</span><b>'+esc(E.label(id))+'</b><span class="time-tag">'+icon(time?'clock':'plus')+'<bdi>'+esc(time||t('تحديد وقت','Set time'))+'</bdi></span></button>';
 }).join('');
 if(!ids.length)list.innerHTML+='<button data-pick>'+t('اختر عادتك الأولى','Choose a habit')+'</button>';
 list.onclick=e=>{const b=e.target.closest('button');if(!b)return;if(b.hasAttribute('data-pick')){afaqCloseTopSheet();go('habit');return;}afaqP3Schedule(ids[+b.dataset.index]);};
};
let cards=[];
function boot(){
 cards=['reminderToggle','smartNotifyToggle'].map(id=>{
   const el=document.getElementById(id).closest('.card'),anchor=document.createComment(id);
   el.before(anchor);el.classList.add('date-card');return {el,anchor};
 });
 cards[0].anchor.before(Object.assign(document.createElement('button'),{className:'btn btn-primary',textContent:t('مواعيدك','Your reminders'),onclick:schedules,id:'datesOpen'}));
 window.afaqDates=schedules;
 if(window.firstAfaqVisit&&!getData(key,false))welcome();
}
document.addEventListener('DOMContentLoaded',boot);
})();
