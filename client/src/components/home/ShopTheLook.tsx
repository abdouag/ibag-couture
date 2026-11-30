import Link from "next/link";
import { cloudinaryUrl } from "@/lib/cloudinary";
import { displayPrice, formatPrice, type Product, type PublicSettings } from "@/lib/site";
import { IconArrow } from "@/components/Icons";

type Props = { look: PublicSettings["homepage"]["look"]; products: Product[] };

/**
 * « Composer la tenue » : une photo de silhouette et les pieces portees,
 * choisies par l'admin (slugs). Rien n'est affiche tant que l'admin n'a pas
 * renseigne au moins une photo et deux produits.
 */
export default function ShopTheLook({ look, products }: Props) {
  const items = (look.productSlugs || [])
    .map((slug) => products.find((p) => p.slug === slug))
    .filter((p): p is Product => Boolean(p));
  const image = look.image || items[0]?.mainImage;
  if (!image || items.length < 2) return null;

  const total = items.reduce((sum, p) => sum + displayPrice(p), 0);

  return (
    <section className="py-12 md:py-16 bg-paper">
      <div className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-12 lg:grid lg:grid-cols-2 lg:gap-16 items-center">
        <div className="relative aspect-[4/5] overflow-hidden bg-sand-light">
          <img src={cloudinaryUrl(image, { w: 1000 })} alt={look.title} className="w-full h-full object-cover object-[center_10%]" loading="lazy" />
        </div>
        <div className="mt-10 lg:mt-0">
          <p className="eyebrow mb-3">Shop the look</p>
          <h2 className="font-serif text-[28px] md:text-[36px] leading-[1.08] text-ink mb-4">{look.title}</h2>
          {look.text && <p className="text-cocoa/80 leading-relaxed mb-8 max-w-md">{look.text}</p>}
          <ul className="divide-y divide-sand border-y border-sand">
            {items.map((product) => {
              const thumb = product.mainImage || product.images?.[0];
              return (
                <li key={product._id}>
                  <Link href={`/produits/${product.slug}`} className="group flex items-center gap-4 py-4">
                    <div className="w-16 h-20 bg-sand-light overflow-hidden flex-shrink-0">
                      {thumb && <img src={cloudinaryUrl(thumb, { w: 200 })} alt="" className="w-full h-full object-cover object-[center_12%]" loading="lazy" />}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-[10px] tracking-[0.2em] uppercase text-clay">{product.productCategory?.name || ""}</p>
                      <p className="font-serif text-lg text-ink group-hover:text-gold transition-colors truncate">{product.name}</p>
                    </div>
                    <p className="text-sm text-ink tabular-nums">{formatPrice(displayPrice(product))} <span className="text-xs text-clay">FCFA</span></p>
                    <IconArrow className="w-4 h-4 text-clay group-hover:text-ink group-hover:translate-x-1 transition-all" />
                  </Link>
                </li>
              );
            })}
          </ul>
          <p className="mt-5 text-sm text-clay">
            La tenue complète : <span className="text-ink tabular-nums">{formatPrice(total)} FCFA</span>
          </p>
        </div>
      </div>
    </section>
  );
}
