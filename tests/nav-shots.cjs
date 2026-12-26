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
        const skip=await p.evaluate(()=>{const n=document.getElementById('bottomNav').getBoundingClientRect(),f=document.getElementById('v2Fab').getBoundingClientRect(),b=[...document.querySelectorAll('#bottomNav .nav-btn')].map(x=>x.getBoundingClientRect());
          return {lo:Math.min(...b.map(x=>x.left))-n.left+2,hi:Math.max(...b.map(x=>x.right))-n.left-2,fl:f.left-n.left-2,fr:f.right-n.left+2};});
        const span=await p.evaluate(async ([src,sk])=>{const img=new Image();img.src='data:image/png;base64,'+src;await img.decode();
          const c=document.createElement('canvas');c.width=img.width;c.height=img.height;const g=c.getContext('2d');g.drawImage(img,0,0);
          const y=22; /* 11 CSS px down: inside the highlight, above the icons and the gold line */ const d=g.getImageData(0,y,img.width,1).data;const px=[];for(let x=0;x<img.width;x++)px.push([d[x*4],d[x*4+1],d[x*4+2]]);
          const sorted=px.map(q=>q[0]+q[1]+q[2]).slice().sort((a,b)=>a-b);const bg=sorted[Math.floor(sorted.length*0.8)];
          let l=-1,r=-1;px.forEach((q,x)=>{const cx=x/2;if(cx<sk.lo||cx>sk.hi||(cx>sk.fl&&cx<sk.fr))return;if(bg-(q[0]+q[1]+q[2])>9){if(l<0)l=x;r=x;}});return {l:l/2,r:r/2};},[png,skip]);
        const btn=await p.evaluate(()=>{const n=document.getElementById('bottomNav').getBoundingClientRect(),a=document.querySelector('#bottomNav .nav-btn.active').getBoundingClientRect();return {l:a.left-n.left,r:a.right-n.left};});
        const off=Math.abs((span.l+span.r)/2-(btn.l+btn.r)/2);
        console.log(lang,width,tab,'highlight',span.l.toFixed(0)+'-'+span.r.toFixed(0),'tab',btn.l.toFixed(0)+'-'+btn.r.toFixed(0),'offset',off.toFixed(1));
        if(span.l<0||off>4||span.l<btn.l-1||span.r>btn.r+1){bad++;console.log('BAD highlight',lang,width,tab);}
        await p.screenshot({path:`captures/nav-${lang}-${width}-${tab}.png`,clip:{x:0,y:box.y-40,width,height:box.height+60}});
      }
      await p.close();
    }
  }finally{await b.close();}
  console.log(bad?`nav: ${bad} problems`:'nav: all tabs ok'); process.exitCode=bad?1:0;
})().catch(e=>{console.error(e);process.exitCode=1;});
