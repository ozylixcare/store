/**
 * Ozylix — routing shim for Cloudflare Workers static assets.
 *
 * The storefront is one index.html single-page app. Cloudflare serves any real
 * file straight from the edge WITHOUT invoking this Worker, so this code only
 * runs for paths that do not exist on disk: the SPA's own routes, and genuine
 * 404s. Images, sw.js, manifest.json etc. never touch it.
 *
 * Why this exists rather than a `_redirects` file:
 * `_redirects` used to carry these routes, but wrangler's own parser rejects the
 * one that mattered most:
 *
 *   Found 1 invalid redirect rule:
 *   > Infinite loop detected in this rule and has been ignored.
 *       at _redirects:29 | /product/*   /index.html  200
 *
 * A `200` rewrite whose target is itself served by the asset server re-enters
 * the rule, so Cloudflare drops it. That silently took out all 16 product URLs —
 * the entire reason for moving off GitHub Pages, where 22 of 23 sitemap URLs
 * returned 404. `_redirects` was removed rather than left half-working, so
 * routing has exactly one source of truth: this file.
 *
 * Keep SPA_ROUTES in step with `_validPages` in scripts/auth-core.js (search
 * for `const _validPages`). A route listed here but missing there renders the home
 * page under a different URL — a soft 404, which is worse than a real one.
 */

const SPA_ROUTES = new Set([
  '/shop',
  '/blog',
  '/blog/*',
  '/about',
  '/contact',
  '/faq',
  '/advisor',
  '/account',
  '/b2b', // index.html forwards this on to the Ozylix corporate site
  '/wishlist',
  // ── Added Aug 2026 ───────────────────────────────────────────────────────
  // These had drifted out of step with the SPA. showPage() pushes '/' + page
  // into the address bar for every one of them, so the URL a customer ends up
  // holding — bookmarked, refreshed on flaky mobile data, or pasted to someone
  // else — was a URL this Worker answered with a hard 404. The page rendered
  // fine right up until the moment anyone reloaded it.
  '/cart',
  '/notifications',
  '/privacy',
  '/terms',
  '/shipping',
  '/refund',
  '/accessibility',
  '/download',
  '/vita-points',
  '/conduct',
  '/discount-policy',
]);

// Customer-facing product URLs are singular. The plural form is accepted only
// as a legacy inbound route so the SPA can replace it with /product/<slug>.
// Bare routes and nested paths are not shapes the app produces.
const PRODUCT_PATH = /^\/(?:product|products)\/[^/]+$/;

function isSpaPath(pathname) {
  const path = pathname.length > 1 ? pathname.replace(/\/+$/, '') : pathname;
  if (SPA_ROUTES.has(path)) return true;
  if (PRODUCT_PATH.test(path)) return true;
  // Wildcard entries like '/blog/*' match any path sharing that prefix.
  for (const route of SPA_ROUTES) {
    if (route.endsWith('/*') && path.startsWith(route.slice(0, -1)) && path.length > route.length - 2) {
      return true;
    }
  }
  return false;
}

// The admin panel has its own hostname. Without this it is simply another
// Custom Domain on the same Worker, so back.ozylix.com would serve a second
// complete copy of the storefront — duplicate content for Google, under a name
// that is meant to be private.
const ADMIN_HOST = 'back.ozylix.com';
// Keep the admin shell off enumerable default paths. This is not a substitute
// for authentication; it reduces automated discovery and brute-force noise.
const ADMIN_SECRET_PATH = '/ops-console-8f3d2c.html';
const ADMIN_ENTRY = new Set([ADMIN_SECRET_PATH]);
// This repository is public, so the default path above is not a secret. Set
// the ADMIN_ENTRY_PATH Worker variable (e.g. /ops-<random>.html) and the
// admin panel answers only there; the default path then returns 404.
function adminEntryPath(env) {
  const configured = env && typeof env.ADMIN_ENTRY_PATH === 'string' ? env.ADMIN_ENTRY_PATH.trim() : '';
  return /^\/[A-Za-z0-9._-]{12,128}$/.test(configured) ? configured : ADMIN_SECRET_PATH;
}
const ADMIN_LEGACY_PATHS = new Set(['/','/admin','/admin/','/admin.html']);
const PUBLIC_LEGACY_ADMIN_PATHS = new Set(['/admin','/admin/','/admin.html']);
const ADMIN_CSP = "default-src 'none'; script-src 'self' 'unsafe-inline' https://www.googletagmanager.com https://accounts.google.com https://cdnjs.cloudflare.com https://sdk.cashfree.com; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' data: blob: https://syayxfxyqnnvmvrjoxyw.supabase.co https://frwsjgrrtzhjfflcdjjs.supabase.co https://wyvpuafzirwlwweifzao.supabase.co https://i.ibb.co https://ozylix.imgbb.com https://images.unsplash.com; media-src 'self' blob: https://syayxfxyqnnvmvrjoxyw.supabase.co https://frwsjgrrtzhjfflcdjjs.supabase.co https://wyvpuafzirwlwweifzao.supabase.co; connect-src 'self' https://backend-s7ih.onrender.com https://syayxfxyqnnvmvrjoxyw.supabase.co https://frwsjgrrtzhjfflcdjjs.supabase.co https://wyvpuafzirwlwweifzao.supabase.co https://accounts.google.com https://www.googleapis.com https://analytics.google.com https://sdk.cashfree.com; frame-src 'self' https://accounts.google.com; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none';";

