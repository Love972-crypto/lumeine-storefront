import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CatalogueUnavailable } from "@/components/catalogue-unavailable";
import { ProductDetailView } from "@/components/product-detail-view";
import { ProductGrid } from "@/components/product-card";
import { getProduct, getRelatedProducts } from "@/lib/commerce-api";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const product = await getProduct(slug).catch(() => null);
  return {
    title: product?.name ?? "Product",
    description: product?.description,
  };
}

export default async function ProductPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  let product;
  try {
    product = await getProduct(slug);
  } catch (error) {
    return <CatalogueUnavailable message={error instanceof Error ? error.message : undefined} />;
  }
  if (!product) notFound();
  const related = await getRelatedProducts(product);

  return (
    <div className="inner-page product-page route-page">
      <div className="product-breadcrumb-row" data-route-reveal>
        <nav className="breadcrumbs" aria-label="Breadcrumb">
          <Link href="/">Home</Link>
          <span>/</span>
          <Link href={`/collections/${product.category}`}>{product.categoryLabel}</Link>
          <span>/</span>
          <span>{product.name}</span>
        </nav>
        <p>Woven in light · LUMIÈRE atelier</p>
      </div>
      <ProductDetailView product={product} />
      <section className="product-service-story" aria-label="The LUMIÈRE promise">
        <div>
          <p className="eyebrow">The house standard</p>
          <h2>Designed to hold the room. Finished to last beyond it.</h2>
        </div>
        <div className="product-service-grid">
          <article>
            <span>01</span>
            <h3>Considered fit</h3>
            <p>Sizes XS–3XL with a clear fit note and a seven-day size exchange.</p>
          </article>
          <article>
            <span>02</span>
            <h3>Light-led craft</h3>
            <p>Surface, drape and hardware are chosen for how they move through light.</p>
          </article>
          <article>
            <span>03</span>
            <h3>Studio dispatch</h3>
            <p>Carefully packed and dispatched in two to four working days.</p>
          </article>
        </div>
      </section>
      {related.length > 0 && (
        <section className="related-products route-section" aria-labelledby="related-heading">
          <div className="section-heading">
            <div>
              <p className="eyebrow">The next frame</p>
              <h2 id="related-heading">Stay in this light.</h2>
            </div>
            <Link className="text-link" href={`/collections/${product.category}`}>
              Explore {product.categoryLabel}
            </Link>
          </div>
          <ProductGrid items={related} />
        </section>
      )}
    </div>
  );
}
