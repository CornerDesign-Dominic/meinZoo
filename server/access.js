import {firebaseConfig} from '../firebase-config.js';

// Firebase checks the token signature before invoking the handler. Limit
// access further to this project's game app, including its guest session.
export const callableOptions=Object.freeze({region:'europe-west3',enforceAppCheck:true});

export function requirePlayer(request,HttpsError){
  if(!request.auth?.uid||!request.app?.appId)
    throw new HttpsError('unauthenticated','Anmeldung und App-Bestätigung erforderlich.');
  if(request.app.appId!==firebaseConfig.appId)
    throw new HttpsError('permission-denied','App nicht zugelassen.');
  return request.auth.uid;
}