// Never let the admin hostname into a search index, whatever it serves.
function noIndex(res) {
  const headers = new Headers(res.headers);
  headers.set('X-Robots-Tag', 'noindex, nofollow');
  headers.set('Cache-Control', 'no-store, private, max-age=0');
  headers.set('Strict-Transport-Security', 'max-age=31536000; includeSubDomains; preload');
  headers.set('X-Frame-Options', 'DENY');
  headers.set('Content-Security-Policy', ADMIN_CSP);
  headers.set('X-Content-Type-Options', 'nosniff');
  headers.set('Referrer-Policy', 'no-referrer');
  headers.set('Permissions-Policy', 'camera=(), microphone=(), geolocation=(), payment=()');
  headers.set('Cross-Origin-Opener-Policy', 'same-origin');
  return new Response(res.body, { status: res.status, headers });
}

async function serveAdmin(request, env, url) {
  const path = url.pathname.length > 1 ? url.pathname.replace(/\/+$/, '') : url.pathname;

  // Device preview uses public storefront HTML on the admin origin so draft
  // styling and content can be inspected without cross-origin DOM access.
  // Only these preview documents permit same-origin framing. Admin pages
  // retain DENY, and deployment files under /tools remain inaccessible.
  if (path === '/store-preview' || (url.searchParams.get('storePreview') === '1' && (path === '/' || isSpaPath(path)))) {
    const asset = path === '/store-preview' ? '/admin-device-preview.html' : '/';
    const page = await env.ASSETS.fetch(new URL(asset,url));
    const response = noIndex(new Response(page.body,{status:page.status,headers:page.headers}));
    const headers = new Headers(response.headers);
    headers.set('X-Frame-Options','SAMEORIGIN');
    headers.set('Content-Security-Policy',ADMIN_CSP.replace("frame-ancestors 'none'","frame-ancestors 'self'"));
    return new Response(response.body,{status:response.status,headers});
  }

  if (path === adminEntryPath(env)) {
    const page = await env.ASSETS.fetch(new URL('/admin.html', url));
    return noIndex(new Response(page.body, { status: 200, headers: page.headers }));
  }

  // Real files still resolve, because admin.html pulls in scripts/invoice-renderer.js,
  // the logo and so on. Anything else — storefront routes in particular — is
  // left to 404 here rather than serving the shop under the admin name.
  return noIndex(await env.ASSETS.fetch(request));
}

import { isApiRequest, handleApiRequest, publicMedia } from './api-proxy.js';
import { isPrivateAsset, isAdminAsset } from './private-assets.js';

import { isCdnRequest, handleCdnRequest } from './image-cdn.js';
import { applySeo, seoRouteFor } from './seo-head.js';
import { SEO_REDIRECTS } from './seo-routes.js';

// ── Performance: edge-cached site-media JSON (Aug 2026) ──────────────────────
// The storefront fetches /api/site-media from the Render backend on every page
// load before it can render the offer banners. On a cold Render container that
// call costs ~1.9s — the single biggest LCP delay for first-time visitors.
// The map is public (no auth), changes only when an admin uploads/replaces a
// site image, and the admin panel already re-applies the map live after an
// upload completes — so a 60s edge cache with 1-year stale-while-revalidate is
// safe: visitors always get a copy within a minute of an admin change, and the
// upload hook refreshes their page instantly anyway.
//
// When an admin changes a site image, POST /api/admin/invalidate-cache is
// called by the backend hook (see backend) — it purges this key from the edge
// so the freshest map is re-fetched.
const SITE_MEDIA_URL = 'https://backend-s7ih.onrender.com/api/site-media';
const SITE_MEDIA_EDGE_TTL = 60; // seconds — admin changes visible within 1 min
const SITE_MEDIA_STALE_TTL = 31536000; // serve stale up to 1 year while refreshing
const SITE_MEDIA_CACHE_KEY = new Request('https://ozylix-cdn/edge/site-media-backend-s7ih-v2', { method: 'GET' });

