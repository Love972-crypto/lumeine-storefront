import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { CatalogueResultMeta } from "@/components/catalogue-result-meta";
import { FilterBar } from "@/components/filter-bar";
import { ProductGrid } from "@/components/product-card";
import { products } from "@/lib/catalog";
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
    <div className="inner-page search-page catalogue-route catalogue-route--search">
      <header className="catalog-hero catalogue-search-hero">
        <div className="catalogue-search-hero__index" aria-hidden="true">
          <span>Index</span>
          <span>{String(products.length).padStart(2, "0")}</span>
        </div>
        <div className="catalogue-search-hero__copy">
          <p className="eyebrow">Search LUMEINE</p>
          <h1>{state.q ? `Results for “${state.q}”` : "What are you drawn to?"}</h1>
          <p>
            Search by garment, fabric, colour, or occasion. The right piece should feel
            inevitable.
          </p>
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
        <FilterBar query={query} action="/search" />
        <CatalogueResultMeta
          query={query}
          action="/search"
          count={items.length}
          total={products.length}
        />
        <ProductGrid items={items} />
      </section>
    </div>
  );
}
