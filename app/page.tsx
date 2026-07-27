import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { ThreadRevealHero } from "@/components/thread-reveal-hero";
import { collections, formatINR, products } from "@/lib/catalog";

export default function Home() {
  const featured = products.filter((product) => product.tags.includes("festive-atelier")).slice(0, 4);
  const editorialCollections = collections.filter((collection) =>
    ["suit-sets", "lehengas", "fusion"].includes(collection.slug),
  );

  return (
    <>
      <ThreadRevealHero />

      <section className="manifesto-section">
        <p className="eyebrow">The LUMEINE perspective</p>
        <h2>
          Indian craft, reframed through
          <br />
          proportion, movement, and light.
        </h2>
        <p>
          We begin with the thread, honour the hand, then cut every piece for the way
          women live now.
        </p>
      </section>

      <section className="atelier-feature">
        <div className="atelier-image editorial-image-wrap">
          <img
            src="/images/editorial/lehengas.webp"
            alt="LUMEINE's Festive Atelier lehenga in warm architectural light"
            loading="lazy"
          />
        </div>
        <div className="atelier-copy">
          <p className="eyebrow">Edition 01</p>
          <h2>The Festive Atelier</h2>
          <p>
            Burnished zari, weightless organza, and silhouettes that let occasionwear
            breathe.
          </p>
          <Link className="text-link" href="/shop?occasion=Festive">
            Enter the atelier <ArrowRight aria-hidden="true" size={15} />
          </Link>
        </div>
      </section>

      <section className="collection-editorial" aria-labelledby="collections-heading">
        <div className="section-heading">
          <div>
            <p className="eyebrow">Ways into LUMEINE</p>
            <h2 id="collections-heading">Find your form.</h2>
          </div>
          <Link className="text-link" href="/shop">
            Shop all <ArrowRight aria-hidden="true" size={15} />
          </Link>
        </div>
        <div className="editorial-grid">
          {editorialCollections.map((collection, index) => (
            <Link
              className={`editorial-card editorial-card-${index + 1}`}
              href={`/collections/${collection.slug}`}
              key={collection.slug}
            >
              <div className="editorial-image-wrap">
                <img src={collection.image} alt="" loading="lazy" />
              </div>
              <span>{collection.eyebrow}</span>
              <h3>{collection.name}</h3>
              <p>{collection.description}</p>
            </Link>
          ))}
        </div>
      </section>

      <section className="featured-products" aria-labelledby="featured-heading">
        <div className="section-heading">
          <div>
            <p className="eyebrow">The luminous edit</p>
            <h2 id="featured-heading">Four pieces, infinite evenings.</h2>
          </div>
          <Link className="text-link" href="/shop">
            View the full collection <ArrowRight aria-hidden="true" size={15} />
          </Link>
        </div>
        <div className="home-lookbook">
          {featured.map((product, index) => (
            <Link
              className="home-look"
              href={`/product/${product.slug}`}
              key={product.id}
            >
              <figure>
                <div className="editorial-image-wrap">
                  <img
                    src={product.image}
                    alt={`${product.name} in ${product.colors[0].name}`}
                    loading="lazy"
                  />
                </div>
                <figcaption>
                  <span>Look 0{index + 1}</span>
                  <h3>{product.name}</h3>
                  <p>{formatINR(product.price)}</p>
                </figcaption>
              </figure>
            </Link>
          ))}
        </div>
      </section>

      <section className="craft-section">
        <div className="craft-copy">
          <p className="eyebrow">Made in the detail</p>
          <h2>The hand remains visible.</h2>
          <p>
            Tiny irregularities are not hidden. They are the signature of people, patience,
            and a material understood over generations.
          </p>
          <Link className="light-button" href="/story">
            Read our story
          </Link>
        </div>
        <div className="craft-visual">
          <img
            src="/images/hero/macro-desktop.webp"
            alt="Extreme close-up of champagne zari thread crossing midnight-plum silk"
            loading="lazy"
          />
          <span>01 / Thread</span>
          <span>02 / Hand</span>
          <span>03 / Light</span>
        </div>
      </section>

      <section className="closing-campaign">
        <picture>
          <source media="(max-width: 767px)" srcSet="/images/hero/full-mobile.webp" />
          <img src="/images/hero/full-desktop.webp" alt="" loading="lazy" />
        </picture>
        <div>
          <p className="eyebrow">LUMEINE</p>
          <h2>Woven in light.</h2>
          <Link className="light-button" href="/shop">
            Discover the collection
          </Link>
        </div>
      </section>

      <section className="trust-strip" aria-label="LUMEINE promises">
        <span>Hand-finished details</span>
        <span>Inclusive XS–3XL sizing</span>
        <span>Complimentary delivery over ₹2,999</span>
        <span>Easy 7-day size exchange</span>
      </section>
    </>
  );
}
