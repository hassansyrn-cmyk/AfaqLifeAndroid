/* ============================================================
   آفاق 3 — «مساري»: سماء الشهر، ملاحظات من بياناتك، جرّب وقِس،
   وحصاد الأسبوع مع بطاقة مشاركة. كل رقم هنا محسوب من سجل المستخدم نفسه.
   ============================================================ */
(()=>{
'use strict';
const C=SkyCore,I=window.skyIcon,E=window.AFAQ_P3,P4=window.AFAQ_P4;
const AR=()=>currentLang()==='ar',t=(a,b)=>AR()?a:b,esc=escapeHtml;
const S=()=>window.SKY,KT=P+'sky_trial';
const MOOD={happy:5,excited:5,grateful:5,calm:4,busy:3,unsure:3,tired:2,anxious:2,sad:1,angry:1};
const KEYS=new Map();
const keyAdd=(k,n)=>{const id=k+n;let v=KEYS.get(id);if(v)return v;const [y,m,d]=k.split('-').map(Number),x=new Date(y,m-1,d+n,12);v=x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0');if(KEYS.size>2000)KEYS.clear();KEYS.set(id,v);return v;};
const dow=k=>{const [y,m,d]=k.split('-').map(Number);return new Date(y,m-1,d,12).getDay();};

/* ---------- a day as a small sky ---------- */
// Share computed day scores across the month, the yearly grid and trend chart.
let stamp='',summary=null;
const scores=new Map();
function syncCache(){
  const next=todayKey()+'|'+currentLang()+'|'+window.skyRevision()+'|'+window.afaqIsPro();
  if(stamp!==next){stamp=next;scores.clear();summary=null;}
}
function dayScore(k){
  if(!scores.has(k))scores.set(k,computeDay(k));
  return scores.get(k);
}
function computeDay(k){
  const today=todayKey();if(k>today)return {future:true};
  let done=0,due=0;
  for(const id of E.selected()){const d=E.doneOn(id,k);if(d){done++;due++;}else if(k===today?E.isDue(id,k):E.status(id,k)==='missed')due++;}
  return {done,due,rate:due?done/due:null};
}
let tileId=0;
window.skyTile=(k,s)=>{
  if(!s){syncCache();s=dayScore(k);}
  const id='tl'+(tileId++);
  if(s.future)return '<svg class="sk-tile fut" viewBox="0 0 40 46" aria-hidden="true"><rect x="1" y="1" width="38" height="44" rx="11"/></svg>';
  if(s.rate===null)return '<svg class="sk-tile rest" viewBox="0 0 40 46" aria-hidden="true"><rect width="40" height="46" rx="12"/><path d="M0 35C10 30 18 31 25 34S36 37 40 34V46H0Z"/></svg>';
  const r=k===todayKey()?Math.max(.22,s.rate):s.rate,top=C.lightAt(r*.82),low=C.lightAt(Math.min(1,r*.82+.22)),y=34-21*r;
  return '<svg class="sk-tile" viewBox="0 0 40 46" aria-hidden="true"><defs><linearGradient id="'+id+'" x2="0" y2="1"><stop stop-color="'+top+'"/><stop offset="1" stop-color="'+low+'"/></linearGradient><clipPath id="'+id+'c"><rect width="40" height="46" rx="12"/></clipPath></defs><g clip-path="url(#'+id+'c)"><rect width="40" height="46" fill="url(#'+id+')"/>'+
    (r>0?'<circle cx="20" cy="'+y.toFixed(1)+'" r="'+(r===1?9.5:6.5)+'" fill="#FFF2CF" opacity="'+(r===1?.35:0)+'"/><circle cx="20" cy="'+y.toFixed(1)+'" r="5.6" fill="#FFF4D8"/>':'<circle cx="12" cy="12" r=".9" fill="#DDE9E8"/><circle cx="27" cy="9" r="1.1" fill="#DDE9E8"/><circle cx="21" cy="20" r=".8" fill="#DDE9E8"/>')+
    '<path d="M0 35C10 29 18 31 25 34S36 38 40 34V46H0Z" fill="'+C.mix(C.lightAt(r*.5),'#0E2A35',.45)+'"/></g></svg>';
};

/* ---------- the record, one pass ---------- */
function record(n){
  const ids=E.selected(),moods=getData(K.MOOD_HISTORY,{}),en=getData(P+'v2_energy',{}),today=todayKey(),out=[];
  for(let i=1;i<=n;i++){const k=keyAdd(today,-i),h={};let d=0,u=0;
    for(const id of ids){const st=E.status(id,k);if(st==='rest')continue;u++;h[id]=st==='done';if(h[id])d++;}
    out.push({k,dow:dow(k),work:E.isWork(k),due:u,done:d,mood:MOOD[moods[k]]||0,energy:en[k]||0,habits:h});}
  return out;
}
const rateOf=ds=>{const u=ds.reduce((s,d)=>s+d.due,0);return u?Math.round(ds.reduce((s,d)=>s+d.done,0)/u*100):null;};
const wd=i=>new Date(2024,0,7+i,12).toLocaleDateString(AR()?'ar-EG-u-nu-latn':'en-GB',{weekday:'long'});
const q=id=>'«'+esc(E.label(id))+'»';
const nDays=n=>S().count(n,'يوم واحد','يومين','أيام','يومًا','day');
/* each observation: what we saw, on how many days, and one step that uses it */
function say(o){
  const base={energy:{i:'zap',h:t('العلاقة بين طاقتك وإنجازك','Your energy leads'),p:t('عندما تكون طاقتك مرتفعة تنجز '+o.a+'%، وعندما تنخفض تنجز '+o.b+'%.','On high-energy days you do '+o.a+'%, on low ones '+o.b+'%.'),n:o.na+o.nb,a:o.b<o.a?[t('اجعل الأيام المتعبة أخف','Make tired days lighter'),'mode']:null},
    work:{i:'work',h:o.a>o.b?t('إنجازك أعلى في أيام الدوام','Work days keep you steady'):t('إنجازك أعلى في أيام الإجازة','Days off are your strong time'),p:t('تنجز '+o.a+'% في أيام الدوام و'+o.b+'% في الإجازة.','You do '+o.a+'% on work days and '+o.b+'% on days off.'),n:o.na+o.nb},
    weekday:{i:'calendar',h:t('أقوى أيامك '+wd(o.hi),wd(o.hi)+' is your strongest day'),p:t(wd(o.hi)+' '+o.a+'%، وأضعفها '+wd(o.lo)+' '+o.b+'%.',wd(o.hi)+' '+o.a+'%, while '+wd(o.lo)+' is '+o.b+'%.'),n:o.na+o.nb},
    key:{i:'chain',h:t(q(o.id)+' مفتاح يومك',q(o.id)+' unlocks your day'),p:t('حين تنجزها، تنجز '+o.a+'% من بقية خطواتك، ومن دونها '+o.b+'%.','When you do it, you do '+o.a+'% of the rest; without it, '+o.b+'%.'),n:o.na+o.nb,a:[t('قدّمها في يومك','Move it earlier'),'sched:'+o.id]},
    mood:{i:'leaf',h:t('يومك أجمل مع '+q(o.id),'Better days with '+q(o.id)),p:t('متوسط مزاجك '+o.a+' من 5 حين تنجزها، و'+o.b+' من دونها.','Your mood averages '+o.a+' of 5 when you do it, '+o.b+' when you don’t.'),n:o.na+o.nb},
    return:{i:'swap',h:t('تعرف كيف تعود','You know how to come back'),p:t('عدت في اليوم التالي بعد انقطاعك في '+o.back+' من أصل '+o.n+' حالات.','After a missed day you came back the next day '+o.back+' of '+o.n+' times.'),n:o.n}}[o.kind];
  return base&&{...base,kind:o.kind};
}
function basics(days){
  const out=[],a=rateOf(days.slice(0,7)),b=rateOf(days.slice(7,14)),st=getData(K.STREAK,{count:0,longest:0});
  if(a!==null&&b!==null&&a>b&&b>0)out.push({i:'trending',h:t('أسبوعك أفضل من سابقه','A better week than the last'),p:t('ارتفع إنجازك من '+b+'% إلى '+a+'%.','You went from '+b+'% to '+a+'%.'),n:14,free:true});
  const bl=getData(P+'breath_log',{}),W=[],O=[];days.slice(0,30).forEach(d=>{if(d.mood)(bl[d.k]?W:O).push(d.mood);});
  const av=x=>x.reduce((s,v)=>s+v,0)/x.length;
  if(W.length>=3&&O.length>=3&&av(W)-av(O)>=.4)out.push({i:'bubbles',h:t('مزاجك أفضل في أيام تمارين التنفّس','Breathing calms your days'),p:t('مزاجك '+av(W).toFixed(1)+' من 5 في أيام تمارين التنفّس، و'+av(O).toFixed(1)+' في غيرها.','Your mood is '+av(W).toFixed(1)+' of 5 on breathing days, '+av(O).toFixed(1)+' on others.'),n:W.length+O.length,free:true});
  if(st.count>=3&&st.count>=(st.longest||0))out.push({i:'flame',h:t('أطول سلسلة حضور لك','Your longest run yet'),p:t('تفتح آفاق كل يوم منذ '+nDays(st.count)+'.','You have opened Afaq for '+nDays(st.count)+' in a row.'),n:st.count,free:true});
  return out;
}
function insights(){
  syncCache();
  if(summary)return summary;
  const days=record(70),deep=C.observe(days,E.selected()).map(say).filter(Boolean),free=new Set(['weekday']);
  let given=0;const all=deep.map(x=>{const open=window.afaqIsPro()||free.has(x.kind)||given<1;if(open&&!free.has(x.kind))given++;return {...x,free:open};});
  return summary={list:[...all.filter(x=>x.free),...basics(days)],locked:all.filter(x=>!x.free).length,need:C.needMore(days),days};
}
const noteHtml=x=>'<div class="sk-note"><span class="l-ic">'+I(x.i)+'</span><div><b>'+x.h+'</b><p>'+x.p+'</p><small>'+t('عدد الأيام المشمولة · '+x.n,'From '+nDays(x.n)+' you logged')+'</small>'+(x.a?'<button type="button" class="sk-link" data-note="'+esc(x.a[1])+'">'+x.a[0]+I('chevron','flip')+'</button>':'')+'</div></div>';
window.skyInsightCard=()=>{
  const r=insights();
  prepareMonth();
  if(r.list.length){const x=r.list[new Date().getDate()%Math.min(3,r.list.length)];return '<section class="sk-tell"><div class="sk-h"><h2>'+t('ما تقوله أيامك','What your days say')+'</h2></div>'+noteHtml(x)+'</section>';}
  if(!r.need)return '';
  const have=10-r.need;
  return '<section class="sk-tell grow"><div class="sk-h"><h2>'+t('ما تقوله أيامك','What your days say')+'</h2></div><div class="g-dots" aria-hidden="true">'+Array.from({length:10},(_,i)=>'<i class="'+(i<have?'on':'')+'"></i>').join('')+'</div><p>'+t('بعد '+nDays(r.need)+' من التسجيل ستظهر أول ملاحظة عن عاداتك بناءً على ما سجّلته.','After '+nDays(r.need)+' of logging, your first finding appears, worked out from your own days. We show no number before there is enough to stand on.')+'</p></section>';
};

/* ---------- try it and measure it ---------- */
function trial(){
  const x=getData(KT,null);
  return {active:x?.active?.id?x.active:null,past:Array.isArray(x?.past)?x.past.filter(v=>typeof v?.start==='string'):[]};
}
const CHANGES=()=>({morning:[t('انقلها إلى الصباح','Move it to the morning'),'sun'],evening:[t('انقلها إلى المساء','Move it to the evening'),'moon'],noon:[t('انقلها إلى منتصف النهار','Move it to midday'),'today'],small:[t('اكتفِ بدقيقتين منها','Do only two minutes'),'stopwatch'],after:[t('اربطها بعادة منتظمة','Attach it to a steady habit'),'chain']});
function span(id,from,n){let done=0,missed=0;for(let i=0;i<n;i++){const k=keyAdd(from,i);if(k>todayKey())break;const st=E.status(id,k);if(st==='done')done++;else if(st==='missed')missed++;}return {done,missed};}
function trialState(){
  const s=trial(),a=s.active;if(!a)return null;
  const day=Math.round((new Date(todayKey()+'T12:00')-new Date(a.start+'T12:00'))/864e5)+1;
  const r=C.trial(0,a.before,span(a.id,a.start,7));
  return {...a,day:Math.min(7,Math.max(1,day)),over:day>7,...r};
}
function canStart(){if(window.afaqIsPro())return true;const m=todayKey().slice(0,7);return !trial().past.some(x=>x.start.slice(0,7)===m);}
function trialCard(){
  const a=trialState(),ch=CHANGES();
  if(!a){
    const c=candidate();
    return '<section class="sk-lab"><div class="sk-h"><h2>'+t('جرّب وقِس','Try it, measure it')+'</h2></div><p>'+t('غيّر جانبًا واحدًا من عادتك لمدة سبعة أيام، ثم قارن التزامك بالأسبوعين السابقين.','Change one thing about a habit that slips, for seven days. Then we compare with the two weeks before and tell you whether it worked.')+'</p>'+
      (c?'<div class="lab-pick"><span class="l-ic">'+I(S().iconOf(c.id))+'</span><div><b>'+esc(E.label(c.id))+'</b><small>'+t(c.pct+'% في آخر أسبوعين',c.pct+'% in the last two weeks')+'</small></div></div>':'')+
      '<button type="button" class="btn btn-primary btn-block" data-lab="new">'+t('ابدأ تجربة','Start a trial')+'</button></section>';
  }
  if(!a.over)return '<section class="sk-lab live"><div class="sk-h"><h2>'+t('تجربتك الجارية','Your trial')+'</h2><button type="button" class="sk-link" data-lab="stop">'+t('إيقاف','Stop')+'</button></div><div class="lab-pick"><span class="l-ic">'+I(ch[a.change][1])+'</span><div><b>'+esc(E.label(a.id))+'</b><small>'+ch[a.change][0]+(a.after?' · '+esc(E.label(a.after)):'')+'</small></div></div><div class="lab-days" aria-hidden="true">'+Array.from({length:7},(_,i)=>{const k=keyAdd(a.start,i);return '<i class="'+(E.doneOn(a.id,k)?'d':k<todayKey()?'m':k===todayKey()?'t':'')+'"></i>';}).join('')+'</div><small class="lab-foot">'+t('اليوم '+a.day+' من 7. النتيجة بعد اكتمال الأسبوع.','Day '+a.day+' of 7. The result comes when the week is done.')+'</small></section>';
  const good=a.enough&&a.diff>=10,bad=a.enough&&a.diff<=-10;
  return '<section class="sk-lab done"><div class="sk-h"><h2>'+t('نتيجة تجربتك','Your trial result')+'</h2></div>'+(a.enough?'<div class="lab-cmp"><div><small>'+t('قبل','Before')+'</small><b class="num">'+a.before+'%</b><em style="--v:'+a.before/100+'"></em></div><div class="'+(good?'up':'')+'"><small>'+t('خلال التجربة','During')+'</small><b class="num">'+a.during+'%</b><em style="--v:'+a.during/100+'"></em></div></div>':'')+
    '<p>'+(!a.enough?t('لم تكتمل أيام كافية للحكم. يمكنك إعادة التجربة.','Not enough days to judge. You can run it again.'):good?t('نجح التغيير مع ','The change worked for ')+q(a.id)+'. '+ch[a.change][0]+'.':bad?t('لم ينفع هذا التغيير معك، وهذه معرفة مفيدة أيضًا.','This change didn’t help you, which is useful to know.'):t('لم يتغيّر الكثير. قد تحتاج العادة إلى تغيير آخر.','Little changed. The habit may need something else.'))+' <small>'+t('نقارن أسبوع التجربة بالأسبوعين السابقين. لا تكفي هذه المقارنة وحدها لإثبات السبب.','Seven days against fourteen: an observation, not proof.')+'</small></p><div class="btn-row"><button type="button" class="btn btn-primary" data-lab="keep">'+t('أبقِ التغيير','Keep the change')+'</button><button type="button" class="btn btn-outline" data-lab="undo">'+t('استعد الإعدادات السابقة','Put it back')+'</button></div></section>';
}
function candidate(){
  return E.selected().map(id=>({id,...E.rate(id,14)})).filter(x=>x.done+x.missed>=5&&x.pct!==null).sort((a,b)=>a.pct-b.pct)[0]||null;
}
function startTrial(){
  if(document.querySelector('.v2-sheet.show #skLab')||trial().active)return;
  const ids=E.selected().filter(id=>{const r=E.rate(id,14);return r.done+r.missed>=5;});
  if(!ids.length){S().toast(t('سجّل عادة خمسة أيام على الأقل، ثم ابدأ تجربتها.','Log a habit for at least five days, then try this.'));return;}
  if(!canStart()){afaqOpenPaywall('trial');return;}
  let id=candidate()?.id||ids[0],ch='',after='';
  const sh=S().sheet('<div id="skLab"></div>');
  const paint=()=>{const steady=E.selected().filter(x=>x!==id).sort((a,b)=>(E.rate(b,14).pct||0)-(E.rate(a,14).pct||0)),r=E.rate(id,14);if(!after||after===id)after=steady[0]||'';
    sh.querySelector('#skLab').innerHTML='<h3>'+t('تجربة سبعة أيام','A seven-day trial')+'</h3><p class="sub">'+t('أي عادة تودّ تجربتها؟','Which habit do you want to understand?')+'</p><div class="p3-chips">'+ids.map(x=>'<button type="button" class="p3-chip'+(x===id?' on':'')+'" data-i="'+esc(x)+'" aria-pressed="'+(x===id)+'">'+esc(E.label(x))+' <bdi>'+E.rate(x,14).pct+'%</bdi></button>').join('')+'</div><div class="p3-lbl">'+t('غيّر شيئًا واحدًا فقط','Change one thing only')+'</div><div class="sk-opts">'+Object.entries(CHANGES()).filter(([k])=>k!=='after'||steady.length).map(([k,[l,i]])=>'<button type="button" data-c="'+k+'" aria-pressed="'+(ch===k)+'">'+I(i)+'<span><b>'+l+'</b>'+(k==='after'?'<small>'+t('بعد ','After ')+esc(E.label(after))+'</small>':'')+'</span>'+(ch===k?I('check'):'')+'</button>').join('')+'</div><div class="btn-row"><button type="button" class="btn btn-primary" data-ok '+(ch?'':'disabled')+'>'+t('ابدأ اليوم','Start today')+'</button></div><p class="p3-note">'+t('نقارن سبعة أيام من الآن بنسبة '+(r.pct??0)+'% في الأسبوعين السابقين.','We compare the next seven days with '+(r.pct??0)+'% in the two weeks before.')+(window.afaqIsPro()?'':' '+t('تجربة واحدة كل شهر في النسخة المجانية.','One trial a month on the free plan.'))+'</p>';
    sh.querySelectorAll('[data-i]').forEach(b=>b.onclick=()=>{id=b.dataset.i;after='';S().buzz('tap');paint();});
    sh.querySelectorAll('[data-c]').forEach(b=>b.onclick=()=>{ch=b.dataset.c;S().buzz('tap');paint();});
    sh.querySelector('[data-ok]').onclick=()=>{
      const before=span(id,keyAdd(todayKey(),-14),14),old=E.sched(id),nw={...old};
      if(['morning','noon','evening'].includes(ch)){nw.tod=ch;if(old.remind){const w=S().rhythm(todayKey()),f={morning:.08,noon:.42,evening:.78}[ch];nw.remind=C.toHm(Math.round((w.wake+(w.sleep-w.wake)*f)/10)*10);}}
      let previous=null;
      if(ch==='after'){const l=getData(P+'hz_links',{});previous=l[after]??null;l[after]=id;setData(P+'hz_links',l);}
      E.setSched(id,nw);setData(KT,{...trial(),active:{id,change:ch,start:todayKey(),before,old,previous,applied:{tod:nw.tod,remind:nw.remind},after:ch==='after'?after:''}});
      P4.syncAlarms();afaqCloseTopSheet();S().buzz('success');S().toast(t('بدأت تجربتك. ستظهر النتيجة بعد سبعة أيام.','Your trial has started. The result comes in seven days.'));renderPath();
    };};
  paint();
}
function endTrial(keep,quiet){
  const s=trial(),a=s.active;if(!a)return;const r=trialState();
  if(!keep){
    if(a.after){
      const links=getData(P+'hz_links',{});
      if(links[a.after]===a.id){
        if(a.previous)links[a.after]=a.previous;
        else delete links[a.after];
        setData(P+'hz_links',links);
      }
    }else if(a.old){
      // Roll back only fields still set to the trial value. Keep subsequent user edits.
      const now=E.sched(a.id);
      for(const k of ['tod','remind']){
        if(a.applied?now[k]===a.applied[k]:k==='tod'&&now.tod===a.change)now[k]=a.old[k];
      }
      E.setSched(a.id,now);
    }
  }
  setData(KT,{active:null,past:[...(s.past||[]),{id:a.id,change:a.change,start:a.start,before:r.before,during:r.during,kept:!!keep,done:r.over}].slice(-24)});
  P4.syncAlarms();if(!quiet)S().toast(keep?t('أبقينا التغيير','Change kept'):t('عادت العادة كما كانت','Put back as it was'));renderPath();
}

/* ---------- charts ---------- */
function weeks(n){
  syncCache();const out=[];let ws=E.weekStart(todayKey());for(let i=0;i<n;i++){let d=0,u=0;for(let j=0;j<7;j++){const k=keyAdd(ws,j);if(k>todayKey())break;const s=dayScore(k);d+=s.done||0;u+=s.due||0;}out.unshift({ws,p:u?Math.round(d/u*100):null});ws=keyAdd(ws,-7);}return out;}
function trendChart(){
  const ws=weeks(8),has=ws.filter(x=>x.p!==null);if(has.length<2)return '';
  const W=320,H=120,B=96,x=i=>{const q=18+i*(W-36)/7;return AR()?W-q:q;},y=p=>B-p/100*76;
  const pts=ws.map((w,i)=>w.p===null?null:[x(i),y(w.p),w.p,i]).filter(Boolean),d=pts.map((p,i)=>(i?'L':'M')+p[0].toFixed(1)+' '+p[1].toFixed(1)).join('');
  const last=pts[pts.length-1];
  return '<svg class="sk-trend" viewBox="0 0 '+W+' '+H+'" role="img" aria-label="'+esc(t('نسبة إنجازك في آخر ثمانية أسابيع: ','Completion over eight weeks: ')+pts.map(p=>p[2]+'%').join(t('، ',', ')))+'"><defs><linearGradient id="skTr" x2="0" y2="1"><stop stop-color="var(--dawn)" stop-opacity=".3"/><stop offset="1" stop-color="var(--dawn)" stop-opacity="0"/></linearGradient></defs>'+
    [0,50,100].map(v=>'<line class="gr" x1="8" x2="'+(W-8)+'" y1="'+y(v)+'" y2="'+y(v)+'"/>').join('')+
    '<path d="'+d+'L'+last[0].toFixed(1)+' '+B+'L'+pts[0][0].toFixed(1)+' '+B+'Z" fill="url(#skTr)"/><path class="ln" d="'+d+'"/>'+pts.map((p,i)=>'<circle cx="'+p[0].toFixed(1)+'" cy="'+p[1].toFixed(1)+'" r="'+(i===pts.length-1?5:3)+'" class="'+(i===pts.length-1?'cur':'')+'"/>').join('')+
    '<text x="'+last[0].toFixed(1)+'" y="'+(last[1]-11).toFixed(1)+'" text-anchor="middle" class="v">'+last[2]+'%</text><text x="'+x(0)+'" y="'+(H-4)+'" text-anchor="'+(AR()?'end':'start')+'">'+t('قبل 8 أسابيع','8 weeks ago')+'</text><text x="'+x(7)+'" y="'+(H-4)+'" text-anchor="'+(AR()?'start':'end')+'">'+t('هذا الأسبوع','This week')+'</text></svg>';
}
function moodChart(){
  const h=getData(K.MOOD_HISTORY,{}),pts=[];for(let i=29;i>=0;i--){const m=MOOD[h[keyAdd(todayKey(),-i)]];if(m)pts.push([29-i,m]);}
  if(pts.length<3)return '<p class="sk-empty">'+t('سجّل مزاجك في ثلاثة أيام على الأقل لتتابع تغيّره هنا.','Log your mood for at least three days to draw it here.')+'</p>';
  const W=320,H=116,x=i=>{const q=14+i*(W-28)/29;return AR()?W-q:q;},y=m=>90-(m-1)/4*72;
  const em=[[5,'😊'],[3,'😐'],[1,'😟']];
  return '<svg class="sk-trend mood" viewBox="0 0 '+W+' '+H+'" role="img" aria-label="'+esc(t('مزاجك في آخر 30 يومًا','Your mood over 30 days'))+'">'+em.map(([m])=>'<line class="gr" x1="8" x2="'+(W-8)+'" y1="'+y(m)+'" y2="'+y(m)+'"/>').join('')+pts.map(([i,m])=>'<circle cx="'+x(i).toFixed(1)+'" cy="'+y(m)+'" r="4.6" fill="'+C.lightAt((m-1)/4*.8+.15)+'" stroke="var(--text-secondary)" stroke-width=".8"/>').join('')+'<text x="'+x(0)+'" y="'+(H-3)+'" text-anchor="'+(AR()?'end':'start')+'">'+t('قبل 30 يومًا','30 days ago')+'</text><text x="'+x(29)+'" y="'+(H-3)+'" text-anchor="'+(AR()?'start':'end')+'">'+t('اليوم','Today')+'</text></svg><div class="sk-key"><span><i style="background:'+C.lightAt(.95)+'"></i>'+t('مبتهج','Bright')+'</span><span><i style="background:'+C.lightAt(.55)+'"></i>'+t('عادي','Even')+'</span><span><i style="background:'+C.lightAt(.15)+'"></i>'+t('مثقل','Heavy')+'</span></div>';
}
function focusBars(){
  const f=getData(P+'focus_log',{}),d=Array.from({length:7},(_,i)=>{const k=keyAdd(todayKey(),i-6);return [k,f[k]||0];}),sum=d.reduce((s,x)=>s+x[1],0);
  if(!sum)return '<p class="sk-empty">'+t('لا جلسات هذا الأسبوع. جلسة واحدة من 25 دقيقة تكفي للبداية.','No sessions this week. One 25-minute session is a good start.')+'</p>';
  const mx=Math.max(25,...d.map(x=>x[1]));
  return '<div class="sk-bars">'+d.map(([k,v])=>'<div><b>'+(v||'')+'</b><i style="height:'+Math.max(3,v/mx*84)+'px" class="'+(v?'':'z')+'"></i><span>'+esc(S().dayName(k,{weekday:'narrow'}))+'</span></div>').join('')+'</div>';
}

/* ---------- the month's sky ---------- */
let monthOff=0;
// Prepare only the current month during idle time on Home. Never reuse stale data.
let warmMonth=null, pending=false;
function prepareMonth(){
  if(pending || !window.requestIdleCallback || warmMonth?.key===stamp)return;
  pending=true;
  requestIdleCallback(deadline=>{
    pending=false;
    if(document.hidden || monthOff!==0 || deadline.timeRemaining()<10 ||
       !document.querySelector('#screen-home.active') || document.querySelector('#start26,.v2-sheet.show'))return;
    syncCache();
    if(warmMonth?.key!==stamp)monthGrid();
  });
}
function monthGrid(){
  if(monthOff!==0)return buildMonth();
  if(warmMonth?.key!==stamp)warmMonth={key:stamp,html:buildMonth()};
  return warmMonth.html;
}
function buildMonth(){
  const today=todayKey(),b=new Date(+today.slice(0,4),+today.slice(5,7)-1-monthOff,1,12),y=b.getFullYear(),m=b.getMonth(),n=new Date(y,m+1,0).getDate(),ws=getData(K.FLEX_WEEKSTART,6),pad=(b.getDay()-ws+7)%7;
  const keys=Array.from({length:n},(_,i)=>y+'-'+String(m+1).padStart(2,'0')+'-'+String(i+1).padStart(2,'0'));
  let d=0,u=0,full=0;keys.forEach(k=>{const s=dayScore(k);if(!s.future&&s.due){d+=s.done;u+=s.due;if(s.done===s.due)full++;}});
  const name=b.toLocaleDateString(AR()?'ar-EG-u-nu-latn':'en-GB',{month:'long',year:'numeric'});
  const first=Object.values(getData(K.HABIT_PROG,{})).flatMap(h=>Object.keys(h?.days||{}).filter(k=>h.days[k])).sort()[0]||today;
  const more=keys[0]>first&&(monthOff<3||window.afaqIsPro());
  return '<section class="sk-month"><div class="m-head"><button type="button" data-mo="1" aria-label="'+t('الشهر السابق','Previous month')+'" '+(keys[0]>first?'':'disabled')+'>'+I('chevron','flip back')+'</button><div><h2>'+esc(name)+'</h2><p>'+(u?'<b>'+Math.round(d/u*100)+'%</b> '+t('من خطواتك','of your steps')+(full?' · '+S().count(full,'يوم كامل','يومان كاملان','أيام كاملة','يومًا كاملًا','full day'):''):t('سماؤك تبدأ من أول خطوة','Your sky starts with the first step'))+'</p></div><button type="button" data-mo="-1" aria-label="'+t('الشهر التالي','Next month')+'" '+(monthOff?'':'disabled')+'>'+I('chevron','flip')+'</button></div>'+
    '<div class="m-dow" aria-hidden="true">'+Array.from({length:7},(_,i)=>'<span>'+new Date(2024,0,7+(ws+i)%7,12).toLocaleDateString(AR()?'ar-EG-u-nu-latn':'en-GB',{weekday:'narrow'})+'</span>').join('')+'</div>'+
    '<div class="m-grid">'+'<i></i>'.repeat(pad)+keys.map(k=>{const s=dayScore(k);return '<button type="button" data-day="'+k+'" class="'+(k===today?'now':'')+'" '+(s.future?'disabled':'')+' aria-label="'+esc(S().dayName(k,{day:'numeric',month:'long'})+(s.due?': '+s.done+'/'+s.due:''))+'">'+window.skyTile(k,s)+'<span>'+(+k.slice(8))+'</span></button>';}).join('')+'</div></section>';
}
function yearCells(){
  const pro=window.afaqIsPro(),n=pro?52:15,start=keyAdd(E.weekStart(todayKey()),-7*(n-1));let cells='';
  for(let i=0;i<n*7;i++){const k=keyAdd(start,i),s=dayScore(k);cells+='<i style="'+(s.future?'opacity:0':s.rate===null?'':'background:'+C.lightAt(s.rate*.95+.04))+'"></i>';}
  return cells;
}
function yearSky(){
  // One full column reserves all seven rows so fast scrolling never jumps.
  const pro=window.afaqIsPro(),n=pro?52:15,cells='<i></i>'.repeat(7);
  return '<section class="sk-year"><div class="sk-h"><h2>'+(pro?t('سنتك في السماء','Your year in the sky'):t('آخر 15 أسبوعًا','The last 15 weeks'))+'</h2></div><div class="y-wrap"><div class="y-grid" style="--n:'+n+'">'+cells+'</div></div><div class="sk-key"><span>'+t('ليل','Night')+'</span><em style="background:linear-gradient('+(AR()?270:90)+'deg,'+[0,.2,.4,.6,.8,1].map(C.lightAt).join(',')+')"></em><span>'+t('يوم كامل','Full day')+'</span></div>'+(pro?'':'<button type="button" class="sk-more" data-pay="year">'+I('lock')+'<span>'+t('شاهد سنة كاملة من أيامك','See a full year of your days')+'</span><em>'+t('برو','Pro')+'</em></button>')+'</section>';
}

/* ---------- a day, remembered ---------- */
window.skyDay=k=>{
  syncCache();
  const s=dayScore(k),ids=E.selected(),h=getData(K.MOOD_HISTORY,{})[k],m=h&&MOODS_DATA[currentLang()].find(x=>x.id===h),en=getData(P+'v2_energy',{})[k],f=getData(P+'focus_log',{})[k],
    texts=[...getData(K.GRATITUDE,[]).filter(x=>x.date===k).map(x=>['flower',x.text]),...getData(K.JOURNAL,[]).filter(x=>x.date===k).map(x=>['notebook',x.text]),...getData(K.REFLECTIONS,[]).filter(x=>x.date===k).map(x=>['chat',x.text||x.answer||''])].filter(x=>x[1]);
  const facts=[m&&[window.AFAQ_MOOD_EMOJI?.[h]||'',m.label],en&&['',t('طاقة ','Energy ')+en+'/5'],f&&['',f+t(' دقيقة تركيز',' min focus')]].filter(Boolean);
  const hj=S().hijri(k);
  S().sheet('<div class="d-head">'+window.skyTile(k,s)+'<div><h3>'+esc(S().dayName(k,{weekday:'long',day:'numeric',month:'long'}))+'</h3><small>'+esc(hj)+(s.due?(hj?' · ':'')+t('أنجزت ','Did ')+'<bdi>'+s.done+'/'+s.due+'</bdi>':'')+'</small></div></div>'+
    (facts.length?'<div class="d-facts">'+facts.map(([e,l])=>'<span>'+(e?'<i aria-hidden="true">'+e+'</i>':'')+esc(l)+'</span>').join('')+'</div>':'')+
    '<ul class="d-list">'+ids.map(id=>{const st=k===todayKey()?(E.doneOn(id,k)?'done':E.isDue(id,k)?'open':'rest'):E.status(id,k);return st==='rest'?'':'<li class="'+st+'">'+I(st==='done'?'check':S().iconOf(id))+'<span>'+esc(E.label(id))+'</span></li>';}).join('')+'</ul>'+
    texts.map(([i,x])=>'<blockquote>'+I(i)+'<p>'+esc(x)+'</p></blockquote>').join('')+
    (!s.due&&!texts.length&&!facts.length?'<p class="sk-empty">'+t('لا شيء مسجّل في هذا اليوم.','Nothing was logged this day.')+'</p>':'')+'<div class="btn-row"><button type="button" class="btn btn-outline" onclick="afaqCloseTopSheet()">'+t('إغلاق','Close')+'</button></div>');
};

/* ---------- the screen ---------- */
function habitRows(){
  return E.selected().map(id=>{const r=E.rate(id,30),st=E.streak(id);return '<button type="button" class="sk-hrow" data-open="'+esc(id)+'"><span class="l-ic">'+I(S().iconOf(id))+'</span><span><b>'+esc(E.label(id))+'</b><small>'+(st?S().count(st,'يوم متتالٍ','يومان متتاليان','أيام متتالية','يومًا متتاليًا','day')+t('',' in a row'):t('ابدأ سلسلة جديدة اليوم','Start a new run today'))+'</small><em><i style="transform:scaleX('+((r.pct||0)/100)+')"></i></em></span><b class="num">'+(r.pct===null?'–':r.pct+'%')+'</b></button>';}).join('');
}
function renderPath(){
  const scr=document.getElementById('screen-insights');if(!scr)return;
  let w=document.getElementById('v2InsightsWrap');if(!w){scr.innerHTML='<div id="v2InsightsWrap"></div>';w=scr.firstElementChild;}
  const r=insights();
  if(w.dataset.skyStamp===stamp && w.firstElementChild?.classList.contains('sk-path')){
    if(w.dataset.skyMonth!==String(monthOff)){
      w.querySelector('.sk-month').outerHTML=monthGrid();
      w.dataset.skyMonth=String(monthOff);
    }
    return;
  }
  const progress=getData(K.HABIT_PROG,{}),any=E.selected().some(id=>Object.values(progress[id]?.days||{}).some(Boolean));
  const wk=rateOf(r.days.slice(0,7)),pv=rateOf(r.days.slice(7,14)),dl=wk!==null&&pv!==null?wk-pv:null;
  w.innerHTML='<div class="sk-path"><header class="sk-title"><h1>'+t('مساري','My path')+'</h1><button type="button" class="sk-pill" data-lab="harvest">'+I('sparkle')+t('حصاد الأسبوع','Weekly harvest')+'</button></header><div class="sk-flow"><div class="sk-col">'+monthGrid()+
    (any?'<section class="sk-trendbox"><div class="sk-h"><h2>'+(wk===null?t('ثمانية أسابيع','Eight weeks'):t('آخر سبعة أيام ','Last seven days ')+'<bdi>'+wk+'%</bdi>')+'</h2>'+(dl?'<span class="delta '+(dl>0?'up':'')+'">'+(dl>0?'+':'−')+Math.abs(dl)+t(' نقطة',' pts')+'</span>':'')+'</div>'+trendChart()+'</section>':'')+'</div><div class="sk-col">'+
    '<section class="sk-tell"><div class="sk-h"><h2>'+t('ما تقوله أيامك','What your days say')+'</h2></div>'+(r.list.length?r.list.slice(0,4).map(noteHtml).join(''):'<p class="sk-empty">'+(r.need?t('بعد '+nDays(r.need)+' من التسجيل تظهر أول ملاحظة من أيامك.','Your first finding appears after '+nDays(r.need)+' of logging.'):t('أيامك متوازنة، ولم نجد نمطًا واضحًا بعد.','Your days are even; no clear pattern yet.'))+'</p>')+
      (r.locked?'<button type="button" class="sk-more" data-pay="insights">'+I('lock')+'<span>'+t('وجدنا '+S().count(r.locked,'نمطًا آخر','نمطين آخرين','أنماط أخرى','نمطًا آخر','more pattern')+' في أيامك','We found '+r.locked+' more pattern'+(r.locked>1?'s':'')+' in your days')+'</span><em>'+t('برو','Pro')+'</em></button>':'')+'</section>'+
    trialCard()+'<section class="sk-habits"><div class="sk-h"><h2>'+t('عاداتك في 30 يومًا','Habits over 30 days')+'</h2><button type="button" class="sk-link" data-sky="habits">'+t('تعديل','Edit')+'</button></div>'+habitRows()+'</section>'+
    '<section class="sk-two"><div><div class="sk-h"><h2>'+t('مزاجك','Mood')+'</h2></div>'+moodChart()+'</div><div><div class="sk-h"><h2>'+t('دقائق التركيز','Focus minutes')+'</h2></div>'+focusBars()+'</div></section>'+yearSky()+
    '<div class="sk-tiles2"><button type="button" onclick="go(\'achievements\')">'+I('medal')+'<b>'+t('شاراتك','Badges')+'</b></button><button type="button" onclick="go(\'pro-challenges\')">'+I('flag')+'<b>'+t('التحديات','Challenges')+'</b></button></div></div></div></div>';
  w.dataset.skyStamp=stamp;
  w.dataset.skyMonth=String(monthOff);
  // Let the calendar paint first. A replaced month view must not receive old year data.
  const slot=w.querySelector('.y-grid');
  requestAnimationFrame(()=>requestAnimationFrame(()=>setTimeout(()=>{
    if(!slot.isConnected)return;
    syncCache();
    if(w.dataset.skyStamp!==stamp){
      if(scr.classList.contains('active'))renderPath();
      else delete w.dataset.skyStamp;
      return;
    }
    slot.innerHTML=yearCells();
    const y=w.querySelector('.y-wrap');
    if(y&&!AR())y.scrollLeft=100000;
  },0)));
}
window.renderInsights=renderPath;

/* ---------- weekly harvest: a short story ---------- */
function harvest(){
  syncCache();
  const ws=keyAdd(E.weekStart(todayKey()),-7),rep=P4.report(),pro=window.afaqIsPro();setData(P+'report_seen',ws);
  const days=Array.from({length:7},(_,i)=>keyAdd(ws,i)),sc=days.map(k=>dayScore(k)),tot=rep.cur.d+rep.cur.m,pct=rep.cur.pct,delta=pct!==null&&rep.prev.pct!==null?pct-rep.prev.pct:null;
  if(!tot){S().sheet('<h3>'+t('حصاد الأسبوع','Weekly harvest')+'</h3><p class="sub">'+t('سجّل خطواتك هذا الأسبوع، ويُفتح حصادك مع بداية الأسبوع القادم.','Log your steps this week and your harvest opens when the next one begins.')+'</p><div class="btn-row"><button type="button" class="btn btn-primary" onclick="afaqCloseTopSheet();goTab(\'home\')">'+t('إلى يومي','To my day')+'</button></div>');return;}
  const moods=days.map(k=>MOOD[getData(K.MOOD_HISTORY,{})[k]]).filter(Boolean),foc=days.reduce((s,k)=>s+(getData(P+'focus_log',{})[k]||0),0),good=getData(K.GRATITUDE,[]).filter(x=>days.includes(x.date));
  const range=S().dayName(ws,{day:'numeric',month:'short'})+' – '+S().dayName(days[6],{day:'numeric',month:'short'});
  const slides=[];
  slides.push([C.DEFAULT_PT.fajr+30,'<p class="ha-k">'+esc(range)+'</p><h2>'+t('سبعة أيام في سماء واحدة','Seven days in one sky')+'</h2><div class="ha-week">'+days.map((k,i)=>'<div style="--i:'+i+'">'+window.skyTile(k,sc[i])+'<span>'+esc(S().dayName(k,{weekday:'short'}))+'</span></div>').join('')+'</div>']);
  slides.push([C.DEFAULT_PT.sunrise+40,'<p class="ha-k">'+t('أنجزت','You did')+'</p><div class="ha-big num">'+rep.cur.d+'</div><h2>'+t('من '+tot+' خطوة','of '+tot+' steps')+'</h2><p>'+pct+'%'+(delta?t(delta>0?'، أعلى من أسبوعك السابق بـ'+delta+' نقطة':'، أقل من أسبوعك السابق بـ'+(-delta)+' نقطة',delta>0?', up '+delta+' points on the week before':', down '+(-delta)+' points on the week before'):'')+'</p>']);
  if(rep.best)slides.push([C.DEFAULT_PT.dhuhr-120,'<p class="ha-k">'+t('أكثر عاداتك انتظامًا','Your steadiest habit')+'</p><div class="ha-ic">'+I(S().iconOf(rep.best[0]))+'</div><h2>'+esc(E.label(rep.best[0]))+'</h2><p>'+rep.best[1]+'% '+t('هذا الأسبوع','this week')+(rep.cur.part?'<br>'+t('ومنها '+rep.cur.part+' بنسخة مخفّفة، وكلها محسوبة.','including '+rep.cur.part+' light ones, and they all count.'):'')+'</p>']);
  if(moods.length>=2||foc||good.length)slides.push([C.DEFAULT_PT.asr+40,'<p class="ha-k">'+t('ما بين الخطوات','Between the steps')+'</p><div class="ha-list">'+(moods.length>=2?'<div>'+I('leaf')+'<b class="num">'+(moods.reduce((a,b)=>a+b,0)/moods.length).toFixed(1)+'<small>/5</small></b><span>'+t('متوسط مزاجك','Average mood')+'</span></div>':'')+(foc?'<div>'+I('stopwatch')+'<b class="num">'+foc+'</b><span>'+t('دقيقة تركيز','focus minutes')+'</span></div>':'')+'</div>'+(good[0]?'<blockquote>'+esc(good[0].text)+'</blockquote>':'')]);
  const tip=E.coach().tip,rows=[rep.bestDay&&[t('أقوى يوم','Strongest day'),esc(rep.bestDay)],rep.bestTime&&[t('أفضل وقت','Best time'),esc(rep.bestTime)],rep.work!==null&&[t('أيام الدوام','Work days'),rep.work+'%'],rep.off!==null&&[t('أيام الإجازة','Days off'),rep.off+'%'],rep.worst&&[t('تحتاج إلى عناية','Needs care'),esc(E.label(rep.worst[0]))+' '+rep.worst[1]+'%']].filter(Boolean);
  if(rows.length||tip)slides.push([C.DEFAULT_PT.maghrib-20,pro?'<p class="ha-k">'+t('آخر أربعة أسابيع','The last four weeks')+'</p><h2>'+t('ما الذي يصنع أيامك؟','What makes your days?')+'</h2><dl class="ha-dl">'+rows.map(([a,b])=>'<div><dt>'+a+'</dt><dd>'+b+'</dd></div>').join('')+'</dl>'+(tip?'<p>'+esc(tip.text)+'</p>'+(tip.kind==='grow'?'':'<button type="button" class="st-mini" data-tip>'+t('طبّق الاقتراح','Apply it')+'</button>'):'')
    :'<p class="ha-k">'+t('في حصاد برو','In the Pro harvest')+'</p><h2>'+t('ما الذي يصنع أيامك؟','What makes your days?')+'</h2><ul class="ha-lock">'+rows.map(([a])=>'<li>'+I('lock')+a+'</li>').join('')+(tip?'<li>'+I('lock')+t('اقتراح واحد للأسبوع القادم','One suggestion for next week')+'</li>':'')+'</ul><button type="button" class="st-mini" data-pay2>'+t('تعرّف على المزيد','See more')+'</button>']);
  slides.push([C.DEFAULT_PT.isha+50,'<h2>'+t('بطاقة أسبوعك','Your week’s card')+'</h2><canvas id="haCard" width="1080" height="1350" role="img" aria-label="'+esc(t('بطاقة أسبوعك','Your week’s card'))+'"></canvas><p class="ha-note">'+t('تظهر فيها النسبة والأيام فقط، دون أسماء عاداتك.','It shows only the percentage and the days, never your habits’ names.')+'</p><button type="button" class="st-go" data-share>'+I('share')+t('شارك البطاقة','Share the card')+'</button>']);
  let n=0;const el=S().stage('harvest',slides[0][0]);
  const paint=()=>{S().paintSky(el,slides[n][0]);
    el.innerHTML=S().shell('<div class="ha-bars" aria-hidden="true">'+slides.map((_,i)=>'<i class="'+(i<=n?'on':'')+'"></i>').join('')+'</div><div class="ha-slide" aria-live="polite">'+slides[n][1]+'</div>')+'<button type="button" class="ha-nav prev" data-go="-1" aria-label="'+t('السابق','Previous')+'" '+(n?'':'disabled')+'></button><button type="button" class="ha-nav next" data-go="1" aria-label="'+t('التالي','Next')+'" '+(n<slides.length-1?'':'disabled')+'></button>';
    el.querySelector('[data-x]').onclick=()=>el.close();
    el.querySelectorAll('[data-go]').forEach(b=>b.onclick=()=>{n=Math.max(0,Math.min(slides.length-1,n+ +b.dataset.go));S().buzz('tap');paint();});
    const c=el.querySelector('#haCard');if(c){const go2=()=>card(c,{pct,d:rep.cur.d,tot,range,sc,days});(document.fonts?.ready||Promise.resolve()).then(go2);}
    const sh=el.querySelector('[data-share]');if(sh)sh.onclick=()=>share(c,pct);
    const tp=el.querySelector('[data-tip]');if(tp)tp.onclick=()=>{afaqP3ApplyTip();el.close();};
    const py=el.querySelector('[data-pay2]');if(py)py.onclick=()=>{el.close();afaqOpenPaywall('report');};
  };
  paint();
}
window.afaqP4Report=harvest;window.skyHarvest=harvest;
window.skyHarvestCard=()=>{
  syncCache();
  const ws=keyAdd(E.weekStart(todayKey()),-7);if(getData(P+'report_seen','')===ws)return '';
  let d=0,u=0;for(let i=0;i<7;i++){const s=dayScore(keyAdd(ws,i));d+=s.done||0;u+=s.due||0;}if(u<5)return '';
  return '<button type="button" class="sk-rite harvest" data-lab="harvest"><span class="r-art" aria-hidden="true"></span><span><b>'+t('حصاد أسبوعك جاهز','Your weekly harvest is ready')+'</b><small>'+t('الخطوات المنجزة · '+d+' من '+u+'','You did '+d+' of '+u+' steps')+'</small></span>'+I('chevron','flip')+'</button>';
};

/* ---------- the card people share ---------- */
function card(cv,x){
  const g=cv.getContext('2d'),W=1080,H=1350,s=C.skyAt(C.DEFAULT_PT.sunrise+6),ar=AR();
  const gr=g.createLinearGradient(0,0,0,H*.86);[[0,s.top],[.38,s.mid],[.72,s.low],[1,s.horizon]].forEach(([o,c])=>gr.addColorStop(o,c));g.fillStyle=gr;g.fillRect(0,0,W,H);
  /* seven suns on an arc, each as high as its day */
  const cx=W/2,base=980;g.strokeStyle='rgba(255,255,255,.35)';g.lineWidth=3;g.beginPath();g.ellipse(cx,base,420,470,0,Math.PI,2*Math.PI);g.stroke();
  x.sc.forEach((d,i)=>{const p=(i+.5)/7,a=Math.PI*(.06+.88*p),px=cx+(ar?1:-1)*Math.cos(a)*420,py=base-Math.sin(a)*470,r=d.rate??0;
    const h=g.createRadialGradient(px,py,0,px,py,74);h.addColorStop(0,'rgba(255,236,190,'+(.15+.6*r)+')');h.addColorStop(1,'rgba(255,236,190,0)');g.fillStyle=h;g.beginPath();g.arc(px,py,74,0,7);g.fill();
    g.fillStyle=d.rate===null?'rgba(255,255,255,.28)':C.lightAt(.25+.75*r);g.beginPath();g.arc(px,py,26,0,7);g.fill();g.strokeStyle='#fff';g.lineWidth=5;g.stroke();});
  const dune=(c,y,a)=>{g.fillStyle=c;g.beginPath();g.moveTo(0,y);g.bezierCurveTo(W*.2,y-a,W*.35,y-a*.7,W*.55,y);g.bezierCurveTo(W*.72,y+a*.6,W*.86,y-a*.2,W,y-a*.5);g.lineTo(W,H);g.lineTo(0,H);g.fill();};
  dune(s.far,1010,90);dune(s.near,1090,70);dune('#0C2F33',1170,50);
  g.textAlign='center';g.direction=ar?'rtl':'ltr';g.fillStyle='#fff';const F=(w,z)=>{g.font=w+' '+z+'px "Readex Pro",sans-serif';};
  F(400,40);g.fillText(ar?'أسبوعي في آفاق':'My week in Afaq',cx,150);F(300,34);g.globalAlpha=.9;g.fillText(x.range,cx,206);g.globalAlpha=1;
  F(600,210);g.fillStyle='#0B2A2E';g.direction='ltr';g.fillText(x.pct+'%',cx,800);g.direction=ar?'rtl':'ltr';F(400,42);g.fillText(ar?'أنجزت '+x.d+' من '+x.tot+' خطوة':x.d+' of '+x.tot+' steps done',cx,876);
  g.fillStyle='#F3EBD8';F(500,40);g.fillText(ar?'آفاق | تطوير الحياة':'Afaq | Life Development',cx,1268);
}
function share(cv,pct){
  const text=t('أسبوعي في آفاق: '+pct+'%','My week in Afaq: '+pct+'%'),b=window.AfaqAndroid;
  if(typeof b?.shareImage==='function'){b.shareImage(cv.toDataURL('image/png').split(',')[1],text);return;}
  cv.toBlob(async bl=>{const f=new File([bl],'afaq-week.png',{type:'image/png'});if(navigator.canShare?.({files:[f]})){try{await navigator.share({files:[f],text});}catch{}return;}afaqV2ShareText(text);});
}

/* ---------- taps ---------- */
document.addEventListener('click',e=>{
  const b=e.target.closest('[data-lab],[data-mo],[data-pay],[data-note]');if(!b)return;const d=b.dataset;
  if(d.mo){const n=monthOff+ +d.mo;if(n>3&&!window.afaqIsPro()){afaqOpenPaywall('year');return;}monthOff=Math.max(0,n);S().buzz('tap');renderPath();return;}
  if(d.pay)return afaqOpenPaywall(d.pay);
  if(d.note){if(d.note==='mode')return document.querySelector('[data-sky=mode]')?document.querySelector('[data-sky=mode]').click():afaqP4Rescue();return afaqP3Schedule(d.note.slice(6));}
  if(d.lab==='harvest')return harvest();if(d.lab==='new')return startTrial();if(d.lab==='keep')return endTrial(true);if(d.lab==='undo')return endTrial(false);
  if(d.lab==='stop')return afaqConfirm(t('إيقاف التجربة؟','Stop the trial?'),t('تعود العادة إلى موعدها السابق، ولا يتأثر سجلك.','The habit goes back to how it was. Your record is untouched.'),t('أوقفها','Stop')).then(ok=>{if(ok)endTrial(false,true);});
});
const _go=window.goTab;
window.goTab=goTab=function(tab){if(tab==='insights')monthOff=0;_go(tab);};
})();
