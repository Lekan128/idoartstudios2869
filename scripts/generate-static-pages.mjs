// Runs after `vite build` (see package.json "postbuild"). This is a client-rendered
// SPA, so without this step every route would serve the same empty shell with the
// homepage's <title>/meta baked into dist/index.html. For each route this writes a
// real HTML file with that page's own <head> AND its rendered body text, so search
// engines and social-share crawlers that don't execute JS still see the real page.
//
// In the browser, main.tsx hydrates this HTML: React adopts it instead of redrawing
// it. Anything that depends on the visitor (a saved order, today's date) renders the
// build's value first and switches straight after; see src/lib/hydration.ts.
//
// Netlify note: this relies on real files taking precedence over the 404 catch-all
// in netlify.toml (Netlify's default behavior — an existing file at the requested
// path is served before any redirect rule runs).

import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { fileURLToPath, pathToFileURL } from "node:url";
import path from "node:path";

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const DIST = path.join(ROOT, "dist");

// The server build of src/entry-server.tsx (see package.json "build"). Each page's
// body is rendered into its HTML so crawlers see the real text without running JS.
const { render } = await import(pathToFileURL(path.join(ROOT, "dist-ssr", "entry-server.js")).href);

const ROOT_DIV = '<div id="root"></div>';

function withBody(html, url) {
  if (!html.includes(ROOT_DIV)) throw new Error(`No ${ROOT_DIV} in the built index.html`);
  // A function replacement, so "$" in page text is never read as a replacement pattern.
  return html.replace(ROOT_DIV, () => `<div id="root">${render(url)}</div>`);
}
const SITE_URL = "https://idoartstudios.com.ng";

function readJson(rel) {
  return JSON.parse(readFileSync(path.join(ROOT, rel), "utf8"));
}

const about = readJson("src/data/about.json");
const spotOn = readJson("src/data/spot-on-caricature.json");
const booking = readJson("src/data/event-booking.json");
const commission = readJson("src/data/commission.json");
const contact = readJson("src/data/contact.json");
const posts = readJson("src/data/posts.json");

function faqJsonLd(faqs) {
  if (!faqs?.length) return null;
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((f) => ({
      "@type": "Question",
      name: f.question,
      acceptedAnswer: { "@type": "Answer", text: f.answer },
    })),
  };
}

function jsonLdScripts(blocks) {
  return blocks
    .filter(Boolean)
    // "<" escaped so CMS text can never close the script tag early.
    .map((b) => `<script type="application/ld+json">${JSON.stringify(b).replace(/</g, "\\u003c")}</script>`)
    .join("\n    ");
}

/**
 * Structured data for the prices page. This is emitted into the *static* head rather
 * than injected by React: the price range and the style questions are exactly what
 * wins "how much does a caricature cost" searches, and a crawler that doesn't run JS
 * would otherwise never see them.
 */
function commissionJsonLd() {
  const prices = commission.pricing.filter((p) => p.price > 0).map((p) => p.price);

  const product = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: "Commissioned Caricature",
    description: commission.seoDescription,
    brand: { "@type": "Brand", name: "I Do Art Studios" },
    image: commission.styles.flatMap((s) => (s.images ?? []).map((i) => `${SITE_URL}${i.image}`)).slice(0, 3),
    offers: {
      "@type": "AggregateOffer",
      priceCurrency: commission.currency,
      lowPrice: Math.min(...prices),
      highPrice: Math.max(...prices),
      offerCount: prices.length,
      availability: "https://schema.org/InStock",
      url: `${SITE_URL}/styles/`,
    },
  };

  return jsonLdScripts([product, faqJsonLd(commission.faqs)]);
}

/** The event page: the service, who it's for, and what each package costs. */
function eventJsonLd() {
  const service = {
    "@context": "https://schema.org",
    "@type": "Service",
    name: spotOn.heading,
    serviceType: "Live caricature entertainment",
    description: spotOn.seoDescription,
    url: `${SITE_URL}/spot-on-caricature/`,
    provider: { "@type": "EntertainmentBusiness", name: "I Do Art Studios", url: `${SITE_URL}/` },
    areaServed: { "@type": "Country", name: "Nigeria" },
    offers: booking.plans
      .filter((p) => p.fullEvent.price > 0)
      .map((p) => ({
        "@type": "Offer",
        name: `${p.name} (full event)`,
        description: p.description,
        price: p.fullEvent.price,
        priceCurrency: booking.currency,
      })),
  };
  return jsonLdScripts([service, faqJsonLd(booking.faqs)]);
}

