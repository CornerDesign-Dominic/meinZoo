import assert from 'node:assert/strict';
import {setup} from './compare.js';
import {DAY} from '../game.js';
import {ensureIdentities} from '../identity.js';
import {createCommandHandler} from '../server/engine.js';
import {LocalStore} from '../server/local-store.js';

for (const size of [1,4,50,100]) {
  const store=new LocalStore();
  const z=ensureIdentities(setup(size,1));
  z.ownerUid='profile';
  z.revision=0;
  store.seed(z);
  const handle=createCommandHandler(store,()=>DAY*3);
  const req={auth:{uid:z.ownerUid},data:{requestId:'profile',zooId:z.zooId,revision:0,action:'resume',args:{}}};
  const start=performance.now(),reply=await handle(req),end=performance.now();
  const repeat=await handle(req),finish=performance.now();
  assert.deepEqual(repeat,reply);
  assert.equal(reply.simulationTime,DAY);
  assert.equal(reply.pausedMs,2*DAY);
  assert.equal(store.load(z.ownerUid).revision,1);
  const times=[];
  let revision=1;
  const live=createCommandHandler(store,()=>DAY*3+1000*revision);
  for(let i=0;i<20;i++){
    const t=performance.now();
    const res=await live({auth:req.auth,data:{...req.data,revision,requestId:'live'+i,
      action:'breeding-automation',args:{penId:z.pens[0].globalId,setting:'breedingPaused',enabled:i%2===0}}});
    assert.ok(res.accepted);
    revision=res.revision;
    times.push(performance.now()-t);
  }
  console.log({liveP95ms:+times.sort((a,b)=>a-b)[18].toFixed(2),pens:size,animals:z.animals.length,elapsedMs:Math.round(end-start),
    repeatMs:+(finish-end).toFixed(2),bytes:Buffer.byteLength(JSON.stringify(reply))});
  store.close();
}
