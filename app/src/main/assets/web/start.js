(() => {
'use strict';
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
const clock=m=>[Math.floor(m/60),m%60].map(n=>String(n).padStart(2,'0')).join(':');
const minutes=s=>Number(s.slice(0,2))*60+Number(s.slice(3));
function slots(wake,start,end,mode){
 const w=minutes(wake),a=minutes(start),b=minutes(end),free=[];
 for(let d=10;d<930;d+=10){
   const m=(w+d)%1440;
   if(mode==='none'||!(a<b?m>=a&&m<b:m>=a||m<b))free.push(clock(m));
 }
 return free.length<3?[]:[free[0],free[Math.floor(free.length/2)],free[free.length-1]];
}
function welcome(){
 const box=document.createElement('section');
 box.id='start26';box.className='hz';box.setAttribute('role','dialog');box.setAttribute('aria-modal','true');
 box.setAttribute('aria-labelledby','startTitle');
 document.body.append(box);
 const background=[...document.body.children].filter(e=>e!==box&&!['SCRIPT','STYLE'].includes(e.tagName)&&!e.inert);
 background.forEach(e=>e.inert=true);
 let step=0,chosen=[],ids=[],mode='work',wake='06:30',start='08:00',end='16:00';
 const btn=(id,text,cls='',on)=>'<button type="button" data-start="'+id+'" class="'+cls+'" '+(on===undefined?'':'aria-pressed="'+on+'"')+'>'+esc(text)+'</button>';
 const input=(id,name,value)=>'<label>'+name+'<input type="time" id="'+id+'" value="'+value+'"></label>';
 function paint(){
   const titles=[t('ما الذي تودّ تحسينه؟','What would you like to improve?'),t('ثلاث عادات تناسبك','Three habits for you'),t('متى يبدأ يومك؟','When does your day start?')];
   const intro=[t('اختر مجالًا أو أكثر لنقترح خطواتك الأولى.','Pick one or more areas to begin.'),t('يمكنك الاكتفاء بعادة واحدة، وتعديل خطتك لاحقًا.','Keep even just one habit. You can edit your plan later.'),t('يمكن أن ينتهي الدوام في اليوم التالي. أدخل ساعات مناوبتك الحالية.','Overnight hours are welcome. Enter your current shift.')];
   const form=step===0?'<div class="areas">'+categories.map(([id,a,b],i)=>btn('area'+i,(chosen.includes(i)?'✓  ':'')+t(a,b),'full',chosen.includes(i))).join('')+'</div>':
    step===1?ids.map(x=>btn(x.id,(x.on?'✓  ':'')+E.label(x.id),'full',x.on)).join(''):
    input('wake',t('الاستيقاظ','Wake up'),wake)+'<label>'+t('نظام العمل','Work pattern')+'<select id="workMode">'+
     [['work',t('دوام ثابت','Fixed hours')],['shifts',t('مناوبات','Shifts')],['none',t('دون دوام','No work hours')]].map(([id,n])=>'<option value="'+id+'" '+(mode===id?'selected':'')+'>'+n+'</option>').join('')+'</select></label>'+
     '<div id="hours" '+(mode==='none'?'hidden':'')+'>'+input('begin',t('بداية الدوام','Start'),start)+input('end',t('نهاية الدوام','End'),end)+'</div><p id="preview"></p>';
   box.innerHTML='<div class="start-wrap"><div class="start-head"><b>'+t('آفاق','Afaq')+' · '+(step+1)+t(" من "," of ")+'3</b>'+btn('skip',t('تخطّي','Skip'))+'</div>'+
    '<div class="start-art"><h1 id="startTitle" tabindex="-1">'+titles[step]+'</h1><p>'+intro[step]+'</p></div>'+form+
    '<small role="alert"></small>'+btn('next',step===2?t('حفظ وتفعيل التذكيرات','Save with reminders'):t('متابعة','Continue'),'full primary')+
    (step===2?btn('silent',t('حفظ دون إشعارات','Save without notifications'),'full'):'')+(step?btn('back',t('السابق','Back'),'full'):'')+'</div>';
   box.scrollTop=0;box.querySelector('h1').focus({preventScroll:true});if(step===2)preview();
 }
 function preview(){
   const read=id=>box.querySelector('#'+id).value;
   wake=read('wake');mode=read('workMode');start=read('begin');end=read('end');
   box.querySelector('#hours').hidden=mode==='none';
   const times=wake&&(mode==='none'||(start&&end&&start!==end))?slots(wake,start,end,mode):[];
   box.querySelector('#preview').textContent=times.length?ids.filter(x=>x.on).map((x,i)=>E.label(x.id)+' '+times[i]).join(' · '):t('تحقّق من الأوقات واترك وقتًا لعاداتك.','Check your hours and leave time for habits.');
   return times;
 }
 function finish(){
   setData(key,true);try{localStorage.removeItem('startPending26');}catch{}box.remove();background.forEach(e=>e.inert=false);
   E.bust();E.refreshAll();AFAQ_P4.syncAlarms();window.afaqSyncNativeReminders?.();
   document.querySelector('#hzHome button')?.focus({preventScroll:true});
 }
 box.oninput=()=>{if(step===2)preview();};
 box.onclick=e=>{
   const b=e.target.closest('button');if(!b)return;
   const id=b.dataset.start,fail=m=>box.querySelector('small').textContent=m;
   if(id==='skip')return finish();
   if(id==='back'){step--;paint();return;}
   if(id!=='next'&&id!=='silent'){
     if(!step){const i=Number(id.slice(4));if(chosen.includes(i))chosen=chosen.filter(j=>i!==j);else chosen.push(i);}
     else {const item=ids.find(x=>x.id===id);item.on=!item.on;}
     paint();box.querySelector('[data-start="'+id+'"]').focus();return;
   }
   if(!step){
     if(!chosen.length)return fail(t('اختر مجالًا واحدًا على الأقل.','Choose at least one area.'));
     ids=[...new Set([...chosen.map(i=>categories[i][0]),...chosen.map(i=>categories[i][3]),...chosen.map(i=>categories[i][4])])].slice(0,3).map(id=>({id,on:true}));
   }else if(step===1&&!ids.some(x=>x.on))return fail(t('اختر عادة واحدة على الأقل.','Choose at least one habit.'));
   if(step<2){step++;paint();return;}
   const times=preview(),alerts=id==='next';if(!times.length)return;
   const sel=ids.filter(x=>x.on).map(x=>x.id);
   setData(P+'start_profile',{chosen,wake,mode,start,end});
   setData(K.HABITS_SEL,sel);
   sel.forEach((h,i)=>E.setSched(h,{...E.sched(h),freq:'daily',tod:'any',remind:alerts?times[i]:''}));
   setData(K.SMART_NOTIFY,false);setData(P+'built_day',todayKey());finish();
   if(alerts)N?.requestNotificationPermission?.();
 };
 paint();
}
function schedules(){
 const title=t('مواعيدك','Your reminders');
 const sh=afaqOpenSheet('<div class="hz"><div class="row"><h2>'+title+'</h2><button data-dates-close>'+t('إغلاق','Close')+'</button></div><div id="dateStatus"></div><div id="dateHabits"></div><div id="dateOptions"></div></div>',()=>{
   for(const c of cards)c.anchor.after(c.el);
 });
 sh.classList.add('hz-sheet');sh.setAttribute('role','dialog');sh.setAttribute('aria-label',title);
 sh.querySelector('[data-dates-close]').onclick=()=>afaqCloseTopSheet();
 sh.tabIndex=-1;sh.focus();
 for(const c of cards)sh.querySelector('#dateOptions').append(c.el);
 initReminder();window.afaqRefreshDates();
}
window.afaqRefreshDates=()=>{
 const status=document.getElementById('dateStatus');if(!status)return;
 let s={};try{s=JSON.parse(N.reminderStatus());}catch{}
 const line=(id,text,on)=>'<button type="button" class="full" data-setting="'+id+'">'+text+' · '+(on===undefined?t('غير متاح','Unavailable'):on?t('مفعّل','On'):t('غير مفعّل','Off'))+'</button>';
 status.innerHTML=line('notifications',t('الإشعارات','Notifications'),s.notifications)+line('exact',t('التنبيه الدقيق','Exact alarms'),s.exact)+
 line('battery',t('السماح بالعمل دون قيود البطارية','Unrestricted battery use'),s.battery)+
 '<small>'+t('إن تأخّرت التنبيهات، افتح معلومات التطبيق وراجع تشغيل الخلفية والتشغيل التلقائي، خاصة في أجهزة شاومي وأوبو وهواوي.','For delayed reminders check background activity and auto-start in app info, especially on Xiaomi, Oppo and Huawei.')+'</small>'+
 '<div class="row"><button data-setting="info">'+t('معلومات التطبيق','App info')+'</button><button class="primary" data-setting="test">'+t('إشعار تجريبي','Test notification')+'</button></div>';
 status.onclick=e=>{
   const a=e.target.closest('button')?.dataset.setting;if(!a)return;
   if(!N?.reminderSettings)return showToast(t('متاح في تطبيق أندرويد.','Available on Android.'));
   if(a==='test'){
     if(!s.notifications)return showToast(t('فعّل الإشعارات أولًا.','Enable notifications first.'));
     N.testReminder(currentLang()==='ar');
   }else N.reminderSettings(a);
 };
 const ids=E.selected(),list=document.getElementById('dateHabits');
 list.innerHTML='<h3>'+t('توقيت كل عادة','Habit times')+'</h3>'+ids.map((id,i)=>{
   const f=E.sched(id),time=f.tod==='prayer'?(f.remindPrayer?t('حسب الصلاة','Prayer time'):''):f.remind;
   return '<button class="full" data-index="'+i+'">'+esc(E.label(id))+' · '+esc(time||t('حدّد وقتًا','Set time'))+'</button>';
 }).join('');
 list.onclick=e=>{const b=e.target.closest('button');if(!b)return;afaqP3Schedule(ids[+b.dataset.index]);};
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