// Response-level protections for Worker-generated public pages and JSON. The
// matching _headers file covers static assets that bypass this Worker.
const PUBLIC_CSP = "default-src 'none'; script-src 'self' 'unsafe-inline' https://www.googletagmanager.com https://accounts.google.com https://connect.facebook.net https://sdk.cashfree.com https://static.cloudflareinsights.com; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com https://accounts.google.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' data: blob: https://www.ozylix.com https://ozylix.com https://www.facebook.com https://i.ibb.co https://ozylix.imgbb.com https://images.unsplash.com; manifest-src 'self'; worker-src 'self'; media-src 'self' blob: https://www.ozylix.com https://ozylix.com; connect-src 'self' https://static.cloudflareinsights.com https://cloudflareinsights.com https://sdk.cashfree.com https://www.googletagmanager.com https://www.facebook.com https://connect.facebook.net https://*.gokwik.co https://gkx.gokwik.co https://www.google-analytics.com https://region1.google-analytics.com https://www.googleapis.com https://oauth2.googleapis.com https://openidconnect.googleapis.com https://accounts.google.com https://api.cashfree.com https://sandbox.cashfree.com; frame-src 'self' https://www.googletagmanager.com https://accounts.google.com https://content.googleapis.com https://oauth2.googleapis.com https://*.gokwik.co https://sdk.cashfree.com https://api.cashfree.com https://sandbox.cashfree.com https://payments.cashfree.com https://payments-test.cashfree.com; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'self';";

// Cloudflare can otherwise replace the repository file with its managed
// Content-Signals policy. Keep one authoritative crawler policy at the Worker.
// /scripts/ and /api/site-media must stay crawlable: the storefront is
// rendered by those scripts, and Google cannot render (or index) a page whose
// JavaScript robots.txt forbids it to fetch. Blocking /scripts/ here is what
// left Google with little more than the bare home page. Admin bundles are
// already 404 on the public hosts, so allowing /scripts/ exposes nothing new.
// Personal pages (cart, account, ...) use a noindex meta tag instead of a
// Disallow, because a disallowed URL can still be indexed from links while
// the noindex is never seen.
const ROBOTS_TXT = `User-agent: *\nAllow: /\nAllow: /api/site-media\nDisallow: /api/\nDisallow: /admin\nDisallow: /admin.html\nDisallow: /_page_\nDisallow: /tools/\nDisallow: /platform_review_report.md\n\nSitemap: https://www.ozylix.com/sitemap.xml\n`;

function publicHeaders(res) {
  const headers = new Headers(res.headers);
  headers.set('Strict-Transport-Security', 'max-age=31536000; includeSubDomains; preload');
  headers.set('X-Content-Type-Options', 'nosniff');
  headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  headers.set('Permissions-Policy', 'camera=(), microphone=(), geolocation=(), payment=()');
  headers.set('X-Frame-Options', 'SAMEORIGIN');
  headers.set('Content-Security-Policy', PUBLIC_CSP);
  // Isolates the storefront's browsing context from cross-origin windows it
  // did not open, while keeping the Google sign-in popup able to report back.
  headers.set('Cross-Origin-Opener-Policy', 'same-origin-allow-popups');
  headers.set('X-Permitted-Cross-Domain-Policies', 'none');
  return new Response(res.body, { status: res.status, statusText: res.statusText, headers });
}

// In-memory map cache: survives for the lifetime of the isolate, which is
// where almost all repeat traffic actually lands (one isolate serves thousands
// of requests). Measured in production: the Cloudflare Cache API entries this
// Worker writes are never re-readable by later requests (cache.match always
// misses), so an in-process cache is the reliable hot path. Cold origin fetch
// happens at most once per isolate lifetime instead of once per minute.
const smInMem = { body: null, headers: null, expiry: 0 };
let smPending = null;

