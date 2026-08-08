import assert from "node:assert/strict";
import test from "node:test";
import type { ProductVariant } from "../lib/catalog-model";
import { selectAvailableVariant } from "../lib/variant-selection";

const variants: ProductVariant[] = [
  {
    id: "wine-s",
    apiProductId: "product-1",
    sku: "WINE-S",
    size: "S",
    colorId: "wine",
    colorName: "Wine",
    colorValue: "#6B2F45",
    price: 8_990,
    inStock: false,
  },
  {
    id: "wine-m",
    apiProductId: "product-1",
    sku: "WINE-M",
    size: "M",
    colorId: "wine",
    colorName: "Wine",
    colorValue: "#6B2F45",
    price: 8_990,
    inStock: true,
  },
  {
    id: "ivory-s",
    apiProductId: "product-1",
    sku: "IVORY-S",
    size: "S",
    colorId: "ivory",
    colorName: "Ivory",
    colorValue: "#F7F2E9",
    price: 8_990,
    inStock: true,
  },
];

test("selects the exact available colour and size", () => {
  assert.equal(selectAvailableVariant(variants, "wine", "M")?.id, "wine-m");
});

test("never substitutes another variant for an unavailable selection", () => {
  assert.equal(selectAvailableVariant(variants, "wine", "S"), undefined);
  assert.equal(selectAvailableVariant(variants, "missing", "S"), undefined);
});

test("allows an explicit partial selection but keeps its constraint", () => {
  assert.equal(selectAvailableVariant(variants, "wine")?.id, "wine-m");
  assert.equal(selectAvailableVariant(variants, undefined, "S")?.id, "ivory-s");
});

test("uses the first available variant only when no choice was requested", () => {
  assert.equal(selectAvailableVariant(variants)?.id, "wine-m");
});
