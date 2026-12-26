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
        // Hide the page behind the see-through bar so only the bar itself is measured.
        await p.addStyleTag({content:'.screen,.topbar,#hzHome{visibility:hidden!important}'}); await p.waitForTimeout(200);
        const box=await p.locator('#bottomNav').boundingBox();
        // Find the highlight in the real pixels: scan one row near the top of the bar for the tinted span.
        const png=(await p.screenshot({clip:{x:box.x,y:box.y,width:box.width,height:box.height}})).toString('base64');
        // Read real pixels: brightness at the middle of each tab, in a row above the icons. Only the selected tab may be tinted.
        const png=(await p.screenshot({clip:{x:box.x,y:box.y,width:box.width,height:box.height}})).toString('base64');
        const tabs=await p.evaluate(()=>{const n=document.getElementById('bottomNav').getBoundingClientRect();return [...document.querySelectorAll('#bottomNav .nav-btn')].map(x=>{const r=x.getBoundingClientRect();return {tab:x.dataset.tab,l:r.left-n.left,r:r.right-n.left,active:x.classList.contains('active')};});});
        const lum=await p.evaluate(async ([src,tabs])=>{const img=new Image();img.src='data:image/png;base64,'+src;await img.decode();
          const c=document.createElement('canvas');c.width=img.width;c.height=img.height;const g=c.getContext('2d');g.drawImage(img,0,0);
          const at=x=>{const d=g.getImageData(Math.round(x*2),22,1,1).data;return d[0]+d[1]+d[2];};
          return tabs.map(t=>({tab:t.tab,active:t.active,mid:at((t.l+t.r)/2),edgeIn:at(t.l+6),edgeOut:at(t.l-2)}));},[png,tabs]);
        const act=lum.find(x=>x.active),others=lum.filter(x=>!x.active);
        const ok=act&&others.every(o=>act.mid<o.mid-6)&&Math.abs(act.mid-act.edgeIn)<10;
        console.log(lang,width,tab,JSON.stringify(lum));
        if(!ok){bad++;console.log('BAD highlight',lang,width,tab);}
        await p.screenshot({path:`captures/nav-${lang}-${width}-${tab}.png`,clip:{x:0,y:box.y-40,width,height:box.height+60}});
      }
      await p.close();
    }
  }finally{await b.close();}
  console.log(bad?`nav: ${bad} problems`:'nav: all tabs ok'); process.exitCode=bad?1:0;
})().catch(e=>{console.error(e);process.exitCode=1;});
