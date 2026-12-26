// Screenshots of the bottom bar for every tab, Arabic and English, at two phone widths.
const {chromium}=require('playwright'),fs=require('node:fs');
(async()=>{
  const b=await chromium.launch({channel:'chrome',args:['--allow-file-access-from-files']});
  fs.mkdirSync('captures',{recursive:true}); let bad=0;
  try{
    for(const lang of ['ar','en']) for(const width of [360,412]){
      const p=await b.newPage({viewport:{width,height:780},deviceScaleFactor:2});
      await p.route('https://**/*',r=>r.abort());
      await p.addInitScript(l=>{localStorage.setItem('afaq3_lang',JSON.stringify(l));localStorage.setItem('afaq3_hz_first','"2026-01-01"');localStorage.setItem('afaq3_hz_offer','"2099-01-01"');},lang);
      await p.goto('file://'+process.cwd()+'/app/src/main/assets/web/index.html'); await p.waitForTimeout(1500);
      await p.evaluate(()=>document.querySelectorAll('.v2-sheet').forEach(s=>s.remove()));
      for(const tab of ['home','insights','tools','settings']){
        await p.evaluate(t=>goTab(t),tab); await p.waitForTimeout(500);
        const r=await p.evaluate(()=>{const n=document.getElementById('bottomNav').getBoundingClientRect(),a=document.querySelector('#bottomNav .nav-btn.active').getBoundingClientRect();return {inside:a.left>=n.left-0.5&&a.right<=n.right+0.5,tab:document.querySelector('#bottomNav .nav-btn.active').dataset.tab};});
        if(!r.inside||r.tab!==tab){bad++;console.log('BAD',lang,width,tab,JSON.stringify(r));}
        const box=await p.locator('#bottomNav').boundingBox();
        await p.screenshot({path:`captures/nav-${lang}-${width}-${tab}.png`,clip:{x:0,y:box.y-40,width,height:box.height+60}});
      }
      await p.close();
    }
  }finally{await b.close();}
  console.log(bad?`nav: ${bad} problems`:'nav: all tabs ok'); process.exitCode=bad?1:0;
})().catch(e=>{console.error(e);process.exitCode=1;});
