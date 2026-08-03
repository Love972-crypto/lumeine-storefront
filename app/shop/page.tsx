import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { CatalogueCategoryIndex } from "@/components/catalogue-category-index";
import { CatalogueCinematicReveal } from "@/components/catalogue-cinematic-reveal";
import { CatalogueResultMeta } from "@/components/catalogue-result-meta";
import { FilterBar } from "@/components/filter-bar";
import { ProductGrid } from "@/components/product-card";
import { products } from "@/lib/catalog";
import type { CatalogQuery } from "@/lib/catalog-filter";
import { filterCatalog } from "@/lib/catalog-filter";

export const metadata: Metadata = {
  title: "Shop",
  description:
    "Explore LUMEINE dresses, denim, tailoring, suit sets, kurtas, lehengas, and contemporary drapes.",
};

export default async function ShopPage({
  searchParams,
}: {
  searchParams: Promise<CatalogQuery>;
}) {
  const query = await searchParams;
  const items = filterCatalog(query);
  const featuredProduct =
    products.find((product) => product.id === "lum-039") ?? products[0];
  const featureCompanions = products.filter((product) =>
    ["lum-039", "lum-041", "lum-046", "lum-047"].includes(product.id),
  );

  return (
    <div className="inner-page catalogue-route catalogue-route--shop">
      <header className="shop-campaign catalogue-editorial-hero catalogue-editorial-hero--shop">
        <div className="shop-campaign-copy catalogue-editorial-hero__copy">
          <div className="catalogue-editorial-hero__edition" aria-label="Current edition">
            <span>Edition 01</span>
            <span>Woven in light</span>
          </div>
          <p className="eyebrow">The complete wardrobe / {products.length} looks</p>
          <h1>Nothing ordinary enters the room.</h1>
          <p className="catalogue-editorial-hero__lede">
            Dresses after dark. Denim cut like tailoring. Indian handwork made for now.
          </p>
          <div className="catalogue-editorial-hero__actions">
            <Link className="light-button" href="/collections/dresses">
              Enter the Night Edit <ArrowRight aria-hidden="true" size={15} />
            </Link>
            <Link className="catalogue-editorial-hero__secondary" href="/collections/gen-z-edit">
              Discover Gen Z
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
      <CatalogueCinematicReveal
        product={featuredProduct}
        collectionName="The complete wardrobe"
        collectionNumber={1}
        related={featureCompanions}
      />
      <CatalogueCategoryIndex />
      <section className="catalogue-route__collection" aria-labelledby="complete-edit-title">
        <div className="catalogue-route__introduction">
          <p className="eyebrow">The LUMEINE index</p>
          <h2 id="complete-edit-title">The complete edit</h2>
          <p>
            Every silhouette in one considered wardrobe, from precision denim to fluid
            occasionwear.
          </p>
        </div>
        <FilterBar query={query} action="/shop" />
        <CatalogueResultMeta
          query={query}
          action="/shop"
          count={items.length}
          total={products.length}
        />
        <ProductGrid items={items} />
      </section>
    </div>
  );
}
