import type { Metadata } from "next";
import { QueryProvider } from "@/components/providers/QueryProvider";
import { COMPANY, PRODUCT } from "@/lib/brand";
import "./globals.css";

export const metadata: Metadata = {
  title: `${PRODUCT.short} — ${PRODUCT.full}`,
  description: PRODUCT.tagline,
  applicationName: PRODUCT.short,
  authors: [{ name: COMPANY.name }],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-IN">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link
          href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body>
        <QueryProvider>{children}</QueryProvider>
      </body>
    </html>
  );
}
