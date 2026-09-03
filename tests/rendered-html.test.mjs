import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

async function render(pathname) {
  const workerUrl = new URL("../dist/server/index.js", import.meta.url);
  workerUrl.searchParams.set("test", `${process.pid}-${Date.now()}-${pathname}`);
  const { default: worker } = await import(workerUrl.href);
  return worker.fetch(
    new Request(`http://localhost${pathname}`, { headers: { accept: "text/html" } }),
    {
      ASSETS: {
        fetch: async () => new Response("Not found", { status: 404 }),
      },
    },
    {
      waitUntil() {},
      passThroughOnException() {},
    },
  );
}

test("server-renders the LUMIÈRE homepage", async () => {
  const response = await render("/");
  assert.equal(response.status, 200);
  assert.match(response.headers.get("content-type") ?? "", /^text\/html\b/i);
  const html = await response.text();
  assert.match(html, /LUMIÈRE/u);
  assert.match(html, /Woven in light/);
  assert.match(html, /Before she wears the light, she makes it/);
  assert.match(html, /fashion-stage/);
  assert.match(html, /Spatial edit 01/);
  assert.match(html, /Astra Opal Sculpted Mini/);
  assert.match(html, /data-header-theme="dark"/);
  assert.match(html, /application\/ld\+json/);
  assert.match(html, /https:\/\/schema\.org/);
  assert.match(html, /Skip cinematic showcase/);
  assert.match(html, /Full-length view of the Astra Opal Sculpted Mini/);
  assert.match(html, /Ethnic, without nostalgia/);
  assert.doesNotMatch(html, /codex-preview|Your site is taking shape/);
});

