// Edge security regressions from the December 2026 audit. Uses fetch doubles
// only: no production host, credential or customer record is contacted.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { handleApiRequest } from '../worker/api-proxy.js';
import storefront, { PUBLIC_CSP } from '../worker/index.js';

const original = globalThis.fetch;
const b64 = value => Buffer.from(JSON.stringify(value)).toString('base64url');
const claims = { id: 7, email: 'fixture@example.invalid', exp: Math.floor(Date.now() / 1000) + 3600 };
const jwt = 'header.' + b64(claims) + '.server-signature';
let calls = [];
let reply = () => Response.json({ ok: true });
globalThis.fetch = async (url, options) => { calls.push({ url: String(url), options }); return reply(url, options); };

try {
  // 1. Logout revokes the server session, then clears the cookie.
  calls = [];
  const cookie = '__Host-ozylix_session=' + jwt;
  let res = await handleApiRequest(new Request('https://www.ozylix.com/api/auth/logout', { method: 'POST', headers: { Origin: 'https://www.ozylix.com', Cookie: cookie } }));
  assert.equal(res.status, 204);
  assert.match(res.headers.get('Set-Cookie'), /__Host-ozylix_session=; Path=\/; Max-Age=0/);
  assert.equal(calls.length, 1, 'backend is told about the logout');
  assert.equal(calls[0].url, 'https://backend-s7ih.onrender.com/api/auth/logout');
  assert.equal(calls[0].options.headers.Authorization, 'Bearer ' + jwt);

  // 1b. A failing backend never blocks sign-out.
  calls = []; reply = () => { throw new Error('backend down'); };
  res = await handleApiRequest(new Request('https://www.ozylix.com/api/auth/logout', { method: 'POST', headers: { Origin: 'https://www.ozylix.com', Cookie: cookie } }));
  assert.equal(res.status, 204);
  assert.match(res.headers.get('Set-Cookie'), /Max-Age=0/);

  // 1c. No cookie: nothing to revoke, no backend call.
  calls = []; reply = () => Response.json({ ok: true });
  res = await handleApiRequest(new Request('https://www.ozylix.com/api/auth/logout', { method: 'POST', headers: { Origin: 'https://www.ozylix.com' } }));
  assert.equal(res.status, 204); assert.equal(calls.length, 0);

  // 2. A JWT returned by ANY public endpoint is swapped for the HttpOnly cookie.
  reply = () => Response.json({ token: jwt, user: { id: 7, email: claims.email } });
  res = await handleApiRequest(new Request('https://www.ozylix.com/api/account/password', { method: 'POST', headers: { Origin: 'https://www.ozylix.com' }, body: '{}' }));
  const body = await res.json();
  assert.ok(!JSON.stringify(body).includes('server-signature'), 'bearer never reaches JavaScript');
  assert.ok(body.token.startsWith('cookie.'));
  assert.match(res.headers.get('Set-Cookie'), /__Host-ozylix_session=.*HttpOnly/);

  // 2b. An admin-role token on the public host is refused, not delivered.
  reply = () => Response.json({ token: 'h.' + b64({ ...claims, role: 'owner' }) + '.s', user: { id: 7, email: claims.email } });
  res = await handleApiRequest(new Request('https://www.ozylix.com/api/anything', { method: 'POST', headers: { Origin: 'https://www.ozylix.com' }, body: '{}' }));
  assert.equal(res.status, 502);

  // 2c. The admin host keeps its own token contract.
  reply = () => Response.json({ token: 'h.' + b64({ ...claims, role: 'owner' }) + '.s', user: { username: 'admin' } });
  res = await handleApiRequest(new Request('https://back.ozylix.com/api/admin/login', { method: 'POST', headers: { Origin: 'https://back.ozylix.com' }, body: '{}' }));
  assert.equal(res.status, 200);

  // 2d. Telemetry to the marketing service never carries customer credentials.
  calls = []; reply = () => Response.json({ ok: true });
  await handleApiRequest(new Request('https://www.ozylix.com/telemetry/api/track', { method: 'POST', headers: { Authorization: 'Bearer cookie.x.y', Cookie: cookie, 'X-Payment-Session': 'p' }, body: '{}' }));
  assert.equal(calls[0].url, 'https://marketing-6pyb.onrender.com/api/track');
  assert.equal(calls[0].options.headers.get('Authorization'), null);
  assert.equal(calls[0].options.headers.get('X-Payment-Session'), null);

  // 3. robots.txt must not advertise the private admin entry point.
  const robots = await (await storefront.fetch(new Request('https://www.ozylix.com/robots.txt'), { ASSETS: { fetch: () => new Response('') } }, {})).text();
  assert.ok(!robots.includes('ops-console'), 'robots.txt hides the admin path');

  // 3b. A configured admin entry path replaces the public default and is not
  // revealed by redirects from guessable paths.
  const adminAssets = { fetch: async input => new Response(new URL(input.url || input).pathname === '/admin.html' ? '<html>admin</html>' : 'nf', { status: new URL(input.url || input).pathname === '/admin.html' ? 200 : 404, headers: { 'Content-Type': 'text/html' } }) };
  const privateEnv = { ASSETS: adminAssets, ADMIN_ENTRY_PATH: '/ops-test-1234567890.html' };
  assert.equal((await storefront.fetch(new Request('https://back.ozylix.com/ops-test-1234567890.html'), privateEnv, {})).status, 200);
  assert.equal((await storefront.fetch(new Request('https://back.ozylix.com/ops-console-8f3d2c.html'), privateEnv, {})).status, 404);
  const guess = await storefront.fetch(new Request('https://back.ozylix.com/admin'), privateEnv, {});
  assert.equal(guess.status, 404); assert.equal(guess.headers.get('Location'), null);
  const legacy = await storefront.fetch(new Request('https://back.ozylix.com/admin'), { ASSETS: adminAssets }, {});
  assert.equal(legacy.status, 302, 'unchanged behaviour until the variable is set');

  // 4. Public headers: isolation headers present, no blanket CDN script hosts.
  const page = await storefront.fetch(new Request('https://www.ozylix.com/shop'), { ASSETS: { fetch: () => new Response('<html></html>', { headers: { 'Content-Type': 'text/html' } }) } }, {});
  assert.equal(page.headers.get('Cross-Origin-Opener-Policy'), 'same-origin-allow-popups');
  assert.equal(page.headers.get('X-Permitted-Cross-Domain-Policies'), 'none');
  for (const host of ['cdn.jsdelivr.net', 'cdnjs.cloudflare.com']) assert.ok(!PUBLIC_CSP.includes(host), 'public CSP drops ' + host);
  const headersFile = fs.readFileSync(new URL('../_headers', import.meta.url), 'utf8');
  assert.ok(!headersFile.includes('cdn.jsdelivr.net') && headersFile.includes('Cross-Origin-Opener-Policy'));
  const workerSource = fs.readFileSync(new URL('../worker/index.js', import.meta.url), 'utf8');
  assert.ok(!/localhost|127\.0\.0\.1/.test(workerSource.match(/const ADMIN_CSP = "[^"]*"/)[0]), 'admin CSP has no localhost');
} finally { globalThis.fetch = original; }

// 5. Storefront escaping helpers cover quoted attributes.
const storeSource = fs.readFileSync(new URL('../scripts/store-core.js', import.meta.url), 'utf8');
const escStart = storeSource.indexOf('function esc(s) {');
const escSource = storeSource.slice(escStart, storeSource.indexOf('\n}\n', escStart) + 2);
const ctx = vm.createContext({}); vm.runInContext(escSource, ctx);
assert.equal(ctx.esc(`"'<>&\``), '&quot;&#39;&lt;&gt;&amp;&#96;');
assert.ok(storeSource.includes('data-notification-id="\'+esc(x.id)+\'" onclick="openSavedNotification(this.dataset.notificationId)"'));

const paySource = fs.readFileSync(new URL('../scripts/payment-flow.js', import.meta.url), 'utf8');
for (const needle of ['${h(msg)}', '${h(opts.orderId)}', '${h(opts.note)}', '${h(p.name)}', 'data-wa="${h(waUrl)}"']) assert.ok(paySource.includes(needle), 'payment-flow escapes ' + needle);

// 6. The FAQ page loads the same live bundles as the home page.
const scripts = file => fs.readFileSync(new URL(file, import.meta.url), 'utf8').match(/<script[^>]*src="[^"]*"/g).map(s => s.replace(/\?v=[^"]*/, '')).sort();
assert.deepEqual(scripts('../faq/index.html'), scripts('../index.html'));

console.log('PASS: logout revocation, token containment, robots, headers, escaping and FAQ bundles');
