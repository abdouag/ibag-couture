import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import Footer from "@/components/Footer";
import CatalogueView, { type CatalogueSearchParams } from "@/components/catalogue/CatalogueView";
import { cloudinaryUrl } from "@/lib/cloudinary";
import { fetchJson, getPublicSettings, type CollectionSummary } from "@/lib/site";

type Props = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<CatalogueSearchParams>;
};

const getCollection = async (slug: string) => {
  const res = await fetchJson<{ data: CollectionSummary }>(`/api/collections/${encodeURIComponent(slug)}`, { revalidate: 60 });
  return res?.data ?? null;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const collection = await getCollection(slug);
  if (!collection) return { title: "Collection introuvable" };
  const title = collection.seoTitle || `${collection.name} — Collection Ibag Couture`;
  const description = collection.seoDescription || collection.description || collection.subtitle || `La collection ${collection.name} par Ibag Couture.`;
  const image = collection.coverImage || collection.image;
  return {
    title,
    description,
    alternates: { canonical: `/collections/${slug}` },
    openGraph: { title, description, url: `/collections/${slug}`, ...(image && { images: [{ url: cloudinaryUrl(image, { w: 1200 }) }] }) },
  };
}

export default async function CollectionPage({ params, searchParams }: Props) {
  const { slug } = await params;
  const [collection, query, settings] = await Promise.all([getCollection(slug), searchParams, getPublicSettings()]);
  if (!collection) notFound();
  const cover = collection.coverImage || collection.image;

  return (
    <main className="min-h-screen bg-ivory">
      <section className="relative bg-ink text-ivory overflow-hidden min-h-[46vh] md:min-h-[56vh] flex items-end">
        {cover && <img src={cloudinaryUrl(cover, { w: 1800 })} alt="" className="absolute inset-0 w-full h-full object-cover object-[center_20%]" />}
        <div className="absolute inset-0 bg-gradient-to-t from-ink/90 via-ink/30 to-ink/10" />
        <div className="relative max-w-7xl mx-auto w-full px-5 sm:px-8 lg:px-12 pb-12 md:pb-16 pt-24">
          <nav aria-label="Fil d'ariane" className="text-[11px] tracking-[0.15em] uppercase text-ivory/60 mb-5">
            <Link href="/" className="hover:text-ivory">Accueil</Link>
            <span className="mx-2">/</span>
            <Link href="/collections" className="hover:text-ivory">Collections</Link>
            <span className="mx-2">/</span>
            <span className="text-ivory">{collection.name}</span>
          </nav>
          <p className="eyebrow mb-3">Collection</p>
          <h1 className="font-serif text-[40px] md:text-[64px] leading-[1.02]">{collection.name}</h1>
          {collection.subtitle && <p className="mt-3 text-ivory/80 text-lg">{collection.subtitle}</p>}
          {collection.description && <p className="mt-4 max-w-2xl text-ivory/65 text-[15px] md:text-base leading-relaxed">{collection.description}</p>}
        </div>
      </section>

      <CatalogueView
        scope={{ collection: slug }}
        searchParams={query}
        basePath={`/collections/${slug}`}
        emptyTitle={`La collection « ${collection.name} » arrive bientôt`}
        whatsapp={settings?.store.whatsapp}
      />

      <Footer />
    </main>
  );
}
