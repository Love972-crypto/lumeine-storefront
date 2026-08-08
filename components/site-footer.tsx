import Link from "next/link";
import { ArrowUpRight } from "lucide-react";

export function SiteFooter() {
  return (
    <footer className="site-footer" data-header-theme="dark">
      <div className="footer-light-line" aria-hidden="true">
        <span />
      </div>
      <div className="footer-brand">
        <p className="eyebrow">LUMIÈRE / Woven in light</p>
        <h2>Wear the light.<br />Leave the afterimage.</h2>
        <Link className="footer-cta" href="/shop">
          Enter the collection <ArrowUpRight aria-hidden="true" size={18} />
        </Link>
      </div>
      <Link className="footer-campaign" href="/story" aria-label="Discover the LUMIÈRE story">
        <img
          src="/images/products-v4/39-astra-opal-sculpted-mini.webp"
          alt="LUMIÈRE Astra Opal sculpted mini campaign"
          loading="lazy"
          decoding="async"
        />
        <span>
          <small>House story / 01</small>
          The world behind the wardrobe
          <ArrowUpRight aria-hidden="true" size={17} />
        </span>
      </Link>
      <div className="footer-links">
        <div>
          <p>Wardrobe</p>
          <Link href="/shop">Shop all</Link>
          <Link href="/collections/gen-z-edit">Gen Z Edit</Link>
          <Link href="/collections/dresses">Dresses</Link>
          <Link href="/collections/denim">Denim</Link>
        </div>
        <div>
          <p>Atelier</p>
          <Link href="/collections/suit-sets">Suit sets</Link>
          <Link href="/collections/sarees">Sarees</Link>
          <Link href="/collections/lehengas">Lehengas</Link>
          <Link href="/collections/fusion">Fusion</Link>
        </div>
        <div>
          <p>House</p>
          <Link href="/story">Our story</Link>
          <Link href="/help#size-guide">Size guide</Link>
          <Link href="/help#shipping">Shipping & returns</Link>
          <Link href="/help#care">Garment care</Link>
          <Link href="/help#privacy">Data & prototype terms</Link>
        </div>
      </div>
      <div className="footer-wordmark" aria-hidden="true">
        LUMIÈRE
      </div>
      <div className="footer-bottom">
        <span>© 2026 LUMIÈRE</span>
        <span>Woven in light · New Delhi / Worldwide</span>
        <span>Interactive concept store</span>
      </div>
    </footer>
  );
}
