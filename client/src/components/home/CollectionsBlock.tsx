import Link from "next/link";
import SectionHeading from "@/components/home/SectionHeading";
import { cloudinaryUrl } from "@/lib/cloudinary";
import type { CollectionSummary } from "@/lib/site";

export default function CollectionsBlock({ collections }: { collections: CollectionSummary[] }) {
  const items = collections.filter((c) => (c.productCount ?? 1) > 0).slice(0, 3);
  if (items.length === 0) return null;

  return (
    <section className="py-16 md:py-24 bg-ink text-ivory pattern-adinkra">
      <div className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-12">
        <SectionHeading eyebrow="Collections" title="Les collections du moment" href="/collections" linkLabel="Toutes les collections" tone="dark" />
        <div className={`grid gap-4 md:gap-6 ${items.length === 1 ? "md:grid-cols-1" : items.length === 2 ? "md:grid-cols-2" : "md:grid-cols-3"}`}>
          {items.map((collection, index) => {
            const image = collection.coverImage || collection.image;
            return (
              <Link key={collection._id} href={`/collections/${collection.slug}`} className="group block">
                <div className={`relative overflow-hidden bg-cocoa ${index === 0 && items.length === 3 ? "aspect-[4/5]" : "aspect-[4/5]"}`}>
                  {image && (
                    <img
                      src={cloudinaryUrl(image, { w: 800 })}
                      alt={collection.name}
                      className="w-full h-full object-cover object-[center_15%] transition-transform duration-700 group-hover:scale-[1.04]"
                      loading="lazy"
                    />
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-ink/70 via-transparent to-transparent" />
                  <div className="absolute bottom-0 left-0 right-0 p-5 md:p-7">
                    <h3 className="font-serif text-2xl md:text-3xl text-ivory">{collection.name}</h3>
                    {collection.subtitle && <p className="text-ivory/70 text-sm mt-1">{collection.subtitle}</p>}
                    <span className="inline-block mt-4 text-[11px] tracking-[0.2em] uppercase text-gold border-b border-gold/60 pb-0.5">
                      Découvrir
                    </span>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
}
