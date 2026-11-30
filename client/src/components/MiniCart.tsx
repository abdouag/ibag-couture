"use client";

import Link from "next/link";
import { useEffect } from "react";
import { useCart, unitPrice } from "@/contexts/CartContext";
import { cloudinaryUrl } from "@/lib/cloudinary";
import { formatPrice } from "@/lib/site";
import { IconBag, IconClose, IconTrash } from "@/components/Icons";

/**
 * Panier lateral : lignes avec variante, quantites, suppression, sous-total,
 * acces au checkout. Le total definitif (livraison, remise) est calcule au
 * checkout, cote serveur.
 */
export default function MiniCart() {
  const { items, removeItem, updateQuantity, totalPrice, totalItems, isCartOpen, setIsCartOpen } = useCart();

  useEffect(() => {
    if (!isCartOpen) return;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setIsCartOpen(false);
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKey);
    };
  }, [isCartOpen, setIsCartOpen]);

  if (!isCartOpen) return null;

  return (
    <div className="fixed inset-0 z-[80]" role="dialog" aria-modal="true" aria-label="Panier">
      <div className="absolute inset-0 bg-ink/50 animate-fadeInBackdrop" onClick={() => setIsCartOpen(false)} />

      <div className="absolute right-0 top-0 bottom-0 w-full max-w-md bg-paper flex flex-col animate-slideInRight shadow-[-24px_0_48px_-24px_rgba(17,17,17,0.4)]">
        <div className="flex items-center justify-between px-6 h-16 border-b border-sand">
          <h2 className="font-serif text-2xl text-ink">
            Panier
            {totalItems > 0 && <span className="ml-2 text-sm font-sans text-clay">({totalItems})</span>}
          </h2>
          <button onClick={() => setIsCartOpen(false)} className="p-2 -mr-2 text-clay hover:text-ink" aria-label="Fermer le panier">
            <IconClose className="w-6 h-6" />
          </button>
        </div>

        {items.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center px-6 text-center">
            <IconBag className="w-10 h-10 text-sand mb-5" strokeWidth={1} />
            <p className="font-serif text-2xl text-ink mb-2">Votre panier est vide</p>
            <p className="text-clay text-sm mb-7">Découvrez nos créations et ajoutez vos coups de cœur.</p>
            <Link href="/collections" onClick={() => setIsCartOpen(false)} className="btn-ghost">
              Voir les créations
            </Link>
          </div>
        ) : (
          <>
            <ul className="flex-1 overflow-y-auto divide-y divide-sand/70">
              {items.map((item) => {
                const price = unitPrice(item);
                const variant = [item.color, item.size === "sur-mesure" ? "Sur mesure" : item.size].filter(Boolean).join(" · ");
                return (
                  <li key={item.key} className="flex gap-4 px-6 py-5">
                    <Link href={`/produits/${item.slug}`} onClick={() => setIsCartOpen(false)} className="w-20 h-[104px] bg-sand-light overflow-hidden flex-shrink-0">
                      {item.mainImage && <img src={cloudinaryUrl(item.mainImage, { w: 200 })} alt={item.name} className="w-full h-full object-cover object-[center_12%]" />}
                    </Link>
                    <div className="flex-1 min-w-0">
                      <p className="text-[10px] text-clay uppercase tracking-[0.2em]">{item.category}</p>
                      <Link href={`/produits/${item.slug}`} onClick={() => setIsCartOpen(false)} className="font-serif text-lg text-ink leading-tight hover:text-gold block">
                        {item.name}
                      </Link>
                      {variant && <p className="text-xs text-cocoa mt-0.5">{variant}</p>}
                      {item.selectedOptions && item.selectedOptions.length > 0 && (
                        <p className="text-xs text-clay mt-0.5">{item.selectedOptions.map((o) => o.name).join(", ")}</p>
                      )}
                      <div className="flex items-center justify-between mt-3">
                        <div className="inline-flex items-center border border-sand">
                          <button onClick={() => updateQuantity(item.key, item.quantity - 1)} className="w-8 h-8 text-cocoa hover:text-ink" aria-label="Réduire">−</button>
                          <span className="w-7 text-center text-sm text-ink tabular-nums">{item.quantity}</span>
                          <button
                            onClick={() => updateQuantity(item.key, item.quantity + 1)}
                            disabled={item.maxQuantity != null && item.quantity >= item.maxQuantity}
                            className="w-8 h-8 text-cocoa hover:text-ink disabled:text-sand"
                            aria-label="Augmenter"
                          >
                            +
                          </button>
                        </div>
                        <p className="text-sm text-ink tabular-nums">{formatPrice(price * item.quantity)} <span className="text-xs text-clay">FCFA</span></p>
                      </div>
                    </div>
                    <button onClick={() => removeItem(item.key)} className="self-start p-1 text-clay hover:text-promo" aria-label={`Retirer ${item.name}`}>
                      <IconTrash className="w-4 h-4" />
                    </button>
                  </li>
                );
              })}
            </ul>

            <div className="border-t border-sand px-6 py-5 bg-ivory">
              <div className="flex justify-between items-baseline mb-1">
                <span className="text-sm text-cocoa">Sous-total</span>
                <span className="text-lg text-ink tabular-nums">{formatPrice(totalPrice)} <span className="text-xs text-clay">FCFA</span></span>
              </div>
              <p className="text-xs text-clay mb-4">Livraison et code promo calculés à l’étape suivante.</p>
              <Link href="/checkout" onClick={() => setIsCartOpen(false)} className="btn-primary w-full !py-4">
                Passer la commande
              </Link>
              <Link href="/panier" onClick={() => setIsCartOpen(false)} className="block text-center mt-3 text-[11px] uppercase tracking-[0.18em] text-cocoa hover:text-ink">
                Voir le panier
              </Link>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