async function handleSiteMedia() {
  const now = Date.now();
  if (smInMem.body !== null && smInMem.expiry > now) {
    return publicHeaders(new Response(smInMem.body, {
      status: 200,
      headers: {
        'Content-Type': 'application/json',
        'Cache-Control': `public, max-age=${SITE_MEDIA_EDGE_TTL}, stale-while-revalidate=${SITE_MEDIA_STALE_TTL}`,
        'Access-Control-Allow-Origin': '*',
        'X-Edge-Age': String(Math.floor((now - smInMem.storedAt) / 1000)),
      },
    }));
  }

  // Collapse cold and expired-cache bursts into one public origin request.
  // Each caller gets its own response stream; only sanitized media is shared.
  if (!smPending) {
    const task = Promise.resolve().then(refreshSiteMedia);
    smPending = task;
    task.finally(() => { if (smPending === task) smPending = null; }).catch(() => {});
  }
  return (await smPending).clone();
}

async function refreshSiteMedia() {
  try {
    const r = await fetch(SITE_MEDIA_URL, {
      headers: { Accept: 'application/json' },
      signal: AbortSignal.timeout(10000),
      cf: {
        // Deterministic key in the zone cache so every visitor shares one
        // entry, and cf cacheTtl applies even though the origin (Render) is
        // not itself behind Cloudflare.
        cacheKey: SITE_MEDIA_CACHE_KEY.url,
        cacheTtl: SITE_MEDIA_EDGE_TTL,
        cacheEverything: true,
      },
    });
    if (!r.ok) throw new Error('backend ' + r.status);
    const body = await r.text();
    // Validate it's actually JSON before caching.
    const sanitizedBody = JSON.stringify(publicMedia(JSON.parse(body)));
    smInMem.body = sanitizedBody;
    smInMem.headers = {
      'Content-Type': 'application/json',
      'Cache-Control': `public, max-age=${SITE_MEDIA_EDGE_TTL}, stale-while-revalidate=${SITE_MEDIA_STALE_TTL}`,
      'Access-Control-Allow-Origin': '*',
    };
    smInMem.storedAt = Date.now();
    smInMem.expiry = smInMem.storedAt + SITE_MEDIA_EDGE_TTL * 1000;
    return publicHeaders(new Response(sanitizedBody, { status: 200, headers: smInMem.headers }));
  } catch (e) {
    // Render is down or slow — fail loudly so the storefront keeps its
    // hard-coded defaults instead of painting broken banner URLs.
    return publicHeaders(new Response(JSON.stringify({ error: 'site-media unavailable' }), {
      status: 502,
      headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*', 'Cache-Control': 'no-store' },
    }));
  }
}

