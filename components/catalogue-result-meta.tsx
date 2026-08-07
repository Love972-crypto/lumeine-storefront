import Link from "next/link";
import { X } from "lucide-react";
import type { CatalogQuery } from "@/lib/catalog-filter";
import { getCatalogState } from "@/lib/catalog-filter";

const categoryLabels: Record<string, string> = {
  "suit-sets": "Suit sets",
  "kurta-sets": "Kurta sets",
  lehengas: "Lehengas",
  fusion: "Fusion",
  sarees: "Contemporary sarees",
  dresses: "Dresses",
  denim: "Denim",
  tailoring: "Tailoring",
  tops: "Tops & shirts",
};

const sortLabels: Record<string, string> = {
  featured: "Editorial order",
  newest: "Newest first",
  "price-low": "Price · low to high",
  "price-high": "Price · high to low",
};

function hrefWithout(query: CatalogQuery, action: string, keyToRemove: string) {
  const params = new URLSearchParams();

  Object.entries(query).forEach(([key, value]) => {
    if (key === keyToRemove || value === undefined) return;
    if (Array.isArray(value)) {
      value.forEach((entry) => params.append(key, entry));
      return;
    }
    params.set(key, value);
  });

  const queryString = params.toString();
  return queryString ? `${action}?${queryString}` : action;
}

export function CatalogueResultMeta({
  query,
  action,
  count,
  total,
}: {
  query: CatalogQuery;
  action: string;
  count: number;
  total: number;
}) {
  const state = getCatalogState(query);
  const activeFilters = [
    state.q && { key: "q", label: `Search · “${state.q}”` },
    state.category && {
      key: "category",
      label: categoryLabels[state.category] ?? state.category,
    },
    state.occasion && { key: "occasion", label: state.occasion },
    state.size && { key: "size", label: `Size ${state.size}` },
    state.color && { key: "color", label: state.color.replaceAll("-", " ") },
    state.max && {
      key: "max",
      label: `Under ₹${Number(state.max).toLocaleString("en-IN")}`,
    },
  ].filter((filter): filter is { key: string; label: string } => Boolean(filter));
  const hasCustomSort = state.sort !== "featured";

  return (
    <section className="catalog-result-row catalogue-result-meta" aria-label="Catalogue results">
      <div className="catalogue-result-meta__count" aria-live="polite" aria-atomic="true">
        <strong>{String(count).padStart(2, "0")}</strong>
        <p>
          {count === 1 ? "piece" : "pieces"} shown
          <span> / {String(total).padStart(2, "0")} in the edit</span>
        </p>
      </div>

      <div className="catalogue-result-meta__filters" aria-label="Active filters">
        {activeFilters.length > 0 ? (
          activeFilters.map((filter) => (
            <Link
              className="catalogue-filter-chip"
              href={hrefWithout(query, action, filter.key)}
              key={filter.key}
              aria-label={`Remove ${filter.label} filter`}
            >
              <span>{filter.label}</span>
              <X aria-hidden="true" size={12} strokeWidth={1.5} />
            </Link>
          ))
        ) : (
          <p className="catalogue-result-meta__curation">Curated in LUMIÈRE editorial order</p>
        )}
      </div>

      <div className="catalogue-result-meta__sort">
        <span>Viewing</span>
        <strong>{sortLabels[state.sort] ?? "Editorial order"}</strong>
        {(activeFilters.length > 0 || hasCustomSort) && <Link href={action}>Reset edit</Link>}
      </div>
    </section>
  );
}
