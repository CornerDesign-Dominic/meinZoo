// Exercise the real SDK's cache with a local test provider. No credentials
// or network. A provider call is not a measurement of billable assessments.
import assert from 'node:assert/strict';
import {initializeApp,deleteApp} from 'firebase/app';
import {initializeAppCheck,CustomProvider,getToken} from 'firebase/app-check';
import {setTimeout as wait} from 'node:timers/promises';
import {onDemandAppCheck} from '../app-check.js';
import {openSession} from '../account-session.js';

const calls=[],created=[];
const prepare=onDemandAppCheck({
  ReCaptchaEnterpriseProvider:class {},
  initializeAppCheck(app,options){
    created.push(app.name);
    assert.equal(options.isTokenAutoRefreshEnabled,false);
    return initializeAppCheck(app,{...options,provider:new CustomProvider({
      getToken:async()=>{
        calls.push(app.name);
        return {token:'local-fixture',expireTimeMillis:Date.now()+86400000};
      }
    })});
  }
},'fixture');
const client=name=>({app:initializeApp({projectId:'demo-meinzoo',appId:'demo',apiKey:'demo'},name),
  authStateReady:async()=>{},currentUser:{uid:name}});
const primary=client('[DEFAULT]'),guest=client('meinZooGuest');
try{
  const session=await openSession(primary,guest,{},prepare);
  await wait(600);
  assert.deepEqual(created,['[DEFAULT]']);
  assert.deepEqual(calls,[]);
  for(let i=0;i<32;i++)await getToken(prepare(session.auth));
  assert.deepEqual(calls,['[DEFAULT]']);
  console.log('32 SDK token reads, 1 active provider request, 0 guest requests');
}finally{await Promise.all([primary,guest].map(a=>deleteApp(a.app)))}
