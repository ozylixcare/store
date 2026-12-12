/**
 * tools/build-seo.mjs — generate the crawler-facing SEO files from the catalogue.
 *
 *   node tools/build-seo.mjs           # regenerate
 *   node tools/build-seo.mjs --check   # exit 1 if any generated file is stale
 *
 * Inputs (the same data the storefront renders from):
 *   scripts/store-core.js        PRODUCTS
 *   scripts/blog-page.js         BLOGS (only posts with a slug and body are indexable)
 *   content/seo-site-graph.json  Organization / WebSite / LocalBusiness identity
 *   STATIC_PAGES below           titles and descriptions for the fixed pages
 *
 * Outputs:
 *   worker/seo-routes.js   per-route <head> data the edge applies to the shell
 *   sitemap.xml            every indexable URL, with images
 *   index.html             the home page's JSON-LD block (the one data-ozylx-site-graph tag)
 *
 * Product URLs use the storefront's own canonicalProductSlug(): seoSlug first,
 * then the slugified name. The previous hand-written sitemap listed name slugs
 * such as /product/men-s-multivitamin-effervescent-tablet while the page itself
 * declared /product/mens-multivitamin-effervescent-tablet as canonical, so
 * Google was handed URLs that disowned themselves. Old name slugs now 301.
 */
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const ROOT = path.resolve(import.meta.dirname, '..');
const CHECK = process.argv.includes('--check');
const ORIGIN = 'https://www.ozylix.com';
const DEFAULT_IMAGE = '/assets/ozylix-share.jpg';
const HOME_IMAGE = '/assets/ozylix-effervescent-lifestyle.jpg';
// Bump when catalogue or page content changes meaningfully. A fixed date keeps
// --check reproducible; Google only trusts lastmod that tracks real changes.
const LASTMOD = '2026-12-12';

const read = rel => fs.readFileSync(path.join(ROOT, rel), 'utf8');

function extractArray(source, marker) {
  const start = source.indexOf(marker);
  if (start < 0) throw new Error('Could not find ' + marker);
  const open = source.indexOf('[', start);
  let depth = 0, i = open, quote = null;
  for (; i < source.length; i++) {
    const ch = source[i];
    if (quote) {
      if (ch === '\\') { i++; continue; }
      if (ch === quote) quote = null;
      continue;
    }
    if (ch === '"' || ch === "'" || ch === '`') { quote = ch; continue; }
    if (ch === '/' && source[i + 1] === '/') { i = source.indexOf('\n', i); continue; }
    if (ch === '[') depth++;
    if (ch === ']' && --depth === 0) break;
  }
  return vm.runInNewContext('(' + source.slice(open, i + 1) + ')');
}

