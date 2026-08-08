import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { CatalogueCategoryIndex } from "@/components/catalogue-category-index";
import { CatalogueCinematicReveal } from "@/components/catalogue-cinematic-reveal";
import { CatalogueResultMeta } from "@/components/catalogue-result-meta";
import { CatalogueUnavailable } from "@/components/catalogue-unavailable";
import { FilterBar } from "@/components/filter-bar";
import { ProductGrid } from "@/components/product-card";
import type { CatalogQuery } from "@/lib/catalog-filter";
import { getCatalogState } from "@/lib/catalog-filter";
import { getCollections, getProducts } from "@/lib/commerce-api";

export const metadata: Metadata = {
  title: "Shop",
  description:
    "Explore LUMIÈRE dresses, denim, tailoring, suit sets, kurtas, lehengas, and contemporary drapes.",
  alternates: { canonical: "/shop" },
};

export default async function ShopPage({
  searchParams,
}: {
  searchParams: Promise<CatalogQuery>;
}) {
  const query = await searchParams;
  const state = getCatalogState(query);
  const focusedCatalogue = Boolean(
    state.q ||
    state.category ||
    state.occasion ||
    state.size ||
    state.color ||
    state.max ||
    state.sort !== "featured",
  );
  let catalogue;
  let complete;
  let collections;
  try {
    [catalogue, complete, collections] = await Promise.all([
      getProducts(query),
      getProducts(),
      getCollections(),
    ]);
  } catch (error) {
    return <CatalogueUnavailable message={error instanceof Error ? error.message : undefined} />;
  }
  const { items, total } = catalogue;
  const featuredProduct =
    complete.items.find((product) => product.id === "lum-039") ?? complete.items[0];
  const featureCompanions = complete.items.filter((product) =>
    ["lum-039", "lum-041", "lum-046", "lum-047"].includes(product.id),
  );
  const colourOptions = Array.from(
    new Map(
      complete.items.flatMap((product) => product.colors).map((colour) => [colour.id, colour]),
    ).values(),
  ).toSorted((a, b) => a.name.localeCompare(b.name));

  return (
    <div className={`inner-page catalogue-route catalogue-route--shop ${focusedCatalogue ? "catalogue-route--focused" : ""}`}>
      {!focusedCatalogue ? (
        <>
          <header
            className="shop-campaign catalogue-editorial-hero catalogue-editorial-hero--shop"
            data-header-theme="dark"
            data-site-parallax
          >
        <div
          className="shop-campaign-copy catalogue-editorial-hero__copy"
          data-site-hero-copy
        >
          <div className="catalogue-editorial-hero__edition" aria-label="Current edition">
            <span>Edition 01</span>
            <span>Woven in light</span>
          </div>
          <p className="eyebrow">The complete wardrobe / {complete.total} looks</p>
          <h1>Nothing ordinary enters the room.</h1>
          <p className="catalogue-editorial-hero__lede">
            Dresses after dark. Denim cut like tailoring. Indian handwork made for now.
          </p>
          <div className="catalogue-editorial-hero__actions">
            <Link className="light-button" href="#shop-index">
              Shop all {complete.total} looks <ArrowRight aria-hidden="true" size={15} />
            </Link>
            <Link className="catalogue-editorial-hero__secondary" href="/collections/dresses">
              Enter the Night Edit
            </Link>
          </div>
          <dl className="catalogue-editorial-hero__facts">
            <div>
              <dt>Forms</dt>
              <dd>09 wardrobes</dd>
            </div>
            <div>
              <dt>Made for</dt>
              <dd>Day to after-dark</dd>
            </div>
            <div>
              <dt>Sizes</dt>
              <dd>XS — 3XL</dd>
            </div>
          </dl>
        </div>
        <div className="shop-campaign-image catalogue-editorial-hero__media">
          <img
            className="shop-campaign-backdrop"
            src="/images/products-v3/20-nocturne-satin-gown.webp"
            alt=""
            aria-hidden="true"
          />
          <img
            className="shop-campaign-model model-full-frame"
            src="/images/products-v3/20-nocturne-satin-gown.webp"
            alt="Nocturne midnight-plum satin gown"
          />
          <div className="catalogue-editorial-hero__halo" aria-hidden="true" />
          <span>Campaign 02 / After-light</span>
        </div>
          </header>
          {featuredProduct && (
            <CatalogueCinematicReveal
              product={featuredProduct}
              collectionName="The complete wardrobe"
              collectionNumber={1}
              related={featureCompanions}
            />
          )}
          <CatalogueCategoryIndex collections={collections} />
        </>
      ) : (
        <header className="catalogue-focus-hero">
          <div>
            <p className="eyebrow">LUMIÈRE wardrobe / Live edit</p>
            <h1>Your selection, without the detour.</h1>
            <p>Filters applied. Campaign layers are stepped aside so the pieces arrive first.</p>
          </div>
          <Link href="/shop">Return to the full campaign</Link>
        </header>
      )}
      <section id="shop-index" className="catalogue-route__collection" aria-labelledby="complete-edit-title">
        <div className="catalogue-route__introduction">
          <p className="eyebrow">The LUMIÈRE index</p>
          <h2 id="complete-edit-title">The complete edit</h2>
          <p>
            Every silhouette in one considered wardrobe, from precision denim to fluid
            occasionwear.
          </p>
        </div>
        <FilterBar query={query} action="/shop" colourOptions={colourOptions} />
        <CatalogueResultMeta
          query={query}
          action="/shop"
          count={items.length}
          total={total}
        />
        <ProductGrid items={items} />
      </section>
    </div>
  );
}
