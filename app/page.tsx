import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Sparkles } from "lucide-react";
import { CinematicFashionStage } from "@/components/cinematic-fashion-stage";
import { HomeMotion } from "@/components/home-motion";
import { ThreadRevealHero } from "@/components/thread-reveal-hero";
import { products } from "@/lib/catalog";
import { formatINR } from "@/lib/catalog-model";

export const metadata: Metadata = { alternates: { canonical: "/" } };

export default function Home() {
  const runway = products.filter((product) =>
    ["lum-039", "lum-040", "lum-041", "lum-042", "lum-043", "lum-044"].includes(
      product.id,
    ),
  );

  return (
    <>
      <ThreadRevealHero />
      <CinematicFashionStage />

      <HomeMotion>
        <section className="v2-statement" data-home-section="statement">
          <i className="statement-orbit statement-orbit-one" aria-hidden="true" />
          <i className="statement-orbit statement-orbit-two" aria-hidden="true" />
          <div className="v2-statement-primary" data-home-reveal>
            <p className="eyebrow">LUMIÈRE / Collection 03</p>
            <h2 className="v2-statement-title">
              <span data-statement-line>Ethnic, without nostalgia.</span>
              <span data-statement-line>Western, without imitation.</span>
            </h2>
          </div>
          <div className="v2-statement-note" data-home-reveal data-statement-note>
            <span>One house</span>
            <span>{products.length} pieces</span>
            <p>
              We do not separate tradition from now. We cut both with the same eye:
              exacting, feminine, and impossible to ignore.
            </p>
          </div>
        </section>

        <section className="style-quiz-teaser" data-home-section="style-code" data-header-theme="dark">
          <div className="style-quiz-teaser__light" aria-hidden="true" />
          <div className="style-quiz-teaser__index" aria-hidden="true">
            <span>04</span>
            <i />
            <span>YOU</span>
          </div>
          <div className="style-quiz-teaser__copy" data-home-reveal>
            <p className="eyebrow">Find your LUMIÈRE</p>
            <h2>Your wardrobe has a light signature.</h2>
            <p>
              Answer four easy questions. We will find the LUMIÈRE edit that best matches
              your style, occasion and favourite colours.
            </p>
            <button type="button" data-style-quiz-open>
              <Sparkles aria-hidden="true" size={15} strokeWidth={1.5} />
              Reveal my style code
              <ArrowRight aria-hidden="true" size={15} />
            </button>
          </div>
          <div className="style-quiz-teaser__codes" aria-hidden="true" data-home-reveal>
            <span>Quiet</span>
            <span>Radiant</span>
            <span>After dark</span>
            <span>Unbound</span>
          </div>
        </section>

        <section className="making-section" data-home-section="making">
          <div className="making-image" data-making-frame data-header-theme="dark">
            <img
              src="/images/hero-flow-v1/frame-03-stitch.webp"
              srcSet="/images/hero-flow-v1/frame-03-stitch-mobile.webp 864w, /images/hero-flow-v1/frame-03-stitch.webp 1920w"
              sizes="(max-width: 820px) 100vw, 64vw"
              alt="Champagne-gold zari embroidery and a fine needle resting on luminous ivory silk"
              data-home-image
              data-making-media
              loading="lazy"
            />
            <i className="making-thread" aria-hidden="true" />
            <p aria-hidden="true" data-making-ghost>
              THE ACT OF MAKING
            </p>
          </div>
          <div className="making-copy" data-home-reveal data-making-copy>
            <p className="eyebrow">Atelier / New Delhi</p>
            <h2>The hand is not heritage theatre. It is precision.</h2>
            <p>
              A line drawn slowly. A seam placed exactly. Zari held against raw denim.
              Every piece keeps evidence of the woman who made it—and makes space for the
              woman who wears it.
            </p>
            <Link className="text-link" href="/story">
              Inside the maison <ArrowRight aria-hidden="true" size={15} />
            </Link>
          </div>
        </section>

        <section className="wardrobe-section" aria-labelledby="wardrobe-heading">
          <header data-home-reveal>
            <p className="eyebrow">The complete wardrobe</p>
            <h2 id="wardrobe-heading">Every version of her enters differently.</h2>
          </header>
          <div className="wardrobe-grid" data-wardrobe-grid>
            <Link
              className="wardrobe-tile wardrobe-tile-tall"
              href="/collections/gen-z-edit"
              data-motion-card
              data-wardrobe-card
            >
              <img
                className="model-full-frame"
                src="/images/products-v4/39-astra-opal-sculpted-mini.webp"
                alt="Astra opal sculpted mini from the Gen Z Edit"
                data-home-image
                loading="lazy"
              />
              <i className="motion-card-light" aria-hidden="true" />
              <div>
                <span>01 / Main character energy</span>
                <h3>Gen Z Edit</h3>
              </div>
            </Link>
            <Link
              className="wardrobe-tile"
              href="/collections/dresses"
              data-motion-card
              data-wardrobe-card
            >
              <img
                className="model-full-frame"
                src="/images/products-v3/21-solene-draped-mini.webp"
                alt="Solene ivory draped mini dress"
                data-home-image
                loading="lazy"
              />
              <i className="motion-card-light" aria-hidden="true" />
              <div>
                <span>02 / After-light</span>
                <h3>Dresses</h3>
              </div>
            </Link>
            <Link
              className="wardrobe-tile"
              href="/collections/suit-sets"
              data-motion-card
              data-wardrobe-card
            >
              <img
                className="model-full-frame"
                src="/images/products-v2/31-avia-ivory-column-suit.webp?v=2"
                alt="Avia ivory floral suit with a hand-painted organza dupatta"
                data-home-image
                loading="lazy"
              />
              <i className="motion-card-light" aria-hidden="true" />
              <div>
                <span>03 / Memory, sharpened</span>
                <h3>Suit sets</h3>
              </div>
            </Link>
            <Link
              className="wardrobe-tile"
              href="/collections/sarees"
              data-motion-card
              data-wardrobe-card
            >
              <img
                className="model-full-frame"
                src="/images/products-v3/36-nysa-wine-satin-saree.webp"
                alt="Nysa deep-wine contemporary satin saree"
                data-home-image
                loading="lazy"
              />
              <i className="motion-card-light" aria-hidden="true" />
              <div>
                <span>04 / The new drape</span>
                <h3>Sarees</h3>
              </div>
            </Link>
          </div>
        </section>

        <section
          className="kinetic-quote"
          data-header-theme="dark"
          aria-label="LUMIÈRE point of view"
        >
          <p aria-hidden="true" data-kinetic-marquee>
            ONE WARDROBE · EVERY VERSION OF HER ·
          </p>
          <i className="kinetic-orbit kinetic-orbit-one" aria-hidden="true" />
          <i className="kinetic-orbit kinetic-orbit-two" aria-hidden="true" />
          <div data-home-reveal data-kinetic-copy>
            <span>Quiet is a choice.</span>
            <h2>So is being unforgettable.</h2>
          </div>
        </section>

        <section className="runway-edit" aria-labelledby="runway-heading">
          <div className="runway-heading" data-home-reveal>
            <p className="eyebrow">The Gen Z Drop / Look 01–06</p>
            <h2 id="runway-heading">Main-character dressing starts here.</h2>
            <Link className="text-link" href="/collections/gen-z-edit">
              Enter the full drop <ArrowRight aria-hidden="true" size={15} />
            </Link>
          </div>
          <div className="runway-grid">
            {runway.map((product, index) => (
              <Link
                className="runway-look"
                href={`/product/${product.slug}`}
                key={product.id}
                data-motion-card
                data-runway-card
              >
                <figure>
                  <div>
                    <img
                      className="model-full-frame"
                      src={product.image}
                      alt={`${product.name} in ${product.colors[0].name}`}
                      data-home-image
                      loading="lazy"
                    />
                    <i className="motion-card-light" aria-hidden="true" />
                    <span>0{index + 1}</span>
                  </div>
                  <figcaption>
                    <h3>{product.name}</h3>
                    <p>{formatINR(product.price)}</p>
                  </figcaption>
                </figure>
              </Link>
            ))}
          </div>
        </section>

        <section
          className="final-campaign"
          data-home-section="final"
          data-header-theme="dark"
        >
          <img
            className="final-campaign-backdrop"
            src="/images/hero-flow-v1/frame-05-reveal.webp"
            srcSet="/images/hero-flow-v1/frame-05-reveal-mobile.webp 864w, /images/hero-flow-v1/frame-05-reveal.webp 1920w"
            sizes="100vw"
            alt=""
            aria-hidden="true"
            data-final-backdrop
            loading="lazy"
            decoding="async"
          />
          <img
            className="final-campaign-model"
            src="/images/hero-flow-v1/frame-05-reveal.webp"
            srcSet="/images/hero-flow-v1/frame-05-reveal-mobile.webp 864w, /images/hero-flow-v1/frame-05-reveal.webp 1920w"
            sizes="100vw"
            alt="LUMIÈRE woman in a complete ivory and midnight-plum atelier look"
            data-final-model
            loading="lazy"
            decoding="async"
          />
          <i className="final-campaign-beam" aria-hidden="true" />
          <i className="final-campaign-orbit" aria-hidden="true" />
          <div className="final-campaign-positioner">
            <div className="final-campaign-copy" data-home-reveal data-final-copy>
              <p className="eyebrow">LUMIÈRE / Woven in light</p>
              <h2>
                Make an entrance.
                <br />
                Leave the light on.
              </h2>
              <Link className="light-button" href="/shop">
                Discover LUMIÈRE <ArrowRight aria-hidden="true" size={15} />
              </Link>
            </div>
          </div>
        </section>

        <section
          className="trust-strip"
          data-header-theme="dark"
          aria-label="LUMIÈRE prototype notes"
        >
          <div className="trust-strip-track">
            <div className="trust-strip-group">
              <span>Original LUMIÈRE imagery</span>
              <span>XS–3XL across the collection</span>
              <span>Prototype shipping: free over ₹2,999</span>
              <span>7-day size-exchange concept</span>
            </div>
            <div className="trust-strip-group" aria-hidden="true">
              <span>Original LUMIÈRE imagery</span>
              <span>XS–3XL across the collection</span>
              <span>Prototype shipping: free over ₹2,999</span>
              <span>7-day size-exchange concept</span>
            </div>
          </div>
        </section>
      </HomeMotion>
    </>
  );
}
