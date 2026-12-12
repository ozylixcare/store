'use strict';
// Forgot-password flow in the real storefront page, with every API mocked.
// Run with Node and Playwright installed; it never contacts production.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const { chromium } = require('playwright');
const root = path.resolve(__dirname, '..');
const fixture = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures/cutout-products.json')));
const types = {'.html':'text/html','.css':'text/css','.js':'text/javascript','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp','.json':'application/json'};
const server = http.createServer((req,res) => {
  let file = path.resolve(root, '.' + decodeURIComponent(new URL(req.url,'http://localhost').pathname));
  if (!file.startsWith(root + path.sep) && file !== root) { res.writeHead(403).end(); return; }
  if (fs.existsSync(file) && fs.statSync(file).isDirectory()) file = path.join(file,'index.html');
  if (!fs.existsSync(file)) { res.writeHead(404).end(); return; }
  res.writeHead(200, {'Content-Type':types[path.extname(file)] || 'application/octet-stream'});
  fs.createReadStream(file).pipe(res);
});
const user = {id: 123, email:'shopper@example.test', name:'Test Shopper'};
const token = 'header.' + Buffer.from(JSON.stringify({...user,tv:2,exp:Math.floor(Date.now()/1000)+3600})).toString('base64url') + '.signature';

async function main() {
  await new Promise(resolve => server.listen(0,'127.0.0.1',resolve));
  const origin = 'http://127.0.0.1:' + server.address().port;
  const browser = await chromium.launch(process.env.CHROME_PATH ? {executablePath:process.env.CHROME_PATH} : {});
  try {
    for (const [width,height] of [[1280,900],[390,844]]) {
      const context = await browser.newContext({viewport:{width,height}, serviceWorkers:'block', reducedMotion:'reduce'});
      const calls = [];
      let confirmStatus = 401;
      await context.route('**/*', async route => {
        const req = route.request(), url = new URL(req.url());
        if (!url.pathname.includes('/api/')) {
          if (url.origin === origin) return route.continue();
          return route.fulfill({status:204, body:''});
        }
        let data = {data:[], products:[], banners:[]}, status = 200;
        if (url.pathname.endsWith('/products')) data = fixture;
        if (url.pathname === '/api/auth/google-config') data = {client_id:'test-client',redirect_uri:origin,state:'test-state',expires_in:600};
        if (url.pathname === '/api/auth/password-reset/request') {
          calls.push({path:url.pathname, body:req.postDataJSON()});
          status = 202; data = {pending_otp:true, nonce:'nonce-1', expires_in:300, resend_after:60, message:'sent'};
        }
        if (url.pathname === '/api/auth/password-reset/confirm') {
          calls.push({path:url.pathname, body:req.postDataJSON()});
          status = confirmStatus;
          data = status === 200 ? {token, user} : {error:'Incorrect code. Please check the latest email.'};
        }
        return route.fulfill({status, contentType:'application/json', body:JSON.stringify(data)});
      });
      const page = await context.newPage();
      const errors = [];
      page.on('pageerror', e => errors.push(e.message));
      await page.goto(origin + '/', {waitUntil:'domcontentloaded'});
      await page.waitForFunction(() => typeof window.openAuth === 'function' && typeof window.showForgotPassword === 'function');
      await page.waitForLoadState('networkidle').catch(() => {});
      await page.evaluate(() => openAuth('login'));
      await page.$eval('#loginEmail', (el, v) => { el.value = v; el.dispatchEvent(new Event('input', {bubbles:true})); }, 'Shopper@Example.test');
      await page.$eval('.auth-forgot-row .auth-text-btn', el => el.click());

      // Step 1: email, carried over from the sign-in form.
      await page.waitForSelector('#resetPasswordForm:not([hidden]) #resetEmail');
      assert.equal(await page.inputValue('#resetEmail'), 'Shopper@Example.test');
      assert.equal(await page.isVisible('#loginForm'), false, 'sign-in form hidden while resetting');
      await page.$eval('#resetSendBtn', el => el.click());
      await page.waitForSelector('#resetCodeStep:not([hidden])');
      assert.deepEqual(calls[0], {path:'/api/auth/password-reset/request', body:{email:'Shopper@Example.test'}});
      assert.match(await page.textContent('#resetCodeStep'), /If an account uses/, 'copy does not confirm the account exists');

      // Client-side checks stop bad input before a request.
      await page.$eval('#resetCode', (el, v) => { el.value = v; el.dispatchEvent(new Event('input', {bubbles:true})); }, '12');
      await page.$eval('#resetConfirmBtn', el => el.click());
      assert.match(await page.textContent('#authError'), /six-digit code/);
      await page.$eval('#resetCode', (el, v) => { el.value = v; el.dispatchEvent(new Event('input', {bubbles:true})); }, '123456');
      await page.$eval('#resetPassword', (el, v) => { el.value = v; el.dispatchEvent(new Event('input', {bubbles:true})); }, 'weak');
      await page.$eval('#resetConfirmBtn', el => el.click());
      assert.match(await page.textContent('#authError'), /8 characters/);
      assert.equal(calls.length, 1);

      // Wrong code: server error shown, still on the code step.
      await page.$eval('#resetPassword', (el, v) => { el.value = v; el.dispatchEvent(new Event('input', {bubbles:true})); }, 'NewPassword9');
      await page.$eval('#resetConfirmBtn', el => el.click());
      await page.waitForFunction(() => /Incorrect code/.test(document.getElementById('authError').textContent));
      assert.equal(await page.isVisible('#resetCodeStep'), true);
      assert.deepEqual(calls[1].body, {email:'Shopper@Example.test', nonce:'nonce-1', code:'123456', password:'NewPassword9'});

      // Resend is throttled on the client for 60 seconds.
      await page.$eval('#resetResendBtn', el => el.click());
      assert.match(await page.textContent('#authError'), /wait 60 seconds/);
      assert.equal(calls.length, 2);

      // Right code: signed in, dialog closed, password field cleared.
      confirmStatus = 200;
      await page.$eval('#resetConfirmBtn', el => el.click());
      await page.waitForFunction(() => localStorage.getItem('asc_jwt'));
      assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem('asc_user')).email), user.email);
      assert.equal(await page.inputValue('#resetPassword'), '');
      assert.equal(await page.isVisible('#resetPasswordForm'), false);

      // Back to sign in restores the normal form.
      await page.evaluate(() => { localStorage.clear(); openAuth('login'); showForgotPassword(); });
      await page.$eval('#resetBackBtn', el => el.click());
      assert.equal(await page.isVisible('#loginForm'), true);
      assert.equal(await page.isVisible('#resetPasswordForm'), false);
      // Switching tabs mid-reset also hides it.
      await page.evaluate(() => showForgotPassword());
      await page.$eval('#registerTab', el => el.click());
      assert.equal(await page.isVisible('#resetPasswordForm'), false);

      assert.deepEqual(errors, []);
      await context.close();
      console.log('ok ' + width + '×' + height);
    }
    console.log('PASS password reset UI: email carry-over, neutral copy, client validation, server error, resend throttle, sign-in on success, back and tab switch');
  } finally { await browser.close(); server.close(); }
}
main().catch(e => { console.error(e); process.exitCode = 1; server.close(); });
