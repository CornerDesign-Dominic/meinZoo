// Operator tool. Uses the Firebase management API, never a browser token.
import {applicationDefault} from 'firebase-admin/app';
import {pathToFileURL} from 'node:url';
import {firebaseConfig,appCheckSiteKey} from '../firebase-config.js';

const ttl='86400s';
export async function configureTTL({key=appCheckSiteKey,apply=false,
  credentials=applicationDefault,request=fetch}={}){
  if(!key.trim())throw Error('Web-App noch nicht eingerichtet. Der öffentliche reCAPTCHA Enterprise Websiteschlüssel fehlt.');
  const name='projects/'+firebaseConfig.messagingSenderId+'/apps/'+firebaseConfig.appId+'/recaptchaEnterpriseConfig';
  const url='https://firebaseappcheck.googleapis.com/v1/'+name;
  const token=await credentials().getAccessToken();
  const headers={Authorization:'Bearer '+token.access_token,'Content-Type':'application/json'};
  async function call(patch=false){
    const res=await request(url+(patch?'?updateMask=tokenTtl':''),{
      method:patch?'PATCH':'GET',headers,redirect:'error',
      ...(patch?{body:JSON.stringify({name,tokenTtl:ttl})}:{})
    });
    if(!res.ok)throw Error('App Check HTTP '+res.status);
    const config=await res.json();
    if(config.name!==name||config.siteKey!==key)throw Error('Firebase-Registrierung stimmt nicht mit der Web-App überein.');
    return config.tokenTtl??'3600s';
  }
  const before=await call();
  if(!apply||before===ttl)return {before,target:ttl,changed:false};
  await call(true);
  if(await call()!==ttl)throw Error('24 Stunden konnten nicht bestätigt werden.');
  return {before,target:ttl,changed:true};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  try{console.log(await configureTTL({apply:process.argv[2]==='--apply'}))}
  catch(error){console.error(error.message);process.exitCode=1}
}
