// Sign-in and profile editing for the alumni map. Needs assets/firebase-config.js and firestore.rules.
const cfg = window.FIREBASE_CONFIG;
const SDK = 'https://www.gstatic.com/firebasejs/12.19.0/';
const $ = i => document.getElementById(i);
// key, label, longest text, hint. Keep the sizes equal to firestore.rules.
const FIELDS = [
  ['position', 'Current position', 300, 'Role, employer, city'],
  ['journey', 'Professional journey', 800, 'Your work since 2002, in 2–3 lines'],
  ['academics', 'Academic background', 400, 'Degrees after MNIT, if any'],
  ['focus', 'Current focus', 500, 'What you work on now'],
  ['beyond', 'Beyond work', 600, 'Hobbies, family, travel'],
  ['offer', 'What I can offer', 600, 'Help or advice you can give batchmates'],
  ['seeking', 'What I am looking for', 600, 'People, ideas or help you want'],
];
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
const toBio = d => ({ ...d, sections: FIELDS.filter(([k]) => d[k]).map(([k, l]) => [l, d[k]]) });
const OLD = { 'Current Position': 'position', 'Professional Journey': 'journey', 'Academic Background': 'academics', 'Current Focus': 'focus', 'Beyond Work': 'beyond', 'What I Can Offer / Areas to Connect With Me': 'offer', 'What I Am Looking For': 'seeking' };

if (cfg) start().catch(e => { console.error('profiles', e); $('who').textContent = 'Sign-in is not available now.'; });

