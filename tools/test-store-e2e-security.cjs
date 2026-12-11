'use strict';
// End-to-end storefront journey in a real browser against a local copy of the
// site. The backend is a double: products carry hostile names, descriptions
// and image URLs, and the payment backend returns a hostile error message.
// The journey must work AND no injected script may run. No production host,
// customer account, payment or email is touched.
const { chromium } = require(process.env.PLAYWRIGHT_PATH || 'playwright');
const fs = require('node:fs'), path = require('node:path'), http = require('node:http'), assert = require('node:assert/strict');
const root = path.resolve(__dirname, '..');
const fixture = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures/cutout-products.json'), 'utf8')).data;
const ATTACK = '<img src=x onerror="window.__xss=(window.__xss||[]).concat(1)">';
const products = fixture.map((p, i) => i === 0 ? {
  ...p,
  name: 'Glutathione "Glow" ' + ATTACK,
  description: 'Daily antioxidant. ' + ATTACK,
  how_to_use: 'Dissolve one. ' + ATTACK,
  badge: ATTACK,
  image: 'javascript:window.__xss=1',
} : p);
const types = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.json': 'application/json' };
const missing = [];
const server = http.createServer((req, res) => {
  const p = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
  let file = path.resolve(root, '.' + p);
  if (!file.startsWith(root)) { res.writeHead(403).end(); return; }
  if (fs.existsSync(file) && fs.statSync(file).isDirectory()) file = path.join(file, 'index.html');
  if (!fs.existsSync(file)) {
    if (path.extname(p)) { missing.push(p); res.writeHead(404).end(); return; }
    file = path.join(root, 'index.html');
  }
  res.writeHead(200, { 'Content-Type': types[path.extname(file)] || 'application/octet-stream' });
  fs.createReadStream(file).pipe(res);
});

(async () => {
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const origin = 'http://127.0.0.1:' + server.address().port;
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_EXECUTABLE, args: ['--no-sandbox'] });
  try {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
    const errors = [];
    await context.route('**/*', route => {
      const u = new URL(route.request().url());
      if (u.pathname === '/api/products') return route.fulfill({ contentType: 'application/json', body: JSON.stringify({ data: products }) });
      if (u.pathname === '/api/create-cashfree-order') return route.fulfill({ status: 400, contentType: 'application/json', body: JSON.stringify({ error: 'Coupon ' + ATTACK + ' is invalid' }) });
      if (u.pathname.startsWith('/api/') || u.pathname.startsWith('/telemetry/')) return route.fulfill({ contentType: 'application/json', body: JSON.stringify({ data: [], reviews: [], products: [], ok: true }) });
      if (u.hostname === 'sdk.cashfree.com') return route.fulfill({ contentType: 'text/javascript', body: 'window.Cashfree=function(){return {checkout:function(){}}}' });
      return u.origin === origin ? route.continue() : route.abort();
    });
    const page = await context.newPage();
    page.on('pageerror', e => errors.push(e.message));

    // Home → shop: catalogue renders, hostile fields are inert.
    await page.goto(origin + '/');
    await page.waitForFunction(() => typeof PRODUCTS !== 'undefined' && PRODUCTS.some(p => String(p.name).includes('Glow')), null, { timeout: 15000 });
    const stored = await page.evaluate(() => PRODUCTS.find(p => String(p.name).includes('Glow')));
    assert.ok(!/[<>"]/.test(stored.name), 'catalogue name stored as plain text: ' + stored.name);
    assert.ok(!String(stored.image).startsWith('javascript:'), 'unsafe image URL dropped');
    await page.evaluate(() => showPage('shop'));
    await page.waitForTimeout(400);
    assert.ok(await page.locator('#shopGrid').count(), 'shop grid present');

    // Product page: description and how-to-use render as text.
    await page.evaluate(id => openProduct(id), stored.id);
    await page.waitForSelector('#productDetail .prod-title');
    assert.ok((await page.locator('#productDetail .prod-title').textContent()).includes('Glow'));
    assert.ok((await page.locator('#productDetail').textContent()).includes('<img src=x'), 'description shown literally, not parsed');
    assert.equal(await page.locator('#productDetail img[src="x"]').count(), 0);

    // Cart → checkout.
    await page.evaluate(id => { STORE.cart = []; STORE.addToCart(id, 2); }, stored.id);
    assert.equal(await page.evaluate(() => STORE.cart.reduce((n, i) => n + i.qty, 0)), 2);
    await page.evaluate(() => showPage('checkout'));
    await page.waitForTimeout(300);

    // Payment failure screen: hostile backend error, order ref with quotes.
    await page.evaluate(async () => { const m = await ensureOzylixModules(); await m.load('checkout'); });
    await page.evaluate(() => window.OzylixPaymentFlow.showPaymentError('Coupon <img src=x onerror="window.__xss=2"> is invalid', "AVC-1'+alert(1)+'", {}, 499, 'cashfree'));
    const overlay = page.locator('#payResultOverlay');
    assert.ok((await overlay.textContent()).includes('<img src=x'), 'error message shown as text');
    assert.match(await overlay.locator('.pay-result-wa').getAttribute('data-wa'), /^https:\/\/wa\.me\/\d+\?text=/);
    await page.evaluate(() => window.OzylixPaymentFlow.closePaymentResult());

    // Notification centre: a hostile saved id cannot break out of onclick.
    await page.evaluate(() => {
      localStorage.setItem(OZYLIX_NOTIFICATION_STORE, JSON.stringify([{ id: "x');window.__xss=3;('", message: 'Offer', read: false }]));
      showPage('notifications'); renderNotificationCenter();
    });
    await page.locator('#notificationCenterList button').first().evaluate(el => el.click());
    assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem(OZYLIX_NOTIFICATION_STORE))[0].read), true, 'notification opened by id');

    // FAQ page boots the live store bundle (cart works there too).
    await page.goto(origin + '/faq/');
    await page.waitForFunction(() => typeof STORE !== 'undefined' && typeof STORE.addToCart === 'function', null, { timeout: 15000 });

    assert.equal(await page.evaluate(() => window.__xss), undefined, 'no injected script ran');
    assert.deepEqual(missing.filter(p => p.startsWith('/scripts/')), [], 'no missing script bundles');
    assert.deepEqual(errors, [], 'no uncaught page errors');
    console.log('PASS browser: shop, product, cart, checkout failure, notifications and FAQ work; hostile catalogue/backend text stays inert');
  } finally { await browser.close(); await new Promise(r => server.close(r)); }
})().catch(error => { console.error(error); process.exitCode = 1; });