// Every route here matches an old WordPress URL exactly — these are the pages
// confirmed (via live search results) to be actively ranking, so they need their
// own real meta with zero redirect required at cutover.
const ROUTES = [
  { slug: "about-i-do-art-studios", title: about.seoTitle, description: about.seoDescription },
  { slug: "spot-on-caricature", title: spotOn.seoTitle, description: spotOn.seoDescription, jsonLd: eventJsonLd() },
  // Not a legacy URL — a new page, but it carries the prices, so it gets its own
  // crawlable head and a sitemap entry like the rest.
  { slug: "styles", title: commission.seoTitle, description: commission.seoDescription, jsonLd: commissionJsonLd() },
  // New page: Contact & Book, where the navbar's "Contact / Book" leads.
  { slug: "contact", title: contact.seoTitle, description: contact.seoDescription },
  // The blog and each post get real files too: the catch-all in netlify.toml answers
  // 404 for anything without one, so a post with no file here would be a 404 page.
  {
    slug: "blog",
    title: "Blog | I Do Art Studios",
    description: "Caricature ideas, event stories and gift inspiration from I Do Art Studios in Lagos, Nigeria.",
    // Nothing to index until there are posts — an empty list page is thin content.
    inSitemap: posts.length > 0,
  },
  ...posts.map((post) => ({
    slug: `blog/${post.slug}`,
    title: `${post.title} | I Do Art Studios`,
    description: post.excerpt,
  })),
];

const template = readFileSync(path.join(DIST, "index.html"), "utf8");

const escapeAttr = (text) =>
  String(text).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

function replaceHead(html, meta) {
  // CMS text (post titles especially) can contain quotes that would end the attribute.
  // "$" is doubled so String.replace doesn't read "$&" etc. as a replacement pattern.
  const title = escapeAttr(meta.title).replace(/\$/g, "$$$$");
  const description = escapeAttr(meta.description).replace(/\$/g, "$$$$");
  const { url } = meta;
  let out = html;
  out = out.replace(/<title>.*?<\/title>/s, `<title>${title}</title>`);
  out = out.replace(
    /<meta\s+name="description"\s+content=".*?"\s*\/>/s,
    `<meta name="description" content="${description}" />`,
  );
  out = out.replace(/<link rel="canonical" href=".*?" \/>/, `<link rel="canonical" href="${url}" />`);
  out = out.replace(/<meta property="og:title" content=".*?" \/>/, `<meta property="og:title" content="${title}" />`);
  out = out.replace(
    /<meta\s+property="og:description"\s+content=".*?"\s*\/>/s,
    `<meta property="og:description" content="${description}" />`,
  );
  out = out.replace(/<meta property="og:url" content=".*?" \/>/, `<meta property="og:url" content="${url}" />`);
  out = out.replace(/<meta name="twitter:title" content=".*?" \/>/, `<meta name="twitter:title" content="${title}" />`);
  out = out.replace(
    /<meta\s+name="twitter:description"\s+content=".*?"\s*\/>/s,
    `<meta name="twitter:description" content="${description}" />`,
  );
  return out;
}

for (const route of ROUTES) {
  const url = `${SITE_URL}/${route.slug}/`;
  let html = withBody(replaceHead(template, { title: route.title, description: route.description, url }), `/${route.slug}/`);
  if (route.jsonLd) html = html.replace("</head>", () => `  ${route.jsonLd}\n  </head>`);
  const dir = path.join(DIST, route.slug);
  mkdirSync(dir, { recursive: true });
  writeFileSync(path.join(dir, "index.html"), html);
  console.log(`Generated static page for: /${route.slug}/`);
}

// The homepage last: everything above reads the un-rendered template from this file.
writeFileSync(path.join(DIST, "index.html"), withBody(template, "/"));
console.log("Generated static page for: /");

// 404 page — netlify.toml's catch-all serves this with a 404 status for every unknown
// URL. React still renders the NotFound route; this file just carries a matching head
// (no canonical pointing at the homepage, and noindex for good measure).
const notFound = withBody(replaceHead(template, {
  title: "Page not found | I Do Art Studios",
  description: "This page has moved or no longer exists.",
  url: SITE_URL,
}), "/404/")
  .replace(/\s*<link rel="canonical" href=".*?" \/>/, "")
  .replace(/<meta name="robots" content=".*?" \/>/, '<meta name="robots" content="noindex" />');
writeFileSync(path.join(DIST, "404.html"), notFound);
console.log("Generated 404.html");

// Sitemap — lists every real, indexable URL explicitly so Google doesn't have to
// discover them purely through internal links or a (possibly stale) old sitemap.
const urls = ["/", ...ROUTES.filter((r) => r.inSitemap !== false).map((r) => `/${r.slug}/`)];
const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map((u) => `  <url><loc>${SITE_URL}${u}</loc></url>`).join("\n")}
</urlset>
`;
writeFileSync(path.join(DIST, "sitemap.xml"), sitemap);
console.log(`Generated sitemap.xml with ${urls.length} URLs`);
