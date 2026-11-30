import Link from "next/link";
import CategoryShowcase, { type ShowcaseTab } from "@/components/home/CategoryShowcase";
import { cloudinaryUrl } from "@/lib/cloudinary";
import { UNIVERSE_LABELS, type CategorySummary, type Product } from "@/lib/site";

type Props = { categories: CategorySummary[]; products: Product[] };

const MIN_PRODUCTS = 4;

/**
 * Un rail par categorie principale ayant assez de produits actifs, avec des
 * onglets par sous-categorie (ou par univers pour les vetements). Entre deux
 * rails, une banniere de categorie : image, accroche et bouton, a partir de
 * la fiche categorie remplie dans l'admin.
 */
export default function CategoryShowcases({ categories, products }: Props) {
  const blocks = categories
    .map((category) => {
      const childIds = new Set((category.children || []).map((c) => c._id));
      const inCategory = products.filter(
        (p) => p.categoryId === category._id || p.productCategory?.slug === category.slug || (p.categoryId && childIds.has(p.categoryId))
      );
      if (inCategory.length < MIN_PRODUCTS) return null;

      let tabs: ShowcaseTab[] = (category.children || [])
        .map((child) => ({ key: child.slug, label: child.name, products: inCategory.filter((p) => p.categoryId === child._id) }))
        .filter((t) => t.products.length > 0);

      if (tabs.length < 2 && category.type === "vetement") {
        tabs = Object.entries(UNIVERSE_LABELS)
          .map(([key, label]) => ({ key, label, products: inCategory.filter((p) => p.category === key) }))
          .filter((t) => t.products.length > 0);
      }

      return { category, products: inCategory, tabs };
    })
    .filter((b): b is NonNullable<typeof b> => b !== null);

  if (blocks.length === 0) return null;

  return (
    <>
      {blocks.map((block, index) => (
        <div key={block.category._id}>
          {index > 0 && block.category.image && <CategoryBanner category={block.category} />}
          <CategoryShowcase
            title={block.category.name}
            eyebrow={block.category.type === "chaussure" ? "Chaussures" : block.category.type === "accessoire" ? "Accessoires" : "Vêtements"}
            href={`/categorie/${block.category.slug}`}
            tabs={block.tabs}
            all={block.products}
          />
        </div>
      ))}
    </>
  );
}

function CategoryBanner({ category }: { category: CategorySummary }) {
  return (
    <section className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-12 py-2">
      <Link href={`/categorie/${category.slug}`} className="group relative block overflow-hidden bg-cocoa aspect-[16/9] sm:aspect-[21/9] lg:aspect-[3/1]">
        <img
          src={cloudinaryUrl(category.image, { w: 1600 })}
          alt={category.name}
          className="absolute inset-0 w-full h-full object-cover object-[center_20%]"
          loading="lazy"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-ink/80 via-ink/40 to-transparent" />
        <div className="relative h-full flex flex-col justify-center px-6 sm:px-10 lg:px-16 max-w-xl">
          <p className="eyebrow eyebrow--light mb-3">{category.name}</p>
          {category.description && <h3 className="font-serif text-[26px] sm:text-[34px] lg:text-[40px] leading-[1.05] text-ivory">{category.description}</h3>}
          <span className="mt-5 inline-flex w-fit items-center gap-2 bg-ivory text-ink px-5 py-3 text-[11px] uppercase tracking-[0.18em] group-hover:bg-sand transition-colors">
            Voir {category.name.toLowerCase()}
          </span>
        </div>
      </Link>
    </section>
  );
}
