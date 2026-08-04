import type { Metadata } from "next";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { SiteMotion } from "@/components/site-motion";
import { StoreProvider } from "@/lib/store";
import "./globals.css";

const metadataBase = new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000");

export const metadata: Metadata = {
  metadataBase,
  title: {
    default: "LUMEINE — Woven in light",
    template: "%s · LUMEINE",
  },
  description:
    "A cinematic womenswear house for Indian craft, dresses, denim, and tailoring—woven in light.",
  icons: {
    icon: [{ url: "/favicon.svg", type: "image/svg+xml" }],
    shortcut: "/favicon.svg",
  },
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