test("world-class discovery, product confidence, and crawl controls stay source-controlled", async () => {
  const [search, detail, productRoute, sitemap, checkoutRoute, cartRoute, successRoute] = await Promise.all([
    readFile(new URL("../components/predictive-search.tsx", import.meta.url), "utf8"),
    readFile(new URL("../components/product-detail-view.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/product/[slug]/page.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/sitemap.xml/route.ts", import.meta.url), "utf8"),
    readFile(new URL("../app/checkout/page.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/cart/page.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/order/success/page.tsx", import.meta.url), "utf8"),
  ]);

  assert.match(search, /role="combobox"/);
  assert.match(search, /aria-autocomplete="list"/);
  assert.match(search, /trackCommerceEvent\("search"/);
  assert.match(detail, /Atelier fit note/);
  assert.match(detail, /Check delivery/);
  assert.match(detail, /product-lightbox/);
  assert.match(productRoute, /"@type": "Product"/);
  assert.match(productRoute, /isStorefrontLaunchReady\(\)/);
  assert.match(productRoute, /priceCurrency: "INR"/);
  assert.match(sitemap, /getPublishedProductSlugs\(controller\.signal\)/);
  assert.match(sitemap, /getCollections\(controller\.signal\)/);
  assert.match(sitemap, /Promise\.allSettled/);
  assert.match(sitemap, /static-fallback/);
  assert.doesNotMatch(sitemap, /path: "\/search"/);
  assert.match(checkoutRoute, /robots: \{ index: false, follow: false \}/);
  assert.match(cartRoute, /robots: \{ index: false, follow: true \}/);
  assert.match(successRoute, /robots: \{ index: false, follow: false \}/);
});

test("server-renders commerce and editorial routes", async () => {
  for (const pathname of [
    "/shop",
    "/collections/suit-sets",
    "/collections/dresses",
    "/collections/gen-z-edit",
    "/product/noor-zari-straight-suit",
    "/product/aurelia-wine-sculpted-midi",
    "/product/astra-opal-sculpted-mini",
    "/story",
    "/help",
  ]) {
    const response = await render(pathname);
    assert.equal(response.status, 200, pathname);
    const html = await response.text();
    assert.match(html, /LUMIÈRE/u, pathname);
  }
});

test("catalogue shell keeps every department and an explicit API fallback", async () => {
  const response = await render("/shop?sort=newest");
  assert.equal(response.status, 200);
  const html = await response.text();
  assert.match(html, /Curated wardrobe \/ (?:<!-- -->)?48(?:<!-- -->)? looks/);
  assert.match(html, /Dresses/);
  assert.match(html, /Denim/);
  assert.match(html, /Tailoring/);
  assert.match(html, /Gen Z/);
  assert.match(html, /shop-mega-menu-trigger/);
  assert.match(html, /catalogue-empty-state/);
  assert.match(html, /The edit is being relit/);
  assert.match(html, /The LUMIÈRE catalogue is temporarily unavailable/u);
  assert.match(html, /Try the catalogue again/);
});

test("collection routes retain active navigation and an accessible API fallback", async () => {
  const response = await render("/collections/denim");
  assert.equal(response.status, 200);
  const html = await response.text();
  assert.match(html, /aria-current="page"[^>]*>[\s\S]*Denim/);
  assert.match(html, /catalogue-empty-state/);
  assert.match(html, /The edit is being relit/);
  assert.match(html, /role="alert"/);
});

test("static campaign frames stay complete while API routes fail safely", async () => {
  const home = await render("/");
  assert.equal(home.status, 200);
  const homeHtml = await home.text();
  assert.match(homeHtml, /thread-film-frame--full-look/);
  assert.match(homeHtml, /thread-film-frame-model/);
  assert.match(homeHtml, /data-hero-autoplay-media/);
  assert.match(homeHtml, /hero-autoplay-desktop-v1\.mp4/);
  assert.match(homeHtml, /hero-autoplay-desktop-v1\.webm/);
  assert.match(homeHtml, /hero-autoplay-mobile-v1\.mp4/);
  assert.match(homeHtml, /hero-autoplay-mobile-v1\.webm/);
  assert.ok(
    homeHtml.indexOf("hero-autoplay-desktop-v1.mp4") <
      homeHtml.indexOf("hero-autoplay-desktop-v1.webm"),
    "Desktop H.264 must precede WebM for Safari/WebKit fallback safety",
  );
  assert.ok(
    homeHtml.indexOf("hero-autoplay-mobile-v1.mp4") <
      homeHtml.indexOf("hero-autoplay-mobile-v1.webm"),
    "Mobile H.264 must precede WebM for Safari/WebKit fallback safety",
  );
  assert.match(homeHtml, /data-hero-control="skip"/);
  assert.match(homeHtml, /final-campaign-backdrop/);
  assert.match(homeHtml, /final-campaign-model/);
  assert.match(homeHtml, /final-campaign-positioner/);

  const collection = await render("/collections/suit-sets");
  assert.equal(collection.status, 200);
  const collectionHtml = await collection.text();
  assert.match(collectionHtml, /catalogue-empty-state/);
  assert.match(collectionHtml, /The LUMIÈRE catalogue is temporarily unavailable/u);

  const product = await render("/product/avia-ivory-column-suit");
  assert.equal(product.status, 200);
  const productHtml = await product.text();
  assert.match(productHtml, /catalogue-empty-state/);
  assert.match(productHtml, /The LUMIÈRE catalogue is temporarily unavailable/u);
  assert.doesNotMatch(productHtml, /Embroidery and fabric detail/);

  const story = await render("/story");
  assert.equal(story.status, 200);
  const storyHtml = await story.text();
  assert.match(storyHtml, /story-closing-backdrop/);
  assert.match(storyHtml, /story-closing-model/);
});

test("utility journeys use the LUMIÈRE commerce and editorial shells", async () => {
  const cart = await render("/cart");
  assert.equal(cart.status, 200);
  const cartHtml = await cart.text();
  assert.match(cartHtml, /commerce-page--bag/);
  assert.match(cartHtml, /commerce-steps/);
  assert.match(cartHtml, /commerce-assurance/);

  const checkout = await render("/checkout");
  assert.equal(checkout.status, 200);
  const checkoutHtml = await checkout.text();
  assert.match(checkoutHtml, /commerce-page--checkout/);
  assert.match(checkoutHtml, /No card, UPI, or bank details are requested or stored/);

  const story = await render("/story");
  assert.equal(story.status, 200);
  const storyHtml = await story.text();
  assert.match(storyHtml, /story-process/);
  assert.match(storyHtml, /story-quote/);

  const help = await render("/help");
  assert.equal(help.status, 200);
  const helpHtml = await help.text();
  assert.match(helpHtml, /help-quick-nav/);
  assert.match(helpHtml, /prototype-disclosure/);
});

test("the hero autoplays once, hands off to native scrub, and keeps later fashion motion scroll-driven", async () => {
  const component = await readFile(
    new URL("../components/cinematic-fashion-stage.tsx", import.meta.url),
    "utf8",
  );
  const threadComponent = await readFile(
    new URL("../components/thread-reveal-hero.tsx", import.meta.url),
    "utf8",
  );
  const styles = await readFile(
    new URL("../app/globals.css", import.meta.url),
    "utf8",
  );
  const threadSticky = styles.match(/\.thread-film-sticky \{([\s\S]*?)\}/)?.[1] ?? "";
  const fashionSticky = styles.match(/\.fashion-stage-sticky \{([\s\S]*?)\}/)?.[1] ?? "";

  assert.match(
    component,
    /const motionQuery = "\(prefers-reduced-motion: no-preference\)"/,
  );
  assert.match(component, /const compactLayoutQuery = "\(max-width: 960px\), \(max-height: 640px\)"/);
  assert.match(component, /Math\.floor\(self\.progress \* looks\.length\)/);
  assert.match(component, /ScrollTrigger\.config\(\{ ignoreMobileResize: true \}\)/);
  assert.match(component, /end: scrollDistance/g);
  assert.match(threadComponent, /ScrollTrigger\.config\(\{ ignoreMobileResize: true \}\)/);
  assert.match(threadComponent, /end: scrollDistance/);
  assert.match(threadComponent, /ScrollTrigger\.refresh\(true\)/);
  assert.match(threadComponent, /requestVideoFrameCallback/);
  assert.match(threadComponent, /heroAutoplayTimeToProgress/);
  assert.match(threadComponent, /setLegacySequenceEnabled\(true\)/);
  assert.match(threadComponent, /lumiere:hero-scroll-frame-ready/);
  assert.match(threadComponent, /pageshow/);
  assert.match(threadComponent, /orientationchange/);
  assert.doesNotMatch(styles, /body\s*\{[^}]*overflow-x:\s*clip/);
  assert.match(threadSticky, /position:\s*sticky/);
  assert.match(threadSticky, /overflow:\s*hidden/);
  assert.match(threadSticky, /isolation:\s*isolate/);
  assert.doesNotMatch(threadSticky, /contain:\s*layout paint/);
  assert.match(fashionSticky, /position:\s*sticky/);
  assert.match(fashionSticky, /overflow:\s*hidden/);
  assert.match(fashionSticky, /isolation:\s*isolate/);
  assert.doesNotMatch(fashionSticky, /contain:\s*layout paint/);
  assert.match(
    styles,
    /data-hero-playback="complete"[\s\S]*?height:\s*100svh/,
  );
  assert.match(
    styles,
    /@media \(max-width: 960px\), \(max-height: 640px\) \{[\s\S]*?\.fashion-stage \{[\s\S]*?height: 360svh;[\s\S]*?\.fashion-stage-sticky \{[\s\S]*?position: sticky;/,
  );
  assert.match(
    styles,
    /@media \(prefers-reduced-motion: reduce\) \{[\s\S]*?\.fashion-stage \{[\s\S]*?height: auto;[\s\S]*?\.fashion-stage-sticky \{[\s\S]*?position: relative;/,
  );
});

test("header theme follows the painted surface across cinematic and light sections", async () => {
  const header = await readFile(
    new URL("../components/site-header.tsx", import.meta.url),
    "utf8",
  );
  const home = await readFile(new URL("../app/page.tsx", import.meta.url), "utf8");
  const footer = await readFile(
    new URL("../components/site-footer.tsx", import.meta.url),
    "utf8",
  );

  assert.match(header, /document\.elementsFromPoint\(probeX, probeY\)/);
  assert.match(header, /window\.visualViewport\?\.addEventListener\("scroll"/);
  assert.match(header, /window\.addEventListener\("pageshow"/);
  assert.match(home, /className="kinetic-quote"[\s\S]*?data-header-theme="dark"/);
  assert.match(home, /className="final-campaign"[\s\S]*?data-header-theme="dark"/);
  assert.match(home, /className="trust-strip"[\s\S]*?data-header-theme="dark"/);
  assert.match(footer, /className="site-footer" data-header-theme="dark"/);
});

test("mobile catalogue controls and short-landscape scenes remain unclipped", async () => {
  const styles = await readFile(
    new URL("../app/globals.css", import.meta.url),
    "utf8",
  );

  assert.match(
    styles,
    /@media \(max-width: 540px\) \{[\s\S]*?\.catalogue-route \.catalogue-product-grid \{[\s\S]*?grid-template-columns: minmax\(0, 1fr\)/,
  );
  assert.equal(
    styles.match(
      /@media \(min-width: 821px\) and \(max-height: 640px\) and \(orientation: landscape\)/g,
    )?.length,
    2,
  );
});
