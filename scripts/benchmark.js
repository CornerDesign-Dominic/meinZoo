// Run only against the local Firestore emulator. No production credentials.
import {initializeApp,deleteApp} from 'firebase-admin/app';
import {getFirestore} from 'firebase-admin/firestore';
import {randomUUID,createHash} from 'node:crypto';
import {gzipSync} from 'node:zlib';
import {writeFileSync} from 'node:fs';
import {createCommandHandler} from '../server/engine.js';
import {FirestoreStore} from '../server/firestore-store.js';
import {setup} from './compare.js';
import {ensureIdentities} from '../identity.js';
import {DAY} from '../game.js';
import assert from 'node:assert/strict';

assert.match(process.env.FIRESTORE_EMULATOR_HOST??'',/^(127\.0\.0\.1|localhost):\d+$/);
const app=initializeApp({projectId:'demo-meinzoo'}),db=getFirestore(app);
const bytes=x=>Buffer.byteLength(JSON.stringify(x));
const metrics=()=>({reads:0,writes:0,deletes:0,calls:0,out:0,input:0,receipts:0,archives:0,ms:[],cpu:0});
function tracked(m){
  return new FirestoreStore({
    doc:path=>db.doc(path),
    runTransaction:fn=>db.runTransaction(tx=>fn(new Proxy(tx,{
      get(target,k){
        if(!['get','getAll','create','set','update','delete'].includes(k))return target[k];
        return (...args)=>{
          if(k==='get'||k==='getAll')m.reads+=args.length;
          else if(k==='delete')m.deletes++;
          else{
            m.writes++;
            if(args[0].path.startsWith('transactions/'))m.receipts+=bytes(args[1]);
            if(args[0].path.startsWith('animals/')&&args[1].ownerZooId===null)m.archives+=bytes(args[1]);
          }
          return target[k](...args);
        };
      }
    })))
  });
}
async function seed(n){
  const z=ensureIdentities(setup(n,1)),uid=randomUUID();
  z.ownerUid=uid;
  const raw=JSON.stringify(z);
  await db.doc('imports/'+uid).create({sha256:createHash('sha256').update(raw).digest('hex')});
  await new FirestoreStore(db).open(uid,raw,0);
  return {uid,zooId:z.zooId,revision:0,penId:z.pens[0].globalId,animals:z.animals.length};
}
async function run(user,m,now,action='resume',args={}){
  const store=tracked(m),start=performance.now(),cpu=process.cpuUsage();
  let reply;
  if(action==='open'){
    const p=await store.open(user.uid,true);
    reply={zooId:p.zooId,revision:p.revision,created:false};
    m.input+=bytes({data:{local:true}});
  }else{
    const handle=createCommandHandler(store,()=>now);
    const data={requestId:randomUUID(),revision:user.revision,zooId:user.zooId,action,args};
    const {state,...result}=await handle({auth:{uid:user.uid},data});
    assert.ok(result.accepted);
    user.revision=result.revision;
    reply=Buffer.byteLength(state)<32768?{...result,state}:{...result,gzip:gzipSync(state,{level:3}).toString('base64')};
    m.input+=bytes({data});
  }
  m.calls++;
  m.out+=bytes({result:reply});
  m.ms.push(+(performance.now()-start).toFixed(2));
  const diff=process.cpuUsage(cpu);
  m.cpu+=(diff.user+diff.system)/1000;
}
const results={sizes:[],burst:[]};
async function size(n){
  let rand=173+n;
  Math.random=()=> (rand=rand*16807%2147483647)/2147483647;
  const day=metrics(),returns=[],u=await seed(n);
  const docs=await db.doc('zoos/'+u.zooId).collection('simulation').get();
  const checkpoint=docs.docs.reduce((v,d)=>v+d.data().bytes.length,0);
  // Two ten-minute visits per day. Actions every 12 s for the first two
  // minutes, then four quiet two-minute intervals, including the final one.
  for(let i=0;i<2;i++){
    const start=(i+1)*DAY/2-600000;
    await run(u,day,start,'open');
    await run(u,day,start);
    for(let k=1;k<=10;k++)await run(u,day,start+k*12000,'breeding-automation',
      {penId:u.penId,setting:'breedingPaused',enabled:k%2===1});
    for(let k=2;k<=5;k++)await run(u,day,start+k*120000);
  }
  for(let i=0;i<3;i++){
    const user=await seed(n),m=metrics();
    await run(user,m,DAY);
    returns.push(m);
  }
  const row={n,animals:u.animals,checkpoint,day,returns};
  results.sizes.push(row);
  console.error(n,day.reads,day.writes,day.out,returns.map(x=>x.ms));
}
async function burst(){
  const users=[];
  for(let i=0;i<50;i++)users.push(await seed(5));
  for(const parallel of [1,5,20,50]){
    const m=metrics(),start=performance.now();
    let errors=0;
    for(let r=1;r<=3;r++){
      await Promise.all(users.slice(0,parallel).map(u=>run(u,m,(u.revision+1)*12000,
        'breeding-automation',{penId:u.penId,setting:'breedingPaused',enabled:u.revision%2===0})
        .catch(e=>{errors++;console.error(e.message)})));
    }
    const duration=performance.now()-start;
    const sorted=m.ms.sort((a,b)=>a-b);
    const at=p=>sorted[Math.ceil(p*sorted.length)-1];
    const row={parallel,calls:m.calls,errors,p50:at(.5),p95:at(.95),rps:+(m.calls*1000/duration).toFixed(1)};
    results.burst.push(row);
    console.error(row);
  }
}
try{
  await run(await seed(1),metrics(),1000);
  for(const n of [1,5,20,50,100]){
    await size(n);
    if(process.argv[2])writeFileSync(process.argv[2],JSON.stringify(results));
  }
  await burst();
  console.log(JSON.stringify(results));
}finally{await deleteApp(app)}
