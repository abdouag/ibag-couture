import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import Footer from "@/components/Footer";
import CatalogueView, { type CatalogueSearchParams } from "@/components/catalogue/CatalogueView";
import { cloudinaryUrl } from "@/lib/cloudinary";
import { getCollections, getPublicSettings } from "@/lib/site";

export const metadata: Metadata = {
  title: "Collections & catalogue — Couture africaine",
  description:
    "Toutes les créations Ibag Couture : costumes africains, boubous, prêt-à-porter, chaussures et accessoires. Prêt-à-porter et sur mesure, confection à Dakar.",
  alternates: { canonical: "/collections" },
  openGraph: { title: "Collections | Ibag Couture", description: "Toutes les créations Ibag Couture.", url: "/collections" },
};

type Props = { searchParams: Promise<CatalogueSearchParams & { category?: string }> };

export default async function CollectionsPage({ searchParams }: Props) {
  const query = await searchParams;

  // Anciennes URLs ?category=homme : l'univers devient un filtre
  if (query.category) {
    redirect(`/collections?univers=${encodeURIComponent(query.category)}`);
  }

  const [collections, settings] = await Promise.all([getCollections(), getPublicSettings()]);
  const hasFilters = Object.values(query).some(Boolean);

  return (
    <main className="min-h-screen bg-ivory">
      <section className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-12 pt-10 md:pt-16 pb-6 md:pb-10">
        <p className="eyebrow mb-3">Catalogue</p>
        <h1 className="font-serif text-[40px] md:text-[60px] leading-[1.02] text-ink">Toutes nos créations</h1>
        <p className="mt-4 max-w-xl text-cocoa/80">Prêt-à-porter disponible immédiatement, pièces confectionnées à la commande et créations sur mesure.</p>
      </section>

      {collections.length > 0 && !hasFilters && (
        <section className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-12 pb-10 md:pb-14">
          <div className="-mx-5 px-5 sm:mx-0 sm:px-0 flex gap-3 overflow-x-auto snap-x scrollbar-hide md:grid md:grid-cols-4 md:gap-5 md:overflow-visible">
            {collections.map((collection) => {
              const image = collection.image || collection.coverImage;
              return (
                <Link key={collection._id} href={`/collections/${collection.slug}`} className="group flex-shrink-0 w-[70%] sm:w-[45%] md:w-auto snap-start">
                  <div className="relative aspect-[5/4] overflow-hidden bg-cocoa">
                    {image && <img src={cloudinaryUrl(image, { w: 700 })} alt={collection.name} className="w-full h-full object-cover object-[center_15%] transition-transform duration-700 group-hover:scale-[1.04]" loading="lazy" />}
                    <div className="absolute inset-0 bg-gradient-to-t from-ink/70 to-transparent" />
                    <div className="absolute bottom-0 left-0 right-0 p-4">
                      <p className="font-serif text-xl text-ivory">{collection.name}</p>
                      {collection.subtitle && <p className="text-xs text-ivory/70">{collection.subtitle}</p>}
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        </section>
      )}

      <CatalogueView scope={{}} searchParams={query} basePath="/collections" whatsapp={settings?.store.whatsapp} />

      <Footer />
    </main>
  );
}
