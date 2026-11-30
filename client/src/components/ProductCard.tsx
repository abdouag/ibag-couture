import Link from "next/link";
import { cloudinaryUrl } from "@/lib/cloudinary";
import FavoriteButton from "@/components/FavoriteButton";
import { formatPrice, UNIVERSE_LABELS, type Product } from "@/lib/site";

export type ProductCardData = Pick<
  Product,
  | "_id" | "name" | "slug" | "basePrice" | "category" | "mainImage" | "images" | "hasStock" | "stockQuantity"
  | "promoPrice" | "createdAt" | "productCategory" | "availability" | "isCustomAvailable" | "colors" | "productType"
>;

type Props = {
  product: ProductCardData;
  /** Charge l'image sans attendre : pour les premieres cartes visibles */
  eager?: boolean;
  /** Largeur demandee a Cloudinary */
  width?: number;
};

const THIRTY_DAYS = 30 * 24 * 60 * 60 * 1000;

/**
 * Un produit est « nouveau » pendant 30 jours. Les pages qui affichent les
 * cartes sont rendues a chaque requete, la date de reference est donc
 * toujours celle de la visite.
 */
const isRecent = (createdAt?: string) =>
  createdAt ? Date.now() - new Date(createdAt).getTime() < THIRTY_DAYS : false;

/**
 * Carte produit, partagee par l'accueil, les categories, les collections et
 * les produits complementaires : un seul endroit pour le recadrage, les
 * badges, le prix, les couleurs et le bouton favori.
 */
export default function ProductCard({ product, eager = false, width = 600 }: Props) {
  const main = product.mainImage || product.images?.[0];
  const hover = product.images?.find((img) => img !== main);

  const hasPromo = product.promoPrice != null && product.promoPrice > 0 && product.promoPrice < product.basePrice;
  const isOutOfStock =
    product.hasStock === true && (product.stockQuantity == null || product.stockQuantity <= 0);
  const isLowStock =
    product.hasStock === true && product.stockQuantity != null && product.stockQuantity > 0 && product.stockQuantity < 3;
  const isNew = isRecent(product.createdAt);
  const colors = (product.colors || []).filter((c) => c?.hex).slice(0, 5);
  const categoryLabel = product.productCategory?.name || UNIVERSE_LABELS[product.category] || product.category;
  const availabilityLabel =
    product.availability === "immediate"
      ? "Disponible immédiatement"
      : product.isCustomAvailable || product.availability === "custom"
        ? "Sur mesure possible"
        : "Confectionné à la commande";

  return (
    <article className="group relative">
      <Link href={`/produits/${product.slug || product._id}`} className="block">
        <div className="relative aspect-[3/4] overflow-hidden bg-sand-light mb-3">
          {main ? (
            <>
              <img
                src={cloudinaryUrl(main, { w: width })}
                alt={product.name}
                className="w-full h-full object-cover object-[center_12%] transition-transform duration-700 group-hover:scale-[1.03]"
                loading={eager ? "eager" : "lazy"}
                fetchPriority={eager ? "high" : undefined}
              />
              {hover && (
                <img
                  src={cloudinaryUrl(hover, { w: width })}
                  alt=""
                  className="absolute inset-0 w-full h-full object-cover object-[center_12%] opacity-0 group-hover:opacity-100 transition-opacity duration-500 hidden md:block"
                  loading="lazy"
                />
              )}
            </>
          ) : (
            <div className="absolute inset-0 flex items-center justify-center text-clay/60 text-xs tracking-[0.2em] uppercase">
              Photo à venir
            </div>
          )}

          {(hasPromo || isNew || isLowStock) && (
            <div className="absolute top-3 left-3 flex flex-col gap-1">
              {hasPromo && (
                <span className="bg-ink text-ivory text-[10px] tracking-[0.15em] uppercase px-2 py-1">
                  −{Math.round((1 - product.promoPrice! / product.basePrice) * 100)} %
                </span>
              )}
              {isNew && !hasPromo && (
                <span className="bg-paper text-ink text-[10px] tracking-[0.15em] uppercase px-2 py-1">Nouveau</span>
              )}
              {isLowStock && (
                <span className="bg-gold text-ink text-[10px] tracking-[0.15em] uppercase px-2 py-1">Dernières pièces</span>
              )}
            </div>
          )}

          {isOutOfStock && (
            <div className="absolute inset-0 bg-paper/70 flex items-center justify-center">
              <span className="text-[11px] tracking-[0.2em] uppercase text-ink">Épuisé</span>
            </div>
          )}

          {/* Bandeau bas au survol : disponibilite */}
          <div className="absolute bottom-0 left-0 right-0 translate-y-full group-hover:translate-y-0 transition-transform duration-300 hidden md:block">
            <span className="block bg-paper/95 text-center text-[10px] tracking-[0.2em] uppercase text-ink py-2.5">
              {availabilityLabel}
            </span>
          </div>
        </div>

        <p className="text-[10px] tracking-[0.2em] uppercase text-clay mb-1">{categoryLabel}</p>
        <h3 className="font-serif text-[17px] md:text-[18px] text-ink leading-snug line-clamp-2 mb-1 group-hover:text-gold transition-colors">
          {product.name}
        </h3>
        <div className="flex items-center justify-between gap-2">
          <p className="text-sm text-ink tabular-nums">
            {formatPrice(hasPromo ? product.promoPrice! : product.basePrice)}
            <span className="text-xs text-clay"> FCFA</span>
            {hasPromo && <span className="ml-2 text-xs text-clay line-through">{formatPrice(product.basePrice)}</span>}
          </p>
          {colors.length > 0 && (
            <span className="flex items-center gap-1" aria-label={`${colors.length} coloris`}>
              {colors.map((c) => (
                <span key={c.name} className="w-2.5 h-2.5 rounded-full border border-ink/10" style={{ backgroundColor: c.hex || undefined }} title={c.name} />
              ))}
            </span>
          )}
        </div>
      </Link>

      <FavoriteButton
        item={{
          productId: product._id,
          slug: product.slug,
          name: product.name,
          basePrice: product.basePrice,
          promoPrice: product.promoPrice,
          mainImage: main,
          categoryLabel,
        }}
        className="absolute top-3 right-3 opacity-80 md:opacity-0 md:group-hover:opacity-100 focus:opacity-100"
      />
    </article>
  );
}
