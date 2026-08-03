import { readFile } from "node:fs/promises";
import { extname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import ts from "typescript";

export type CatalogColor = {
  id: string;
  name: string;
  value: string;
};

export type CatalogProduct = {
  id: string;
  slug: string;
  name: string;
  category: string;
  categoryLabel: string;
  price: number;
  compareAt?: number;
  badge?: "New" | "Bestseller" | "Limited";
  image: string;
  alternateImage?: string;
  colors: CatalogColor[];
  sizes: string[];
  occasions: string[];
  tags: string[];
  fabric: string;
  fit: string;
  care: string;
  description: string;
};

export type CatalogCollection = {
  slug: string;
  name: string;
  eyebrow: string;
  description: string;
  image: string;
};

export type CatalogFixture = {
  products: CatalogProduct[];
  collections: CatalogCollection[];
};

const defaultCatalogPath = fileURLToPath(
  new URL("../../../lib/catalog.ts", import.meta.url),
);

function validateFixture(value: unknown): CatalogFixture {
  if (!value || typeof value !== "object") {
    throw new Error("Catalogue fixture must be an object");
  }

  const fixture = value as Partial<CatalogFixture>;
  if (!Array.isArray(fixture.products) || !Array.isArray(fixture.collections)) {
    throw new Error("Catalogue fixture must export products and collections arrays");
  }

  const productIds = new Set<string>();
  const productSlugs = new Set<string>();
  for (const product of fixture.products) {
    if (!product.id || !product.slug || !product.name) {
      throw new Error("Every catalogue product needs an id, slug, and name");
    }
    if (productIds.has(product.id) || productSlugs.has(product.slug)) {
      throw new Error(`Duplicate catalogue product detected: ${product.id}/${product.slug}`);
    }
    if (!Number.isSafeInteger(product.price) || product.price < 0) {
      throw new Error(`Product ${product.id} has an invalid rupee price`);
    }
    if (!product.colors.length || !product.sizes.length) {
      throw new Error(`Product ${product.id} must have at least one colour and size`);
    }
    productIds.add(product.id);
    productSlugs.add(product.slug);
  }

  const collectionSlugs = new Set<string>();
  for (const collection of fixture.collections) {
    if (!collection.slug || !collection.name || collectionSlugs.has(collection.slug)) {
      throw new Error(`Invalid or duplicate collection: ${collection.slug}`);
    }
    collectionSlugs.add(collection.slug);
  }

  return fixture as CatalogFixture;
}

async function loadTypeScriptCatalogue(path: string): Promise<CatalogFixture> {
  const source = await readFile(path, "utf8");
  const transpiled = ts.transpileModule(source, {
    compilerOptions: {
      target: ts.ScriptTarget.ES2022,
      module: ts.ModuleKind.ES2022,
      sourceMap: false,
      inlineSourceMap: false,
    },
    fileName: path,
  }).outputText;
  const encoded = Buffer.from(transpiled, "utf8").toString("base64");
  const loadedModule = (await import(`data:text/javascript;base64,${encoded}`)) as Partial<CatalogFixture>;
  return validateFixture({
    products: loadedModule.products,
    collections: loadedModule.collections,
  });
}

export async function loadCatalogFixture(inputPath?: string): Promise<CatalogFixture> {
  const path = inputPath
    ? resolve(process.cwd(), inputPath)
    : process.env.LUMEINE_CATALOG_FIXTURE
      ? resolve(process.cwd(), process.env.LUMEINE_CATALOG_FIXTURE)
      : defaultCatalogPath;

  if (extname(path).toLowerCase() === ".json") {
    return validateFixture(JSON.parse(await readFile(path, "utf8")));
  }
  if ([".ts", ".mts"].includes(extname(path).toLowerCase())) {
    return loadTypeScriptCatalogue(path);
  }
  throw new Error("LUMEINE_CATALOG_FIXTURE must point to a .json, .ts, or .mts file");
}
