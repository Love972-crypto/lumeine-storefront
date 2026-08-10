import type { Metadata } from "next";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { SiteMotion } from "@/components/site-motion";
import { StyleQuiz } from "@/components/style-quiz";
import { BrandPrelude } from "@/components/brand-prelude";
import { brandPreludeBootstrapScript } from "@/lib/brand-prelude";
import { absoluteUrl, jsonLd, siteUrl } from "@/lib/site";
import { StoreProvider } from "@/lib/store";
import "./globals.css";
import "./brand-prelude.css";

const metadataBase = siteUrl;

export const metadata: Metadata = {
  metadataBase,
  title: {
    default: "LUMIÈRE — Woven in light",
    template: "%s · LUMIÈRE",
  },
  description:
    "A cinematic womenswear house for Indian craft, dresses, denim, and tailoring—woven in light.",
  icons: {
    icon: [{ url: "/favicon.svg", type: "image/svg+xml" }],
    shortcut: "/favicon.svg",
  },
  openGraph: {
    title: "LUMIÈRE — Woven in light",
    description:
      "Indian craft meets dresses, denim, and tailoring in a cinematic fashion house.",
    type: "website",
    images: [{ url: new URL("/og.png", metadataBase).toString(), width: 1200, height: 630 }],
  },
  twitter: {
    card: "summary_large_image",
    title: "LUMIÈRE — Woven in light",
    description: "Indian craft, dresses, denim, and tailoring—woven in light.",
    images: [new URL("/og.png", metadataBase).toString()],
  },
};

const houseStructuredData = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": `${siteUrl.origin}/#house`,
      name: "LUMIÈRE",
      url: siteUrl.toString(),
      logo: absoluteUrl("/favicon.svg"),
      slogan: "Woven in light.",
      description:
        "A womenswear house where Indian craft meets dresses, denim, and tailoring.",
    },
    {
      "@type": "WebSite",
      "@id": `${siteUrl.origin}/#website`,
      url: siteUrl.toString(),
      name: "LUMIÈRE",
      publisher: { "@id": `${siteUrl.origin}/#house` },
      potentialAction: {
        "@type": "SearchAction",
        target: `${absoluteUrl("/search")}?q={search_term_string}`,
        "query-input": "required name=search_term_string",
      },
    },
  ],
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body>
        <script
          dangerouslySetInnerHTML={{ __html: brandPreludeBootstrapScript() }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: jsonLd(houseStructuredData) }}
        />
        <BrandPrelude />
        <StoreProvider>
          <SiteMotion />
          <SiteHeader />
          <StyleQuiz />
          <main id="main-content" tabIndex={-1}>
            {children}
          </main>
          <SiteFooter />
        </StoreProvider>
      </body>
    </html>
  );
}
