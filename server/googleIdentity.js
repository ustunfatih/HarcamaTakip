const bytes = value => Uint8Array.from(atob(value.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
const parse = value => JSON.parse(new TextDecoder().decode(bytes(value)));
export function allowed(email, env) {
  return !!email && env.GOOGLE_ALLOWED_EMAILS?.split(',').map(v => v.trim().toLowerCase()).includes(email) === true;
}

let keys, expires = 0;
export async function googleIdentity(token, env) {
  if (!env.GOOGLE_CLIENT_ID || typeof token !== 'string' || token.length > 8192) return null;
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const [header, payload, signature] = parts;
  const { alg, kid } = parse(header);
  if (alg !== 'RS256' || !kid) return null;
  if (expires <= Date.now()) {
    const response = await fetch('https://www.googleapis.com/oauth2/v3/certs');
    if (!response.ok) throw Error('Google keys unavailable');
    keys = (await response.json()).keys;
    expires = Date.now() + 1000 * Math.min(3600, Number(response.headers.get('cache-control')?.match(/max-age=(\d+)/)?.[1] || 300));
  }
  const jwk = keys.find(k => k.kid === kid && k.alg === alg);
  if (!jwk) return null;
  const algorithm = { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' };
  const key = await crypto.subtle.importKey('jwk', jwk, algorithm, false, ['verify']);
  if (!await crypto.subtle.verify(algorithm, key, bytes(signature), new TextEncoder().encode(header + '.' + payload))) return null;
  const c = parse(payload);
  const now = Date.now()/1000;
  if (!['accounts.google.com','https://accounts.google.com'].includes(c.iss) ||
      c.aud !== env.GOOGLE_CLIENT_ID || !c.sub || c.email_verified !== true ||
      !(c.exp > now && c.iat <= now + 60)) return null;
  const email = c.email.toLowerCase();
  return allowed(email, env) ? email : null;
}
