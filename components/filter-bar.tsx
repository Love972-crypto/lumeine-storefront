import Link from "next/link";
import { Search, SlidersHorizontal } from "lucide-react";
import type { ProductColor } from "@/lib/catalog-model";
import type { CatalogQuery } from "@/lib/catalog-filter";
import { getCatalogState } from "@/lib/catalog-filter";

export function FilterBar({
  query,
  action,
  showCategory = true,
  showSearch = true,
  colourOptions,
}: {
  query: CatalogQuery;
  action: string;
  showCategory?: boolean;
  showSearch?: boolean;
  colourOptions: ProductColor[];
}) {
  const state = getCatalogState(query);
  const stateKey = [
    state.q,
    state.category,
    state.occasion,
    state.size,
    state.color,
    state.max,
    state.sort,
  ].join("|");
  const activeFilterCount = [
    state.q,
    state.category,
    state.occasion,
    state.size,
    state.color,
    state.max,
  ].filter(Boolean).length;

  return (
    <form
      key={stateKey}
      className="filter-bar catalogue-refine"
      action={action}
      method="get"
      aria-label="Filter collection"
    >
      <div className="filter-heading catalogue-refine__heading">
        <span className="catalogue-refine__title">
          <SlidersHorizontal aria-hidden="true" size={16} strokeWidth={1.5} />
          Refine the edit
        </span>
        <span className="catalogue-refine__status">
          {activeFilterCount > 0
            ? `${activeFilterCount} ${activeFilterCount === 1 ? "filter" : "filters"} active`
            : "Find your silhouette"}
        </span>
      </div>

      {showSearch && (
        <label className="search-field catalogue-refine__search">
          <span className="filter-label">Find a look</span>
          <span className="catalogue-refine__search-control">
            <Search aria-hidden="true" size={15} strokeWidth={1.5} />
            <input
              type="search"
              name="q"
              defaultValue={state.q}
              placeholder="Garment, fabric, colour"
            />
          </span>
        </label>
      )}

      <div className={`catalogue-refine__fields ${showSearch ? "" : "catalogue-refine__fields--wide"}`}>
        {showCategory && (
          <label className="catalogue-refine__field">
            <span className="filter-label">Category</span>
            <select name="category" defaultValue={state.category}>
              <option value="">All categories</option>
              <option value="suit-sets">Suit sets</option>
              <option value="kurta-sets">Kurta sets</option>
              <option value="lehengas">Lehengas</option>
              <option value="fusion">Fusion</option>
              <option value="sarees">Contemporary sarees</option>
              <option value="dresses">Dresses</option>
              <option value="denim">Denim</option>
              <option value="tailoring">Tailoring</option>
              <option value="tops">Tops &amp; shirts</option>
            </select>
          </label>
        )}
        <label className="catalogue-refine__field">
          <span className="filter-label">Occasion</span>
          <select name="occasion" defaultValue={state.occasion}>
            <option value="">Every occasion</option>
            <option value="everyday">Everyday</option>
            <option value="work">Work</option>
            <option value="brunch">Brunch</option>
            <option value="evening">Evening</option>
            <option value="festive">Festive</option>
            <option value="wedding">Wedding</option>
            <option value="vacation">Vacation</option>
          </select>
        </label>
        <label className="catalogue-refine__field">
          <span className="filter-label">Size</span>
          <select name="size" defaultValue={state.size}>
            <option value="">Every size</option>
            {["XS", "S", "M", "L", "XL", "2XL", "3XL"].map((size) => (
              <option key={size} value={size}>
                {size}
              </option>
            ))}
          </select>
        </label>
        <label className="catalogue-refine__field">
          <span className="filter-label">Colour</span>
          <select name="color" defaultValue={state.color}>
            <option value="">Every colour</option>
            {colourOptions.map((colour) => (
              <option key={colour.id} value={colour.id}>
                {colour.name}
              </option>
            ))}
          </select>
        </label>
        <label className="catalogue-refine__field">
          <span className="filter-label">Price ceiling</span>
          <select name="max" defaultValue={state.max}>
            <option value="">Any price</option>
            <option value="5000">Under ₹5,000</option>
            <option value="10000">Under ₹10,000</option>
            <option value="15000">Under ₹15,000</option>
            <option value="25000">Under ₹25,000</option>
          </select>
        </label>
        <label className="catalogue-refine__field catalogue-refine__field--sort">
          <span className="filter-label">Order</span>
          <select name="sort" defaultValue={state.sort}>
            <option value="featured">Featured</option>
            <option value="newest">Newest</option>
            <option value="price-low">Price: low to high</option>
            <option value="price-high">Price: high to low</option>
          </select>
        </label>
      </div>

      <div className="catalogue-refine__actions">
        <button className="filter-submit" type="submit">
          Apply selection
        </button>
        <Link className="filter-clear" href={action}>
          Clear all
        </Link>
      </div>
    </form>
  );
}
