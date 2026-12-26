const assert=require('node:assert/strict'),R=require('../app/src/main/assets/web/ramadan.js');
for(const length of [29,30]){
  const c={start:'2027-02-08',length,pages:604,enabled:true,alerts:true};
  const k=n=>R.shift(c.start,n);
  assert.equal(R.day(c,k(-1)),0);assert.equal(R.day(c,k(0)),1);assert.equal(R.day(c,k(length-1)),length);assert.equal(R.day(c,k(length)),0);
  assert.deepEqual(R.alerts(c,k(-1),{fajr:320,maghrib:1100}),[]);
  assert.deepEqual(R.alerts(c,k(length),{fajr:320,maghrib:1100}),[]);
  assert.deepEqual(R.alerts(c,k(0),null),[]);
  assert.deepEqual(R.alerts(c,k(0),{fajr:320,maghrib:1100}),[['suhoor',275],['iftar',1090],['reading',1175]]);
  const log={};
  for(let i=2;i<length;i++) log[k(i)]={pages:R.reading(c,log,k(i)).goal};
  assert.equal(R.reading(c,log,k(length-1)).total,604);
  assert.equal(R.day({...c,enabled:false},k(1)),0);
}
assert.equal(R.valid('2027-02-29'),false);
assert.equal(R.valid('2028-02-29'),true);
console.log('Ramadan date boundaries, prayer offsets and catch-up passed');
