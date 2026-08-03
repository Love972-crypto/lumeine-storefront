import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { CatalogueCategoryIndex } from "@/components/catalogue-category-index";
import { CatalogueCinematicReveal } from "@/components/catalogue-cinematic-reveal";
import { CatalogueResultMeta } from "@/components/catalogue-result-meta";
import { FilterBar } from "@/components/filter-bar";
import { ProductGrid } from "@/components/product-card";
import { collections, getCollection, productsForCollection } from "@/lib/catalog";
import type { CatalogQuery } from "@/lib/catalog-filter";
import { filterCatalog } from "@/lib/catalog-filter";

export function generateStaticParams() {
  return collections.map((collection) => ({ slug: collection.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const collection = getCollection(slug);
  return {
    title: collection?.name ?? "Collection",
    description: collection?.description,
  };
}

export default async function CollectionPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<CatalogQuery>;
}) {
  const { slug } = await params;
  const query = await searchParams;
  const collection = getCollection(slug);
  if (!collection) notFound();
  const items = filterCatalog(query, undefined, slug);
  const collectionProducts = productsForCollection(slug);
  const collectionTotal = collectionProducts.length;
  const collectionNumber = collections.findIndex((item) => item.slug === slug) + 1;
  const featuredProduct = collectionProducts[0];

  return (
    <div className="inner-page catalogue-route catalogue-route--collection">
      <header className="collection-hero catalogue-editorial-hero catalogue-editorial-hero--collection">
        <div className="catalogue-editorial-hero__copy">
          <Link className="catalogue-editorial-hero__back" href="/shop">
            <ArrowLeft aria-hidden="true" size={14} strokeWidth={1.5} />
            Complete wardrobe
          </Link>
          <div className="catalogue-editorial-hero__edition" aria-label="Collection edition">
            <span>Collection {String(collectionNumber).padStart(2, "0")}</span>
            <span>{String(collectionTotal).padStart(2, "0")} pieces</span>
          </div>
          <p className="eyebrow">{collection.eyebrow}</p>
          <h1>{collection.name}</h1>
          <p className="catalogue-editorial-hero__lede">{collection.description}</p>
          <dl className="catalogue-editorial-hero__facts">
            <div>
              <dt>Edition</dt>
              <dd>Limited curation</dd>
            </div>
            <div>
              <dt>Service</dt>
              <dd>Complimentary styling</dd>
            </div>
          </dl>
        </div>
        <div className="collection-hero-media catalogue-editorial-hero__media">
          <img
            className="collection-hero-backdrop"
            src={collection.image}
            alt=""
            aria-hidden="true"
          />
          <img
            className="collection-hero-model model-full-frame"
            src={collection.image}
            alt={`${collection.name} campaign`}
          />
          <div className="catalogue-editorial-hero__halo" aria-hidden="true" />
          <p className="catalogue-editorial-hero__caption">
            LUMEINE / {String(collectionNumber).padStart(2, "0")}
          </p>
        </div>
      </header>
      {featuredProduct && (
        <CatalogueCinematicReveal
          product={featuredProduct}
          collectionName={collection.name}
          collectionNumber={collectionNumber}
          related={collectionProducts}
        />
      )}
      <CatalogueCategoryIndex currentSlug={slug} />
      <section
        className="catalogue-route__collection"
        aria-labelledby={`${slug}-collection-title`}
      >
        <div className="catalogue-route__introduction catalogue-route__introduction--compact">
          <p className="eyebrow">Curated silhouettes</p>
          <h2 id={`${slug}-collection-title`}>Explore {collection.name}</h2>
          <p>Refine by mood, colour, size, or price. Every piece is shown in full.</p>
        </div>
        <FilterBar query={query} action={`/collections/${slug}`} showCategory={false} />
        <CatalogueResultMeta
          query={query}
          action={`/collections/${slug}`}
          count={items.length}
          total={collectionTotal}
        />
        <ProductGrid items={items} />
      </section>
    </div>
  );
}
