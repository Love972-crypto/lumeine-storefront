import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CatalogueUnavailable } from "@/components/catalogue-unavailable";
import { ProductDetailView } from "@/components/product-detail-view";
import { ProductGrid } from "@/components/product-card";
import { getProduct, getRelatedProducts } from "@/lib/commerce-api";
import { absoluteUrl, isStorefrontLaunchReady, jsonLd } from "@/lib/site";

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
    alternates: { canonical: `/product/${slug}` },
    openGraph: product ? {
      title: product.name,
      description: product.description,
      type: "website",
      url: absoluteUrl(`/product/${product.slug}`),
      images: [
        { url: absoluteUrl(product.image), alt: `${product.name} in ${product.colors[0].name}` },
        ...(product.alternateImage
          ? [{ url: absoluteUrl(product.alternateImage), alt: `${product.name}, alternate view` }]
          : []),
      ],
    } : undefined,
    twitter: product ? {
      card: "summary_large_image",
      title: product.name,
      description: product.description,
      images: [absoluteUrl(product.image)],
    } : undefined,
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
  const structuredData = {
    "@context": "https://schema.org",
    "@type": "Product",
    "@id": `${absoluteUrl(`/product/${product.slug}`)}#product`,
    name: product.name,
    description: product.description,
    url: absoluteUrl(`/product/${product.slug}`),
    image: [product.image, product.alternateImage]
      .filter((image): image is string => Boolean(image))
      .map(absoluteUrl),
    sku: product.id,
    category: product.categoryLabel,
    material: product.fabric,
    color: product.colors.map((colour) => colour.name).join(", "),
    size: product.sizes.join(", "),
    brand: {
      "@type": "Brand",
      name: "LUMIÈRE",
    },
    audience: {
      "@type": "PeopleAudience",
      suggestedGender: "female",
    },
    ...(isStorefrontLaunchReady()
      ? {
          offers: {
            "@type": "Offer",
            url: absoluteUrl(`/product/${product.slug}`),
            priceCurrency: "INR",
            price: product.price.toFixed(2),
            availability: product.inStock === false
              ? "https://schema.org/OutOfStock"
              : "https://schema.org/InStock",
            itemCondition: "https://schema.org/NewCondition",
          },
        }
      : {}),
  };

  return (
    <div className="inner-page product-page route-page">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLd(structuredData) }}
      />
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
          <h2>Designed to hold the room. A house standard in development.</h2>
        </div>
        <div className="product-service-grid">
          <article>
            <span>01</span>
            <h3>Considered fit</h3>
            <p>Prototype sizing spans XS–3XL with a clear fit note and a represented seven-day exchange concept.</p>
          </article>
          <article>
            <span>02</span>
            <h3>Light-led craft</h3>
            <p>Surface, drape and hardware are chosen for how they move through light.</p>
          </article>
          <article>
            <span>03</span>
            <h3>Fulfilment concept</h3>
            <p>The intended flow is careful studio packing and a two-to-four-working-day dispatch window.</p>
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
