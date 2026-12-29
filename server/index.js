import {gzipSync} from 'node:zlib';
import {initializeApp} from 'firebase-admin/app';
import {getFirestore} from 'firebase-admin/firestore';
import {onCall,HttpsError} from 'firebase-functions/v2/https';
import {FirestoreStore} from './firestore-store.js';
import {firebaseEndpoint} from './engine.js';
import {CommandError} from './actions.js';

initializeApp();
const store=new FirestoreStore(getFirestore());
// Compress only after commit, outside the Firestore retry loop.
export const zooAction=firebaseEndpoint({onCall,HttpsError},{
  async transact(...args){
    const {state,...reply}=await store.transact(...args);
    if(Buffer.byteLength(state)<32768)return {...reply,state};
    return {...reply,gzip:gzipSync(state,{level:3}).toString('base64')};
  }
});
export const openZoo=onCall({region:'europe-west3'},async request=>{
  if(!request.auth?.uid)throw new HttpsError('unauthenticated','Anmeldung erforderlich.');
  try {
    const result=await store.open(request.auth.uid,request.data?.local);
    return result?{zooId:result.zooId,revision:result.revision,created:!!result.created}:{needsImport:true};
  }catch(error){
    if(error instanceof CommandError)throw new HttpsError(error.code,error.message);
    throw new HttpsError('internal','Zoo konnte nicht geöffnet werden.');
  }
});
