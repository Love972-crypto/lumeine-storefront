import Link from "next/link";

const modules = [
  ["Catalogue", "Products, collections, variants and editorial media"],
  ["Inventory", "Size-level availability, reservations and stock history"],
  ["Orders", "Payment, packing, shipping, cancellations and returns"],
  ["Operations", "Notifications, staff access and immutable audit trail"],
] as const;

export default function AdminFoundationPage() {
  return (
    <main>
      <header>
        <p className="wordmark">LUMEINE</p>
        <nav className="admin-nav" aria-label="Administration">
          <Link href="/status">System status</Link>
          <span>Private console · foundation</span>
        </nav>
      </header>
      <section className="hero">
        <p className="eyebrow">WOVEN IN LIGHT / OPERATIONS</p>
        <h1>The atelier,<br />under control.</h1>
        <p className="lede">
          The separate admin application is ready for the secure authentication and
          commerce modules exposed by the LUMEINE API.
        </p>
      </section>
      <section className="modules" aria-label="Planned administration modules">
        {modules.map(([title, description], index) => (
          <article key={title}>
            <span>0{index + 1}</span>
            <h2>{title}</h2>
            <p>{description}</p>
          </article>
        ))}
      </section>
      <footer>
        <span>Storefront · localhost:3000</span>
        <span>Admin · localhost:3001</span>
        <Link href="/status">API · localhost:4000</Link>
      </footer>
    </main>
  );
}
