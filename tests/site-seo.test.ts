import assert from "node:assert/strict";
import test from "node:test";

process.env.COMMERCE_API_URL = "https://commerce.lumiere.test/v1";
process.env.NEXT_PUBLIC_SITE_URL = "https://www.lumiere.test";
process.env.STOREFRONT_LAUNCH_READY = "false";

const [{ GET }, { isStorefrontLaunchReady }] = await Promise.all([
  import("../app/sitemap.xml/route"),
  import("../lib/site"),
]);

const originalFetch = globalThis.fetch;

function apiResponse(data: unknown) {
  return new Response(JSON.stringify({ ok: true, data, requestId: "req_sitemap_test" }), {
    headers: { "content-type": "application/json" },
  });
}

test("launch readiness is enabled only by the explicit lowercase true value", () => {
  assert.equal(isStorefrontLaunchReady(undefined), false);
  assert.equal(isStorefrontLaunchReady("false"), false);
  assert.equal(isStorefrontLaunchReady("TRUE"), false);
  assert.equal(isStorefrontLaunchReady("true"), true);
});

test("sitemap follows every API-published page and excludes noindex utility routes", async () => {
  globalThis.fetch = async (input) => {
    const url = new URL(typeof input === "string" ? input : input.url);
    if (url.pathname === "/v1/products") {
      const page = Number(url.searchParams.get("page"));
      assert.equal(url.searchParams.get("pageSize"), "100");
      if (page === 1) {
        return apiResponse({
          items: [{ slug: "live-silk-column" }],
          pageInfo: {
            page: 1,
            pageSize: 100,
            totalItems: 2,
            totalPages: 2,
            hasNextPage: true,
            hasPreviousPage: false,
          },
        });
      }
      assert.equal(page, 2);
      return apiResponse({
        items: [{ slug: "live-zari-drape" }],
        pageInfo: {
          page: 2,
          pageSize: 100,
          totalItems: 2,
          totalPages: 2,
          hasNextPage: false,
          hasPreviousPage: true,
        },
      });
    }
    if (url.pathname === "/v1/collections") {
      return apiResponse([
        {
          id: "collection-live",
          slug: "live-atelier",
          name: "Live Atelier",
          description: "Published from the commerce API.",
          heroMedia: null,
          productCount: 2,
          active: true,
        },
      ]);
    }
    throw new Error(`Unexpected request ${url}`);
  };

  try {
    const response = await GET();
    const xml = await response.text();
    assert.equal(response.status, 200);
    assert.equal(response.headers.get("x-lumiere-sitemap-source"), "api");
    assert.match(xml, /https:\/\/www\.lumiere\.test\/product\/live-silk-column/u);
    assert.match(xml, /https:\/\/www\.lumiere\.test\/product\/live-zari-drape/u);
    assert.match(xml, /https:\/\/www\.lumiere\.test\/collections\/live-atelier/u);
    assert.doesNotMatch(xml, /noor-zari-straight-suit/u);
    for (const path of ["search", "wishlist", "cart", "checkout", "order/success"]) {
      assert.doesNotMatch(xml, new RegExp(`https://www\\.lumiere\\.test/${path}(?:<|&)`));
    }
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("sitemap falls back to the static published catalogue when the API is unavailable", async () => {
  globalThis.fetch = async () => {
    throw new Error("commerce API unavailable");
  };

  try {
    const response = await GET();
    const xml = await response.text();
    assert.equal(response.status, 200);
    assert.equal(response.headers.get("x-lumiere-sitemap-source"), "static-fallback");
    assert.match(xml, /\/product\/noor-zari-straight-suit/u);
    assert.match(xml, /\/collections\/suit-sets/u);
    assert.match(response.headers.get("cache-control") ?? "", /s-maxage=60/u);
  } finally {
    globalThis.fetch = originalFetch;
  }
});
