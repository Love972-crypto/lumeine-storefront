import Link from "next/link";

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="footer-brand">
        <p className="eyebrow">LUMEINE</p>
        <h2>Light, woven into form.</h2>
        <p>
          Contemporary Indian dressing shaped by craft, movement, and the way fabric holds
          light.
        </p>
      </div>
      <div className="footer-links">
        <div>
          <p>Explore</p>
          <Link href="/shop">Shop all</Link>
          <Link href="/collections/suit-sets">Suit sets</Link>
          <Link href="/collections/lehengas">Occasion</Link>
          <Link href="/collections/teen-edit">Teen edit</Link>
        </div>
        <div>
          <p>About</p>
          <Link href="/story">Our story</Link>
          <Link href="/help#size-guide">Size guide</Link>
          <Link href="/help#shipping">Shipping & returns</Link>
          <Link href="/help#care">Garment care</Link>
        </div>
      </div>
      <div className="footer-bottom">
        <span>© 2026 LUMEINE</span>
        <span>Interactive concept store · India</span>
      </div>
    </footer>
  );
}
