const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const path=require('node:path');
(async()=>{
 const browser=await chromium.launch({executablePath:'/usr/bin/chromium',headless:true,args:['--no-sandbox']});
 try{
 for(const [w,h] of [[390,844],[360,800],[430,932],[1280,720]]){
  const page=await browser.newPage({viewport:{width:w,height:h},isMobile:w<600,deviceScaleFactor:1});
  for(const kind of ['koala','tiger']){
   const errors=[];const error=e=>errors.push(String(e));page.on('pageerror',error);
   await page.goto('http://127.0.0.1:8943/browser-preview/index.html?species='+kind);await page.waitForFunction(()=>window.previewReady);
   await page.locator('.habitat-background').evaluate(img=>img.decode()); await page.waitForTimeout(100);
   const report=await page.evaluate(()=>{let o={};for(const sel of ['.pixel-habitat','.pixel-resident','.sim-visitor','.pixel-path']){let {x,y,width,height}=document.querySelector(sel).getBoundingClientRect();o[sel]={x,y,width,height}}return o});
   assert.equal(errors.length,0);
   if(w===390)await page.screenshot({path:path.join(__dirname,kind+'-390x844.png')});
   console.log(JSON.stringify({kind,w,h,...report}));page.off('pageerror',error);
  }
  await page.close();
 }
 for(const kind of ['koala','tiger']){
  const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,deviceScaleFactor:1});
  const errors=[];page.on('pageerror',e=>errors.push(String(e)));
  await page.goto('http://127.0.0.1:8943/browser-preview/index.html?mode=motion&count=1&species='+kind);await page.waitForFunction(()=>window.previewReady);
  let frame=await page.locator('.pixel-resident').getAttribute('data-animal-frame'),initial=frame,visited=new Set([frame]);
  for(let i=0;i<40;i++){await page.waitForTimeout(100);frame=await page.locator('.pixel-resident').getAttribute('data-animal-frame');visited.add(frame)}
  assert.ok(visited.size>1,kind+' animation changed frames');assert.equal(errors.length,0);
  console.log(JSON.stringify({kind,initial,frames:[...visited],browserErrors:errors}));
  await page.close()
 }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)});
