import type { Metadata } from "next";

export const metadata: Metadata = { title: "Help & Care" };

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
    <div className="inner-page help-page">
      <header className="catalog-hero">
        <p className="eyebrow">Care, fit, and delivery</p>
        <h1>Help, without the small print.</h1>
        <p>Everything you need to understand this demonstration collection.</p>
      </header>

      <section id="size-guide" className="help-section">
        <p className="eyebrow">Size guide</p>
        <h2>Designed to make room for movement.</h2>
        <p>Body measurements in inches. Choose the larger size when between measurements.</p>
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Size</th>
                <th>Bust</th>
                <th>Waist</th>
                <th>Hip</th>
              </tr>
            </thead>
            <tbody>
              {sizes.map((row) => (
                <tr key={row[0]}>
                  {row.map((cell) => (
                    <td key={cell}>{cell}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section id="shipping" className="help-section help-columns">
        <div>
          <p className="eyebrow">Shipping</p>
          <h2>Clear from Bag to door.</h2>
          <p>
            Demo standard delivery is ₹149, or complimentary above ₹2,999. Dispatch is
            represented as 2–4 business days.
          </p>
        </div>
        <div>
          <p className="eyebrow">Returns</p>
          <h2>Try the silhouette.</h2>
          <p>
            The prototype represents a 7-day size exchange for unworn pieces with tags
            attached. No real returns are processed.
          </p>
        </div>
      </section>

      <section id="care" className="help-section">
        <p className="eyebrow">Garment care</p>
        <h2>Keep the surface luminous.</h2>
        <div className="care-grid">
          <article>
            <span>01</span>
            <h3>Air before storing</h3>
            <p>Let occasion pieces breathe away from direct sunlight before they return to storage.</p>
          </article>
          <article>
            <span>02</span>
            <h3>Respect the handwork</h3>
            <p>Follow the individual care note and avoid pressing directly over zari or beads.</p>
          </article>
          <article>
            <span>03</span>
            <h3>Fold with intention</h3>
            <p>Use tissue between embellished surfaces and refold along different lines over time.</p>
          </article>
        </div>
      </section>

      <section className="help-section faq-list">
        <p className="eyebrow">Questions</p>
        <h2>Frequently asked</h2>
        <details>
          <summary>Is this a live shop?</summary>
          <p>No. LUMEINE is an interactive storefront prototype; no payment or order is submitted.</p>
        </details>
        <details>
          <summary>Are the garments and photographs real?</summary>
          <p>The collection, product information, models, and imagery are original AI-created concepts.</p>
        </details>
        <details>
          <summary>Is my checkout information stored?</summary>
          <p>No. Contact and address fields are validated in the browser and are never persisted.</p>
        </details>
      </section>
    </div>
  );
}
