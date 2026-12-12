'use strict';
// Every storefront total (cart, side cart, checkout summary, payment modal,
// COD tile, order payload) must take the coupon discount from the same
// formula, measured on the pack-priced subtotal, as the server's
// coupon-rules.js does.
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const read = (f) => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const auth = read('scripts/auth-core.js');
const cartUtils = read('scripts/cart-utils.js');
const storeCore = read('scripts/store-core.js');

const fnSource = (src, name) => {
  const start = src.indexOf(`function ${name}(`);
  assert.ok(start >= 0, `${name} missing`);
  let depth = 0;
  for (let i = src.indexOf('{', start); i < src.length; i++) {
    if (src[i] === '{') depth++;
    else if (src[i] === '}' && --depth === 0) return src.slice(start, i + 1);
  }
  throw new Error(`${name} unterminated`);
};

const ctx = { activePromoCode: null, isFinite, Math, Number };
vm.createContext(ctx);
vm.runInContext(fnSource(auth, 'promoDiscountFor') + '\n' + fnSource(auth, 'promoFromBackend'), ctx);
const set = (promo) => { ctx.activePromoCode = promo; };

// MM20: 20% off, ₹500 minimum, capped at ₹500.
set(ctx.promoFromBackend('MM20', { valid: true, type: 'percent', value: 20, discount: 244, min_order: 500, max_discount: 500, label: '20% OFF' }));
assert.equal(ctx.activePromoCode.type, 'pct');
assert.equal(ctx.promoDiscountFor(1219), 244);   // a 4-pack, priced at the pack rate
assert.equal(ctx.promoDiscountFor(399), 0);      // below the minimum after a line was removed
assert.equal(ctx.promoDiscountFor(4000), 500);   // cap
// Flat ₹300 never exceeds the subtotal.
set(ctx.promoFromBackend('FLAT300', { type: 'flat', value: 300, min_order: null, max_discount: null }));
assert.equal(ctx.promoDiscountFor(250), 250);
assert.equal(ctx.promoDiscountFor(1000), 300);
set(null);
assert.equal(ctx.promoDiscountFor(1000), 0);

// No total re-derives the discount on its own any more.
for (const [name, src] of [['auth-core.js', auth], ['cart-utils.js', cartUtils]]) {
  assert.doesNotMatch(src, /activePromoCode\.discount\)\)/, `${name} still uses the frozen discount`);
  assert.doesNotMatch(src, /azPromoCap\(Math\.round\(sub/, `${name} still has its own percent formula`);
  assert.doesNotMatch(src, /appliedDiscount\.type\s*===?\s*'percent' \? Math\.round/, `${name} still uses the uncapped copy`);
}
for (const fn of ['getOrderTotal', 'renderCart', 'renderCheckoutSummary', 'getPromoDiscount']) {
  assert.match(fnSource(auth, fn), /promoDiscountFor\(/, `${fn} does not use promoDiscountFor`);
}
assert.match(fnSource(cartUtils, 'renderCheckoutSummary'), /promoDiscountFor\(/);
// Codes are checked against the pack-priced subtotal, with the cart lines.
assert.match(fnSource(auth, 'applyCode'), /cartPackSubtotal\(\)/);
assert.match(fnSource(auth, 'applyPromoCode'), /cartPackSubtotal\(\)/);
assert.match(fnSource(storeCore, 'validateCouponWithBackend'), /tierIdx: item\.tierIdx/);
assert.match(fnSource(storeCore, 'validateCouponWithBackend'), /valid: false, message:/);

console.log('PASS: one coupon formula for every storefront total, on the pack-priced subtotal');
