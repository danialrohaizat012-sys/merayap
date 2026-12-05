const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();
const p=await b.newPage({viewport:{width:346,height:227},deviceScaleFactor:3.125});
await p.goto('file://'+__dirname+'/kad-nfc-hitam.html',{waitUntil:'networkidle'});await p.evaluate(()=>document.fonts.ready);
await p.screenshot({path:'kad-nfc-hitam-300dpi-bleed.png'});
await p.pdf({path:'kad-nfc-hitam-bleed.pdf',width:'91.6mm',height:'60mm',printBackground:true});
// preview with trim line + rounded corners
await p.evaluate(()=>{document.body.style.background='#777';const c=document.querySelector('.card');c.style.cssText+='margin:3mm 3mm;width:85.6mm;height:54mm;border-radius:3.18mm;outline:0;';const s=c.querySelector('.safe');s.style.left='4mm';s.style.right='4mm';s.style.top='4mm';s.style.bottom='4mm';});
await p.screenshot({path:'kad-nfc-hitam-preview.png'});await b.close()})()
