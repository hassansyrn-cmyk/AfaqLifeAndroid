(() => {
'use strict';
const shapes={
 area0:'M12 21 3 12C-3 5 7 0 12 7 17 0 27 5 21 12Z M4 12h5l2-3 2 6 2-3h5',
 area1:'M12 6Q7 3 2 5v15q5-2 10 1 5-3 10-1V5q-5-2-10 1v15M5 9l4 1m6 0 4-1',
 area2:'M12 4Q3 13 12 20 21 13 12 4Z M8 10 2 8q0 12 10 12T22 8l-6 2',
 area3:'M21 11a9 9 0 1 1-8-8M17 12a5 5 0 1 1-5-5m0 5 6-6m-1 1V4l3-2v3h3l-3 3z',
 area4:'M17 15A9 9 0 0 1 9 3a9 9 0 1 0 11 12Z M17 2l1 3 3 1-3 1-1 3-1-3-3-1 3-1Z',
 area5:'M14 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0M2 20v-1q0-5 8-5t8 5v1M17 5q5 3 0 6m2 4q3 1 3 5',
 water:'M12 2Q5 11 5 15a7 7 0 0 0 14 0q0-4-7-13ZM9 14q-1 3 2 4',
 notifications:'M4 17q2-3 2-7a6 6 0 0 1 12 0q0 4 2 7H4ZM10 20q2 3 4 0M12 2v2',
 exact:'M20 13a8 8 0 1 1-16 0 8 8 0 0 1 16 0ZM12 9v4l3 2M3 6l4-4m10 0 4 4M7 20l-1 2m11-2 1 2',
 battery:'M9 6H4Q2 6 2 8v8q0 2 2 2h4m6 0h3q2 0 2-2V8q0-2-2-2h-2m7 4v4M13 4l-5 9h5l-3 7',
 walk:'M15 4a1.5 1.5 0 1 1-3 0 1.5 1.5 0 1 1 3 0ZM5 14l2-5 5-2 3 5 4 1m-7-6-2 7 5 3 1 5m-6-8-2 5-4 3',
 write:'M4 16 17 3l4 4L8 20l-5 1zM15 5l4 4M12 21h9',
 test:'m3 10 18-7-7 18-4-7-7-4Zm7 4L21 3',
 check:'m5 12 5 5L20 6',
 clock:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM12 6v6l4 2',
 plus:'M5 12h14M12 5v14',
 grow:'M12 21v-6Q3 16 3 7q9 0 9 8 0-12 10-12 0 10-10 10M6 21h12',
 close:'M6 6l12 12M6 18 18 6',arrow:'M4 12h16M12 4l8 8-8 8'
};
const alias={reading:'area1',breathe:'area2',tidy:'area3',family:'area5',quran:'area1',dhikr:'area4',nophone:'area2',gratitude:'area0'};
window.oasisIcon=id=>'<svg viewBox="0 0 24 24" class="oi" aria-hidden="true"><path d="'+(shapes[alias[id]||id]||shapes.grow)+'"/></svg>';
})();
// Only reuse an already rendered tab while its inputs remain unchanged.
(() => {
 const render=window.goTab,ready=new Map();
 let revision=0;
 window.skyRevision=()=>revision;
 const invalidate=()=>{ready.clear();revision++;};
 window.invalidateAfaqTabs=invalidate;
 for(const event of ['storage','afaq:subscription','afaq:month','pageshow'])window.addEventListener(event,invalidate);
 document.addEventListener('visibilitychange',invalidate);
 document.addEventListener('input',invalidate);
 document.addEventListener('click',e=>{if(!e.target.closest('#bottomNav .nav-btn'))ready.clear();},true);
 window.goTab=goTab=function(tab){
   const stamp=currentLang()+todayKey()+Math.floor(Date.now()/60000);
   if(ready.get(tab)===stamp&&document.getElementById('screen-'+tab)){
     if(navStack.length===1&&navStack[0]===tab){if(scrollY)scrollTo(0,0);return;}
     navStack=[tab];showScreen(tab);return;
   }
   render(tab);ready.set(tab,stamp);
 };
})();
