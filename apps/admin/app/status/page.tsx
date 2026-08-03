import Link from "next/link";

export const dynamic = "force-dynamic";

type ApiHealth = {
  status: string;
  service: string;
  storeDriver: string;
};

type CataloguePage = {
  pageInfo: {
    totalItems: number;
  };
};

async function readApi<T>(path: string): Promise<T> {
  const origin = process.env.LUMEINE_API_INTERNAL_URL ?? "http://127.0.0.1:4000";
  const response = await fetch(`${origin}${path}`, {
    cache: "no-store",
    signal: AbortSignal.timeout(2_500),
  });

  if (!response.ok) {
    throw new Error(`API returned HTTP ${response.status}`);
  }

  const payload = (await response.json()) as { ok: boolean; data: T };
  if (!payload.ok) {
    throw new Error("API returned an unsuccessful envelope");
  }

  return payload.data;
}

export default async function SystemStatusPage() {
  let health: ApiHealth | null = null;
  let catalogue: CataloguePage | null = null;
  let errorMessage: string | null = null;

  try {
    [health, catalogue] = await Promise.all([
      readApi<ApiHealth>("/health"),
      readApi<CataloguePage>("/v1/products?page=1"),
    ]);
  } catch (error) {
    errorMessage = error instanceof Error ? error.message : "API connection failed";
  }

  const connected = health?.status === "ok";

  return (
    <main className="status-page">
      <header>
        <Link className="wordmark" href="/">LUMEINE</Link>
        <span>Private console · system proof</span>
      </header>

      <section className="status-hero">
        <div>
          <p className="eyebrow">SYSTEM / LIVE LOCAL</p>
          <h1>Commerce<br />pulse.</h1>
        </div>
        <div className={`live-indicator ${connected ? "is-live" : "is-down"}`}>
          <i aria-hidden="true" />
          <span>{connected ? "API connected" : "API unavailable"}</span>
        </div>
      </section>

      <section className="status-grid" aria-label="Live backend status">
        <article>
          <span>01 / SERVICE</span>
          <strong>{health?.service ?? "lumeine-api"}</strong>
          <p>{connected ? "Healthy and accepting local requests" : errorMessage}</p>
        </article>
        <article>
          <span>02 / STORAGE</span>
          <strong>{health?.storeDriver ?? "Unavailable"}</strong>
          <p>Local validation mode; MySQL is required for production.</p>
        </article>
        <article>
          <span>03 / CATALOGUE</span>
          <strong>{catalogue?.pageInfo.totalItems ?? "—"}</strong>
          <p>Published products returned by the commerce API.</p>
        </article>
        <article>
          <span>04 / BOUNDARY</span>
          <strong>API only</strong>
          <p>Storefront and admin never read the database directly.</p>
        </article>
      </section>

      <footer>
        <Link href="/">← Admin overview</Link>
        <span>Storefront · localhost:3000</span>
        <span>API · localhost:4000</span>
      </footer>
    </main>
  );
}
