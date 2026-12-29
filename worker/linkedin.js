// Cloudflare Worker: LinkedIn sign-in for the alumni map. Paste in the Cloudflare dashboard.
// Secrets (Settings > Variables and Secrets, type Secret): LI_ID, LI_SECRET, SA_JSON. Never commit them.
// Flow: map page -> /start -> LinkedIn -> /callback -> map page with a short-lived Firebase custom token.
const PAGE = 'https://trohit.github.io/mrec_gt/map.html';
const back = q => new Response(null, { status: 302, headers: { Location: PAGE + '#' + q, 'Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer', 'Set-Cookie': '__Host-li=; Path=/; Max-Age=0; Secure; HttpOnly; SameSite=Lax' } });
const b64 = x => btoa(typeof x === 'string' ? String.fromCharCode(...new TextEncoder().encode(x)) : String.fromCharCode(...new Uint8Array(x))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

export default {
  async fetch(req, env) {
    const url = new URL(req.url), redirect = url.origin + '/callback';
    if (req.method !== 'GET') return new Response('Not allowed', { status: 405 });
    if (url.pathname === '/start') {
      const n = url.searchParams.get('n') || '';
      if (!/^[a-f0-9]{32}$/.test(n)) return new Response('Bad request', { status: 400 });
      const state = crypto.randomUUID() + '.' + n;
      const to = 'https://www.linkedin.com/oauth/v2/authorization?' + new URLSearchParams({ response_type: 'code', client_id: env.LI_ID, redirect_uri: redirect, state, scope: 'openid profile email' });
      return new Response(null, { status: 302, headers: { Location: to, 'Cache-Control': 'no-store', 'Set-Cookie': `__Host-li=${state}; Path=/; Max-Age=600; Secure; HttpOnly; SameSite=Lax` } });
    }
    if (url.pathname === '/callback') {
      const state = url.searchParams.get('state') || '', code = url.searchParams.get('code');
      const saved = /(?:^|;\s*)__Host-li=([^;]+)/.exec(req.headers.get('Cookie') || '')?.[1];
      if (!state || state !== saved) return back('lierr=state');
      if (!code) return back('lierr=cancel');
      try {
        const t = await fetch('https://www.linkedin.com/oauth/v2/accessToken', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ grant_type: 'authorization_code', code, redirect_uri: redirect, client_id: env.LI_ID, client_secret: env.LI_SECRET }) });
        if (!t.ok) throw Error('token ' + t.status);
        const u = await fetch('https://api.linkedin.com/v2/userinfo', { headers: { Authorization: 'Bearer ' + (await t.json()).access_token } });
        if (!u.ok) throw Error('userinfo ' + u.status);
        const me = await u.json();
        if (!/^[\w-]{1,100}$/.test(me.sub || '')) throw Error('no sub');
        return back(new URLSearchParams({ li: await mint(me, JSON.parse(env.SA_JSON)), n: state.split('.')[1] }));
      } catch (e) { console.error('linkedin', e.message); return back('lierr=server'); }
    }
    return new Response('Not found', { status: 404 });
  }
};

// Firebase custom token. li_email is set only when LinkedIn says that the email is verified.
async function mint(me, sa) {
  const now = Math.floor(Date.now() / 1000), claims = { li: true, li_name: String(me.name || '').slice(0, 80) };
  if ((me.email_verified === true || me.email_verified === 'true') && me.email) claims.li_email = String(me.email).toLowerCase();
  const body = b64('{"alg":"RS256","typ":"JWT"}') + '.' + b64(JSON.stringify({ iss: sa.client_email, sub: sa.client_email, aud: 'https://identitytoolkit.googleapis.com/google.identity.identitytoolkit.v1.IdentityToolkit', iat: now, exp: now + 300, uid: 'li:' + me.sub, claims }));
  const der = Uint8Array.from(atob(sa.private_key.replace(/-----[^-]+-----|\s/g, '')), c => c.charCodeAt(0));
  const key = await crypto.subtle.importKey('pkcs8', der, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['sign']);
  return body + '.' + b64(await crypto.subtle.sign('RSASSA-PKCS1-v1_5', key, new TextEncoder().encode(body)));
}
