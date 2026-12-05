import { firebaseConfig } from './firebase-config.js';

// Load authentication only when the player opens their account.
let client;
export function getFirebaseAccount() {
  client ??= Promise.all([
    import('https://www.gstatic.com/firebasejs/12.5.0/firebase-app.js'),
    import('https://www.gstatic.com/firebasejs/12.5.0/firebase-auth.js'),
  ]).then(async ([firebase, sdk]) => {
    const app = firebase.getApps().length ? firebase.getApp() : firebase.initializeApp(firebaseConfig);
    const auth = sdk.getAuth(app);
    auth.languageCode = 'de';
    await auth.authStateReady();
    return { auth, sdk };
  }).catch(error => {
    client = undefined;
    throw error;
  });
  return client;
}
