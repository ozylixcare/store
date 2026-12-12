const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const source=fs.readFileSync('scripts/account-page.js','utf8');
const c=vm.createContext({console,window:{},document:{},localStorage:{getItem:()=>null}});
vm.runInContext(source,c);
const html={innerHTML:''};
c.window.OzylixAccountPage._renderOrderCards([{id:'ID\'"<unsafe>',status:'Delivered',payment_status:'Paid',total:1499,vita_points_earned:1499,items:[{name:'<img src=x onerror=alert(1)>',qty:2,pack_size:'90 tablets',product_id:7}]}],html);
assert.doesNotMatch(html.innerHTML,/<img src=x/);
assert.match(html.innerHTML,/90 tablets/);assert.match(html.innerHTML,/Payment: Paid/);assert.match(html.innerHTML,/1,499 VitaPoints/);assert.match(html.innerHTML,/openProductReview\(7\)/);assert.match(html.innerHTML,/downloadInvoice\(&quot;/);
const css=fs.readFileSync('styles/account-refinements.css','utf8');
assert.doesNotMatch(css,/!important|overflow-x:\s*hidden|overflow-y:\s*auto/);
assert.match(css,/grid-template-columns:264px minmax\(0,1fr\)/);
assert.match(css,/\.account-nav\.account-menu-open\{display:flex\}/);
assert.match(css,/\.account-invoices-desktop\{display:none\}/);
assert.match(css,/--ac-welcome:linear-gradient\(135deg,#8e2333 0%,#6c317f 52%,#4b4a99 100%\)/);
assert.match(css,/\.aw-name\{[^}]*color:var\(--ac-welcome-text\)/);
for (const route of ['index.html', 'faq/index.html']) {
  const shell = fs.readFileSync(route, 'utf8');
  assert.match(shell, /<link rel="stylesheet" href="\/styles\/account-refinements\.css(?:\?[^"]*)?">/,
    route + ' loads Account Hub styles');
}
const page=fs.readFileSync('index.html','utf8');
assert.match(page,/<h1 class="aw-name"/);assert.match(page,/for="profileFirst"/);assert.match(page,/id="profileEmail"[^>]*readonly/);
assert.match(source,/history\.pushState/);assert.match(source,/behavior:'instant'/);
assert.match(source,/visible = 10/);assert.match(source,/merged\.slice\(0, visible\)/);
const privacy=fs.readFileSync('scripts/account-privacy.js','utf8');
assert.match(privacy,/value!=='DELETE'/);assert.match(privacy,/nonce:nonce,code:code,confirmation:'DELETE'/);
assert.match(privacy,/aria-busy/);
console.log('Account hub regression passed: escaped order rendering, invoice/review wiring, pagination, scoped layout, headings/labels, section history and deletion verification.');
