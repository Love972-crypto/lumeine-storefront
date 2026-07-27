import type { Metadata } from "next";
import { FilterBar } from "@/components/filter-bar";
import { ProductGrid } from "@/components/product-card";
import type { CatalogQuery } from "@/lib/catalog-filter";
import { filterCatalog } from "@/lib/catalog-filter";

export const metadata: Metadata = {
  title: "Shop",
  description: "Explore all LUMEINE suit sets, kurtas, lehengas, fusion pieces, and sarees.",
};

export default async function ShopPage({
  searchParams,
}: {
  searchParams: Promise<CatalogQuery>;
}) {
  const query = await searchParams;
  const items = filterCatalog(query);

  return (
    <div className="inner-page">
      <header className="catalog-hero">
        <p className="eyebrow">Collection 01</p>
        <h1>The light, in every form.</h1>
        <p>18 considered pieces across suit sets, kurtas, lehengas, fusion, and drapes.</p>
      </header>
      <FilterBar query={query} action="/shop" />
      <div className="catalog-result-row">
        <p>{items.length} pieces</p>
      </div>
      <ProductGrid items={items} />
    </div>
  );
}
