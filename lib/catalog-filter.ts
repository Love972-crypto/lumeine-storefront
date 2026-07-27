import { products, type Product } from "./catalog";

export type CatalogQuery = Record<string, string | string[] | undefined>;

function valueOf(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] ?? "" : value ?? "";
}

export function getCatalogState(query: CatalogQuery) {
  return {
    q: valueOf(query.q).trim(),
    category: valueOf(query.category),
    occasion: valueOf(query.occasion),
    size: valueOf(query.size),
    color: valueOf(query.color),
    max: valueOf(query.max),
    sort: valueOf(query.sort) || "featured",
  };
}

export function filterCatalog(
  query: CatalogQuery,
  source: Product[] = products,
  lockedCollection?: string,
) {
  const state = getCatalogState(query);
  const search = state.q.toLocaleLowerCase();
  const max = Number(state.max);

  const filtered = source.filter((product) => {
    const collectionMatch =
      !lockedCollection ||
      (lockedCollection === "teen-edit"
        ? product.tags.includes("teen-edit")
        : product.category === lockedCollection);
    const searchMatch =
      !search ||
      [
        product.name,
        product.categoryLabel,
        product.description,
        product.fabric,
        product.fit,
        ...product.colors.map((color) => color.name),
        ...product.occasions,
        ...product.tags,
      ]
        .join(" ")
        .toLocaleLowerCase()
        .includes(search);
    return (
      collectionMatch &&
      searchMatch &&
      (!state.category || product.category === state.category) &&
      (!state.occasion || product.occasions.includes(state.occasion)) &&
      (!state.size || product.sizes.includes(state.size)) &&
      (!state.color || product.colors.some((color) => color.id === state.color)) &&
      (!max || product.price <= max)
    );
  });

  return filtered.toSorted((a, b) => {
    if (state.sort === "price-low") return a.price - b.price;
    if (state.sort === "price-high") return b.price - a.price;
    if (state.sort === "newest") {
      return Number(Boolean(b.badge === "New")) - Number(Boolean(a.badge === "New"));
    }
    return (
      Number(Boolean(b.badge === "Bestseller")) - Number(Boolean(a.badge === "Bestseller"))
    );
  });
}
