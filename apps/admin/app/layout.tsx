import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "LUMEINE Atelier Console",
  description: "Private catalogue and commerce operations for LUMEINE.",
  icons: { icon: "/favicon.ico" },
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
