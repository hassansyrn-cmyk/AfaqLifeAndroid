const {chromium}=require('playwright');
const key=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const ago=n=>{const d=new Date();d.setHours(12);d.setDate(d.getDate()-n);return key(d);};
(async()=>{
  const b=await chromium.launch({channel:'chrome',args:['--allow-file-access-from-files']});
  const prog={reading:{days:{}},water:{days:{}},breathe:{days:{}}}; for(let i=1;i<=40;i++){if(i%3)prog.reading.days[ago(i)]=true;if(i%2)prog.water.days[ago(i)]=true;if(i%4)prog.breathe.days[ago(i)]=true;}
  try{
    for(const [lang,theme,fresh,w] of [['ar','light',true,360],['ar','light',true,320],['en','light',true,360],['ar','light',false,360],['ar','dark',false,360],['en','light',false,360]]){
      const tag=lang+'-'+theme+(fresh?'-fresh':'')+'-'+w;
      const p=await b.newPage({viewport:{width:w,height:w===320?640:760},deviceScaleFactor:1});
      const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error')errs.push('console: '+m.text());});
      await p.route('https://**/*',r=>r.abort());
      await p.addInitScript(([lang,theme,fresh,prog,first])=>{
        if(fresh){ if(lang==='en')localStorage.setItem('afaq3_lang','"en"'); return; }
        localStorage.setItem('afaq3_lang',JSON.stringify(lang));localStorage.setItem('afaq3_theme',JSON.stringify(theme));
        localStorage.setItem('afaq3_habits_sel',JSON.stringify(['reading','water','breathe']));localStorage.setItem('afaq3_habit_prog',JSON.stringify(prog));
        localStorage.setItem('afaq3_hz_first',JSON.stringify(first));localStorage.setItem('afaq3_hz_last',JSON.stringify(first));localStorage.setItem('afaq3_hz_offer','"2099-01-01"');
        localStorage.setItem('afaq3_prayer',JSON.stringify({city:'dubai',lat:25.2048,lng:55.2708,method:'uae',asr:1}));
      },[lang,theme,fresh,prog,ago(20)]);
      const t0=Date.now();
      await p.goto('file://'+process.cwd()+'/app/src/main/assets/web/index.html'); await p.waitForTimeout(2200);
      const shot=async(name,full=false)=>{ await p.waitForTimeout(500); const buf=await p.screenshot({type:'jpeg',quality:50,fullPage:full}); console.log('SHOT '+tag+'-'+name+' '+buf.toString('base64')); };
      await shot('launch');
      if(fresh){
        for(let s=1;s<=5;s++){
          const clicked=await p.evaluate(()=>{const box=document.getElementById('start26');if(!box)return 'gone';
            const pick=[...box.querySelectorAll('button,[role=button]')].filter(x=>x.offsetParent&&!/primary/.test(x.className));
            const chosen=box.querySelectorAll('[aria-pressed=true],.on,.active,.sel').length; if(chosen<1&&pick[0])pick[0].click(); if(chosen<1&&pick[1])pick[1].click();
            const next=[...box.querySelectorAll('button.btn-primary,button')].filter(x=>x.offsetParent&&!x.disabled).pop(); if(next){const n=next.textContent.trim();next.click();return n;} return 'none';});
          console.log('STEP '+tag+' '+s+' '+clicked); if(clicked==='gone'||clicked==='none')break; await shot('step'+s);
        }
        await shot('after');
      } else {
        await p.evaluate(()=>{document.querySelectorAll('.v2-sheet').forEach(()=>{try{afaqCloseTopSheet()}catch(e){}});}); await p.waitForTimeout(400);
        await shot('home',true);
        for(const t of ['insights','settings']){ await p.evaluate(t=>goTab(t),t); await shot(t,true); }
        await p.evaluate(()=>goTab('home'));
        for(const [n,fn] of [['paywall',()=>afaqOpenPaywall('habits')],['dates',()=>afaqDates()],['report',()=>afaqP4Report()]]){
          try{ await p.evaluate(fn); await shot(n); }catch(e){ console.log('ERRSHOT',n,e.message); }
          await p.evaluate(()=>{document.querySelectorAll('.v2-sheet').forEach(()=>{try{afaqCloseTopSheet()}catch(e){}});}); await p.waitForTimeout(350);
        }
        try{ await p.evaluate(()=>{const b=[...document.querySelectorAll('#hzHome button')].find(x=>/حديقتي|Garden/.test(x.textContent)); b&&b.click();}); await shot('garden'); }catch(e){}
      }
      console.log('ERRORS '+tag+' '+JSON.stringify(errs.slice(0,6)));
      await p.close();
    }
  }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
