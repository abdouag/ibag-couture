import Link from "next/link";
import SectionHeading from "@/components/home/SectionHeading";
import { cloudinaryUrl } from "@/lib/cloudinary";
import type { CategorySummary, Product } from "@/lib/site";

type Props = { categories: CategorySummary[]; products: Product[] };

/**
 * Blocs d'entree par categorie. L'image est celle choisie par l'admin, sinon
 * la premiere photo d'un produit de la categorie. Une categorie sans aucun
 * produit actif n'est pas affichee : pas de porte qui donne sur le vide.
 */
export default function CategoryTiles({ categories, products }: Props) {
  const tiles = categories
    .map((category) => {
      const inCategory = products.filter((p) => p.productCategory?.slug === category.slug || p.categoryId === category._id);
      const fallback = inCategory.find((p) => p.mainImage || p.images?.[0]);
      const image = category.image || fallback?.mainImage || fallback?.images?.[0];
      return { ...category, image, count: category.productCount ?? inCategory.length };
    })
    .filter((tile) => tile.count > 0);

  if (tiles.length === 0) return null;

  // Mise en page editoriale : le premier bloc est plus grand
  const [first, ...rest] = tiles;

  return (
    <section className="py-16 md:py-24">
      <div className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-12">
        <SectionHeading eyebrow="Explorer" title="Nos univers" href="/collections" linkLabel="Tout le catalogue" />
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 lg:gap-5 lg:auto-rows-[320px]">
          <Tile tile={first} className="col-span-2 lg:row-span-2 aspect-[4/3] lg:aspect-auto" large />
          {rest.slice(0, 4).map((tile) => (
            <Tile key={tile._id} tile={tile} className="aspect-[4/5] lg:aspect-auto" />
          ))}
        </div>
      </div>
    </section>
  );
}

function Tile({ tile, className, large = false }: { tile: CategorySummary & { image?: string | null; count: number }; className: string; large?: boolean }) {
  return (
    <Link href={`/categorie/${tile.slug}`} className={`group relative overflow-hidden bg-cocoa ${className}`}>
      {tile.image && (
        <img
          src={cloudinaryUrl(tile.image, { w: large ? 1200 : 700 })}
          alt={tile.name}
          className="absolute inset-0 w-full h-full object-cover object-[center_15%] opacity-95 transition-transform duration-700 group-hover:scale-[1.04]"
          loading="lazy"
        />
      )}
      <div className="absolute inset-0 bg-gradient-to-t from-ink/75 via-ink/10 to-transparent" />
      <div className="absolute bottom-0 left-0 right-0 p-4 md:p-6">
        <h3 className={`font-serif text-ivory ${large ? "text-3xl md:text-4xl" : "text-xl md:text-2xl"}`}>{tile.name}</h3>
        <p className="text-ivory/60 text-[11px] tracking-[0.15em] uppercase mt-1">
          {tile.count} {tile.count > 1 ? "modèles" : "modèle"}
        </p>
      </div>
    </Link>
  );
}
