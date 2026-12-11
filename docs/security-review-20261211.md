# Store frontend security review — 11 December 2026

Scope: this repository (storefront pages, scripts, service worker, Cloudflare
Worker/Pages edge code, headers). Backend and marketing services are reviewed
in their own repositories. Measured against OWASP Top 10 (2021/2025 drafts) and
ASVS 4.0.3 levels 1–2 for client-side and edge controls.

## Fixed in this change (root causes, not per-symptom patches)

| # | Finding | Severity | Root-cause fix |
|---|---|---|---|
| 1 | Catalogue fields (name, brand, badge, offer, description, how-to-use, image URLs) were placed into ~20 HTML templates without escaping. One malicious or mistaken admin edit would run script for every shopper (stored XSS → session riding, checkout tampering). | High | Catalogue data is cleaned once where it enters the store (`mergeBackendProducts` in `store-core.js`): short labels become plain text, media must be https or same-origin. Product page and Vita recommendations also escape at render. |
| 2 | Payment result screen inserted backend/gateway error text, order reference and product names as HTML; the WhatsApp button spliced the order reference into inline JavaScript (`encodeURIComponent` keeps quotes). | High | `payment-flow.js` escapes every interpolated value with one helper; the WhatsApp URL is built in JS and passed as a data attribute. |
| 3 | The shared `esc()` in `store-core.js` escaped only `& < >`, so values inside `attr="…"` could close the attribute. Notification centre and returns panel placed ids inside inline `onclick` strings. | Medium | `esc()` now escapes quotes and backticks for every caller; ids move to `data-*` attributes or JSON literals. |
| 4 | Promo badge reflected the entered code and backend label as HTML. | Low | Escaped. |
| 5 | Logout only cleared the cookie; a copied session stayed valid for up to 30 days. | Medium | Edge forwards the session to `POST /api/auth/logout` for server-side revocation, then clears the cookie whatever the backend answers. **Backend must implement revocation** (sibling thread). |
| 6 | Bearer-token containment covered five sign-in URLs only; any other endpoint returning a token would hand the real JWT to JavaScript. | Medium | Any public-host JSON response carrying a JWT-shaped token with a user is converted to the HttpOnly cookie; role-bearing tokens are refused on the public host. |
| 7 | Telemetry proxy forwarded whatever `Authorization`/payment headers the browser sent to the marketing service. | Medium | Stripped at the edge: credentials never leave the store boundary. |
| 8 | `robots.txt` published the private admin entry path. | Low | Removed (admin host already sends `noindex`). |
| 9 | The live `/faq` page loaded a legacy bundle the edge blocks (404), so cart/checkout were broken there; it also loaded unused supabase-js and the Cashfree SDK eagerly. | Medium (availability) | FAQ page now loads exactly the bundles the home page loads. |
| 10 | Public CSP allowed all of `cdn.jsdelivr.net` and `cdnjs.cloudflare.com` (any npm package could be loaded as script). Admin CSP allowed `localhost`, and admin loaded unused supabase-js. | Medium | Both CDNs removed from the public policy; jsdelivr, supabase-js and localhost removed from admin. |
| 11 | Missing isolation headers. | Low | `Cross-Origin-Opener-Policy: same-origin-allow-popups` (keeps Google sign-in popup) and `X-Permitted-Cross-Domain-Policies: none`. |
| 12 | Order references used `Math.random()` (89 values per millisecond). | Low | CSPRNG. The server must still enforce uniqueness. |
| 13 | `store-responsive.min.css` was stale versus its source. | Hygiene | Rebuilt; `build-assets --check` passes. |

## Verified, no change needed

- No secrets in shipped code: only the Google OAuth client id, GA measurement
  ids and public service URLs, all of which are public by design.
- Customer session lives in a `__Host-` `Secure; HttpOnly; SameSite=Lax`
  cookie; JavaScript holds a non-authorising marker. Marker/cookie identity
  mismatch is rejected.
- State-changing requests require same origin (Origin / Sec-Fetch-Site), and
  the custom `Authorization` marker forces CORS preflight, which the edge does
  not grant cross-site.
- Google sign-in binds server-signed state to a browser-only verifier;
  codes are single-use.
- Payment amounts are display-only in the browser; checkout sends item ids and
  quantities and the backend recomputes (confirm in backend review).
- Third-party scripts from CDNs carry SRI (Cashfree's versionless SDK cannot;
  it is pinned by CSP host instead). Service worker never caches `/api/`.

## Still open (needs a larger change or another system)

1. **CSP still needs `'unsafe-inline'` for scripts.** `index.html` has 268
   inline event handlers and templates add more. The real fix is moving to
   `addEventListener`/delegation, then a nonce-based CSP with
   `strict-dynamic` and Trusted Types. Multi-PR refactor; recommended next.
2. **Admin JWT is stored in `sessionStorage`** on the admin host. Move it to an
   HttpOnly cookie the same way customer sessions work (needs backend support).
3. Backend: implement logout revocation, generate or uniquely constrain order
   references, confirm server-side price and coupon recomputation.
4. 36 static route copies (`/about/index.html`, `/product/*/index.html`, …)
   are never served (the edge routes those paths to the app shell) and point
   at retired bundles. Delete in a cleanup PR.
5. 15 pre-existing test failures are harness drift unrelated to this change
   (same list before and after): behaviour-beacon, product-media,
   active-products, admin-auto-layout, admin-card-studio,
   admin-panel-workspace, admin-table-layout, admin-workspace, auth-dialog,
   cod-session-recovery, cutout-store, google-redirect, prelaunch,
   responsive-device, store-motion.
6. **Load test not run.** `tools/load-test.mjs` only accepts localhost or a
   `staging.` host by design, and this session cannot reach the live site or
   backend. Needs a staging URL and explicit approval.

## Verification

- `tools/test-security-hardening.mjs` (new): logout revocation and failure
  path, token containment on any endpoint, admin token refusal on the public
  host, telemetry credential stripping, robots, headers, escaping, FAQ bundles.
- `tools/test-store-e2e-security.cjs` (new, Chromium): home → shop → product →
  cart → checkout failure screen → notification centre → FAQ, with hostile
  catalogue fields and a hostile backend error. Journey works, no injected
  script runs, no missing bundles, no page errors. Both tests fail on the
  previous code.
- All 39 previously passing repository tests still pass.
