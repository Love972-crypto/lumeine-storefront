import Link from "next/link";
import { SlidersHorizontal } from "lucide-react";
import { products } from "@/lib/catalog";
import type { CatalogQuery } from "@/lib/catalog-filter";
import { getCatalogState } from "@/lib/catalog-filter";

const colourOptions = Array.from(
  new Map(products.flatMap((product) => product.colors).map((colour) => [colour.id, colour])).values(),
).toSorted((a, b) => a.name.localeCompare(b.name));

export function FilterBar({
  query,
  action,
  showCategory = true,
}: {
  query: CatalogQuery;
  action: string;
  showCategory?: boolean;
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

  return (
    <form
      key={stateKey}
      className="filter-bar"
      action={action}
      method="get"
      aria-label="Filter collection"
    >
      <div className="filter-heading">
        <SlidersHorizontal aria-hidden="true" size={16} strokeWidth={1.5} />
        <span>Refine</span>
      </div>
      <label className="search-field">
        <span className="sr-only">Search products</span>
        <input
          type="search"
          name="q"
          defaultValue={state.q}
          placeholder="Search fabric, colour, occasion"
        />
      </label>
      {showCategory && (
        <label>
          <span className="sr-only">Category</span>
          <select name="category" defaultValue={state.category}>
            <option value="">All categories</option>
            <option value="suit-sets">Suit sets</option>
            <option value="kurta-sets">Kurta sets</option>
            <option value="lehengas">Lehengas</option>
            <option value="fusion">Fusion</option>
            <option value="sarees">Contemporary sarees</option>
          </select>
        </label>
      )}
      <label>
        <span className="sr-only">Occasion</span>
        <select name="occasion" defaultValue={state.occasion}>
          <option value="">Every occasion</option>
          <option value="Everyday">Everyday</option>
          <option value="Festive">Festive</option>
          <option value="Party">Party</option>
          <option value="Wedding Guest">Wedding guest</option>
        </select>
      </label>
      <label>
        <span className="sr-only">Size</span>
        <select name="size" defaultValue={state.size}>
          <option value="">Every size</option>
          {["XS", "S", "M", "L", "XL", "2XL", "3XL"].map((size) => (
            <option key={size} value={size}>
              {size}
            </option>
          ))}
        </select>
      </label>
      <label>
        <span className="sr-only">Colour</span>
        <select name="color" defaultValue={state.color}>
          <option value="">Every colour</option>
          {colourOptions.map((colour) => (
            <option key={colour.id} value={colour.id}>
              {colour.name}
            </option>
          ))}
        </select>
      </label>
      <label>
        <span className="sr-only">Maximum price</span>
        <select name="max" defaultValue={state.max}>
          <option value="">Any price</option>
          <option value="5000">Under ₹5,000</option>
          <option value="10000">Under ₹10,000</option>
          <option value="15000">Under ₹15,000</option>
          <option value="25000">Under ₹25,000</option>
        </select>
      </label>
      <label>
        <span className="sr-only">Sort by</span>
        <select name="sort" defaultValue={state.sort}>
          <option value="featured">Featured</option>
          <option value="newest">Newest</option>
          <option value="price-low">Price: low to high</option>
          <option value="price-high">Price: high to low</option>
        </select>
      </label>
      <button className="filter-submit" type="submit">
        Apply
      </button>
      <Link className="filter-clear" href={action}>
        Clear
      </Link>
    </form>
  );
}
