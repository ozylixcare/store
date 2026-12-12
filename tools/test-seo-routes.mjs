// Crawler-facing SEO: per-URL head, structured data, redirects, robots and sitemap.
//   node tools/test-seo-routes.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
import storefront from '../worker/index.js';
import { SEO_ROUTES, SEO_REDIRECTS } from '../worker/seo-routes.js';

const root = new URL('..', import.meta.url);
const shell = fs.readFileSync(new URL('index.html', root), 'utf8');
const env = { ASSETS: { fetch: async input => {
  const path = new URL(input.url || input).pathname;
  return path === '/' ? new Response(shell, { headers: { 'Content-Type': 'text/html' } }) : new Response('Not found', { status: 404 });
} } };
const get = path => storefront.fetch(new Request('https://www.ozylix.com' + path), env, {});
const one = (html, re) => { const m = html.match(re); assert.ok(m, 'missing ' + re); return m[1]; };
const graphOf = html => JSON.parse(one(html, /<script type="application\/ld\+json" data-ozylx-site-graph="1">([\s\S]*?)<\/script>/));

// 1. Generated files are in step with the catalogue.
execFileSync(process.execPath, [new URL('build-seo.mjs', import.meta.url).pathname, '--check'], { stdio: 'pipe' });

// 2. Home HTML ships valid JSON-LD (it had no @context before, so Google ignored all of it).
const home = graphOf(shell);
assert.equal(home['@context'], 'https://schema.org');
const ids = home['@graph'].map(n => n['@id']);
assert.equal(new Set(ids).size, ids.length, 'no duplicate @id');
assert.ok(home['@graph'].some(n => [].concat(n['@type']).includes('Organization')));
assert.ok(home['@graph'].some(n => n['@type'] === 'WebSite'));
assert.match(one(shell, /<meta property="og:image" content="([^"]*)">/), /ozylix-effervescent-lifestyle\.jpg$/);
assert.ok(fs.existsSync(new URL('assets/ozylix-effervescent-lifestyle.jpg', root)));

// 3. Every SPA route answers with its own title, description, canonical and graph.
const titles = new Set();
for (const [path, route] of Object.entries(SEO_ROUTES)) {
  if (path === '/' || path === '/faq') continue;
  const res = await get(path);
  assert.equal(res.status, 200, path);
  const html = await res.text();
  const url = 'https://www.ozylix.com' + path;
  assert.equal(one(html, /<link rel="canonical" href="([^"]*)">/), url, path + ' canonical');
  assert.equal(one(html, /<meta property="og:url" content="([^"]*)">/), url);
  assert.equal(one(html, /<link rel="alternate" hreflang="x-default" href="([^"]*)">/), url);
  assert.ok(one(html, /<title>([^<]*)<\/title>/).length > 10);
  titles.add(one(html, /<title>([^<]*)<\/title>/));
  const graph = graphOf(html)['@graph'];
  const page = graph.find(n => n['@id'] === url + '#webpage');
  assert.ok(page, path + ' WebPage');
  const crumbs = graph.find(n => n['@type'] === 'BreadcrumbList');
  assert.equal(crumbs.itemListElement.at(-1).item, url, path + ' breadcrumb ends on itself');
  const robots = one(html, /<meta name="robots" content="([^"]*)">/);
  assert.equal(/noindex/.test(robots), !!route.noindex, path + ' robots');
  if (route.article) assert.ok(graph.some(n => n['@type'] === 'BlogPosting'), path + ' BlogPosting');
}
assert.equal(titles.size, Object.keys(SEO_ROUTES).length - 2, 'every route has a unique title');

// 4. Old product slugs and trailing slashes 301 to the canonical URL.
for (const [from, to] of Object.entries(SEO_REDIRECTS)) {
  const res = await get(from);
  assert.equal(res.status, 301, from);
  assert.equal(res.headers.get('Location'), 'https://www.ozylix.com' + to);
}
assert.equal((await get('/product/men-s-multivitamin-effervescent-tablet')).headers.get('Location'),
  'https://www.ozylix.com/product/mens-multivitamin-effervescent-tablet');
assert.equal((await get('/shop/')).headers.get('Location'), 'https://www.ozylix.com/shop');

// 5. robots.txt lets Google fetch the JavaScript that renders the store.
const robots = await (await get('/robots.txt')).text();
assert.ok(!/Disallow: \/scripts/.test(robots), 'scripts are crawlable');
assert.ok(/Allow: \/api\/site-media/.test(robots));
assert.ok(/Sitemap: https:\/\/www\.ozylix\.com\/sitemap\.xml/.test(robots));
assert.equal(fs.readFileSync(new URL('robots.txt', root), 'utf8').replace(/^#.*\n/gm, ''), robots.replace(/\n\nSitemap/, '\n\nSitemap'));

// 6. Sitemap: every indexable route, nothing noindex, every URL a 200 (no redirects).
const sitemap = fs.readFileSync(new URL('sitemap.xml', root), 'utf8');
const locs = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => m[1]);
const indexable = Object.entries(SEO_ROUTES).filter(([, r]) => !r.noindex).map(([p]) => 'https://www.ozylix.com' + p);
assert.deepEqual([...locs].sort(), [...indexable].sort());
for (const loc of locs) {
  const path = new URL(loc).pathname;
  if (path === '/' || path === '/faq') continue;
  assert.equal((await get(path)).status, 200, loc);
}
console.log(`PASS: ${Object.keys(SEO_ROUTES).length} routes, ${locs.length} sitemap URLs, ${Object.keys(SEO_REDIRECTS).length} redirects`);
