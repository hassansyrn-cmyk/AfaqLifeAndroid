'use strict';
const HorizonCore = (() => {
  const prefix='afaq3_', journal='horizon.restore.pending';
  function validate(file) {
    if(file?.app!=='afaq-life'||file.format!==1||!file.data||Array.isArray(file.data)||typeof file.data!=='object') throw Error('format');
    const pairs=Object.entries(file.data);
    if(!pairs.length || !pairs.some(([k])=>['theme','lang','habit_prog','habits_sel','journal','checkin','xp','water','goals','activity_log','books','gratitude','mood_history','custom_habits','reflections','pomodoro'].includes(k.slice(prefix.length)))) throw Error('empty');
    for(const [k,v] of pairs){
      if(!k.startsWith(prefix)||typeof v!=='string') throw Error('key');
      const value=JSON.parse(v, (name,x)=>{
        if(['__proto__','constructor','prototype'].includes(name)) throw Error('field');
        return x;
      });
      if(k===prefix+'habits_sel' && (!Array.isArray(value)||value.some(id=>typeof id!=='string'))) throw Error('selection');
      if(k===prefix+'habit_prog'){
        if(!value||Array.isArray(value)||typeof value!=='object') throw Error('progress');
        for(const row of Object.values(value)) if(!row?.days||typeof row.days!=='object'||Array.isArray(row.days)) throw Error('days');
      }
    }
    return pairs;
  }
  const keys=s=>Object.keys(s).filter(k=>k.startsWith(prefix));
  function replace(s,pairs){
    keys(s).forEach(k=>s.removeItem(k));
    for(const [k,v] of pairs) s.setItem(k,v);
  }
  function recover(s){
    const pending=s.getItem(journal);
    if(!pending)return;
    const previous=JSON.parse(pending);
    s.removeItem(journal);
    replace(s,previous);
  }
  function restore(s,file){
    const pairs=validate(file);
    const previous=keys(s).map(k=>[k,s.getItem(k)]);
    s.setItem(journal,JSON.stringify(previous));
    try { replace(s,pairs); s.removeItem(journal); }
    catch(e){recover(s);throw e;}
  }
  function link(map,from,to){
    const next={...map}; delete next[from];
    if(to) next[from]=to;
    const seen=new Set();
    for(let p=from;p;p=Object.hasOwnProperty.call(next,p)?next[p]:null){
      if(seen.has(p))throw Error('cycle');
      seen.add(p);
    }
    return next;
  }
  function progress(rows,ids){
    const values={};
    for(const id of ids)for(const [day,v] of Object.entries(rows[id]?.days||{})){
      if(/^\d{4}-\d{2}-\d{2}$/.test(day)&&typeof v==='boolean')values[id+':'+day]=v;
    }
    return values;
  }
  function reconcile(rows,ids,before,incoming){
    const allowed=new Set(ids),current=progress(rows,ids);
    let changed=false;
    for(const [key,v] of Object.entries(incoming)){
      const match=/^([a-zA-Z0-9_-]+):(\d{4}-\d{2}-\d{2})$/.exec(key);
      if(!match||!allowed.has(match[1])||match[1] in Object.prototype||typeof v!=='boolean')continue;
      if(current[key]!==before[key]||current[key]===v)continue;
      const [,id,day]=match;
      if(!rows[id])rows[id]={days:{}};
      rows[id].days[day]=v;
      changed=true;
    }
    return changed;
  }
  return {validate,recover,restore,link,progress,reconcile};
})();
if(typeof module!=='undefined')module.exports=HorizonCore;
else HorizonCore.recover(localStorage);
