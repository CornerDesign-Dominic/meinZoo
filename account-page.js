import {removePlayer} from './account-session.js';
import { cloudEnabled } from './firebase-config.js';
import { getFirebaseAccount } from './firebase-auth.js';
import { escapeText } from './zoo-view.js';

const forms = {
  login: { title: 'Anmelden', alternate: 'register', alternateLabel: 'Gastzoo verknüpfen' },
  register: { title: 'Gastzoo verknüpfen', alternate: 'login', alternateLabel: 'Zur Anmeldung' },
  reset: { title: 'Link zum Zurücksetzen senden', alternate: 'login', alternateLabel: 'Zur Anmeldung' },
};

function errorMessage(error) {
  switch (error.code) {
    case 'auth/requires-recent-login':
    case 'functions/unauthenticated': return 'Bitte melde dich erneut an und bestätige die Löschung noch einmal.';
    case 'functions/deadline-exceeded':
    case 'functions/unavailable': return 'Keine Bestätigung erhalten. Prüfe den Kontostatus nach dem Neuladen.';
    case 'auth/invalid-email': return 'Prüfe deine E-Mail-Adresse.';
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found': return 'Prüfe deine E-Mail-Adresse und dein Passwort.';
    case 'auth/credential-already-in-use':
    case 'auth/email-already-in-use': return 'Für diese E-Mail-Adresse gibt es bereits ein Konto.';
    case 'auth/weak-password': return 'Wähle ein Passwort mit mindestens sechs Zeichen.';
    case 'auth/too-many-requests': return 'Zu viele Versuche. Bitte warte kurz und versuche es erneut.';
    case 'auth/network-request-failed': return 'Für diese Aktion brauchst du eine Internetverbindung.';
    case 'auth/operation-not-allowed': return 'Die Anmeldung ist zurzeit nicht verfügbar. Spiele als Gast weiter.';
    default: return 'Das hat gerade nicht geklappt. Bitte versuche es erneut.';
  }
}

function signedOutForm(mode, email) {
  const { title, alternate, alternateLabel } = forms[mode];
  const registering = mode === 'register';
  const password = mode === 'reset' ? '' : '<label>Passwort<input type="password" name="password" autocomplete="' +
    (registering ? 'new-password" minlength="6"' : 'current-password"') + ' required></label>';
  return '<form class="account-form" data-account-form><label>E-Mail<input type="email" name="email" autocomplete="username" ' +
    'autocapitalize="off" spellcheck="false" value="' + escapeText(email) + '" required></label>' + password +
    '<button type="submit" class="primary wide">' + title + '</button></form><div class="account-actions">' +
    '<button type="button" class="secondary" data-account-mode="' + alternate + '">' + alternateLabel + '</button>' +
    (mode === 'login' ? '<button type="button" class="quiet" data-account-mode="reset">Passwort vergessen</button>' : '') + '</div>';
}

function signedInControls(user) {
  const status = user.emailVerified ? 'E-Mail bestätigt' : 'Bitte bestätige deine E-Mail-Adresse über den Link in der Bestätigungsmail.';
  return '<strong class="account-email">' + escapeText(user.email ?? '') + '</strong><p>' + status + '</p>' +
    '<div class="account-actions">' + (user.emailVerified ? '' :
      '<button type="button" class="secondary" data-account-action="resend">Bestätigung erneut senden</button>' +
      '<button type="button" class="secondary" data-account-action="verify">Status prüfen</button>') +
    '<button type="button" class="quiet" data-account-action="logout">Abmelden</button></div>';
}

