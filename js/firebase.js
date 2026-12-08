// Anonymous sign-in + shared leaderboard in Cloud Firestore.
// Without a real config the same API works on localStorage, so the game is playable offline.
import { firebaseConfig } from './firebase-config.js';

const SDK = 'https://www.gstatic.com/firebasejs/13.4.0/';
export const online = !!firebaseConfig.apiKey && !firebaseConfig.apiKey.startsWith('YOUR_');
const LOCAL_KEY = 'castle-scores';
let fb = null;

async function load() {
  if (fb) return fb;
  const [app, auth, store] = await Promise.all([
    import(SDK + 'firebase-app.js'), import(SDK + 'firebase-auth.js'), import(SDK + 'firebase-firestore.js'),
  ]);
  const a = app.initializeApp(firebaseConfig);
  fb = { auth: auth.getAuth(a), db: store.getFirestore(a), authMod: auth, store };
  return fb;
}

// Same limits as firestore.rules: 2–16 chars, no markup or control characters.
export function cleanNickname(raw) {
  const s = String(raw ?? '').replace(/[\u0000-\u001f\u007f<>]/g, '').replace(/\s+/g, ' ').trim();
  return s.length >= 2 && s.length <= 16 ? s : null;
}

export async function signIn() {
  if (!online) return 'local';
  const { auth, authMod } = await load();
  if (auth.currentUser) return auth.currentUser.uid;
  const cred = await authMod.signInAnonymously(auth);
  return cred.user.uid;
}

// One row per player: the doc id is the anonymous uid (kept by Firebase in this browser),
// so playing again updates the same row. The row keeps the best score; the nickname is always the latest.
export async function saveScore({ nickname, score, level, hero }) {
  const entry = { nickname, score: Math.max(0, Math.min(200000, Math.round(score))), level, hero };
  if (!online) {
    const list = JSON.parse(localStorage.getItem(LOCAL_KEY) || '[]');
    const old = list.find((r) => r.nickname === nickname);
    const best = old && old.score >= entry.score ? old : { ...entry, createdAt: Date.now() };
    const next = [best, ...list.filter((r) => r !== old)].sort((x, y) => y.score - x.score);
    localStorage.setItem(LOCAL_KEY, JSON.stringify(next.slice(0, 50)));
    return;
  }
  const { auth, db, store } = await load();
  if (!auth.currentUser) await signIn();
  const uid = auth.currentUser.uid, ref = store.doc(db, 'scores', uid);
  const old = (await store.getDoc(ref)).data();
  const best = old && old.score >= entry.score ? { ...entry, score: old.score, level: old.level, hero: old.hero } : entry;
  await store.setDoc(ref, { ...best, uid, createdAt: store.serverTimestamp() });
}

export async function topScores(n = 10) {
  if (!online) return JSON.parse(localStorage.getItem(LOCAL_KEY) || '[]').slice(0, n);
  const { db, store } = await load();
  const q = store.query(store.collection(db, 'scores'), store.orderBy('score', 'desc'), store.limit(n));
  const snap = await store.getDocs(q);
  return snap.docs.map((d) => d.data());
}

// This player's place on the whole board, from their best row: { rank, total }, or null if they have no row yet.
// Uses count queries, so it costs about one read each no matter how many players there are.
export async function myRank(nickname) {
  if (!online) {
    const list = JSON.parse(localStorage.getItem(LOCAL_KEY) || '[]');
    const me = list.find((r) => r.nickname === nickname);
    return me ? { rank: list.filter((r) => r.score > me.score).length + 1, total: list.length } : null;
  }
  const { auth, db, store } = await load();
  if (!auth.currentUser) return null;
  const me = (await store.getDoc(store.doc(db, 'scores', auth.currentUser.uid))).data();
  if (!me) return null;
  const col = store.collection(db, 'scores');
  const [above, all] = await Promise.all([
    store.getCountFromServer(store.query(col, store.where('score', '>', me.score))),
    store.getCountFromServer(col),
  ]);
  return { rank: above.data().count + 1, total: all.data().count };
}
