import Link from "next/link";
import HeroMedia from "@/components/home/HeroMedia";
import { cloudinaryUrl } from "@/lib/cloudinary";
import type { Product, PublicSettings } from "@/lib/site";

type Props = {
  hero: PublicSettings["hero"];
  products: Product[];
};

const firstImage = (product: Product) => product.mainImage || product.images?.[0] || undefined;

/**
 * Hero editorial : texte sur fond encre a gauche, media en colonne portrait
 * a droite (desktop) ; media en fond, texte par-dessus (mobile).
 * Tout le contenu vient des reglages admin ; les photos, a defaut d'images
 * choisies, sont celles des produits en tete du tri intelligent.
 */
export default function Hero({ hero, products }: Props) {
  const adminImages = (hero.images || []).filter(Boolean).map((url) => ({ url: cloudinaryUrl(url, { w: 1400 }), alt: "Ibag Couture" }));
  const productImages = products
    .filter((p) => firstImage(p))
    .slice(0, 6)
    .map((p) => ({ url: cloudinaryUrl(firstImage(p), { w: 1400 }), alt: p.name }));
  const images = hero.mode === "products" || adminImages.length === 0 ? productImages : adminImages;
  const videoUrl = hero.mode === "video" ? hero.videoUrl : "";
  const [titleFirst, ...titleRest] = (hero.title || "").split("\n");

  return (
    <section className="relative bg-ink overflow-hidden lg:grid lg:grid-cols-[1fr_1.1fr] lg:min-h-[86vh]">
      <div className="absolute inset-0 lg:relative lg:inset-auto lg:order-2 lg:min-h-[86vh]">
        <HeroMedia images={images} videoUrl={videoUrl} posterUrl={hero.posterUrl} />
      </div>

      <div className="relative z-20 min-h-[80vh] md:min-h-[86vh] lg:min-h-0 flex items-end lg:items-center lg:order-1 pattern-adinkra">
        <div className="w-full px-5 sm:px-8 lg:px-16 xl:px-24 pb-16 md:pb-24 lg:py-24">
          {hero.eyebrow && <p className="eyebrow mb-5">{hero.eyebrow}</p>}
          <h1 className="font-serif text-[40px] leading-[1.02] sm:text-6xl lg:text-[64px] xl:text-[76px] text-ivory font-light mb-6 max-w-3xl">
            {titleFirst}
            {titleRest.length > 0 && (
              <>
                <br />
                <em>{titleRest.join(" ")}</em>
              </>
            )}
          </h1>
          {hero.subtitle && <p className="text-ivory/70 text-[15px] md:text-lg mb-9 max-w-md leading-relaxed">{hero.subtitle}</p>}
          <div className="flex flex-wrap gap-3">
            {hero.primaryCta?.label && (
              <Link href={hero.primaryCta.href || "/collections"} className="btn-gold">
                {hero.primaryCta.label}
              </Link>
            )}
            {hero.secondaryCta?.label && (
              <Link href={hero.secondaryCta.href || "/sur-mesure"} className="btn-outline">
                {hero.secondaryCta.label}
              </Link>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
