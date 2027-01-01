import { initializeApp } from 'https://www.gstatic.com/firebasejs/11.0.0/firebase-app.js';
import { getAuth, signInWithRedirect, getRedirectResult, GoogleAuthProvider, onAuthStateChanged, signOut }
  from 'https://www.gstatic.com/firebasejs/11.0.0/firebase-auth.js';
import { getFirestore } from 'https://www.gstatic.com/firebasejs/11.0.0/firebase-firestore.js';

import { createRegistry } from './core/registry.js';
import { createStore } from './core/store.js';
import { createEditor } from './core/editor.js';
import { createSettings } from './core/settings.js';
import spotify from './plugins/spotify.js';
import plejd from './plugins/plejd.js';
import facetime from './plugins/facetime.js';

const ALLOWED = ['jonatan.wulcan@gmail.com', 'karin.wulcan@gmail.com'];

const app = initializeApp({
  apiKey: 'AIzaSyAdcZU_5I3ix69F8RCBM0luvAlrNm79-hk',
  authDomain: 'pipal-app.web.app',
  projectId: 'pipal-app',
  appId: '1:385517912582:web:4efba816df58149de2f987',
});

const auth = getAuth(app);
const provider = new GoogleAuthProvider();
provider.setCustomParameters({ prompt: 'select_account' });

const registry = createRegistry([spotify, plejd, facetime]);
const store = createStore(getFirestore(app));
const secrets = {};
const ctx = { getIdToken: () => auth.currentUser.getIdToken(), secrets };
const editor = createEditor({ registry, store, ctx });
const settings = createSettings({ registry, store, secrets });

let unsubscribers = [];

function show(id) {
  document.querySelectorAll('[id^="view-"]').forEach(el => { el.hidden = true; });
  document.getElementById(id).hidden = false;
}

if (!window.navigator.standalone) {
  show('view-install');
} else {
  show('view-loading');
  getRedirectResult(auth).catch(e => console.error('Redirect result error', e));

  onAuthStateChanged(auth, (user) => {
    unsubscribers.forEach(u => u());
    unsubscribers = [];
    if (!user) { show('view-signin'); return; }
    if (!ALLOWED.includes(user.email)) {
      document.getElementById('unauthorized-signed-in-as').textContent = `Signed in as ${user.email}`;
      show('view-unauthorized');
      return;
    }
    show('view-home');
    unsubscribers.push(store.subscribe(b => editor.update(b), e => console.error('Config listener error', e)));
    for (const p of registry.plugins.filter(p => p.settings)) {
      unsubscribers.push(store.subscribeSecret(p.id, data => { secrets[p.id] = data; }, e => console.error('Secrets listener error', e)));
    }
  });

  document.getElementById('btn-signin').addEventListener('click', () => signInWithRedirect(auth, provider));
  document.getElementById('btn-signout').addEventListener('click', () => signOut(auth));
  document.getElementById('btn-settings').hidden = !settings.hasSettings;
  document.getElementById('btn-settings').addEventListener('click', () => { settings.open(); show('view-settings'); });
  document.getElementById('btn-settings-back').addEventListener('click', () => show('view-home'));
  document.getElementById('btn-home-signout').addEventListener('click', () => signOut(auth));
}

if ('serviceWorker' in navigator) {
  const reg = await navigator.serviceWorker.register('/sw.js');
  navigator.serviceWorker.addEventListener('controllerchange', () => window.location.reload());
  navigator.serviceWorker.addEventListener('message', event => {
    if (event.data?.type === 'VERSION') {
      document.getElementById('sw-version').textContent = event.data.version;
      document.getElementById('signin-version').textContent = event.data.version;
    }
  });
  const askVersion = () => navigator.serviceWorker.controller?.postMessage({ type: 'GET_VERSION' });
  askVersion();
  navigator.serviceWorker.ready.then(askVersion);
  reg.update();
  setInterval(() => reg.update(), 10000);
}
