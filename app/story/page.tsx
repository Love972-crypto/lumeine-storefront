import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Maison",
  description:
    "The women, line, light, and contemporary Indian point of view behind LUMIÈRE.",
  alternates: { canonical: "/story" },
};

export default function StoryPage() {
  return (
    <div className="story-page story-page--maison">
      <section
        className="story-hero story-hero--maison"
        data-header-theme="dark"
        data-site-parallax
      >
        <img
          src="/images/hero-v2/frame-02-needle.webp"
          alt=""
          fetchPriority="high"
        />
        <div className="story-hero__copy" data-site-hero-copy>
          <p className="eyebrow">The maison / New Delhi</p>
          <h1>The future is drawn in light.</h1>
          <p>
            A contemporary Indian house where light, line, and the intelligence of
            making shape every silhouette.
          </p>
        </div>
        <p className="story-hero__index" aria-hidden="true">
          LUMIÈRE / 01
        </p>
      </section>

      <section
        className="story-intro story-intro--manifesto"
        aria-labelledby="story-manifesto"
      >
        <div>
          <p className="eyebrow">LUMIÈRE · loo-MYEHR</p>
          <h2 id="story-manifesto">
            Light is our material. India is our instinct. The woman is the point.
          </h2>
        </div>
        <div className="story-intro__note">
          <span>Woven in light.</span>
          <p>
            LUMIÈRE is a contemporary Indian fashion concept built on one refusal:
            craft should never be treated like a museum object. We imagine handwork
            beside denim, silk beside severe tailoring, and familiar drapes against
            unfamiliar proportion.
          </p>
          <p>
            The result is neither a costume of the past nor an imitation of elsewhere.
            It is a wardrobe with its own point of view—precise, feminine, and alive in
            motion.
          </p>
          <p>
            This local atelier is a shoppable concept: its original imagery, product
            stories, and service details remain illustrative until launch.
          </p>
        </div>
      </section>

      <section className="story-principles" aria-label="LUMIÈRE design principles">
        <article>
          <span>01</span>
          <p className="eyebrow">Cut</p>
          <h3>The line must earn its place.</h3>
          <p>
            Every shoulder, seam, and fall begins as a line with a reason to exist.
          </p>
        </article>
        <article>
          <span>02</span>
          <p className="eyebrow">Make</p>
          <h3>The hand shapes the idea.</h3>
          <p>
            Stitch, edge, and tension draw from the intelligence of the women whose
            craft inspires them.
          </p>
        </article>
        <article>
          <span>03</span>
          <p className="eyebrow">Wear</p>
          <h3>The room completes the silhouette.</h3>
          <p>
            A piece is finished only when the woman wearing it changes the atmosphere.
          </p>
        </article>
      </section>

      <section className="story-quote" aria-label="LUMIÈRE point of view">
        <p className="eyebrow">Our point of view</p>
        <blockquote>
          We do not preserve craft by keeping it still. We preserve it by giving it a
          future.
        </blockquote>
        <span>Atelier note / Collection 03</span>
      </section>

      <section className="story-craft story-craft--zari">
        <img
          src="/images/hero-v2/frame-01-thread.webp"
          alt="Champagne zari thread crossing raw ivory silk"
          loading="lazy"
          decoding="async"
        />
        <div className="story-craft__copy">
          <p className="eyebrow">Material study / Zari</p>
          <h2>Quiet details that refuse to disappear.</h2>
          <p>
            Our concepts begin with how zari moves through silk. Denim is imagined
            with the discipline of suiting. Every drape is studied in motion, never
            only against a static frame. Nothing is added merely to look expensive.
          </p>
          <Link className="text-link" href="/collections/suit-sets">
            Discover the Indian Atelier
          </Link>
        </div>
      </section>

      <section className="story-process" aria-labelledby="story-process-title">
        <header>
          <p className="eyebrow">From light to presence</p>
          <h2 id="story-process-title">Four acts. One unmistakable line.</h2>
        </header>
        <ol>
          <li>
            <span>01</span>
            <div>
              <h3>Observe</h3>
              <p>Begin with how light moves across the surface and around the body.</p>
            </div>
          </li>
          <li>
            <span>02</span>
            <div>
              <h3>Cut</h3>
              <p>Resolve proportion before ornament, from the shoulder to the final hem.</p>
            </div>
          </li>
          <li>
            <span>03</span>
            <div>
              <h3>Embroider</h3>
              <p>
                Place craft references where they change the line, never where they
                merely fill space.
              </p>
            </div>
          </li>
          <li>
            <span>04</span>
            <div>
              <h3>Move</h3>
              <p>Resolve every drape and silhouette through motion, where clothes become presence.</p>
            </div>
          </li>
        </ol>
      </section>

      <section className="story-closing" data-header-theme="dark">
        <img
          className="story-closing-backdrop"
          src="/images/hero-v2/frame-05-reveal.webp"
          alt=""
          aria-hidden="true"
          loading="lazy"
          decoding="async"
        />
        <img
          className="story-closing-model"
          src="/images/hero-v2/frame-05-reveal.webp"
          alt="LUMIÈRE woman wearing the finished ivory and midnight-plum atelier look"
          loading="lazy"
          decoding="async"
        />
        <div>
          <p className="eyebrow">Collection 03 / Woven in light</p>
          <h2>Inspired by craft. Finished by her.</h2>
          <p>
            Enter a wardrobe where Indian craft, after-dark dresses, denim, and
            tailoring speak with one voice.
          </p>
          <Link className="light-button" href="/shop?sort=newest">
            Enter the wardrobe
          </Link>
        </div>
      </section>
    </div>
  );
}
