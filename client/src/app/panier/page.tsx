"use client";

import Link from "next/link";
import { useCart, unitPrice } from "@/contexts/CartContext";
import { cloudinaryUrl } from "@/lib/cloudinary";
import { formatPrice } from "@/lib/site";
import { IconBag, IconTrash } from "@/components/Icons";

export default function CartPage() {
  const { items, removeItem, updateQuantity, totalPrice, totalItems, isHydrated } = useCart();

  return (
    <main className="min-h-screen bg-ivory">
      <section className="max-w-6xl mx-auto px-5 sm:px-8 lg:px-12 pt-10 md:pt-16 pb-16 md:pb-24">
        <p className="eyebrow mb-3">Votre commande</p>
        <h1 className="font-serif text-[40px] md:text-[56px] leading-[1.02] text-ink mb-10">
          Panier{isHydrated && totalItems > 0 && <span className="text-clay text-2xl ml-3">({totalItems})</span>}
        </h1>

        {!isHydrated ? null : items.length === 0 ? (
          <div className="text-center py-20 max-w-md mx-auto">
            <IconBag className="w-10 h-10 mx-auto text-sand mb-5" strokeWidth={1} />
            <h2 className="font-serif text-2xl text-ink mb-3">Votre panier est vide</h2>
            <p className="text-cocoa/80 mb-8">Parcourez nos créations, prêt-à-porter ou sur mesure.</p>
            <Link href="/collections" className="btn-primary">Découvrir les créations</Link>
          </div>
        ) : (
          <div className="lg:grid lg:grid-cols-[1fr_380px] lg:gap-12 items-start">
            <ul className="divide-y divide-sand border-y border-sand">
              {items.map((item) => {
                const price = unitPrice(item);
                const variant = [item.color, item.size === "sur-mesure" ? "Sur mesure" : item.size].filter(Boolean).join(" · ");
                return (
                  <li key={item.key} className="flex gap-5 py-6">
                    <Link href={`/produits/${item.slug}`} className="w-24 h-32 sm:w-28 sm:h-36 bg-sand-light overflow-hidden flex-shrink-0">
                      {item.mainImage && <img src={cloudinaryUrl(item.mainImage, { w: 300 })} alt={item.name} className="w-full h-full object-cover object-[center_12%]" />}
                    </Link>
                    <div className="flex-1 min-w-0">
                      <p className="text-[10px] text-clay uppercase tracking-[0.2em]">{item.category}</p>
                      <Link href={`/produits/${item.slug}`} className="font-serif text-xl text-ink leading-tight hover:text-gold">{item.name}</Link>
                      {variant && <p className="text-sm text-cocoa mt-1">{variant}</p>}
                      {item.selectedOptions && item.selectedOptions.length > 0 && (
                        <p className="text-xs text-clay mt-1">{item.selectedOptions.map((o) => `${o.name} (+${formatPrice(o.price)} F)`).join(", ")}</p>
                      )}
                      {item.measurements && (
                        <p className="text-xs text-clay mt-1">
                          Mesures : {[item.measurements.shoulders && `épaules ${item.measurements.shoulders}`, item.measurements.chest && `poitrine ${item.measurements.chest}`, item.measurements.waist && `taille ${item.measurements.waist}`, item.measurements.hips && `hanches ${item.measurements.hips}`].filter(Boolean).join(", ")} cm
                        </p>
                      )}
                      <div className="flex items-center justify-between mt-4">
                        <div className="inline-flex items-center border border-sand">
                          <button onClick={() => updateQuantity(item.key, item.quantity - 1)} className="w-9 h-9 text-cocoa hover:text-ink" aria-label="Réduire">−</button>
                          <span className="w-8 text-center text-sm text-ink tabular-nums">{item.quantity}</span>
                          <button onClick={() => updateQuantity(item.key, item.quantity + 1)} disabled={item.maxQuantity != null && item.quantity >= item.maxQuantity} className="w-9 h-9 text-cocoa hover:text-ink disabled:text-sand" aria-label="Augmenter">+</button>
                        </div>
                        <div className="text-right">
                          <p className="text-base text-ink tabular-nums">{formatPrice(price * item.quantity)} <span className="text-xs text-clay">FCFA</span></p>
                          {item.quantity > 1 && <p className="text-xs text-clay">{formatPrice(price)} l’unité</p>}
                        </div>
                      </div>
                    </div>
                    <button onClick={() => removeItem(item.key)} className="self-start p-1 text-clay hover:text-promo" aria-label={`Retirer ${item.name}`}>
                      <IconTrash className="w-5 h-5" />
                    </button>
                  </li>
                );
              })}
            </ul>

            <aside className="mt-10 lg:mt-0 bg-paper border border-sand p-6 lg:sticky lg:top-28">
              <h2 className="font-serif text-2xl text-ink mb-5">Récapitulatif</h2>
              <dl className="space-y-2 text-sm">
                <div className="flex justify-between"><dt className="text-cocoa">Sous-total</dt><dd className="text-ink tabular-nums">{formatPrice(totalPrice)} FCFA</dd></div>
                <div className="flex justify-between"><dt className="text-cocoa">Livraison</dt><dd className="text-clay">à l’étape suivante</dd></div>
              </dl>
              <div className="border-t border-sand mt-4 pt-4 flex justify-between items-baseline">
                <span className="text-sm text-ink">Total estimé</span>
                <span className="text-xl text-ink tabular-nums">{formatPrice(totalPrice)} <span className="text-xs text-clay">FCFA</span></span>
              </div>
              <Link href="/checkout" className="btn-primary w-full !py-4 mt-6">Passer la commande</Link>
              <p className="text-xs text-clay text-center mt-3">Acompte à la commande, solde à la livraison. Retouches incluses.</p>
              <Link href="/collections" className="block text-center mt-4 text-[11px] uppercase tracking-[0.18em] text-cocoa hover:text-ink">Continuer mes achats</Link>
            </aside>
          </div>
        )}
      </section>
    </main>
  );
}
