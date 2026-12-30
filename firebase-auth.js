import {onDemandAppCheck} from './app-check.js';
import {overviewCache,connectionScreen} from './cloud-status.js';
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
      const auth = sdk.getAuth(app);
      auth.languageCode = 'de';
      return auth;
    }
    return openSession(authFor('[DEFAULT]'),authFor('meinZooGuest'),sdk,
      check?onDemandAppCheck(check,appCheckSiteKey):undefined);
  });
  return client;
}

export async function startAccount(app) {
  // Do not immediately create another anonymous Firebase account on deletion.
  let deletion;
  try{deletion=sessionStorage.getItem('meinzoo-deletion')}catch{ /* Ohne Sitzungsspeicher ist kein Löschhinweis verfügbar. */ }
  if(deletion){
    app.innerHTML='<section class="office-home"><h1 class="page-title">Spielerkonto</h1>'+
      '<p role="status"></p><button class="primary wide" data-after-deletion>Weiter zum Spiel</button></section>';
    app.querySelector('p').textContent=deletion==='queued'?
      'Der Löschauftrag ist bestätigt. Dein Zoo ist gesperrt und die Daten werden gelöscht.':
      'Dein Konto und der zugehörige Spielstand auf diesem Gerät wurden gelöscht.';
    await new Promise(resolve=>app.querySelector('button').onclick=()=>resolve());
    sessionStorage.removeItem('meinzoo-deletion');
  }
  app.innerHTML = '<section class="office-home" role="status"><h1 class="page-title">meinZoo</h1><p>Dein Zoo wird geladen …</p></section>';
  let timer,overview;
  if(cloudEnabled&&'serviceWorker' in navigator){
    // Cache only versioned public SDK modules for restoring the local auth
    // session on an offline launch. Never cache tokens or API responses.
    navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'})
      .then(()=>navigator.serviceWorker.ready).then(r=>r.active.postMessage('CACHE_AUTH_SDK')).catch(()=>{});
  }
  try {
    const start = async () => {
      const session = await getFirebaseAccount();
      const store = accountStore(localStorage,session);
      const initialSave = store.migrate();
      if(!cloudEnabled)return {session,store,initialSave};
      overview=overviewCache(session,localStorage);
      if(!navigator.onLine)throw new Error('Offline');
      const cloud=await connectCloud(session,initialSave);
      if(!overview.confirm(cloud.zoo))throw Object.assign(new Error('Stale'),{code:'functions/aborted'});
      cloud.overview=overview;
      return {session,store,cloud,initialSave:cloud.zoo};
    };
    const pending = navigator.locks ? navigator.locks.request('meinzoo-account',start) : start();
    const timeout = new Promise((_,reject)=>{timer=setTimeout(()=>reject(new Error('Timeout')),cloudEnabled?90000:15000);});
    const result = await Promise.race([pending,timeout]);
    let changing = false;
    result.session.watch(()=>{
      if (changing||result.session.deleting) return;
      changing = true;
      overview?.clear();
      document.body.inert = true;
      location.reload();
    });
    return result;
  } catch (error) {
    if(cloudEnabled&&(!navigator.onLine||['functions/unavailable','functions/deadline-exceeded',
      'functions/aborted','auth/network-request-failed'].includes(error.code)||error.message==='Timeout'||error instanceof TypeError)){
      app.replaceChildren();
      const screen=connectionScreen(()=>overview?.read(),()=>{location.reload();return true;},false);
      screen.show(error.code);
      // A fresh start rechecks authentication and reloads the server pointer.
      return new Promise(()=>{});
    }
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