async function start() {
  const [A, F, U] = await Promise.all(['app', 'firestore-lite', 'auth'].map(m => import(cfg.demo ? './demo-sdk.js' : `${SDK}firebase-${m}.js`)));
  const app = A.initializeApp(cfg), db = F.getFirestore(app), auth = U.getAuth(app);
  if (cfg.emulator) { F.connectFirestoreEmulator(db, '127.0.0.1', 8080); U.connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true }); }
  const M = window.AlumniMap || await new Promise(r => addEventListener('alumnimap', () => r(window.AlumniMap), { once: true }));
  const byId = new Map(M.people.map(p => [p.id, p]));
  let user = null, admin = false, mine = null;
  const canEdit = p => admin || mine === p.id;
  const fail = e => e.code === 'permission-denied' ? 'You do not have permission for this.' : 'It did not work. Check your connection and try again.';

  // ---- public profiles
  M.onShow = async (p, card) => {
    if (p.bio?.hasPhoto && !p.bio.photo) {
      const s = await F.getDoc(F.doc(db, 'photos', p.id)).catch(() => null), d = s?.data()?.data || '';
      if (d.startsWith('data:image/jpeg;base64,')) { p.bio.photo = d; if (M.current() === p) M.show(p); return; }
    }
    if (canEdit(p)) card.append(el('button', { className: 'btn ghost block', textContent: p.bio ? 'Edit introduction' : 'Add introduction', onclick: () => edit(p) }));
    else if (!p.bio && !user) card.append(el('p', { className: 'small', textContent: 'Is this you? Sign in with the Gmail you used on the reunion form to add your introduction.' }), el('button', { className: 'btn ghost block', textContent: 'Sign in with Google', onclick: signIn }));
  };
  const all = await F.getDocs(F.collection(db, 'profiles'));
  all.forEach(s => { const p = byId.get(s.id); if (p) p.bio = toBio(s.data()); });
  M.refresh();

  // ---- sign-in
  const signIn = () => U.signInWithPopup(auth, new U.GoogleAuthProvider()).catch(e => {
    if (!/popup-closed|cancelled-popup/.test(e.code)) $('who').textContent = e.code === 'auth/popup-blocked' ? 'Your browser blocked the sign-in window. Allow pop-ups, or open this page in Chrome or Safari.' : 'Sign-in did not work. Open this page in Chrome or Safari and try again.';
  });
  U.onAuthStateChanged(auth, async u => {
    user = u; admin = false; mine = null; const bar = $('who');
    if (!u) { bar.replaceChildren(el('button', { id: 'signin', className: 'mini', textContent: 'Sign in to add your introduction', onclick: signIn })); M.refresh(); return; }
    const mail = u.email.toLowerCase();
    const [a, o] = await Promise.all(['admins', 'owners'].map(c => F.getDoc(F.doc(db, c, mail)).catch(() => null)));
    if (user !== u) return;
    admin = !!a?.exists(); mine = o?.data()?.pid || null;
    const p = byId.get(mine), kids = [el('span', { textContent: u.email + (admin ? ' (admin)' : '') })];
    if (p) kids.push(el('button', { id: 'mine', className: 'mini', textContent: p.bio ? 'Edit my introduction' : 'Add my introduction', onclick: () => edit(p) }));
    if (admin) kids.push(el('button', { id: 'adm', className: 'mini', textContent: 'Link Gmail IDs', onclick: links }));
    kids.push(el('button', { id: 'signout', className: 'mini', textContent: 'Sign out', onclick: () => U.signOut(auth) }));
    if (!p && !admin) kids.push(el('p', { className: 'small', textContent: 'This Gmail is not linked to a name on the map. Sign in with the Gmail you used on the reunion form, or ask an organiser to link this one.' }));
    bar.replaceChildren(...kids); M.refresh();
  });

  // ---- edit form
  function dialog(title, ...kids) {
    const d = el('dialog', { className: 'dlg' }, el('h2', { textContent: title }), ...kids);
    document.body.append(d); d.addEventListener('close', () => d.remove()); d.showModal(); return d;
  }
  function edit(p) {
    const b = p.bio || {}, old = Object.fromEntries((b.sections || []).map(([h, t]) => [OLD[h], t]));
    const val = k => b[k] ?? old[k] ?? '';
    let photo = null, dirty = false; // photo: null = keep, '' = remove, data URL = new
    const input = (k, label, max, hint, big) => el('label', { textContent: label }, el(big ? 'textarea' : 'input', { id: 'f-' + k, maxLength: max, placeholder: hint, value: k === 'name' ? b.name || '' : val(k) }));
    const img = el('img', { alt: 'Your photo', src: b.photo || '', hidden: !b.photo }), msg = el('p', { id: 'f-msg', className: 'small' });
    msg.setAttribute('role', 'status');
    const file = el('input', { id: 'f-photo', type: 'file', accept: 'image/*', onchange: async () => {
      const f = file.files[0]; if (!f) return;
      try { photo = await shrink(f); img.src = photo; img.hidden = false; msg.textContent = ''; } catch { msg.textContent = 'This picture cannot be read. Use a JPG or PNG.'; }
    } });
    const ok = el('input', { id: 'f-ok', type: 'checkbox', required: true });
    const save = el('button', { id: 'f-save', className: 'btn primary', textContent: 'Save' });
    const form = el('form', { oninput: () => { dirty = true; } },
      input('name', 'Full name', 80, 'As batchmates know you'),
      el('label', { textContent: 'Photo' }, file), img,
      el('button', { type: 'button', className: 'mini', textContent: 'Remove photo', onclick: () => { photo = ''; img.hidden = true; file.value = ''; dirty = true; } }),
      input('linkedin', 'LinkedIn link', 200, 'https://www.linkedin.com/in/…'), input('tagline', 'Your one-line motto', 120, ''),
      ...FIELDS.map(([k, l, m, h]) => input(k, l, m, h, true)),
      el('label', { className: 'check' }, ok, ' ' + (mine === p.id ? 'I agree that anyone with the map link can read this.' : 'This batchmate agreed that anyone with the map link can read this.')),
      msg, el('div', { className: 'acts' }, save, el('button', { type: 'button', className: 'btn ghost', textContent: 'Cancel', onclick: () => d.close() }),
        ...(b.updatedAt ? [el('button', { type: 'button', id: 'f-del', className: 'mini', textContent: 'Delete introduction', onclick: del })] : [])));
    form.querySelector('#f-name').required = true;
    const d = dialog(`${p.name} · ${p.branch}`, form);
    d.addEventListener('cancel', e => { if (dirty) { e.preventDefault(); msg.textContent = 'You have unsaved text. Press Save or Cancel.'; } });
    let sure = false;
    async function del(e) {
      if (!sure) { sure = true; e.target.textContent = 'Press again to delete'; return; }
      try { const w = F.writeBatch(db); w.delete(F.doc(db, 'profiles', p.id)); w.delete(F.doc(db, 'photos', p.id)); await w.commit(); p.bio = null; d.close(); M.show(p); } catch (x) { msg.textContent = fail(x); }
    }
    form.onsubmit = async e => {
      e.preventDefault();
      const v = { name: form.querySelector('#f-name').value.trim() };
      for (const k of ['linkedin', 'tagline', ...FIELDS.map(f => f[0])]) v[k] = form.querySelector('#f-' + k).value.trim();
      if (!v.name) { msg.textContent = 'Add your full name.'; return; }
      if (v.linkedin && !/^https?:/i.test(v.linkedin)) v.linkedin = 'https://' + v.linkedin;
      v.linkedin = v.linkedin.replace(/^http:/i, 'https:').replace(/^https:\/\/[^/]+/i, s => s.toLowerCase());
      if (v.linkedin && !/^https:\/\/([a-z]+\.)?linkedin\.com\/./.test(v.linkedin)) { msg.textContent = 'The LinkedIn link must start with https://www.linkedin.com/'; return; }
      // First save of a card that came from profiles.json: carry its photo into the database.
      if (photo === null && b.photo && !b.photo.startsWith('data:')) try { photo = await shrink(await (await fetch(b.photo)).blob()); } catch { }
      v.hasPhoto = photo === null ? !!b.hasPhoto : !!photo;
      save.disabled = true; msg.textContent = 'Saving…';
      try {
        const w = F.writeBatch(db);
        w.set(F.doc(db, 'profiles', p.id), { ...v, updatedAt: F.serverTimestamp() });
        if (photo) w.set(F.doc(db, 'photos', p.id), { data: photo }); else if (photo === '') w.delete(F.doc(db, 'photos', p.id));
        await w.commit();
        p.bio = toBio({ ...v, updatedAt: 1, photo: photo || (v.hasPhoto ? b.photo : '') });
        d.close(); if ($('mine') && mine === p.id) $('mine').textContent = 'Edit my introduction'; M.refresh(); M.show(p);
      } catch (x) { console.error(x); msg.textContent = fail(x); save.disabled = false; }
    };
  }
  async function shrink(f) {
    const b = await createImageBitmap(f);
    for (const [side, q] of [[640, .82], [560, .7], [420, .6]]) {
      const s = Math.min(1, side / Math.max(b.width, b.height)), c = el('canvas', { width: Math.round(b.width * s), height: Math.round(b.height * s) }), x = c.getContext('2d');
      x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(b, 0, 0, c.width, c.height);
      const u = c.toDataURL('image/jpeg', q); if (u.length < 250000) return u;
    }
    throw Error('too big');
  }

  // ---- admin: link Gmail IDs to names
  async function links() {
    const msg = el('p', { id: 'l-msg', className: 'small' }), out = el('div', { id: 'l-out' }), box = el('textarea', { id: 'l-in', placeholder: 'Email⇥Full name⇥Branch' });
    const person = el('select', { id: 'l-who' }, ...[...M.people].sort((a, b) => a.name.localeCompare(b.name)).map(p => el('option', { value: p.id, textContent: `${p.name} (${p.branch}), ${p.city}` }))), mail = el('input', { id: 'l-mail', type: 'email', placeholder: 'name@gmail.com' });
    let ready = [];
    const save = el('button', { id: 'l-save', className: 'btn primary', textContent: 'Save links', disabled: true, onclick: async () => {
      save.disabled = true;
      try { for (let i = 0; i < ready.length; i += 400) { const w = F.writeBatch(db); ready.slice(i, i + 400).forEach(([m, pid]) => w.set(F.doc(db, 'owners', m), { pid })); await w.commit(); } msg.textContent = `Saved ${ready.length} links.`; show(); } catch (x) { msg.textContent = fail(x); save.disabled = false; }
    } });
    box.oninput = () => {
      const m = new Map, bad = [];
      for (const line of box.value.split('\n')) {
        const [a, n, b] = line.split('\t').map(s => (s || '').trim()), e = (a || '').toLowerCase(); if (!/^[^@\s/]+@[^@\s/]+$/.test(e) || !n) continue;
        const pid = M.idFor(n, b || ''); if (!byId.has(pid)) { bad.push(n + ': not on the map'); continue; }
        if (m.has(e) && m.get(e) !== pid) { bad.push(n + ': Gmail used for two names'); m.delete(e); continue; } m.set(e, pid);
      }
      ready = [...m]; save.disabled = !ready.length;
      msg.textContent = `${ready.length} links ready.` + (bad.length ? ` ${bad.length} skipped: ${[...new Set(bad)].join('; ')}.` : '');
    };
    async function show() {
      const s = await F.getDocs(F.collection(db, 'owners'));
      out.replaceChildren(el('h3', { textContent: `${s.size} linked now` }), ...s.docs.map(x => el('div', { className: 'lnk' }, el('span', { textContent: `${x.id} → ${byId.get(x.data().pid)?.name || x.data().pid}` }),
        el('button', { className: 'mini', textContent: 'Unlink', onclick: async e => { try { await F.deleteDoc(x.ref); e.target.parentNode.remove(); } catch (z) { msg.textContent = fail(z); } } }))));
    }
    const d = dialog('Link Gmail IDs to names', el('p', { textContent: 'In the response sheet, copy the columns Email address, Full Name and Branch. Paste them here. Emails go only to the private list, not to the page.' }),
      box, msg, save, el('h3', { textContent: 'Link one person' }), person, mail,
      el('button', { id: 'l-one', className: 'mini', textContent: 'Link', onclick: async () => { const m = mail.value.trim().toLowerCase(); if (!/^[^@\s/]+@[^@\s/]+$/.test(m)) { msg.textContent = 'Type a Gmail address.'; return; } try { await F.setDoc(F.doc(db, 'owners', m), { pid: person.value }); mail.value = ''; msg.textContent = 'Linked.'; show(); } catch (x) { msg.textContent = fail(x); } } }),
      out, el('div', { className: 'acts' }, el('button', { className: 'btn ghost', textContent: 'Close', onclick: () => d.close() })));
    show().catch(x => { msg.textContent = fail(x); });
  }
}
