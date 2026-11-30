"use client";

import Link from "next/link";
import { useFavorites } from "@/contexts/FavoritesContext";
import { cloudinaryUrl } from "@/lib/cloudinary";
import { formatPrice } from "@/lib/site";
import { IconClose, IconHeart } from "@/components/Icons";

export default function FavoritesPage() {
  const { items, remove, isHydrated } = useFavorites();

  return (
    <main className="min-h-screen bg-ivory">
      <section className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-12 pt-10 md:pt-16 pb-16 md:pb-24">
        <p className="eyebrow mb-3">Votre sélection</p>
        <h1 className="font-serif text-[40px] md:text-[56px] leading-[1.02] text-ink mb-10">Mes favoris</h1>

        {!isHydrated ? null : items.length === 0 ? (
          <div className="text-center py-20 max-w-md mx-auto">
            <IconHeart className="w-10 h-10 mx-auto text-sand mb-5" />
            <h2 className="font-serif text-2xl text-ink mb-3">Aucun favori pour le moment</h2>
            <p className="text-cocoa/80 mb-8">Touchez le cœur sur une pièce pour la retrouver ici, sur cet appareil.</p>
            <Link href="/collections" className="btn-primary">Découvrir les créations</Link>
          </div>
        ) : (
          <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-x-4 gap-y-9 sm:gap-x-6 lg:gap-x-8">
            {items.map((item) => {
              const promo = item.promoPrice != null && item.promoPrice > 0 && item.promoPrice < item.basePrice;
              return (
                <article key={item.productId} className="group relative">
                  <Link href={`/produits/${item.slug}`} className="block">
                    <div className="relative aspect-[3/4] overflow-hidden bg-sand-light mb-3">
                      {item.mainImage && <img src={cloudinaryUrl(item.mainImage, { w: 600 })} alt={item.name} className="w-full h-full object-cover object-[center_12%] transition-transform duration-700 group-hover:scale-[1.03]" />}
                    </div>
                    {item.categoryLabel && <p className="text-[10px] tracking-[0.2em] uppercase text-clay mb-1">{item.categoryLabel}</p>}
                    <h3 className="font-serif text-[17px] md:text-[18px] text-ink leading-snug line-clamp-2 mb-1 group-hover:text-gold">{item.name}</h3>
                    <p className="text-sm text-ink tabular-nums">
                      {formatPrice(promo ? item.promoPrice! : item.basePrice)} <span className="text-xs text-clay">FCFA</span>
                    </p>
                  </Link>
                  <button type="button" onClick={() => remove(item.productId)} aria-label={`Retirer ${item.name} des favoris`} className="absolute top-3 right-3 w-9 h-9 rounded-full bg-white/90 flex items-center justify-center text-ink/70 hover:text-promo">
                    <IconClose className="w-4 h-4" />
                  </button>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </main>
  );
}