const slugify = s => String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const canonicalProductSlug = p => slugify(p.seoSlug || p.slug || p.urlSlug || p.name);
const stripHtml = s => String(s || '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();

function clip(text, max) {
  const clean = stripHtml(text);
  if (clean.length <= max) return clean;
  const cut = clean.slice(0, max - 1);
  return cut.slice(0, cut.lastIndexOf(' ')).replace(/[,;:–—-]+$/, '') + '…';
}

const MONTHS = { Jan: '01', Feb: '02', Mar: '03', Apr: '04', May: '05', Jun: '06', Jul: '07', Aug: '08', Sep: '09', Oct: '10', Nov: '11', Dec: '12' };
function isoDate(text) {
  const m = /^([A-Z][a-z]{2})\w* (\d{1,2}), (\d{4})$/.exec(String(text || '').trim());
  return m ? `${m[3]}-${MONTHS[m[1]]}-${m[2].padStart(2, '0')}` : LASTMOD;
}

// ── Fixed pages ──────────────────────────────────────────────────────────────
// Titles stay under ~60 characters and descriptions under ~155 so Google can
// show them whole. `noindex` pages are personal or empty without a session.
const HOME = { name: 'Home', path: '/' };
const STATIC_PAGES = [
  { path: '/', title: 'Glutathione, Biotin & ACV Effervescent Tablets | Ozylix',
    description: 'Buy Glutathione, Biotin, ACV and Vitamin C effervescent tablets online in India. Dissolve, drink, done — direct from the FSSAI licensed maker.',
    priority: true },
  { path: '/shop', name: 'Shop', pageType: 'CollectionPage', title: 'Shop Effervescent Vitamins & Supplements | Ozylix India',
    description: 'Shop Ozylix effervescent tablets, multivitamins, spirulina and moringa supplements. FSSAI licensed, made in Anand, Gujarat and shipped across India.' },
  { path: '/about', name: 'About', pageType: 'AboutPage', title: 'About Ozylix | Supplement Maker in Anand, Gujarat',
    description: 'Ozylix makes effervescent vitamins and nutraceutical supplements in its FSSAI licensed facility in Anand, Gujarat, and sells them direct across India.' },
  { path: '/blog', name: 'Blog', pageType: 'CollectionPage', title: 'Ozylix Blog | Supplement Guides & Company News',
    description: 'Guides to choosing effervescent vitamins in India, how Ozylix makes its supplements in Anand, Gujarat, and how to shop, earn Vita Points and get support.' },
  { path: '/contact', name: 'Contact', pageType: 'ContactPage', title: 'Contact Ozylix | Orders, Products & Wholesale',
    description: 'Contact Ozylix in Anand, Gujarat by phone, WhatsApp or email for product questions, order help and wholesale enquiries across India.' },
  { path: '/faq', name: 'FAQ', pageType: 'FAQPage', title: 'Ozylix FAQs | Products, Orders, Delivery & VitaPoints',
    description: 'Answers about Ozylix products, effervescent tablets, labels, payments, delivery, returns and VitaPoints.', prerendered: true },
  { path: '/advisor', name: 'Supplement Advisor', title: 'Find Your Supplement | Ozylix Advisor',
    description: 'Answer a few quick questions about your goals and routine to see which Ozylix effervescent supplement may suit you. Free, no sign-up needed.' },
  { path: '/vita-points', name: 'Vita Points', title: 'Vita Points Rewards | Ozylix',
    description: 'How Ozylix Vita Points work: earn points on orders, see when they become available and redeem them on your next purchase.' },
  { path: '/download', name: 'Get the App', title: 'Install the Ozylix App | Android, iPhone & Desktop',
    description: 'Add the Ozylix store to your phone or computer home screen for faster ordering, order tracking and offers.' },
  { path: '/shipping', name: 'Shipping Policy', title: 'Shipping & Delivery Policy | Ozylix',
    description: 'Where Ozylix delivers in India, dispatch and delivery times, delivery charges and how to track your order.' },
  { path: '/refund', name: 'Refund Policy', title: 'Returns & Refund Policy | Ozylix',
    description: 'How to request a return, replacement or refund for an Ozylix order, which items qualify and how long refunds take.' },
  { path: '/privacy', name: 'Privacy Policy', title: 'Privacy Policy | Ozylix',
    description: 'What personal data Ozylix collects when you shop, why we collect it, how it is protected and the choices you have.' },
  { path: '/terms', name: 'Terms of Service', title: 'Terms of Service | Ozylix',
    description: 'The terms that apply when you browse ozylix.com, create an account and buy Ozylix products.' },
  { path: '/discount-policy', name: 'Discount Policy', title: 'Discount & Coupon Policy | Ozylix',
    description: 'How Ozylix coupons, offers and pack discounts work, how they combine and the conditions that apply.' },
  { path: '/conduct', name: 'Code of Conduct', title: 'Code of Conduct | Ozylix',
    description: 'The standards Ozylix follows with customers, partners and its team, and how to raise a concern.' },
  { path: '/accessibility', name: 'Accessibility', title: 'Accessibility Statement | Ozylix',
    description: 'How Ozylix works to make its online store usable for everyone, and how to report an accessibility problem.' },
  // Personal pages: indexable shells with nothing to show a crawler.
  { path: '/cart', name: 'Cart', title: 'Your Cart | Ozylix', description: 'Review the items in your Ozylix cart.', noindex: true },
  { path: '/account', name: 'Account', title: 'My Account | Ozylix', description: 'Your Ozylix orders, addresses and Vita Points.', noindex: true },
  { path: '/wishlist', name: 'Wishlist', title: 'My Wishlist | Ozylix', description: 'Products you saved on Ozylix.', noindex: true },
  { path: '/notifications', name: 'Notifications', title: 'Notifications | Ozylix', description: 'Your Ozylix order and offer notifications.', noindex: true },
];

// ── Collect routes ───────────────────────────────────────────────────────────
const siteGraph = JSON.parse(read('content/seo-site-graph.json'));
const products = extractArray(read('scripts/store-core.js'), 'const PRODUCTS = [');
const blogs = extractArray(read('scripts/blog-page.js'), 'const BLOGS');
const cutouts = new Set(fs.readdirSync(path.join(ROOT, 'assets/products/cutouts')).map(f => f.replace(/\.webp$/, '')));

const routes = {};
const sitemap = [];
const redirects = {};

for (const page of STATIC_PAGES) {
  const breadcrumb = page.path === '/' ? [HOME] : [HOME, { name: page.name, path: page.path }];
  routes[page.path] = {
    title: page.title, description: page.description, image: page.path === '/' ? HOME_IMAGE : DEFAULT_IMAGE, breadcrumb,
    ...(page.pageType ? { pageType: page.pageType } : {}),
    ...(page.noindex ? { noindex: true } : {}),
  };
  if (!page.noindex) sitemap.push({ loc: page.path, images: page.path === '/' ? [HOME_IMAGE] : [] });
}

const SHOP = { name: 'Shop', path: '/shop' };
for (const p of [...products].sort((a, b) => (a.position || 99) - (b.position || 99))) {
  if (!p || !p.name || p.hidden || p.active === false) continue;
  const slug = canonicalProductSlug(p);
  const route = '/product/' + slug;
  // Same title openProduct() sets after render, so raw and rendered agree.
  const title = `${p.name} | Ozylix`;
  const image = cutouts.has(String(p.id)) ? `/assets/products/cutouts/${p.id}.webp` : DEFAULT_IMAGE;
  routes[route] = {
    title,
    description: clip(p.metaDescription || p.description, 155),
    image,
    pageType: 'ItemPage',
    breadcrumb: [HOME, SHOP, { name: p.name, path: route }],
  };
  sitemap.push({ loc: route, images: image === DEFAULT_IMAGE ? [] : [image] });
  const nameSlug = slugify(p.name);
  if (nameSlug !== slug) redirects['/product/' + nameSlug] = route;
  redirects['/products/' + slug] = route;
  if (nameSlug !== slug) redirects['/products/' + nameSlug] = route;
}

const BLOG = { name: 'Blog', path: '/blog' };
for (const b of blogs) {
  if (!b || !b.slug || !b.bodyHtml) continue;
  const route = '/blog/' + slugify(b.slug);
  const image = b.img && b.img.startsWith('/') ? b.img : DEFAULT_IMAGE;
  const published = isoDate(b.date);
  routes[route] = {
    title: b.metaTitle || `${b.title} | Ozylix`,
    description: clip(b.metaDescription || b.excerpt, 155),
    image,
    breadcrumb: [HOME, BLOG, { name: b.title, path: route }],
    article: { headline: clip(b.title, 110), datePublished: published, author: b.author || 'Ozylix' },
  };
  sitemap.push({ loc: route, images: [image], lastmod: published > LASTMOD ? published : LASTMOD });
}

// ── Render outputs ───────────────────────────────────────────────────────────
const outputs = {};

outputs['worker/seo-routes.js'] = `// GENERATED by tools/build-seo.mjs — do not edit by hand.
// Change scripts/store-core.js, scripts/blog-page.js, content/seo-site-graph.json
// or STATIC_PAGES in the build script, then run: node tools/build-seo.mjs
export const ORIGIN = ${JSON.stringify(ORIGIN)};
export const DEFAULT_IMAGE = ${JSON.stringify(DEFAULT_IMAGE)};
export const SITE_GRAPH = ${JSON.stringify(siteGraph, null, 2)};
export const SEO_ROUTES = ${JSON.stringify(routes, null, 2)};
export const SEO_REDIRECTS = ${JSON.stringify(redirects, null, 2)};
`;

const xmlEsc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
outputs['sitemap.xml'] = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
  <!-- Generated by tools/build-seo.mjs from the live product catalogue and
       blog posts. Do not edit by hand. Personal pages (cart, account,
       wishlist, notifications) are noindex and deliberately absent. -->
${sitemap.map(u => `  <url>
    <loc>${xmlEsc(ORIGIN + u.loc)}</loc>
    <lastmod>${u.lastmod || LASTMOD}</lastmod>${u.images.map(img => `
    <image:image><image:loc>${xmlEsc(ORIGIN + img)}</image:loc></image:image>`).join('')}
  </url>`).join('\n')}
</urlset>
`;

// The route table must be on disk before seo-head.js (which imports it) loads.
if (!CHECK) fs.writeFileSync(path.join(ROOT, 'worker/seo-routes.js'), outputs['worker/seo-routes.js']);

// The home page is served straight from index.html without the edge rewrite,
// so its JSON-LD block is written into the file itself.
const { graphScript } = await import(new URL('../worker/seo-head.js', import.meta.url));
const indexHtml = read('index.html');
const blockPattern = /<script type="application\/ld\+json"(?: data-ozylx-site-graph="1")?>[\s\S]*?<\/script>/;
if (!blockPattern.test(indexHtml)) throw new Error('index.html has no JSON-LD block to replace');
outputs['index.html'] = indexHtml.replace(blockPattern, () => graphScript({ path: '/', ...routes['/'] }));

let stale = [];
for (const [rel, content] of Object.entries(outputs)) {
  const file = path.join(ROOT, rel);
  const current = fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : null;
  if (current === content) { if (rel === 'worker/seo-routes.js' && !CHECK) console.log('wrote ' + rel); continue; }
  if (CHECK) stale.push(rel);
  else { fs.writeFileSync(file, content); console.log('wrote ' + rel); }
}
if (CHECK && stale.length) {
  console.error('SEO files are stale — run node tools/build-seo.mjs:\n  ' + stale.join('\n  '));
  process.exit(1);
}
console.log(`${Object.keys(routes).length} routes, ${sitemap.length} sitemap URLs, ${Object.keys(redirects).length} redirects`);
