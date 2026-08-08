import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Help & Care",
  description: "LUMIÈRE size, fit, delivery, garment care, privacy, and local prototype terms.",
  alternates: { canonical: "/help" },
};

const sizes = [
  ["XS", "32", "25", "35"],
  ["S", "34", "27", "37"],
  ["M", "36", "29", "39"],
  ["L", "38", "31", "41"],
  ["XL", "40", "33", "43"],
  ["2XL", "43", "36", "46"],
  ["3XL", "46", "39", "49"],
];

export default function HelpPage() {
  return (
    <div className="inner-page help-page help-page--concierge">
      <header className="catalog-hero help-hero">
        <div>
          <p className="eyebrow">LUMIÈRE concierge / Prototype care</p>
          <h1>Everything clear. Nothing hidden.</h1>
          <p>
            Fit, delivery, garment care, and exactly how this demonstration checkout
            works.
          </p>
        </div>
        <nav className="help-quick-nav" aria-label="Help topics">
          <a href="#size-guide">
            <span>01</span>
            Size & fit
          </a>
          <a href="#shipping">
            <span>02</span>
            Delivery
          </a>
          <a href="#care">
            <span>03</span>
            Garment care
          </a>
          <a href="#questions">
            <span>04</span>
            Questions
          </a>
          <a href="#privacy">
            <span>05</span>
            Data &amp; prototype
          </a>
        </nav>
      </header>

      <aside className="prototype-disclosure" aria-label="Prototype notice">
        <span>Important</span>
        <p>
          LUMIÈRE is currently a local shoppable prototype. No real payment, parcel, or
          external fulfilment is created. Test checkout details are stored only in the
          local development database as part of the demo order.
        </p>
        <Link className="text-link" href="/shop">
          Explore the wardrobe
        </Link>
      </aside>

      <section
        id="size-guide"
        className="help-section help-size-guide"
        aria-labelledby="size-title"
      >
        <div className="help-section__heading">
          <p className="eyebrow">01 / Size & fit</p>
          <h2 id="size-title">Designed to make room for movement.</h2>
          <p>
            Body measurements are shown in inches. If you sit between two sizes,
            choose the larger size for ease or follow the individual fit note on the
            product page.
          </p>
        </div>
        <div className="table-scroll" tabIndex={0} aria-label="Size guide table; scroll horizontally">
          <table>
            <caption>Body measurement guide in inches</caption>
            <thead>
              <tr>
                <th scope="col">Size</th>
                <th scope="col">Bust</th>
                <th scope="col">Waist</th>
                <th scope="col">Hip</th>
              </tr>
            </thead>
            <tbody>
              {sizes.map((row) => (
                <tr key={row[0]}>
                  <th scope="row">{row[0]}</th>
                  {row.slice(1).map((cell, index) => (
                    <td key={`${row[0]}-${index}`}>{cell}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="fit-notes" aria-label="Fit notes">
          <p>
            <span>Close fit</span>
            Follow the bust and hip measurement first.
          </p>
          <p>
            <span>Relaxed fit</span>
            Use your usual size unless the product note says otherwise.
          </p>
          <p>
            <span>Occasion pieces</span>
            Allow ease for sitting, movement, and layered undergarments.
          </p>
        </div>
      </section>

      <section id="shipping" className="help-section help-columns">
        <div className="help-service-card">
          <p className="eyebrow">02 / Delivery</p>
          <h2>Clear from Bag to door.</h2>
          <p>
            Demo standard delivery is ₹149, or complimentary above ₹2,999. Dispatch is
            represented as 2–4 business days within this prototype.
          </p>
          <ul>
            <li>Delivery cost is calculated automatically in Bag.</li>
            <li>The order summary always shows the complete demo total.</li>
            <li>No parcel or fulfilment request is created.</li>
          </ul>
        </div>
        <div className="help-service-card">
          <p className="eyebrow">03 / Size exchange</p>
          <h2>Try the silhouette.</h2>
          <p>
            The prototype represents a 7-day size exchange for unworn pieces with tags
            attached. No real returns are processed.
          </p>
          <ul>
            <li>Keep all original tags attached.</li>
            <li>Protect embroidery, lace, and surface work.</li>
            <li>Exchange availability would depend on size inventory.</li>
          </ul>
        </div>
      </section>

      <section id="care" className="help-section help-care" aria-labelledby="care-title">
        <header className="help-section__heading">
          <p className="eyebrow">04 / Garment care</p>
          <h2 id="care-title">Keep the surface luminous.</h2>
          <p>
            The individual product care note always takes precedence. These rituals
            protect shape, handwork, and finish between wears.
          </p>
        </header>
        <div className="care-grid">
          <article>
            <span>01</span>
            <h3>Air before storing</h3>
            <p>
              Let occasion pieces breathe away from direct sunlight before they return
              to storage.
            </p>
          </article>
          <article>
            <span>02</span>
            <h3>Respect the handwork</h3>
            <p>
              Follow the individual care note and avoid pressing directly over zari,
              lace, or beads.
            </p>
          </article>
          <article>
            <span>03</span>
            <h3>Fold with intention</h3>
            <p>
              Use tissue between embellished surfaces and refold along different lines
              over time.
            </p>
          </article>
        </div>
      </section>

      <section id="privacy" className="help-section help-columns" aria-label="Data and prototype terms">
        <div className="help-service-card">
          <p className="eyebrow">05 / Local data</p>
          <h2>Private by design.</h2>
          <p>
            Bag, wishlist, demo orders, and admin workflows stay inside this local
            development stack. No analytics vendor, ad pixel, payment processor, or
            delivery provider receives the data.
          </p>
          <ul>
            <li>No card, UPI, or bank details are requested.</li>
            <li>Local test records can be reset before production migration.</li>
            <li>Production privacy, consent, and retention policies remain a launch gate.</li>
          </ul>
        </div>
        <div className="help-service-card">
          <p className="eyebrow">Prototype terms</p>
          <h2>Clear boundaries.</h2>
          <p>
            Prices, availability, delivery windows, exchanges, and provider states are
            realistic simulations for product testing, not a public commercial offer.
          </p>
          <ul>
            <li>No demo order creates a legal purchase or charge.</li>
            <li>No parcel, pickup, refund, or payout leaves the local system.</li>
            <li>Launch requires approved legal copy and live provider credentials.</li>
          </ul>
        </div>
      </section>

      <section
        id="questions"
        className="help-section faq-list help-faq"
        aria-labelledby="questions-title"
      >
        <header className="help-section__heading">
          <p className="eyebrow">06 / Questions</p>
          <h2 id="questions-title">The details, answered.</h2>
        </header>
        <div className="faq-list__items">
          <details>
            <summary>Is this a live shop?</summary>
            <p>
              No. LUMIÈRE is an interactive storefront prototype; no real payment,
              commercial order, or external fulfilment request is submitted.
            </p>
          </details>
          <details>
            <summary>Are the garments and photographs original?</summary>
            <p>
              Yes. The collection, product information, models, and imagery are
              original AI-created concepts developed for LUMIÈRE.
            </p>
          </details>
          <details>
            <summary>What is saved on my device?</summary>
            <p>
              A signed guest-session cookie connects the browser to Bag and wishlist
              records in the local development backend. No third-party advertising
              tracker is installed.
            </p>
          </details>
          <details>
            <summary>Is my checkout information stored?</summary>
            <p>
              For a submitted demo order, contact and address details are stored in the
              local development database so the admin workflow can be tested. The form
              never requests or stores card, UPI, or bank details.
            </p>
          </details>
          <details>
            <summary>Why does the checkout create a reference?</summary>
            <p>
              The local backend creates an idempotent test order reference so status,
              inventory, notification, and admin journeys can be verified. It is not a
              commercial order and never reaches a payment or delivery partner.
            </p>
          </details>
        </div>
      </section>

      <section className="help-closing">
        <div>
          <p className="eyebrow">Still deciding?</p>
          <h2>Return to the piece. Trust the line.</h2>
        </div>
        <div className="help-closing__actions">
          <Link className="primary-button" href="/shop?sort=newest">
            Explore new arrivals
          </Link>
          <Link className="text-link" href="/cart">
            Return to Bag
          </Link>
        </div>
      </section>
    </div>
  );
}
