import Link from "next/link";

const categoryLinks = [
  ["gen-z-edit", "Gen Z"],
  ["dresses", "Dresses"],
  ["denim", "Denim"],
  ["tailoring", "Tailoring"],
  ["tops", "Tops"],
  ["suit-sets", "Suit sets"],
  ["lehengas", "Lehengas"],
  ["fusion", "Fusion"],
  ["sarees", "Sarees"],
] as const;

export function CatalogueCategoryIndex({
  currentSlug,
}: {
  currentSlug?: string;
}) {
  return (
    <nav
      className="shop-category-strip catalogue-category-index"
      aria-label="Shop by category"
    >
      {categoryLinks.map(([slug, label], index) => (
        <Link
          href={`/collections/${slug}`}
          key={slug}
          aria-current={currentSlug === slug ? "page" : undefined}
        >
          <span>{String(index + 1).padStart(2, "0")}</span>
          {label}
          <i aria-hidden="true" />
        </Link>
      ))}
    </nav>
  );
}
