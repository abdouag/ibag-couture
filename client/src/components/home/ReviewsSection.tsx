import SectionHeading from "@/components/home/SectionHeading";
import { IconStar } from "@/components/Icons";
import type { Review } from "@/lib/site";

type Props = { reviews: Review[]; average: number | null; total: number };

const SOURCE_LABELS: Record<string, string> = {
  site: "Avis vérifié · commande",
  whatsapp: "Reçu sur WhatsApp",
  instagram: "Reçu sur Instagram",
  google: "Avis Google",
  atelier: "Recueilli à l’atelier",
};

export function Stars({ rating, className = "w-3.5 h-3.5" }: { rating: number; className?: string }) {
  return (
    <span className="inline-flex gap-0.5 text-gold" aria-label={`${rating} sur 5`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <IconStar key={n} className={className} filled={n <= Math.round(rating)} />
      ))}
    </span>
  );
}

/**
 * Avis clients. Seuls les avis approuves par l'admin arrivent ici ; la
 * section disparait tant qu'il n'y en a aucun — pas de faux temoignages.
 */
export default function ReviewsSection({ reviews, average, total }: Props) {
  if (reviews.length === 0) return null;
  return (
    <section className="py-12 md:py-16">
      <div className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-12">
        <SectionHeading
          eyebrow="Ils nous font confiance"
          title="Paroles de clients"
          text={average ? `${average.toFixed(1)} / 5 sur ${total} avis vérifiés.` : undefined}
          align="center"
        />
        <div className="-mx-5 px-5 sm:mx-0 sm:px-0 flex gap-4 overflow-x-auto snap-x snap-mandatory scrollbar-hide md:grid md:grid-cols-3 md:gap-6 md:overflow-visible pb-2">
          {reviews.slice(0, 6).map((review) => (
            <figure key={review._id} className="flex-shrink-0 w-[82%] sm:w-[55%] md:w-auto snap-start bg-paper border border-sand p-6 md:p-8 flex flex-col">
              <Stars rating={review.rating} />
              {review.title && <p className="font-serif text-xl text-ink mt-4">{review.title}</p>}
              <blockquote className="text-[15px] text-cocoa leading-relaxed mt-3 flex-1">« {review.content} »</blockquote>
              <figcaption className="mt-6 pt-4 border-t border-sand">
                <p className="text-sm text-ink">{review.authorName}{review.authorCity ? <span className="text-clay"> · {review.authorCity}</span> : null}</p>
                <p className="text-[11px] text-clay mt-0.5">
                  {SOURCE_LABELS[review.source || "site"] || review.source}
                  {review.product?.name ? ` · ${review.product.name}` : ""}
                </p>
              </figcaption>
            </figure>
          ))}
        </div>
      </div>
    </section>
  );
}
