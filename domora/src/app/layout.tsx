import type { Metadata, Viewport } from "next";
import { Inter, Playfair_Display } from "next/font/google";
import { Header } from "@/components/layout/header";
import { CompareBar } from "@/components/compare/compare-bar";
import { Footer } from "@/components/layout/footer";
import "./globals.css";

const inter = Inter({ subsets: ["latin", "cyrillic"], variable: "--font-inter", display: "swap" });
const playfair = Playfair_Display({
  subsets: ["latin", "cyrillic"],
  variable: "--font-playfair",
  display: "swap",
});

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: { default: "Domora — довгострокова оренда житла в Україні", template: "%s · Domora" },
  description:
    "Знаходьте квартири, будинки та кімнати для довгострокової оренди. Фільтри, карта і чат із власниками в одному місці.",
  openGraph: {
    type: "website",
    locale: "uk_UA",
    siteName: "Domora",
    title: "Domora — довгострокова оренда житла в Україні",
    description: "Квартири, будинки та кімнати для довгострокової оренди від власників і агентств.",
  },
};

export const viewport: Viewport = { themeColor: "#f8f8f5" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="uk" className={`${inter.variable} ${playfair.variable}`}>
      <body className="flex min-h-dvh flex-col bg-background font-sans text-foreground antialiased">
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-full focus:bg-accent focus:px-4 focus:py-2 focus:text-white"
        >
          Перейти до вмісту
        </a>
        <Header />
        <main id="main" className="flex-1">
          {children}
        </main>
        <Footer />
        <CompareBar />
      </body>
    </html>
  );
}
