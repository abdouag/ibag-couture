import Link from "next/link";
import { Suspense } from "react";
import ProductCard from "@/components/ProductCard";
import FilterBar, { type Facets } from "@/components/catalogue/FilterBar";
import { fetchJson, getProducts, whatsappLink, type Product } from "@/lib/site";
import { IconWhatsApp } from "@/components/Icons";

export type CatalogueSearchParams = {
  sort?: string;
  page?: string;
  size?: string;
  color?: string;
  material?: string;
  availability?: string;
  univers?: string;
  minPrice?: string;
  maxPrice?: string;
};

type Props = {
  /** Perimetre fixe : categorie ou collection */
  scope: { categorySlug?: string; collection?: string };
  searchParams: CatalogueSearchParams;
  /** Chemin courant, pour la pagination */
  basePath: string;
  showUniverse?: boolean;
  emptyTitle?: string;
  whatsapp?: string;
};

const PAGE_SIZE = 24;

/**
 * Vue catalogue partagee par les pages categorie, collection et « tout » :
 * barre de filtres (etat dans l'URL), grille, pagination, etat vide.
 */
export default async function CatalogueView({ scope, searchParams, basePath, showUniverse = true, emptyTitle, whatsapp }: Props) {
  const page = Math.max(1, parseInt(searchParams.page || "1", 10) || 1);
  const availability = (searchParams.availability || "").split(",").filter((v) => v && v !== "rupture");

  const apiParams: Record<string, string | number | undefined> = {
    isActive: "true",
    categorySlug: scope.categorySlug,
    collection: scope.collection,
    sort: searchParams.sort || undefined,
    size: searchParams.size,
    color: searchParams.color,
    material: searchParams.material,
    availability: availability.length === 1 ? availability[0] : undefined,
    category: searchParams.univers && !searchParams.univers.includes(",") ? searchParams.univers : undefined,
    minPrice: searchParams.minPrice,
    maxPrice: searchParams.maxPrice,
    page,
    limit: PAGE_SIZE,
  };

  const facetQuery = new URLSearchParams();
  if (scope.categorySlug) facetQuery.set("categorySlug", scope.categorySlug);
  if (scope.collection) facetQuery.set("collection", scope.collection);

  const [{ items, total }, facetsRes] = await Promise.all([
    getProducts(apiParams),
    fetchJson<{ data: Facets }>(`/api/products/facets?${facetQuery}`),
  ]);

  // Filtres multi-valeurs non geres par l'API (plusieurs univers, plusieurs
  // disponibilites) : affines ici sur la page courante.
  const universes = (searchParams.univers || "").split(",").filter(Boolean);
  const products = items.filter((p: Product) => {
    if (universes.length > 1 && !universes.includes(p.category)) return false;
    if (availability.length > 1 && !availability.includes(p.availability || "")) return false;
    return true;
  });

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const pageHref = (n: number) => {
    const q = new URLSearchParams();
    for (const [key, value] of Object.entries(searchParams)) if (value && key !== "page") q.set(key, value);
    if (n > 1) q.set("page", String(n));
    return `${basePath}${q.toString() ? `?${q}` : ""}`;
  };

  return (
    <>
      <Suspense fallback={<div className="h-14 border-y border-sand" />}>
        <FilterBar facets={facetsRes?.data ?? null} total={total} showUniverse={showUniverse} />
      </Suspense>

      <section className="py-8 md:py-12">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-12">
          {products.length === 0 ? (
            <div className="text-center py-20 md:py-28 max-w-xl mx-auto">
              <h2 className="font-serif text-3xl text-ink mb-3">{emptyTitle || "Aucune pièce ne correspond à ces critères"}</h2>
              <p className="text-cocoa/80 mb-8">Élargissez vos filtres, ou décrivez-nous la pièce que vous cherchez : nous la réalisons sur mesure.</p>
              <div className="flex flex-col sm:flex-row gap-3 justify-center">
                <Link href={basePath} className="btn-ghost">Réinitialiser les filtres</Link>
                <a href={whatsappLink(whatsapp, "Bonjour Ibag Couture, je cherche une pièce précise.")} target="_blank" rel="noopener noreferrer" className="btn-whatsapp">
                  <IconWhatsApp className="w-4 h-4" /> Demander sur WhatsApp
                </a>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-x-4 gap-y-9 sm:gap-x-6 lg:gap-x-8">
              {products.map((product, index) => (
                <ProductCard key={product._id} product={product} eager={index < 4} />
              ))}
            </div>
          )}

          {totalPages > 1 && (
            <nav aria-label="Pagination" className="flex items-center justify-center gap-2 mt-14">
              {page > 1 && <Link href={pageHref(page - 1)} className="px-4 py-2.5 text-[11px] uppercase tracking-[0.15em] border border-sand hover:border-ink">Précédent</Link>}
              {Array.from({ length: totalPages }, (_, i) => i + 1)
                .filter((n) => n === 1 || n === totalPages || Math.abs(n - page) <= 1)
                .map((n, i, arr) => (
                  <span key={n} className="flex items-center gap-2">
                    {i > 0 && arr[i - 1] !== n - 1 && <span className="text-clay">…</span>}
                    <Link href={pageHref(n)} aria-current={n === page ? "page" : undefined} className={`w-10 h-10 flex items-center justify-center text-sm border ${n === page ? "border-ink bg-ink text-ivory" : "border-sand hover:border-ink"}`}>
                      {n}
                    </Link>
                  </span>
                ))}
              {page < totalPages && <Link href={pageHref(page + 1)} className="px-4 py-2.5 text-[11px] uppercase tracking-[0.15em] border border-sand hover:border-ink">Suivant</Link>}
            </nav>
          )}
        </div>
      </section>
    </>
  );
}
