import type { Metadata } from "next";
import { headers } from "next/headers";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { SiteMotion } from "@/components/site-motion";
import { StoreProvider } from "@/lib/store";
import "./globals.css";

export async function generateMetadata(): Promise<Metadata> {
  const requestHeaders = await headers();
  const host = (requestHeaders.get("x-forwarded-host") ?? requestHeaders.get("host") ?? "localhost:3000")
    .split(",", 1)[0]
    .trim();
  const hostname = host.replace(/:\d+$/u, "").replace(/^\[|\]$/gu, "");
  const isLocalHost =
    hostname === "localhost" ||
    hostname === "127.0.0.1" ||
    hostname === "0.0.0.0" ||
    hostname === "::1" ||
    /^10\./u.test(hostname) ||
    /^192\.168\./u.test(hostname) ||
    /^172\.(?:1[6-9]|2\d|3[01])\./u.test(hostname);
  const forwardedProtocol = requestHeaders.get("x-forwarded-proto")?.split(",", 1)[0].trim();
  const protocol = forwardedProtocol === "http" || forwardedProtocol === "https"
    ? forwardedProtocol
    : isLocalHost
      ? "http"
      : "https";
  const metadataBase = new URL(`${protocol}://${host}`);

  return {
    metadataBase,
    title: {
      default: "LUMEINE — Woven in light",
      template: "%s · LUMEINE",
    },
    description:
      "A cinematic womenswear house for Indian craft, dresses, denim, and tailoring—woven in light.",
    openGraph: {
      title: "LUMEINE — Woven in light",
      description:
        "Indian craft meets dresses, denim, and tailoring in a cinematic fashion house.",
      type: "website",
      images: [{ url: new URL("/og.png", metadataBase).toString(), width: 1200, height: 630 }],
    },
    twitter: {
      card: "summary_large_image",
      title: "LUMEINE — Woven in light",
      description: "Indian craft, dresses, denim, and tailoring—woven in light.",
      images: [new URL("/og.png", metadataBase).toString()],
    },
  };
}

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>
        <StoreProvider>
          <SiteMotion />
          <SiteHeader />
          <main id="main-content" tabIndex={-1}>
            {children}
          </main>
          <SiteFooter />
        </StoreProvider>
      </body>
    </html>
  );
}