function deletionForm(user){
  const title=user.isAnonymous?'Gastkonto löschen':'Spielerkonto löschen';
  const scope=cloudEnabled?
    'Dein Konto, dein Zoo, alle Tiere und beide Währungen werden dauerhaft gelöscht. Nur die Tierart, Generation und Verwandtschaftsbezüge ohne Kontozuordnung bleiben für die Zucht erhalten.':
    'Dein Konto und der zugehörige Zoo auf diesem Gerät werden dauerhaft gelöscht. Lokale Kopien auf anderen Geräten musst du dort entfernen.';
  return '<form class="account-form account-delete" data-delete-form><h3>'+title+'</h3>'+
    (user.isAnonymous?'':'<strong class="account-email">'+escapeText(user.email)+'</strong>')+
    '<p>'+scope+' Das kann nicht rückgängig gemacht werden.</p>'+
    (user.isAnonymous?'':'<label>Aktuelles Passwort<input name="password" type="password" autocomplete="current-password" required></label>')+
    '<label>Zur Bestätigung LÖSCHEN eingeben<input name="confirm" autocomplete="off" spellcheck="false" required></label>'+
    '<button type="button" class="secondary" data-account-action="cancel-delete">Abbrechen</button>'+
    '<button class="primary wide" type="submit" disabled>Endgültig löschen</button></form>';
}

