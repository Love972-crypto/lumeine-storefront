import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  seedCatalogCollections,
  seedCatalogProducts,
  seedCatalogStock,
} from "../src/seed-catalog.js";

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-5[0-9a-f]{3}-a[0-9a-f]{3}-[0-9a-f]{12}$/;

describe("catalogue API seed adapter", () => {
  it("maps the complete storefront catalogue", () => {
    const variants = seedCatalogProducts.flatMap((product) => product.variants);

    assert.equal(seedCatalogProducts.length, 48);
    assert.equal(variants.length, 660);
    assert.equal(seedCatalogCollections.length, 11);
    assert.equal(Object.keys(seedCatalogStock).length, 660);
    assert.equal(new Set(variants.map((variant) => variant.id)).size, 660);
    assert.ok(seedCatalogProducts.every((product) => UUID_PATTERN.test(product.id)));
    assert.ok(variants.every((variant) => UUID_PATTERN.test(variant.id)));
    assert.ok(seedCatalogCollections.every((collection) => UUID_PATTERN.test(collection.id)));
    assert.ok(variants.every((variant) => seedCatalogStock[variant.id] === 8));
  });

  it("normalizes media and preserves pricing, tags, and collection membership", () => {
    for (const product of seedCatalogProducts) {
      assert.ok(product.image.startsWith("http://localhost:3000/"));
      assert.ok(
        product.alternateImage === null ||
          product.alternateImage.startsWith("http://localhost:3000/"),
      );
      assert.ok(product.variants.every((variant) => Number.isSafeInteger(variant.pricePaise)));
    }
    assert.ok(
      seedCatalogCollections.every((collection) =>
        collection.image.startsWith("http://localhost:3000/"),
      ),
    );

    const noor = seedCatalogProducts.find(
      (product) => product.slug === "noor-zari-straight-suit",
    );
    assert.ok(noor);
    assert.deepEqual(noor.tags, ["new-arrivals", "teen-edit", "festive-atelier"]);
    assert.deepEqual(noor.collectionSlugs, ["suit-sets", "teen-edit"]);
    assert.equal(noor.variants.length, 14);
    assert.ok(noor.variants.every((variant) => variant.pricePaise === 899_000));

    const sitara = seedCatalogProducts.find(
      (product) => product.slug === "sitara-champagne-tissue-saree",
    );
    assert.ok(sitara);
    assert.equal(sitara.variants.length, 2);
    assert.ok(sitara.variants.every((variant) => variant.size === "One Size"));
  });
});
