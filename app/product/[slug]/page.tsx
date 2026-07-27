import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ProductDetailView } from "@/components/product-detail-view";
import { ProductGrid } from "@/components/product-card";
import { getProduct, products } from "@/lib/catalog";

export function generateStaticParams() {
  return products.map((product) => ({ slug: product.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const product = getProduct(slug);
  return {
    title: product?.name ?? "Product",
    description: product?.description,
  };
}

export default async function ProductPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const product = getProduct(slug);
  if (!product) notFound();
  const related = products
    .filter((item) => item.category === product.category && item.id !== product.id)
    .slice(0, 4);

  return (
    <div className="inner-page product-page">
      <nav className="breadcrumbs" aria-label="Breadcrumb">
        <Link href="/">Home</Link>
        <span>/</span>
        <Link href={`/collections/${product.category}`}>{product.categoryLabel}</Link>
        <span>/</span>
        <span>{product.name}</span>
      </nav>
      <ProductDetailView product={product} />
      {related.length > 0 && (
        <section className="related-products" aria-labelledby="related-heading">
          <div className="section-heading">
            <div>
              <p className="eyebrow">Continue the story</p>
              <h2 id="related-heading">You may also notice</h2>
            </div>
          </div>
          <ProductGrid items={related} />
        </section>
      )}
    </div>
  );
}
