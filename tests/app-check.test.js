import test from 'node:test';
import assert from 'node:assert/strict';
import {openSession} from '../account-session.js';
import {onDemandAppCheck} from '../app-check.js';
import {configureTTL} from '../scripts/app-check-ttl.js';

test('only the active session prepares App Check, including guest to account login',async()=>{
  const calls=[];
  const sdk={
    ReCaptchaEnterpriseProvider:class {},
    initializeAppCheck(app,opts){assert.equal(opts.isTokenAutoRefreshEnabled,false);calls.push(app.name);return {}},
    signInAnonymously:async auth=>{assert.deepEqual(calls,['guest']);auth.currentUser={uid:'a'}},
    signInWithEmailAndPassword:async auth=>{assert.deepEqual(calls,['guest','primary']);auth.currentUser={uid:'b'}}
  };
  const make=name=>({app:{name},authStateReady:async()=>{}});
  const guest=make('guest'),primary=make('primary'),prepare=onDemandAppCheck(sdk,'key');
  const session=await openSession(primary,guest,sdk,prepare);
  assert.deepEqual(calls,['guest']);
  await session.login('test@example.invalid','fixture');
  assert.equal((await openSession(primary,guest,sdk,prepare)).uid,'b');
  assert.deepEqual(calls,['guest','primary']);
});

test('24 hour deployment updates only tokenTtl, validates the site and reads back the result',async()=>{
  let value='3600s',writes=0;
  const options={key:'fixture',credentials:()=>({getAccessToken:async()=>({access_token:'fixture'})}),
    request:async(url,init)=>{
      const parsed=new URL(url),name=parsed.pathname.slice(4);
      assert.equal(parsed.hostname,'firebaseappcheck.googleapis.com');
      if(init.method==='PATCH'){
        assert.equal(parsed.search,'?updateMask=tokenTtl');
        assert.deepEqual(JSON.parse(init.body),{name,tokenTtl:'86400s'});
        value='86400s';writes++;
      }
      return {ok:true,json:async()=>({name,tokenTtl:value,siteKey:'fixture'})};
    }};
  await assert.rejects(configureTTL({...options,key:'',apply:true}));
  await assert.rejects(configureTTL({...options,key:'wrong',apply:true}));
  assert.equal((await configureTTL(options)).changed,false);
  assert.equal(writes,0);
  assert.ok((await configureTTL({...options,apply:true})).changed);
  assert.equal((await configureTTL({...options,apply:true})).changed,false);
  assert.equal(writes,1);
});
