import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { FilterBar } from "@/components/filter-bar";
import { ProductGrid } from "@/components/product-card";
import { collections, getCollection } from "@/lib/catalog";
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

  return (
    <div className="inner-page">
      <header className="collection-hero">
        <div>
          <p className="eyebrow">{collection.eyebrow}</p>
          <h1>{collection.name}</h1>
          <p>{collection.description}</p>
        </div>
        <img src={collection.image} alt="" />
      </header>
      <FilterBar query={query} action={`/collections/${slug}`} showCategory={false} />
      <div className="catalog-result-row">
        <p>{items.length} pieces</p>
      </div>
      <ProductGrid items={items} />
    </div>
  );
}
