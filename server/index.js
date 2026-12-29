import {callableOptions,requirePlayer} from './access.js';
import {gzipSync} from 'node:zlib';
import {initializeApp} from 'firebase-admin/app';
import {getFirestore} from 'firebase-admin/firestore';
import {onCall,HttpsError} from 'firebase-functions/v2/https';
import {FirestoreStore} from './firestore-store.js';
import {firebaseEndpoint} from './engine.js';
import {CommandError} from './actions.js';

import {getAuth} from 'firebase-admin/auth';
import {onDocumentCreated} from 'firebase-functions/v2/firestore';
import * as functions from 'firebase-functions/v1';
import {activeAccount,requestDeletion,finishDeletion,enqueue} from './deletion.js';

initializeApp();
const db=getFirestore(),auth=getAuth();
const store=new FirestoreStore(db,uid=>activeAccount(auth,uid));
// Compress only after commit, outside the Firestore retry loop.
export const zooAction=firebaseEndpoint({onCall,HttpsError},{
  async transact(...args){
    const {state,...reply}=await store.transact(...args);
    if(Buffer.byteLength(state)<32768)return {...reply,state};
    return {...reply,gzip:gzipSync(state,{level:3}).toString('base64')};
  }
});
export const openZoo=onCall(callableOptions,async request=>{
  const uid=requirePlayer(request,HttpsError);
  const input=request.data;
  if(!input||Object.keys(input).length!==1||
    !(input.local===null||input.local===true||typeof input.local==='string'))
    throw new HttpsError('invalid-argument','Ungültige Anfrage.');
  try {
    const result=await store.open(uid,input.local);
    return result?{zooId:result.zooId,revision:result.revision,created:!!result.created}:{needsImport:true};
  }catch(error){
    if(error instanceof CommandError)throw new HttpsError(error.code,error.message);
    throw new HttpsError('internal','Zoo konnte nicht geöffnet werden.');
  }
});

export const deletePlayer=onCall(callableOptions,async request=>{
  requirePlayer(request,HttpsError);
  try{return await requestDeletion(db,auth,request)}
  catch(error){
    if(error instanceof CommandError)throw new HttpsError(error.code,error.message);
    throw new HttpsError('internal','Löschauftrag konnte nicht bestätigt werden.');
  }
});

export const erasePlayer=onDocumentCreated({
  document:'deletions/{job}',region:'europe-west3',retry:true,timeoutSeconds:540
},event=>finishDeletion(db,auth,event.params.job));

// Also cover direct Auth deletion, e.g. from an older local client.
export const onAccountRemoved=functions.region('europe-west3').runWith({failurePolicy:true})
  .auth.user().onDelete(async user=>{
    try{await auth.getUser(user.uid);return}
    catch(error){if(error.code!=='auth/user-not-found')throw error;}
    await enqueue(db,user.uid,user.metadata.creationTime,true);
  });
