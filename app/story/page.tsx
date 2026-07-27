import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Our Story",
  description: "The light, loom, and contemporary Indian perspective behind LUMEINE.",
};

export default function StoryPage() {
  return (
    <div className="story-page">
      <section className="story-hero">
        <picture>
          <source media="(max-width: 767px)" srcSet="/images/hero/detail-mobile.webp" />
          <img src="/images/hero/detail-desktop.webp" alt="" />
        </picture>
        <div>
          <p className="eyebrow">Our story</p>
          <h1>We design for the moment fabric meets light.</h1>
        </div>
      </section>

      <section className="story-intro">
        <p className="eyebrow">LUMEINE · loo-MAYN</p>
        <h2>A name shaped by lumière and lumen. A point of view rooted here.</h2>
        <p>
          LUMEINE is a fictional contemporary Indian fashion house created to honour the
          intelligence of craft without freezing it in time. We begin with familiar forms,
          then reconsider their weight, proportion, and movement.
        </p>
      </section>

      <section className="story-principles">
        <article>
          <span>01</span>
          <h3>Light</h3>
          <p>Colour and surface are chosen for how they change from morning into evening.</p>
        </article>
        <article>
          <span>02</span>
          <h3>Loom</h3>
          <p>The hand remains visible in stitch, edge, weave, and considered imperfection.</p>
        </article>
        <article>
          <span>03</span>
          <h3>Presence</h3>
          <p>Every silhouette makes room for the person wearing it—not the other way around.</p>
        </article>
      </section>

      <section className="story-craft">
        <img
          src="/images/hero/macro-desktop.webp"
          alt="Champagne zari threads crossing midnight-plum silk"
        />
        <div>
          <p className="eyebrow">A slower attention</p>
          <h2>Details that reward a closer look.</h2>
          <p>
            Our digital collection imagines long-term partnerships with specialist weaving,
            embroidery, tailoring, and finishing studios across India.
          </p>
          <Link className="primary-button" href="/shop">
            Explore the collection
          </Link>
        </div>
      </section>
    </div>
  );
}