// The apex is a redirect, not a second copy of the site.
//
// ozylix.com resolved to GitHub Pages, which does not read _headers at all —
// so the apex served the storefront with no CSP, no HSTS, no X-Frame-Options
// and none of the caching rules, while www had all of them. Two versions of
// the same shop with different security postures, and the weaker one is the
// address people type.
//
// Everything canonical already points at www: the <link rel=canonical>, the
// sitemap, the structured data in seo-core.js. So the apex becomes a permanent
// redirect rather than a second origin — one place serving the site, one set
// of headers, and the link equity consolidated instead of split.
//
// 301 and not 302: this is permanent, and search engines should treat it that
// way. The path, query and hash are preserved so a shared apex deep link still
// lands where it was meant to.
const APEX_HOST = 'ozylix.com';
const CANONICAL_HOST = 'www.ozylix.com';

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);

    if (isPrivateAsset(url.pathname) || (url.hostname !== ADMIN_HOST && isAdminAsset(url.pathname))) {
      return new Response('Not found', { status: 404, headers: { 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' } });
    }

    // Enforce transport security at the Worker edge. HSTS only protects
    // repeat visitors; first-time HTTP requests must receive a redirect.
    if (url.protocol === 'http:') {
      url.protocol = 'https:';
      return Response.redirect(url.toString(), 301);
    }

    const normalizedPath = url.pathname.replace(/\/+$/, '') || '/';
    if (url.hostname !== ADMIN_HOST && PUBLIC_LEGACY_ADMIN_PATHS.has(normalizedPath)) {
      return new Response('Not found', { status: 404, headers: { 'Cache-Control': 'no-store' } });
    }

    // Preserve old bookmarks and footer links while keeping /privacy as the
    // single canonical policy URL used by security.txt and the sitemap.
    if (url.hostname !== ADMIN_HOST && normalizedPath === '/privacy-policy') {
      url.pathname = '/privacy';
      return publicHeaders(Response.redirect(url.toString(), 301));
    }

    if (url.hostname === APEX_HOST) {
      url.hostname = CANONICAL_HOST;
      return Response.redirect(url.toString(), 301);
    }

    if (url.pathname === '/robots.txt') {
      return publicHeaders(new Response(ROBOTS_TXT, {
        status: 200,
        headers: {
          'Content-Type': 'text/plain; charset=utf-8',
          'Cache-Control': 'public, max-age=3600',
        },
      }));
    }

    if (isApiRequest(url.pathname) && url.pathname !== '/api/site-media') {
      return handleApiRequest(request);
    }

    // Public, edge-cached site-media map (see handleSiteMedia doc block).
    if (url.pathname === '/api/site-media') {
      return handleSiteMedia();
    }

    // Edge image CDN: /cdn-storage/<bucket>/<path> is fetched once from
    // Supabase Storage and cached at the edge forever, so image delivery
    // costs Supabase egress only on the very first request. Real files
    // (favicon, logo etc.) still serve from disk; see worker/image-cdn.js.
    if (isCdnRequest(url.pathname)) {
      return handleCdnRequest(request, ctx);
    }

    if (url.hostname.toLowerCase() === ADMIN_HOST) {
      const adminPath = url.pathname.length > 1 ? url.pathname.replace(/\/+$/, '') : url.pathname;
      if (url.searchParams.get('storePreview') === '1' && (adminPath === '/' || isSpaPath(adminPath))) return serveAdmin(request,env,url);
      if (ADMIN_LEGACY_PATHS.has(adminPath)) {
        // With a private entry path configured, guessable paths must not
        // redirect to it, or the redirect itself would reveal it.
        if (adminEntryPath(env) !== ADMIN_SECRET_PATH) return noIndex(new Response('Not found', { status: 404 }));
        const target = new URL(adminEntryPath(env), url);
        return noIndex(Response.redirect(target.toString(), 302));
      }
      return serveAdmin(request, env, url);
    }

    if (url.pathname.endsWith('/index.html') && isSpaPath(url.pathname.slice(0,-11))) {
      url.pathname = url.pathname.slice(0,-11) || '/';
      return publicHeaders(Response.redirect(url.toString(),301));
    }

    // One URL per page. Old product name slugs (which the previous sitemap
    // listed) and the legacy plural /products/ path move permanently to the
    // canonical /product/<slug>, and a trailing slash is dropped so /shop and
    // /shop/ are not two copies of the same page. /faq/ is the real
    // prerendered file and stays as it is.
    const redirectTo = Object.prototype.hasOwnProperty.call(SEO_REDIRECTS, normalizedPath.toLowerCase())
      ? SEO_REDIRECTS[normalizedPath.toLowerCase()] : null;
    if (redirectTo && redirectTo !== url.pathname) {
      url.pathname = redirectTo;
      return publicHeaders(Response.redirect(url.toString(), 301));
    }
    if (url.pathname.length > 1 && url.pathname.endsWith('/') && normalizedPath !== '/faq' && isSpaPath(normalizedPath)) {
      url.pathname = normalizedPath;
      return publicHeaders(Response.redirect(url.toString(), 301));
    }

    if (isSpaPath(url.pathname)) {
      // Serve the app shell while keeping the visitor's URL and a 200, so the
      // page is indexable. index.html reads location.pathname on boot and opens
      // the matching page or product.
      // FAQ answers and metadata are available to crawlers before JavaScript.
      const isFaq = normalizedPath === '/faq';
      const assetPath = isFaq ? '/faq/' : '/';
      const shell = await env.ASSETS.fetch(new URL(assetPath, url));
      const route = isFaq ? null : seoRouteFor(normalizedPath);
      if (!route || !shell.ok || request.method === 'HEAD') {
        return publicHeaders(new Response(shell.body, { status: shell.status, headers: shell.headers }));
      }
      // Give this URL its own title, description, canonical, social tags and
      // structured data in the HTML itself, before any JavaScript runs.
      const headers = new Headers(shell.headers);
      headers.delete('Content-Length');
      headers.delete('ETag');
      headers.set('Content-Type', 'text/html; charset=utf-8');
      const html = applySeo(await shell.text(), route);
      return publicHeaders(new Response(html, { status: 200, headers }));
    }

    // Real asset, or nothing — in which case not_found_handling serves 404.html
    // with a genuine 404 status.
    return publicHeaders(await env.ASSETS.fetch(request));
  },
};

// Exported for the local routing test; ignored by the Workers runtime.
export { isSpaPath, ADMIN_HOST, ADMIN_ENTRY, handleSiteMedia, PUBLIC_CSP };



