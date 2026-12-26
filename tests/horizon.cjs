const assert=require('node:assert/strict'), fs=require('node:fs'),vm=require('node:vm');
const path='app/src/main/assets/web/';
const core=require('../'+path+'horizon-core.js');
const fixture={app:'afaq-life',format:1,data:{afaq3_habits_sel:'["water"]',afaq3_xp:'12'}};
const store={afaq3_xp:'4',other:'untouched'};
const api={getItem(k){return this[k]},removeItem(k){delete this[k]},setItem(k,v){if(k==='afaq3_xp'&&v==='12'&&fail)throw Error('quota');this[k]=v}};
Object.setPrototypeOf(store,api);
let fail=true;
for(const data of [{},{afaq3_habits_sel:'{}'},{afaq3_habit_prog:'[]'},{afaq3_xp:'{'},{afaq3_xp:'4',other:'5'}]){
  assert.throws(()=>core.restore(store,{...fixture,data}));assert.equal(store.afaq3_xp,'4');
}
assert.throws(()=>core.restore(store,fixture));
assert.equal(store.afaq3_xp,'4');assert.equal(store.afaq3_habits_sel,undefined);
fail=false;core.restore(store,fixture);assert.equal(store.afaq3_xp,'12');assert.equal(store.other,'untouched');
assert.throws(()=>core.link({a:'b'},'b','a'));assert.deepEqual(core.link({a:'b'},'a',''),{});
const src=fs.readFileSync(path+'afaq-pro3.js','utf8');
const days=n=>new Date(Date.UTC(2026,11,7+n)).toISOString().slice(0,10);
const ctx={today:()=>days(7),sched:()=>({freq:'weekly',times:3}),firstDay:()=>days(0),dayMode:()=> 'work',weekStart:()=>days(0),addDays:(d,n)=>days(Number(d.slice(-2))-7+n),doneOn:(_,k)=>k<=days(1)};
vm.runInNewContext(src.slice(src.indexOf('function weekCount('),src.indexOf('function firstDay(')),ctx);
assert.deepEqual(Array.from({length:7},(_,i)=>ctx.status('a',days(i))),['done','done','rest','rest','rest','rest','missed']);
ctx.today=()=>days(5);assert.equal(ctx.status('a',days(4)),'rest');
const p4=fs.readFileSync(path+'afaq-pro4.js','utf8');
const alarm={AR:()=>true,has:()=>true,bridge:()=>({scheduleHabitAlarms(){}}),kOf:d=>d.toISOString(),prayerOn:()=>null,todayKey:()=>'',L:a=>a,E:()=>({selected:()=>['one','two'],sched:()=>({remind:'12:00'}),isDue:()=>true,doneOn:()=>false,goalFor:()=>null,label:id=>id})};
vm.runInNewContext(p4.slice(p4.indexOf('function syncAlarms()'),p4.indexOf('/* ---------- build my day')),alarm);
const list=alarm.syncAlarms();assert.ok(list.length>=68&&list.length<=70);assert.ok(list.every((x,i)=>!i||x.at>=list[i-1].at));
console.log('Restore, rollback, chains, weekly quotas and 35-day reminders passed.');
