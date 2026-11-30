import { cloudinaryUrl } from "@/lib/cloudinary";
import type { Product, PublicSettings } from "@/lib/site";

type Props = { craft: PublicSettings["homepage"]["craft"]; products: Product[] };

/**
 * « L'art du detail » : trois gros plans. Les images sont celles de l'admin ;
 * a defaut, les secondes photos des produits (les vues de detail, en general).
 */
export default function CraftSection({ craft, products }: Props) {
  const adminImages = (craft.images || []).filter(Boolean);
  const fallback = products.flatMap((p) => (p.images || []).slice(1, 2)).filter(Boolean);
  const images = (adminImages.length ? adminImages : fallback).slice(0, 3);
  const points = (craft.points || []).slice(0, 3);

  if (images.length === 0 && points.length === 0) return null;

  return (
    <section className="py-16 md:py-24">
      <div className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-12">
        <div className="max-w-2xl mb-10 md:mb-14">
          <p className="eyebrow mb-3">Savoir-faire</p>
          <h2 className="font-serif text-[32px] md:text-[44px] leading-[1.05] text-ink">{craft.title}</h2>
          {craft.text && <p className="mt-4 text-cocoa/80 leading-relaxed">{craft.text}</p>}
        </div>

        {images.length > 0 && (
          <div className="grid grid-cols-3 gap-2 sm:gap-4 mb-10 md:mb-14">
            {images.map((image, index) => (
              <div key={image + index} className={`overflow-hidden bg-sand-light ${index === 1 ? "aspect-[3/4] sm:-mt-8" : "aspect-[3/4]"}`}>
                <img
                  src={cloudinaryUrl(image, { w: 700 })}
                  alt={points[index]?.title || "Détail de confection"}
                  className="w-full h-full object-cover transition-transform duration-700 hover:scale-[1.04]"
                  loading="lazy"
                />
              </div>
            ))}
          </div>
        )}

        {points.length > 0 && (
          <ol className="grid sm:grid-cols-3 gap-8">
            {points.map((point, index) => (
              <li key={point.title} className="border-t border-sand pt-5">
                <span className="font-serif text-2xl text-gold tabular-nums">0{index + 1}</span>
                <h3 className="font-serif text-xl text-ink mt-2 mb-2">{point.title}</h3>
                <p className="text-sm text-cocoa/80 leading-relaxed">{point.text}</p>
              </li>
            ))}
          </ol>
        )}
      </div>
    </section>
  );
}
