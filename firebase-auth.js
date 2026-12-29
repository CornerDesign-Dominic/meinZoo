import { connectCloud } from './cloud-client.js';
import { firebaseConfig, cloudEnabled, appCheckSiteKey } from './firebase-config.js';
import { openSession, accountStore } from './account-session.js';

let client;
export function getFirebaseAccount() {
  client ??= Promise.all([
    import('https://www.gstatic.com/firebasejs/12.5.0/firebase-app.js'),
    import('https://www.gstatic.com/firebasejs/12.5.0/firebase-auth.js'),
  ]).then(async ([firebase, sdk]) => {
    if(cloudEnabled&&!appCheckSiteKey.trim())
      throw Object.assign(new Error('App Check configuration missing'),{code:'app-check/config'});
    const check=cloudEnabled?await import('https://www.gstatic.com/firebasejs/12.5.0/firebase-app-check.js'):null;
    function authFor(name) {
      const app = firebase.getApps().find(a=>a.name===name) ??
        firebase.initializeApp(firebaseConfig,name);
      if(check)check.initializeAppCheck(app,{
        provider:new check.ReCaptchaEnterpriseProvider(appCheckSiteKey),
        isTokenAutoRefreshEnabled:true
      });
      const auth = sdk.getAuth(app);
      auth.languageCode = 'de';
      return auth;
    }
    return openSession(authFor('[DEFAULT]'),authFor('meinZooGuest'),sdk);
  });
  return client;
}

export async function startAccount(app) {
  app.innerHTML = '<section class="office-home" role="status"><h1 class="page-title">meinZoo</h1><p>Dein Zoo wird geladen …</p></section>';
  let timer;
  try {
    const start = async () => {
      const session = await getFirebaseAccount();
      const store = accountStore(localStorage,session);
      const initialSave = store.migrate();
      if(!cloudEnabled)return {session,store,initialSave};
      const cloud=await connectCloud(session,initialSave);
      return {session,store,cloud,initialSave:cloud.zoo};
    };
    const pending = navigator.locks ? navigator.locks.request('meinzoo-account',start) : start();
    const timeout = new Promise((_,reject)=>{timer=setTimeout(()=>reject(new Error('Timeout')),cloudEnabled?90000:15000);});
    const result = await Promise.race([pending,timeout]);
    let changing = false;
    result.session.watch(()=>{
      if (changing) return;
      changing = true;
      document.body.inert = true;
      location.reload();
    });
    return result;
  } catch (error) {
    app.innerHTML = '<section class="office-home"><h1 class="page-title">Spielerkonto</h1>' +
      '<p role="alert"></p><button class="primary wide">Erneut versuchen</button></section>';
    app.querySelector('p').textContent = error.code === 'app-check/config' ?
      'Die Cloud ist für diese Spielversion noch nicht eingerichtet.' :
      error.code === 'functions/unauthenticated' || error.code?.startsWith('appCheck/') ?
      'Die Sicherheitsprüfung ist fehlgeschlagen. Bitte lade das Spiel neu.' :
      error.code === 'functions/permission-denied' ?
      'Dieser lokale Zoo ist noch nicht zur Übernahme freigegeben. Dein Spielstand bleibt auf diesem Gerät.' :
      error.code === 'auth/operation-not-allowed' ?
      'Die Gastanmeldung ist derzeit deaktiviert.' :
      'Dein Zoo konnte nicht geöffnet werden. Prüfe Internetverbindung und Gerätespeicher.';
    app.querySelector('button').onclick = () => location.reload();
    throw error;
  } finally { clearTimeout(timer); }
}
