import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import Footer from "@/components/Footer";
import CatalogueView, { type CatalogueSearchParams } from "@/components/catalogue/CatalogueView";
import { cloudinaryUrl } from "@/lib/cloudinary";
import { fetchJson, getPublicSettings, SITE_URL, type CategorySummary } from "@/lib/site";

type Props = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<CatalogueSearchParams>;
};

const getCategory = async (slug: string) => {
  const res = await fetchJson<{ data: CategorySummary }>(`/api/categories/${encodeURIComponent(slug)}`, { revalidate: 60 });
  return res?.data ?? null;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const category = await getCategory(slug);
  if (!category) return { title: "Catégorie introuvable" };
  const title = category.seoTitle || `${category.name} — Ibag Couture`;
  const description = category.seoDescription || category.description || `${category.name} : créations Ibag Couture, prêt-à-porter et sur mesure, confectionnées à Dakar.`;
  const image = category.image ? cloudinaryUrl(category.image, { w: 1200 }) : undefined;
  return {
    title,
    description,
    alternates: { canonical: `/categorie/${slug}` },
    openGraph: { title, description, url: `/categorie/${slug}`, ...(image && { images: [{ url: image }] }) },
  };
}

export default async function CategoryPage({ params, searchParams }: Props) {
  const { slug } = await params;
  const [category, query, settings] = await Promise.all([getCategory(slug), searchParams, getPublicSettings()]);
  if (!category) notFound();

  const children = category.children || [];
  const breadcrumb = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Accueil", item: SITE_URL },
      ...(category.parent ? [{ "@type": "ListItem", position: 2, name: category.parent.name, item: `${SITE_URL}/categorie/${category.parent.slug}` }] : []),
      { "@type": "ListItem", position: category.parent ? 3 : 2, name: category.name, item: `${SITE_URL}/categorie/${slug}` },
    ],
  };

  return (
    <main className="min-h-screen bg-ivory">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumb) }} />

      {/* En-tete de categorie */}
      <section className="relative bg-ink text-ivory overflow-hidden">
        {category.image && (
          <img src={cloudinaryUrl(category.image, { w: 1600 })} alt="" className="absolute inset-0 w-full h-full object-cover object-[center_20%] opacity-50" />
        )}
        <div className="absolute inset-0 bg-gradient-to-r from-ink via-ink/70 to-ink/20" />
        <div className="relative max-w-7xl mx-auto px-5 sm:px-8 lg:px-12 py-12 md:py-20">
          <nav aria-label="Fil d'ariane" className="text-[11px] tracking-[0.15em] uppercase text-ivory/60 mb-5">
            <Link href="/" className="hover:text-ivory">Accueil</Link>
            <span className="mx-2">/</span>
            {category.parent && (
              <>
                <Link href={`/categorie/${category.parent.slug}`} className="hover:text-ivory">{category.parent.name}</Link>
                <span className="mx-2">/</span>
              </>
            )}
            <span className="text-ivory">{category.name}</span>
          </nav>
          <h1 className="font-serif text-[40px] md:text-[60px] leading-[1.02]">{category.name}</h1>
          {category.description && <p className="mt-4 max-w-xl text-ivory/70 text-[15px] md:text-base leading-relaxed">{category.description}</p>}
          {children.length > 0 && (
            <div className="flex flex-wrap gap-2 mt-7">
              {children.map((child) => (
                <Link key={child._id} href={`/categorie/${child.slug}`} className="px-4 py-2 border border-ivory/30 text-[11px] uppercase tracking-[0.15em] text-ivory hover:bg-ivory hover:text-ink transition-colors">
                  {child.name}
                </Link>
              ))}
            </div>
          )}
        </div>
      </section>

      <CatalogueView
        scope={{ categorySlug: slug }}
        searchParams={query}
        basePath={`/categorie/${slug}`}
        showUniverse={category.type === "vetement"}
        emptyTitle={`Aucune pièce dans « ${category.name} » pour ces critères`}
        whatsapp={settings?.store.whatsapp}
      />

      <Footer />
    </main>
  );
}
