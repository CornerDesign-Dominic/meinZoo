// Count local token requests in a fresh JS context. No real reCAPTCHA,
// network or valid credentials. This measures SDK behavior, not billing.
import {initializeApp,deleteApp} from 'firebase/app';
import {initializeAppCheck,CustomProvider,setTokenAutoRefreshEnabled} from 'firebase/app-check';
import {setTimeout as wait} from 'node:timers/promises';
const apps=[],calls=[],checks=[];
for(const name of ['[DEFAULT]','meinZooGuest']){
  const app=initializeApp({projectId:'demo-meinzoo',appId:'demo',apiKey:'demo'},name);
  apps.push(app);
  checks.push(initializeAppCheck(app,{isTokenAutoRefreshEnabled:true,provider:new CustomProvider({
    getToken:async()=>{
      calls.push(name);
      return {token:'local-fixture',expireTimeMillis:Date.now()+3600000};
    }
  })}));
}
await wait(600);
console.log({freshContextRequests:calls});
for(const check of checks)setTokenAutoRefreshEnabled(check,false);
await Promise.all(apps.map(app=>deleteApp(app)));
// The SDK's long refresh timers otherwise keep this one-shot probe alive.
process.exit(calls.length===2?0:1);
