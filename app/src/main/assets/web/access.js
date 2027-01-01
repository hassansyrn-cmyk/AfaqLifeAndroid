(() => {
'use strict';
const action='button,[onclick],[role=button],input,select,textarea';
const t=(ar,en)=>currentLang()==='ar'?ar:en;
function name(el){
 if(el.hasAttribute('aria-label')&&!el.dataset.autoName)return;
 const fn=el.getAttribute('onclick')||'', text=el.textContent.trim();
 if(!el.matches('a[href],button,input,select,textarea,label,[role]')&&fn&&!el.querySelector('button,input,select,textarea,[onclick]')){
   el.setAttribute('role','button');el.tabIndex=0;el.dataset.keyAction='1';
 }
 const labels={
   backBtn:t('عودة','Back'),reminderToggle:t('التذكير اليومي','Daily reminder'),reminderTime:t('وقت التذكير اليومي','Daily reminder time'),
   smartNotifyToggle:t('التذكيرات الذكية','Smart reminders'),smartNotifyInterval:t('الفاصل بالدقائق','Interval in minutes'),
   darkToggle:t('تبديل المظهر','Switch theme'),hzFrom:t('بعد إنجاز','After completing'),hzTo:t('العادة التالية','Next habit')
 };
 let label=labels[el.id]||el.title||el.placeholder;
 if(text==='›'||text==='‹')label=el.parentElement.querySelector('span')?.textContent||t('فتح التفاصيل','Open details');
 else if(text==='×'||text==='✕')label=/delete|remove/i.test(fn)?t('حذف','Delete')+' · '+el.parentElement.textContent.trim().slice(0,55):t('إغلاق','Close');
 else if(el.classList.contains('check-circle-sm'))label=t('تغيير حالة الإنجاز','Toggle completion')+' · '+el.parentElement.textContent.trim().slice(0,55);
 else if(el.classList.contains('hb-day')){
   const parts=fn.split("'");label=window.AFAQ_P3.label(parts[1])+' · '+parts[3];
   el.setAttribute('aria-pressed',String(el.classList.contains('done')));
 }else if(/delete|remove/i.test(fn)&&text.length<4){
   label=t('حذف','Delete')+' · '+el.parentElement.textContent.trim().slice(0,55);
 }else if(fn.includes('rateBookRow'))label=t('عدد النجوم ','Stars ')+fn.split(',')[1].replace(/\D/g,'');
 else if(fn.includes('afaqSetCustomTime'))label=text+t(' دقيقة',' minutes');
 else if(el.closest('.rm-days'))label=t('اليوم ','Day ')+text;
 else if(['minus','plus','five'].includes(el.dataset.rm))label=el.dataset.rm==='minus'?t('إنقاص صفحة','Remove one page'):el.dataset.rm==='five'?t('إضافة خمس صفحات','Add five pages'):t('إضافة صفحة','Add one page');
 else if(el.type==='range')label=(el.closest('.area-card,.slider-row')?.querySelector('h4,span,label')||el.previousElementSibling)?.textContent.trim()||label;
 else if(!text&&!label)label=el.querySelector('img')?.alt||el.closest('label')?.textContent.trim();
 if(label){el.setAttribute('aria-label',label);el.dataset.autoName='1';}
}
function scan(root){
 if(root.nodeType!==1)return;
 if(root.matches(action))name(root);
 root.querySelectorAll(action).forEach(name);
}
document.addEventListener('keydown',e=>{
 if(e.target.dataset?.keyAction==='1'&&['Enter',' '].includes(e.key)&&!e.defaultPrevented){
   e.preventDefault();e.target.click();
 }
});
scan(document.body);
new MutationObserver(changes=>{for(const change of changes)change.addedNodes.forEach(scan);}).observe(document.body,{childList:true,subtree:true});
new MutationObserver(()=>{
 scan(document.body);
 const link=document.getElementById('datesOpen');if(link)link.textContent=t('مواعيدك','Your reminders');
}).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
})();
