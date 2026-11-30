import Link from "next/link";
import { cloudinaryUrl } from "@/lib/cloudinary";
import type { PublicSettings } from "@/lib/site";

type Props = { house: PublicSettings["homepage"]["house"]; fallbackImage?: string | null };

export default function HouseSection({ house, fallbackImage }: Props) {
  const image = house.image || fallbackImage;
  return (
    <section className="py-16 md:py-28 bg-paper">
      <div className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-12 lg:grid lg:grid-cols-12 lg:gap-12 items-center">
        <div className="lg:col-span-5 lg:order-2">
          <p className="eyebrow mb-3">La maison</p>
          <h2 className="font-serif text-[32px] md:text-[44px] leading-[1.05] text-ink mb-6">{house.title}</h2>
          {house.text && <p className="text-cocoa/80 leading-relaxed text-[15px] md:text-base mb-8 whitespace-pre-line">{house.text}</p>}
          <Link href={house.link || "/notre-maison"} className="text-[11px] tracking-[0.2em] uppercase text-ink border-b border-ink pb-1 hover:text-gold hover:border-gold">
            Découvrir la maison
          </Link>
        </div>
        <div className="lg:col-span-7 lg:order-1 mt-10 lg:mt-0">
          <div className="relative aspect-[16/11] overflow-hidden bg-sand-light">
            {image && <img src={cloudinaryUrl(image, { w: 1200 })} alt={house.title} className="w-full h-full object-cover object-[center_15%]" loading="lazy" />}
            <span className="absolute -bottom-px -right-px w-24 h-24 border-r border-b border-gold/60 pointer-events-none" aria-hidden="true" />
          </div>
        </div>
      </div>
    </section>
  );
}
