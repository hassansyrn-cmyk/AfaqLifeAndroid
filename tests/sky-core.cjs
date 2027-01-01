const S=require('../app/src/main/assets/web/sky-core.js'),assert=require('node:assert/strict');
// windows: a day shift, a night shift that crosses midnight, and a sleeper after midnight
let w=S.dayWindow({wake:'06:30',sleep:'22:30',works:true,start:'08:00',end:'16:00'});
assert.deepEqual([w.wake,w.sleep,w.work],[390,1350,[480,960]]);
w=S.dayWindow({wake:'16:00',sleep:'08:30',works:true,start:'19:00',end:'07:00'});
assert.deepEqual([w.wake,w.sleep,w.work],[960,1950,[1140,1860]]);
assert.equal(S.norm(S.toMin('02:00'),w),1560);assert.ok(S.inWork(1560,w));
w=S.dayWindow({wake:'17:00',sleep:'09:00',works:true,start:'00:00',end:'06:00'});
assert.deepEqual(w.work,[1440,1800]);
assert.equal(S.dayWindow({wake:'07:00'}).sleep,1380);
// no step lands in work or sleep, and steps keep a distance
for(const p of [{wake:'06:30',sleep:'22:30',works:true,start:'08:00',end:'16:00'},{wake:'16:00',sleep:'08:30',works:true,start:'19:00',end:'07:00'},{wake:'05:00',sleep:'21:00',works:false}]){
  w=S.dayWindow(p);
  const a=S.arrange([{id:1,pref:'any'},{id:2,pref:'morning'},{id:3,pref:'evening'},{id:4,pref:'any'},{id:5,pref:'noon'}],w);
  assert.equal(a.length,5);
  a.forEach((x,i)=>{assert.ok(x.min>=w.wake&&x.min<=w.sleep,JSON.stringify(x));assert.ok(!S.inWork(x.min,w),p.wake+' '+JSON.stringify(x));if(i)assert.ok(x.min-a[i-1].min>=10);});
}
// a fixed time is never moved
w=S.dayWindow({wake:'06:30',sleep:'22:30',works:true,start:'08:00',end:'16:00'});
assert.equal(S.arrange([{id:1,at:S.toMin('09:00')}],w)[0].min,540);
// rearranging the rest of the day: only undone ones, all later than now
const r=S.rearrange([{id:1,min:420,done:true},{id:2,min:430},{id:3,min:1260}],w,1080);
assert.deepEqual(r.map(x=>x.id).sort(),[2,3]);assert.ok(r.every(x=>x.min>1080));assert.equal(r.find(x=>x.id===3).min,1260);assert.ok(r.find(x=>x.id===2).moved);
// sky: valid colours all day, stars only at night, sun only by day
for(let m=0;m<1440;m+=7){const s=S.skyAt(m);for(const k of ['top','mid','low','horizon','far','near'])assert.match(s[k],/^#[0-9a-f]{6}$/);assert.ok(s.stars>=0&&s.stars<=1);}
assert.ok(S.skyAt(120).stars>.9);assert.equal(S.skyAt(720).stars,0);assert.equal(S.skyAt(720).sun,true);assert.equal(S.skyAt(60).sun,false);
// white text on the top of the sky always has enough contrast
const lum=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255).map(n=>n<=.04045?n/12.92:((n+.055)/1.055)**2.4).reduce((s,v,i)=>s+v*[.2126,.7152,.0722][i],0);
for(let m=0;m<1440;m+=5)assert.ok(1.05/(lum(S.skyAt(m).top)+.05)>=4.5,m+' '+S.skyAt(m).top);
// observations stay silent on thin data and speak on clear data
assert.deepEqual(S.observe([],['a']),[]);
const days=Array.from({length:42},(_,i)=>{const work=i%7<5,a=i%3!==0,b=a?i%5!==0:i%2===0&&i%5===0;return {k:String(i),dow:i%7,work,due:2,done:+a+ +b,mood:a?4:2,energy:a?5:1,habits:{a,b}};});
const o=S.observe(days,['a','b']);assert.ok(o.some(x=>x.kind==='key'&&x.id==='a'));assert.ok(o.some(x=>x.kind==='mood'));assert.ok(o.some(x=>x.kind==='energy'));
assert.ok(o.every((x,i)=>!i||o[i-1].score>=x.score));
assert.deepEqual(S.observe(days.slice(0,5),['a','b']),[]);
assert.equal(S.trial(0,{done:6,missed:8},{done:6,missed:1}).diff,43);assert.equal(S.trial(0,{done:1,missed:1},{done:6,missed:1}).enough,false);
assert.equal(S.arCount(2,'خطوة','خطوتان','خطوات','خطوة'),'خطوتان');assert.equal(S.arCount(7,'','','خطوات','خطوة'),'7 خطوات');assert.equal(S.arCount(11,'','','خطوات','خطوة'),'11 خطوة');
console.log('sky-core: ok');
