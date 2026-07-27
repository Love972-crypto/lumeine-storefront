import type { Metadata } from "next";
import { FilterBar } from "@/components/filter-bar";
import { ProductGrid } from "@/components/product-card";
import type { CatalogQuery } from "@/lib/catalog-filter";
import { filterCatalog, getCatalogState } from "@/lib/catalog-filter";

export const metadata: Metadata = { title: "Search" };

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<CatalogQuery>;
}) {
  const query = await searchParams;
  const state = getCatalogState(query);
  const items = filterCatalog(query);

  return (
    <div className="inner-page search-page">
      <header className="catalog-hero">
        <p className="eyebrow">Search LUMEINE</p>
        <h1>{state.q ? `Results for “${state.q}”` : "What are you drawn to?"}</h1>
        <p>Search by garment, fabric, colour, or occasion.</p>
      </header>
      <FilterBar query={query} action="/search" />
      <div className="catalog-result-row">
        <p>{items.length} pieces</p>
      </div>
      <ProductGrid items={items} />
    </div>
  );
}
