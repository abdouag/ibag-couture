import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono, Cormorant_Garamond } from "next/font/google";
import "./globals.css";
import Header from "@/components/Header";
import CartToast from "@/components/CartToast";
import PageLoader from "@/components/PageLoader";
import WhatsAppFloat from "@/components/WhatsAppFloat";
import Analytics from "@/components/Analytics";
import { CartProvider } from "@/contexts/CartContext";
import { FavoritesProvider } from "@/contexts/FavoritesContext";
import { buildMenuTree, getCategories, getCollections, getPublicSettings, SITE_URL } from "@/lib/site";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

// Serif des titres
const cormorant = Cormorant_Garamond({
  variable: "--font-cormorant",
  subsets: ["latin"],
  weight: ["300", "400", "500", "600"],
  style: ["normal", "italic"],
  display: "swap",
});

export const viewport: Viewport = {
  themeColor: "#111111",
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
};

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getPublicSettings();
  const title = settings?.seo.siteTitle || "Ibag Couture | Couture africaine sur mesure à Dakar";
  const description =
    settings?.seo.siteDescription ||
    "Maison de couture africaine à Dakar. Costumes, boubous, tenues de cérémonie, chaussures et accessoires. Prêt-à-porter et sur mesure, livraison 48h.";
  const ogImage = settings?.seo.ogImage || "/logo.png";

  return {
    title: { default: title, template: "%s | Ibag Couture" },
    description,
    keywords: [
      "couture sur mesure", "couture africaine", "costume africain", "boubou", "bazin", "tenue de cérémonie",
      "mode africaine", "Dakar", "prêt-à-porter africain", "Ibag Couture",
    ],
    authors: [{ name: "Ibag Couture" }],
    creator: "Ibag Couture",
    publisher: "Ibag Couture",
    metadataBase: new URL(SITE_URL),
    alternates: { canonical: "/" },
    openGraph: {
      type: "website",
      locale: "fr_FR",
      url: SITE_URL,
      siteName: "Ibag Couture",
      title,
      description,
      images: [{ url: ogImage, width: 1200, height: 630, alt: "Ibag Couture" }],
    },
    twitter: { card: "summary_large_image", title, description, images: [ogImage] },
    robots: {
      index: true,
      follow: true,
      googleBot: { index: true, follow: true, "max-video-preview": -1, "max-image-preview": "large", "max-snippet": -1 },
    },
    manifest: "/manifest.json",
    icons: {
      icon: [
        { url: "/favicon.ico", sizes: "any" },
        { url: "/favicon-32x32.png", sizes: "32x32", type: "image/png" },
        { url: "/favicon-16x16.png", sizes: "16x16", type: "image/png" },
      ],
      apple: [{ url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
    },
    appleWebApp: { capable: true, statusBarStyle: "default", title: "Ibag Couture" },
    formatDetection: { telephone: true, email: true },
    category: "fashion",
  };
}

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const [settings, categories, collections] = await Promise.all([
    getPublicSettings(),
    getCategories(),
    getCollections(),
  ]);

  return (
    <html lang="fr">
      <body className={`${geistSans.variable} ${geistMono.variable} ${cormorant.variable} antialiased`}>
        <CartProvider>
          <FavoritesProvider>
            <PageLoader />
            <Header
              categories={buildMenuTree(categories)}
              collections={collections}
              announcement={settings?.announcement ?? null}
              store={settings?.store ?? null}
            />
            <CartToast />
            <WhatsAppFloat number={settings?.store.whatsapp} />
            {children}
            <Analytics ga4Id={settings?.marketing.ga4Id || ""} metaPixelId={settings?.marketing.metaPixelId || ""} />
          </FavoritesProvider>
        </CartProvider>
      </body>
    </html>
  );
}
