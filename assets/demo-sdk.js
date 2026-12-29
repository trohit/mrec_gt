// Stand-in for the Firebase SDK in map.html?preview=... Data stays in this tab's memory. Nothing is sent or saved.
const MAIL = { batchmate: 'shital@example.com', admin: 'admin@example.com' };
const store = { links: {}, claims: {}, profiles: {}, photos: {}, admins: { [MAIL.admin]: { role: 'admin' } }, owners: { [MAIL.batchmate]: { pid: 'shital-g-mechanical' } } };
const snap = r => ({ id: r.id, ref: r, exists: () => r.id in store[r.c], data: () => store[r.c][r.id] });
export const initializeApp = () => ({}), getFirestore = () => ({}), getAuth = () => ({}), serverTimestamp = () => 1;
export const doc = (_, c, id) => ({ c, id }), collection = (_, c) => ({ c });
export const getDoc = async r => snap(r);
export const getDocs = async ({ c }) => { const docs = Object.keys(store[c]).map(id => snap({ c, id })); return { docs, size: docs.length, forEach: f => docs.forEach(f) }; };
export const setDoc = async (r, d) => { store[r.c][r.id] = d; };
export const deleteDoc = async r => { delete store[r.c][r.id]; };
export const writeBatch = () => { const q = []; return { set: (r, d) => q.push(() => setDoc(r, d)), delete: r => q.push(() => deleteDoc(r)), commit: async () => { for (const f of q) await f(); } }; };
export class GoogleAuthProvider {}
let tell = () => {};
const roles = { visitor: 'Visitor', batchmate: 'Batchmate (Shital)', admin: 'Admin' };
const asked = new URLSearchParams(location.search).get('preview');
const bar = document.createElement('div');
bar.className = 'demo'; bar.setAttribute('role', 'region'); bar.setAttribute('aria-label', 'Preview');
bar.innerHTML = '<b>Preview only. Nothing is saved.</b> <span>See the page as:</span> ' + Object.entries(roles).map(([k, l]) => `<button class="mini" data-r="${k}">${l}</button>`).join('');
document.querySelector('header.nav').after(bar);
function role(r) {
  bar.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.r === r));
  tell(MAIL[r] ? { uid: r, email: MAIL[r] } : null);
}
bar.onclick = e => { const r = e.target.dataset.r; if (r) role(r); };
export const onAuthStateChanged = (_, f) => { tell = f; role(asked in roles ? asked : 'visitor'); };
export const signInWithPopup = async () => role('batchmate'), getIdTokenResult = async () => ({ claims: {} }), signInWithCustomToken = async () => role('batchmate'), signOut = async () => role('visitor');
