import Link from "next/link";
import HeroMedia from "@/components/home/HeroMedia";
import { cloudinaryUrl } from "@/lib/cloudinary";
import { displayPrice, type Product, type PublicSettings } from "@/lib/site";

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
  // Chaque photo produit du hero est « achetable » : une etiquette discrete
  // renvoie vers la piece portee. Une image choisie par l'admin n'a pas
  // d'etiquette, sauf si elle correspond a une photo produit connue.
  const productImages = products
    .filter((p) => firstImage(p))
    .slice(0, 6)
    .map((p) => ({
      url: cloudinaryUrl(firstImage(p), { w: 1400 }),
      alt: p.name,
      href: `/produits/${p.slug}`,
      label: p.name,
      price: displayPrice(p),
    }));
  const images = hero.mode === "products" || adminImages.length === 0 ? productImages : adminImages;
  const videoUrl = hero.mode === "video" ? hero.videoUrl : "";
  const [titleFirst, ...titleRest] = (hero.title || "").split("\n");

  return (
    <section className="relative bg-ink overflow-hidden lg:grid lg:grid-cols-2 xl:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:min-h-[72vh]">
      <div className="absolute inset-0 lg:relative lg:inset-auto lg:order-2 lg:min-h-[72vh]">
        <HeroMedia images={images} videoUrl={videoUrl} posterUrl={hero.posterUrl} />
      </div>

      <div className="relative z-20 min-h-[72vh] md:min-h-[76vh] lg:min-h-0 flex items-end lg:items-center lg:order-1">
        <div className="w-full px-5 sm:px-8 lg:px-12 xl:px-20 pb-16 md:pb-24 lg:py-24">
          <span className="block rule-gold mb-6" aria-hidden="true" />
          {hero.eyebrow && <p className="eyebrow mb-5">{hero.eyebrow}</p>}
          <h1 className="font-serif text-[40px] leading-[1.02] sm:text-6xl lg:text-[56px] xl:text-[68px] text-ivory font-light mb-6 max-w-3xl">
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
              <Link href={hero.primaryCta.href || "/collections"} className="btn-ivory">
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
