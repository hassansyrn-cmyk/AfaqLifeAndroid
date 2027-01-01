'use strict';
/* ============================================================
   آفاق 3 — نواة «الأفق»: ألوان السماء، نافذة اليوم، ترتيب الخطوات،
   والملاحظات. حساب صافٍ بلا واجهة ولا تخزين، وله اختبار في tests/sky-core.cjs
   ============================================================ */
const SkyCore=(()=>{
  const DAY=1440;
  const mod=(n,m=DAY)=>((n%m)+m)%m;
  const toMin=s=>{const m=/^(\d{1,2}):(\d{2})$/.exec(s||'');return m&&+m[1]<24&&+m[2]<60?+m[1]*60+ +m[2]:null;};
  const toHm=m=>{m=mod(Math.round(m));return String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0');};
  const hex=s=>[1,3,5].map(i=>parseInt(s.slice(i,i+2),16));
  const css=c=>'#'+c.map(v=>Math.max(0,Math.min(255,Math.round(v))).toString(16).padStart(2,'0')).join('');
  const mix=(a,b,t)=>css(hex(a).map((v,i)=>v+(hex(b)[i]-v)*t));

  /* ---------- the sky: top, middle, low, horizon, far dune, near dune, stars ---------- */
  const SKY={
    night:['#04101A','#0A2230','#123843','#1D4A4F','#123038','#0B2129',1],
    fajr:['#0A1C33','#243B5A','#77566F','#DE8F70','#54465B','#2A2F42',.6],
    sunrise:['#1F4E6B','#5F8E9C','#E2A987','#FFD59B','#C98E70','#8A5D52',0],
    morning:['#135E78','#3F8FA0','#A3CCC4','#F6E3BA','#DDB98A','#B3865B',0],
    noon:['#10627F','#348CA4','#93C7CB','#EEE9CC','#E2C596','#BE9763',0],
    asr:['#1B6074','#57929A','#DDBE88','#F8C26E','#D6A266','#A07143',0],
    dusk:['#22405F','#8A6070','#E37F58','#FFC069','#AE5D47','#673F44',0],
    maghrib:['#14233F','#5A3D5E','#C95F57','#F5A05C','#80454D','#3A293C',.15],
    isha:['#071422','#133044','#2C4D5A','#5B6A68','#1C3843','#10252D',.8]
  };
  const DEFAULT_PT={fajr:310,sunrise:390,dhuhr:740,asr:930,maghrib:1080,isha:1160};
  function keyframes(pt){
    const p=Object.assign({},DEFAULT_PT,pt||{});
    const k=[[p.fajr-55,'night'],[p.fajr+15,'fajr'],[p.sunrise+12,'sunrise'],[p.sunrise+130,'morning'],[p.dhuhr,'noon'],[p.asr+20,'asr'],[p.maghrib-22,'dusk'],[p.maghrib+14,'maghrib'],[p.isha+12,'isha'],[p.isha+75,'night']];
    return k.map(([m,n])=>[mod(m),n]).sort((a,b)=>a[0]-b[0]);
  }
  function skyAt(min,pt){
    min=mod(min);const k=keyframes(pt);let i=k.findIndex(x=>x[0]>min);
    const b=i<0?k[0]:k[i],a=i<=0?k[k.length-1]:k[i-1];
    const span=mod(b[0]-a[0])||DAY,t=Math.max(0,Math.min(1,mod(min-a[0])/span));
    const A=SKY[a[1]],B=SKY[b[1]];
    const c=A.slice(0,6).map((v,j)=>mix(v,B[j],t));
    const p=Object.assign({},DEFAULT_PT,pt||{});
    return {top:c[0],mid:c[1],low:c[2],horizon:c[3],far:c[4],near:c[5],stars:A[6]+(B[6]-A[6])*t,sun:min>=p.sunrise-14&&min<=p.maghrib+10};
  }
  /* how lit a day looks in the calendar: 0 = deep night, 1 = full morning */
  const LIGHT=['#0E2A35','#2C4560','#85627A','#DE8A68','#F7C47C','#FFE3AE'];
  function lightAt(r){r=Math.max(0,Math.min(1,r))*(LIGHT.length-1);const i=Math.min(LIGHT.length-2,Math.floor(r));return mix(LIGHT[i],LIGHT[i+1],r-i);}

  /* ---------- the day's window ---------- */
  function dayWindow(p){
    const wake=toMin(p.wake)??390;
    let sleep=toMin(p.sleep);if(sleep===null)sleep=mod(wake+960);
    let end=sleep<=wake?sleep+DAY:sleep;if(end-wake<300)end=wake+960;
    let work=null;const s=toMin(p.start),e=toMin(p.end);
    if(p.works&&s!==null&&e!==null&&s!==e){let a=s<wake-60?s+DAY:s,b=e<=mod(a)?e+DAY*(Math.floor(a/DAY)+1):e+DAY*Math.floor(a/DAY);work=[a,b];}
    return {wake,sleep:end,work};
  }
  const norm=(m,w)=>{m=mod(m);return m<w.wake-30?m+DAY:m;};
  const inWork=(m,w)=>!!w.work&&m>=w.work[0]&&m<w.work[1];
  function pos(m,w){return Math.max(0,Math.min(1,(m-w.wake)/(w.sleep-w.wake)));}
  function freeMinutes(w,from){let n=0;for(let m=Math.max(w.wake,from);m<w.sleep;m+=10)if(!inWork(m,w))n+=10;return n;}

  /* ---------- place steps that have no fixed time into free slots ---------- */
  const PREF={morning:[.04,.3],noon:[.35,.6],evening:[.66,.94],any:[.08,.9]};
  function arrange(items,w,from){
    const start=Math.max(w.wake+15,from===undefined?w.wake+15:from),end=Math.max(start+20,w.sleep-20),gap=20;
    const out=items.map(x=>({...x,min:x.at===null||x.at===undefined?null:norm(x.at,w),suggested:false}));
    const taken=out.filter(x=>x.min!==null).map(x=>x.min);
    const ok=m=>m>=start&&m<=end&&!inWork(m,w)&&taken.every(t=>Math.abs(t-m)>=gap);
    const loose=out.filter(x=>x.min===null);
    loose.forEach((x,i)=>{
      const [a,b]=PREF[x.pref]||PREF.any,lo=Math.max(start,w.wake+(w.sleep-w.wake)*a),hi=Math.max(lo,Math.min(end,w.wake+(w.sleep-w.wake)*b));
      const aim=(x.pref&&x.pref!=='any')?lo+(hi-lo)*.35:lo+(hi-lo)*((i+1)/(loose.length+1));
      let best=null;
      for(let d=0;d<=w.sleep-w.wake;d+=10){for(const m of [aim+d,aim-d]){const r=Math.round(m/10)*10;if(ok(r)){best=r;break;}}if(best!==null)break;}
      x.min=best===null?Math.round(Math.min(end,Math.max(start,aim))/10)*10:best;x.suggested=true;taken.push(x.min);
    });
    return out.sort((a,b)=>a.min-b.min);
  }
  /* what is left of today: overdue and loose steps move into the time that is still free */
  function rearrange(items,w,now){
    const left=items.filter(x=>!x.done),moved=left.map(x=>x.min!==null&&x.min!==undefined&&x.min>=now?{...x,at:mod(x.min)}:{...x,at:null,pref:'any',moved:true});
    return arrange(moved,w,Math.min(now+10,w.sleep-20));
  }

  /* ---------- observations from the user's own record ---------- */
  const avg=a=>a.length?a.reduce((x,y)=>x+y,0)/a.length:null;
  const pct=(d,t)=>t?Math.round(d/t*100):null;
  /* days: [{k,dow,work,due,done,mood,energy,focus,habits:{id:true|false}}] newest first, past days only */
  function observe(days,ids){
    const out=[],used=days.filter(d=>d.due>0);
    const group=(f,min)=>{const a=used.filter(d=>f(d)===true),b=used.filter(d=>f(d)===false);return a.length>=min&&b.length>=min?{a:pct(a.reduce((s,d)=>s+d.done,0),a.reduce((s,d)=>s+d.due,0)),b:pct(b.reduce((s,d)=>s+d.done,0),b.reduce((s,d)=>s+d.due,0)),na:a.length,nb:b.length}:null;};
    const energy=group(d=>d.energy?d.energy>=4?true:d.energy<=2?false:null:null,3);
    if(energy&&Math.abs(energy.a-energy.b)>=12)out.push({kind:'energy',score:Math.abs(energy.a-energy.b)+8,...energy});
    const wk=group(d=>d.work,4);
    if(wk&&Math.abs(wk.a-wk.b)>=12)out.push({kind:'work',score:Math.abs(wk.a-wk.b),...wk});
    const dow=Array.from({length:7},()=>[0,0,0]);used.forEach(d=>{dow[d.dow][0]+=d.done;dow[d.dow][1]+=d.due;dow[d.dow][2]++;});
    const rates=dow.map((x,i)=>({i,n:x[2],p:pct(x[0],x[1])})).filter(x=>x.n>=3);
    if(rates.length>=5){const s=[...rates].sort((a,b)=>b.p-a.p),hi=s[0],lo=s[s.length-1];if(hi.p-lo.p>=18)out.push({kind:'weekday',score:hi.p-lo.p-4,a:hi.p,b:lo.p,hi:hi.i,lo:lo.i,na:hi.n,nb:lo.n});}
    /* the key habit: on days it is done, the others get done more */
    let key=null;
    for(const id of ids){
      const A=[0,0,0],B=[0,0,0];
      for(const d of used){if(!(id in d.habits))continue;const others=Object.keys(d.habits).filter(x=>x!==id);if(!others.length)continue;const t=d.habits[id]?A:B;t[0]+=others.filter(x=>d.habits[x]).length;t[1]+=others.length;t[2]++;}
      if(A[2]>=6&&B[2]>=4){const a=pct(A[0],A[1]),b=pct(B[0],B[1]);if(a-b>=15&&(!key||a-b>key.a-key.b))key={kind:'key',id,a,b,na:A[2],nb:B[2],score:a-b+5};}
    }
    if(key)out.push(key);
    /* mood on days with a habit and without it */
    let md=null;
    for(const id of ids){
      const A=[],B=[];for(const d of used)if(d.mood&&id in d.habits)(d.habits[id]?A:B).push(d.mood);
      if(A.length>=5&&B.length>=4){const x=avg(A)-avg(B);if(x>=.5&&(!md||x>md.diff))md={kind:'mood',id,a:+avg(A).toFixed(1),b:+avg(B).toFixed(1),diff:x,na:A.length,nb:B.length,score:x*18};}
    }
    if(md)out.push(md);
    /* coming back after a missed day */
    let miss=0,back=0;for(let i=days.length-1;i>0;i--){const d=days[i],n=days[i-1];if(d.due>0&&d.done===0&&n.due>0){miss++;if(n.done>0)back++;}}
    if(miss>=3&&back/miss>=.5)out.push({kind:'return',score:14+back/miss*10,a:pct(back,miss),n:miss,back});
    return out.sort((a,b)=>b.score-a.score);
  }
  /* how many more logged days before the first observation can appear */
  function needMore(days){const n=days.filter(d=>d.done>0).length;return Math.max(0,10-n);}

  /* a 7-day trial against the two weeks before it */
  function trial(rate,before,during){
    const b=pct(before.done,before.done+before.missed),d=pct(during.done,during.done+during.missed),n=during.done+during.missed;
    return {before:b,during:d,n,diff:b===null||d===null?null:d-b,enough:n>=5&&before.done+before.missed>=5};
  }
  function arCount(n,one,two,few,many){const r=n%100;return n===1?one:n===2?two:r>=3&&r<=10?n+' '+few:n+' '+many;}
  return {DAY,mod,toMin,toHm,mix,skyAt,lightAt,dayWindow,norm,inWork,pos,freeMinutes,arrange,rearrange,observe,needMore,trial,arCount,DEFAULT_PT};
})();
if(typeof module!=='undefined')module.exports=SkyCore;
