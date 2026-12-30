// Local Playwright harness. Auth and App Check are fixtures, not a live login.
import {createRequire} from 'node:module';
import {randomUUID,createHash} from 'node:crypto';
import {getFirestore} from 'firebase-admin/firestore';
import {getApp,deleteApp} from 'firebase-admin/app';
import {firebaseConfig} from '../firebase-config.js';
import {setup} from './compare.js';
import {ensureIdentities} from '../identity.js';
import {FirestoreStore} from '../server/firestore-store.js';
import assert from 'node:assert/strict';
assert.match(process.env.FIRESTORE_EMULATOR_HOST??'',/^(127\.0\.0\.1|localhost):\d+$/);
assert.equal(process.env.GCLOUD_PROJECT,'demo-meinzoo');
const {openZoo,zooAction}=await import('../server/index.js');
const {chromium}=createRequire(import.meta.url)('playwright');
const db=getFirestore(),store=new FirestoreStore(db);
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
const target='http://127.0.0.1:8786/';
const sdk={
 'firebase-app.js':'export const getApps=()=>[],initializeApp=(c,name)=>({name});',
 'firebase-app-check.js':'export class ReCaptchaEnterpriseProvider{} export function initializeAppCheck(){}',
 'firebase-auth.js':"export const getAuth=app=>({app,currentUser:{uid:window.uid},authStateReady:async()=>{}}),onAuthStateChanged=()=>()=>{};",
 'firebase-functions.js':'export const getFunctions=()=>({}),httpsCallable=(_,name)=>async data=>({data:await window.callGame(name,data)});',
 'firebase-config.js':"export const cloudEnabled=true,appCheckSiteKey='fixture',firebaseConfig={};"
};
async function trial(n,width,absent){
 const user=randomUUID(),z=ensureIdentities(setup(n,1));
 z.ownerUid=user;
 const raw=JSON.stringify(z);
 await db.doc('imports/'+user).create({sha256:createHash('sha256').update(raw).digest('hex')});
 const p=await browser.newPage({viewport:{width,height:800},hasTouch:true,serviceWorkers:'block'});
 p.setDefaultTimeout(45000);
 const errors=[];
 p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
 await p.addInitScript(uid=>{
   window.uid=uid;
   document.addEventListener('pointerdown',()=>window.down=performance.now(),true);
   const observer=new MutationObserver(()=>{
     if(!window.ready&&document.querySelector('[data-page=office]')){
       window.ready=true;
       requestAnimationFrame(()=>requestAnimationFrame(()=>window.firstFrame=performance.now()));
     }
   });
   observer.observe(document,{subtree:true,childList:true});
 },user);
 await p.exposeFunction('callGame',(name,data)=>({openZoo,zooAction})[name].run({
   auth:{uid:user},app:{appId:firebaseConfig.appId},data
 }));
 for(const [key,body] of Object.entries(sdk))
   await p.route((key==='firebase-config.js'?target:'https://www.gstatic.com/firebasejs/12.5.0/')+key,r=>r.fulfill({contentType:'text/javascript',headers:{'Access-Control-Allow-Origin':'*'},body}));
 await store.open(user,raw,Date.now()-absent);
 await p.goto(target,{waitUntil:'domcontentloaded'});
 await p.waitForFunction(()=>window.firstFrame);
 const start=Math.round(await p.evaluate(()=>window.firstFrame));
 async function dismiss(){
   const button=p.locator('[data-acknowledge-return]');
   if(await button.count())await button.tap();
 }
 await dismiss();
 const sinceTouch=()=>p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(
   ()=>resolve(Math.round(performance.now()-window.down))))));
 await p.locator('[data-page=office]').first().tap();
 await p.locator('[data-open=settings]').waitFor();
 const office=await sinceTouch();
 await p.goto(target+'#gehege-1/automatik');
 await p.reload({waitUntil:'domcontentloaded'});
 const toggle=p.locator('[data-setting=breedingPaused]');
 await toggle.waitFor();
 await dismiss();
 const timings=[];
 for(let i=0;i<4;i++){
   const prev=await toggle.getAttribute('aria-pressed');
   await toggle.tap();
   await p.locator('[data-setting=breedingPaused][aria-pressed="'+(prev==='false')+'"]').waitFor();
   timings.push(await sinceTouch());
 }
 assert.deepEqual(errors,[]);
 await p.close();
 console.log(JSON.stringify({n,width,absent,start,office,timings}));
}
try{
 for(const [n,width] of [[5,320],[5,390],[5,1280],[20,390],[100,390]]){
   for(const gap of [0,0,0,86400000,86400000,86400000])await trial(n,width,gap);
 }
}finally{await browser.close();await deleteApp(getApp())}
