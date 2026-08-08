import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { CatalogueResultMeta } from "@/components/catalogue-result-meta";
import { CatalogueUnavailable } from "@/components/catalogue-unavailable";
import { FilterBar } from "@/components/filter-bar";
import { PredictiveSearch } from "@/components/predictive-search";
import { ProductGrid } from "@/components/product-card";
import type { CatalogQuery } from "@/lib/catalog-filter";
import { getCatalogState } from "@/lib/catalog-filter";
import { getProducts, searchProducts } from "@/lib/commerce-api";

export const metadata: Metadata = {
  title: "Search",
  alternates: { canonical: "/search" },
  robots: { index: false, follow: true },
};

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<CatalogQuery>;
}) {
  const query = await searchParams;
  const state = getCatalogState(query);
  let catalogue;
  let complete;
  try {
    [catalogue, complete] = await Promise.all([searchProducts(query), getProducts()]);
  } catch (error) {
    return <CatalogueUnavailable message={error instanceof Error ? error.message : undefined} />;
  }
  const { items, total } = catalogue;
  const colourOptions = Array.from(
    new Map(
      complete.items.flatMap((product) => product.colors).map((colour) => [colour.id, colour]),
    ).values(),
  ).toSorted((a, b) => a.name.localeCompare(b.name));

  return (
    <div className="inner-page search-page catalogue-route catalogue-route--search">
      <header className="catalog-hero catalogue-search-hero">
        <div className="catalogue-search-hero__index" aria-hidden="true">
          <span>Index</span>
          <span>{String(complete.total).padStart(2, "0")}</span>
        </div>
        <div className="catalogue-search-hero__copy">
          <p className="eyebrow">Search LUMIÈRE</p>
          <h1>{state.q ? `Results for “${state.q}”` : "What are you drawn to?"}</h1>
          <p>
            Search by garment, fabric, colour, or occasion. The right piece should feel
            inevitable.
          </p>
          <PredictiveSearch products={complete.items} initialQuery={state.q} />
        </div>
        <nav className="catalogue-search-hero__suggestions" aria-label="Suggested searches">
          <span>Begin with</span>
          {[
            ["After-dark dresses", "/search?q=night+out"],
            ["Modern sarees", "/search?category=sarees"],
            ["Sculpted tailoring", "/search?category=tailoring"],
            ["Denim", "/search?category=denim"],
          ].map(([label, href]) => (
            <Link href={href} key={href}>
              {label}
              <ArrowRight aria-hidden="true" size={13} strokeWidth={1.5} />
            </Link>
          ))}
        </nav>
      </header>
      <section className="catalogue-route__collection" aria-labelledby="search-results-title">
        <div className="catalogue-route__introduction catalogue-route__introduction--compact">
          <p className="eyebrow">{state.q ? "Your search edit" : "The wardrobe index"}</p>
          <h2 id="search-results-title">
            {state.q ? `${items.length} considered matches` : "Explore every silhouette"}
          </h2>
        </div>
        <FilterBar
          query={query}
          action="/search"
          colourOptions={colourOptions}
          showSearch={false}
        />
        <CatalogueResultMeta
          query={query}
          action="/search"
          count={items.length}
          total={total}
        />
        <ProductGrid items={items} />
      </section>
    </div>
  );
}
