import {globalId} from './identity.js';

export async function connectCloud(session,local){
  const sdk=await import('https://www.gstatic.com/firebasejs/12.5.0/firebase-functions.js');
  const functions=sdk.getFunctions(session.auth.app,'europe-west3');
  const call=name=>sdk.httpsCallable(functions,name,{timeout:60000});
  const open=call('openZoo'),send=call('zooAction');
  const check=()=>{if(!session.current())throw new Error('Session changed')};
  check();
  let {data:pointer}=await open({local:local?true:null});
  if(pointer.needsImport){
    check();
    pointer=(await open({local:JSON.stringify(local)})).data;
  }
  async function command(z,action,args={}){
    check();
    if(!navigator.onLine)throw new Error('Offline');
    // Bei einem Timeout kann der Server schon gebucht haben. Beim zweiten
    // Senden muss dieselbe Anfrage-ID erhalten bleiben, auch bei Käufen.
    const data={requestId:globalId('req'),zooId:z.zooId,revision:z.revision,action,args};
    let result;
    try{result=await send(data)}
    catch(error){
      if(!navigator.onLine||!['functions/unavailable','functions/deadline-exceeded','functions/internal'].includes(error.code))throw error;
      check();
      result=await send(data);
    }
    check();
    const {state,accepted,report,revision}=result.data;
    const zoo=await decodeZoo(state,result.data.gzip);
    check();
    if(result.data.requestId!==data.requestId||!Number.isSafeInteger(revision)||
       !Number.isSafeInteger(zoo.revision)||typeof accepted!=='boolean'||zoo.ownerUid!==session.uid||zoo.zooId!==z.zooId||zoo.revision<revision||revision<=z.revision)
      throw new Error('Invalid cloud response');
    return {zoo,accepted,report};
  }
  async function reconcile(){
    check();
    // Read the latest pointer first. Never reissue a purchase on reconnect.
    const {data:latest}=await open({local:true});
    check();
    if(latest.zooId!==pointer.zooId)throw new Error('Zoo changed');
    return command(latest,'resume');
  }
  return {...await command(pointer,'resume'),command,reconcile,created:pointer.created};
}

export async function decodeZoo(state,gzip){
  if(state)return JSON.parse(state);
  const bytes=Uint8Array.from(atob(gzip),c=>c.charCodeAt(0));
  const stream=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
  return new Response(stream).json();
}

export function buttonCommand(z,data,selection,holding){
  const id=Number(data.id);
  const animalId=z.animals.find(a=>a.id===id)?.globalId;
  const pen=z.pens.find(p=>p.id===id),penId=pen?.globalId;
  const standId=z.stands.find(b=>b.id===id)?.globalId;
  const {action,design,setting,kind,sex}=data;
  switch(action){
    case 'buy':return [action,{kind,sex}];
    case 'stand':return [action,{kind}];
    case 'stand-setting':return [action,{standId,setting,product:data.product??'',value:Number(data.value)}];
    case 'stand-upgrade':return [action,{standId}];
    case 'stand-design':return [action,{standId,design}];
    case 'entrance-design':return [action,{design}];
    case 'place':case 'assign':
      return ['assign',{animalId,penId:z.pens.find(p=>p.id===(action==='place'?Number(data.penId):selection))?.globalId}];
    case 'nursery-expand':return [action,{expected:id}];
    case 'raise':return [action,{animalId,slot:data.nurserySlot===undefined?null:Number(data.nurserySlot)}];
    case 'move':case 'retry-release':case 'cancel-release':case 'release':case 'return':case 'analyze':
      return [action,{animalId}];
    case 'release-holding':return [action,{animalIds:holding().animals.map(a=>a.globalId)}];
    case 'breeding-automation':return [action,{penId,setting,enabled:!pen?.[setting]}];
    case 'demolish':case 'enclosure-upgrade':return [action,{penId}];
    case 'unlock-research':return [action,{}];
    default:return null;
  }
}
