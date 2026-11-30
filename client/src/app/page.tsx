import type { Metadata } from "next";
import Footer from "@/components/Footer";
import Hero from "@/components/home/Hero";
import Reassurance from "@/components/home/Reassurance";
import CategoryTiles from "@/components/home/CategoryTiles";
import CategoryShowcases from "@/components/home/CategoryShowcases";
import ProductRail from "@/components/home/ProductRail";
import CollectionsBlock from "@/components/home/CollectionsBlock";
import ShopTheLook from "@/components/home/ShopTheLook";
import CraftSection from "@/components/home/CraftSection";
import CustomService from "@/components/home/CustomService";
import HouseSection from "@/components/home/HouseSection";
import ReviewsSection from "@/components/home/ReviewsSection";
import InstagramGallery from "@/components/home/InstagramGallery";
import {
  buildMenuTree,
  getCategories,
  getCollections,
  getProducts,
  getPublicSettings,
  getReviews,
  SITE_URL,
  type HomepageSectionKey,
  type Product,
} from "@/lib/site";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getPublicSettings();
  const title = settings?.seo.siteTitle || "Ibag Couture | Couture africaine sur mesure à Dakar";
  const description = settings?.seo.siteDescription || "Maison de couture africaine à Dakar. Prêt-à-porter et sur mesure.";
  return { title, description, alternates: { canonical: "/" }, openGraph: { title, description, url: "/" } };
}

const DEFAULT_SECTIONS: { key: HomepageSectionKey; enabled: boolean }[] = [
  { key: "new", enabled: true },
  { key: "categories", enabled: true },
  { key: "showcases", enabled: true },
  { key: "bestsellers", enabled: true },
  { key: "custom", enabled: true },
  { key: "collections", enabled: true },
  { key: "reviews", enabled: true },
  { key: "instagram", enabled: true },
  { key: "look", enabled: true },
  { key: "craft", enabled: false },
  { key: "house", enabled: false },
];

const THIRTY_DAYS = 30 * 24 * 60 * 60 * 1000;

/** Produits ajoutes depuis moins de 30 jours (evalue a chaque requete). */
const onlyRecent = (items: Product[]) => {
  const now = Date.now();
  return items.filter((p) => p.createdAt && now - new Date(p.createdAt).getTime() < THIRTY_DAYS);
};

export default async function Home() {
  const [settings, categories, collections, smart, newest, popular, reviews] = await Promise.all([
    getPublicSettings(),
    getCategories(),
    getCollections(true),
    getProducts({ isActive: "true", limit: 60 }),
    getProducts({ isActive: "true", sort: "new", limit: 8 }),
    getProducts({ isActive: "true", sort: "popular", limit: 8 }),
    getReviews({ featured: true, limit: 6 }),
  ]);

  const products: Product[] = smart.items;
  const stored = settings?.homepage.sections?.length ? settings.homepage.sections : DEFAULT_SECTIONS;
  // Une cle ajoutee apres l'enregistrement des reglages est inseree a sa
  // place par defaut, pour que l'admin la voie sans rien ressaisir.
  const sections = [...stored];
  for (const def of DEFAULT_SECTIONS) {
    if (!sections.some((s) => s.key === def.key)) {
      const after = DEFAULT_SECTIONS.indexOf(def) - 1;
      const anchor = after >= 0 ? sections.findIndex((s) => s.key === DEFAULT_SECTIONS[after].key) : -1;
      sections.splice(anchor + 1, 0, def);
    }
  }

  // Nouveautes : produits de moins de 30 jours ; a defaut les 8 derniers ajoutes
  const recent = onlyRecent(newest.items);
  const newProducts = recent.length >= 4 ? recent : newest.items;

  // Incontournables : ventes reelles uniquement. Sans historique de vente,
  // la selection de la maison (produits mis en avant) prend le relais, sous
  // un titre honnete.
  const sold = popular.items.filter((p) => (p.salesCount || 0) > 0);
  const bestsellers = sold.length >= 4 ? sold : products.filter((p) => p.isFeatured);
  const bestsellersTitle = sold.length >= 4 ? "Les incontournables" : "La sélection de la maison";
  const bestsellersEyebrow = sold.length >= 4 ? "Meilleures ventes" : "Coups de cœur";

  const atelierImage = products.find((p) => p.images && p.images.length > 2)?.images?.[2] || products[0]?.mainImage || null;
  const whatsapp = settings?.store.whatsapp;

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "ClothingStore",
    name: settings?.store.name || "Ibag Couture",
    description: settings?.seo.siteDescription,
    url: SITE_URL,
    logo: `${SITE_URL}/logo.png`,
    telephone: settings?.store.phone,
    email: settings?.store.email,
    address: settings?.store.address
      ? { "@type": "PostalAddress", streetAddress: settings.store.address, addressLocality: "Dakar", addressCountry: "SN" }
      : undefined,
    priceRange: "$$",
    sameAs: [settings?.social.instagram, settings?.social.facebook, settings?.social.tiktok].filter(Boolean),
    ...(reviews.total > 0 && reviews.average
      ? { aggregateRating: { "@type": "AggregateRating", ratingValue: reviews.average, reviewCount: reviews.total } }
      : {}),
  };

  const render = (key: HomepageSectionKey) => {
    switch (key) {
      case "categories":
        return <CategoryTiles key={key} categories={buildMenuTree(categories)} products={products} />;
      case "showcases":
        return <CategoryShowcases key={key} categories={buildMenuTree(categories)} products={products} />;
      case "new":
        return (
          <ProductRail key={key} eyebrow="Nouveautés" title="Les dernières pièces" href="/collections?sort=new" linkLabel="Toutes les nouveautés" products={newProducts} eagerCount={2} />
        );
      case "bestsellers":
        return <ProductRail key={key} eyebrow={bestsellersEyebrow} title={bestsellersTitle} href="/collections?sort=popular" products={bestsellers} tone="paper" />;
      case "collections":
        return <CollectionsBlock key={key} collections={collections} />;
      case "look":
        return settings ? <ShopTheLook key={key} look={settings.homepage.look} products={products} /> : null;
      case "craft":
        return settings ? <CraftSection key={key} craft={settings.homepage.craft} products={products} /> : null;
      case "custom":
        return settings ? <CustomService key={key} custom={settings.homepage.custom} whatsapp={whatsapp} fallbackImage={atelierImage} /> : null;
      case "house":
        return settings ? <HouseSection key={key} house={settings.homepage.house} fallbackImage={products[1]?.mainImage || null} /> : null;
      case "reviews":
        return <ReviewsSection key={key} reviews={reviews.items} average={reviews.average} total={reviews.total} />;
      case "instagram":
        return settings ? <InstagramGallery key={key} social={settings.social} /> : null;
      default:
        return null;
    }
  };

  return (
    <main className="min-h-screen bg-ivory">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />

      {settings && <Hero hero={settings.hero} products={products} />}
      <Reassurance />

      {products.length === 0 && (
        <section className="py-24 text-center px-5">
          <p className="eyebrow mb-3">Bientôt</p>
          <h2 className="font-serif text-3xl text-ink mb-3">Nos créations arrivent</h2>
          <p className="text-cocoa/80">Écrivez-nous sur WhatsApp pour une pièce sur mesure.</p>
        </section>
      )}

      {sections.filter((s) => s.enabled).map((s) => render(s.key))}

      <Footer />
    </main>
  );
}