export function mountAccountPage(container, localTest=null) {
  container.innerHTML = '<section class="office-home account-page"><h1 class="page-title" tabindex="-1">Spielerkonto</h1>' +
    '<div class="wood-panel"><div class="wood-panel-heading"><h2>MeinZoo-Konto</h2></div><div class="wood-panel-body">' +
    (cloudEnabled?'<p>Dein Zoo wird in der Cloud gespeichert.</p>':'<p>Dein Zoo ist aktuell nur auf diesem Gerät gespeichert. Es gibt noch keine Cloud-Sicherung.</p>')+'<div class="account-content"></div>' +
    '<p class="account-status" role="status"></p></div></div></section>';
  const page = container.querySelector('.account-page');
  const content = page.querySelector('.account-content');
  const status = page.querySelector('.account-status');
  let account;
  let mode = 'register';
  let email = '';
  let busy = false;

  function render() {
    const user = account.auth.currentUser;
    content.innerHTML = user.isAnonymous ?
      '<strong>Du spielst als Gast</strong><p>' + (mode === 'register' ?
        'Verknüpfe diesen Zoo mit deiner E-Mail-Adresse. Dein Fortschritt bleibt erhalten.' :
        'Bei der Anmeldung wechselst du zum Zoo dieses Kontos. Dein Gastzoo bleibt auf diesem Gerät getrennt gespeichert.') +
      '</p>' + signedOutForm(mode, email) : signedInControls(user);
    if(localTest?.available())content.insertAdjacentHTML('beforeend',
      '<details><summary>Testguthaben einlösen</summary><form class="account-form" data-test-grant><label>Testcode<input name="code" autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="32" required></label><button class="secondary" type="submit">Einlösen</button></form></details>');
    content.insertAdjacentHTML('beforeend','<button type="button" class="quiet delete-link" data-account-action="delete">'+
      (user.isAnonymous?'Gastkonto löschen':'Spielerkonto löschen')+'</button>');
  }

  async function connect() {
    content.innerHTML = '';
    status.textContent = 'Konto wird geladen …';
    try {
      account = await getFirebaseAccount();
      render();
      status.textContent = '';
    } catch {
      status.textContent = navigator.onLine ?
        'Das Konto konnte gerade nicht geladen werden.' : 'Für die Kontoverwaltung brauchst du eine Internetverbindung.';
      content.innerHTML = '<button type="button" class="secondary" data-account-action="connect">Erneut versuchen</button>';
    }
  }

  async function run(action) {
    if (busy) return;
    busy = true;
    const buttons = [...content.querySelectorAll('button')];
    for (const button of buttons) button.disabled = true;
    status.textContent = 'Einen Moment …';
    try {
      const message = await action();
      if (!account.current()) return;
      render();
      status.textContent = message;
      content.querySelector('button')?.focus({ preventScroll: true });
    } catch (error) {
      status.textContent = errorMessage(error);
    } finally {
      busy = false;
      for (const button of buttons) button.disabled = button.matches('[data-delete-form] [type=submit]');
    }
  }

  page.addEventListener('input',event=>{
    const form=event.target.closest('[data-delete-form]');
    if(form&&!busy)form.querySelector('[type=submit]').disabled=
      form.elements.confirm.value.trim().toUpperCase()!=='LÖSCHEN'||!form.checkValidity();
  });

  page.addEventListener('submit', event => {
    const form = event.target;
    if(form.matches('[data-test-grant]')){
      event.preventDefault();
      if(!localTest||busy||!form.checkValidity())return;
      const code=form.elements.code.value;
      form.reset();
      run(()=>localTest.redeem(code));
      return;
    }
    if(form.matches('[data-delete-form]')){
      event.preventDefault();
      if(busy||form.elements.confirm.value.trim().toUpperCase()!=='LÖSCHEN'||!form.checkValidity())return;
      if(!navigator.onLine){status.textContent='Zum Löschen brauchst du eine Internetverbindung.';return;}
      const password=form.elements.password?.value;
      form.reset();
      form.querySelector('[type=submit]').disabled=true;
      run(async()=>{
        const sdk=cloudEnabled?await import('https://www.gstatic.com/firebasejs/12.5.0/firebase-functions.js'):null;
        const queue=sdk?sdk.httpsCallable(sdk.getFunctions(account.auth.app,'europe-west3'),'deletePlayer'):null;
        try{
          await removePlayer(account,password,localStorage,queue?()=>queue({confirm:'DELETE',expectedUid:account.uid}):null);
        }catch(error){
          if(!account.deleting)throw error;
          status.textContent='Löschung bestätigt. Prüfe den Gerätespeicher und lade das Spiel neu.';
          return status.textContent;
        }
        try{sessionStorage.setItem('meinzoo-deletion',cloudEnabled?'queued':'done')}catch{ /* Die Löschung ist bestätigt, auch wenn der Hinweis nicht gespeichert werden kann. */ }
        document.body.inert=true;
        history.replaceState(null,'',location.pathname+location.search);
        location.reload();
      });
      return;
    }
    if (!form.matches('[data-account-form]')) return;
    event.preventDefault();
    const values = new FormData(form);
    const { auth, sdk } = account;
    email = values.get('email').trim();
    run(async () => {
      if (mode === 'reset') {
        try {
          await sdk.sendPasswordResetEmail(auth, email);
        } catch (error) {
          if (error.code !== 'auth/user-not-found') throw error;
        }
        mode = 'login';
        return 'Wenn es zu dieser Adresse ein Konto gibt, erhältst du einen Link zum Zurücksetzen.';
      }
      const password = values.get('password');
      if (mode === 'login') {
        await account.login(email, password);
        return 'Du bist angemeldet.';
      }
      const user = await account.link(email, password);
      try {
        await sdk.sendEmailVerification(user);
        return 'Wir haben dir eine Bestätigungsmail geschickt.';
      } catch {
        return 'Dein Konto ist erstellt. Du kannst die Bestätigungsmail erneut anfordern.';
      }
    });
  });

  page.addEventListener('click', event => {
    const button = event.target.closest('button');
    if (!button || busy) return;
    if (button.dataset.accountMode) {
      email = content.querySelector('[name="email"]').value;
      mode = button.dataset.accountMode;
      status.textContent = '';
      render();
      content.querySelector('[name="email"]').focus();
      return;
    }
    const action = button.dataset.accountAction;
    if (!action) return;
    if(action==='delete'||action==='cancel-delete'){
      status.textContent='';
      if(action==='delete'){
        content.innerHTML=deletionForm(account.auth.currentUser);
        content.querySelector('input').focus();
      }else{
        render();
        content.querySelector('[data-account-action=delete]').focus();
      }
      return;
    }
    if (action === 'connect') {
      connect();
      return;
    }
    const { auth, sdk } = account;
    if (action === 'logout') {
      run(async () => {
        await account.logout();
        mode = 'login';
        email = '';
        return 'Du bist abgemeldet.';
      });
    } else if (action === 'resend') {
      run(async () => {
        await sdk.sendEmailVerification(auth.currentUser);
        return 'Wir haben dir eine Bestätigungsmail geschickt.';
      });
    } else if (action === 'verify') {
      run(async () => {
        await sdk.reload(auth.currentUser);
        return auth.currentUser.emailVerified ? 'Deine E-Mail-Adresse ist bestätigt.' : 'Die Bestätigung steht noch aus.';
      });
    }
  });
  connect();
}
