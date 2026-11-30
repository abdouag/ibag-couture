"use client";

import { useFavorites, type FavoriteItem } from "@/contexts/FavoritesContext";
import { IconHeart } from "@/components/Icons";
import { track } from "@/lib/analytics";

type Props = {
  item: FavoriteItem;
  /** "overlay" : rond blanc sur une photo ; "inline" : bouton texte sur la fiche */
  variant?: "overlay" | "inline";
  className?: string;
};

export default function FavoriteButton({ item, variant = "overlay", className = "" }: Props) {
  const { isFavorite, toggle, isHydrated } = useFavorites();
  const active = isHydrated && isFavorite(item.productId);

  const onClick = (event: React.MouseEvent) => {
    event.preventDefault();
    event.stopPropagation();
    if (!active) track.addToWishlist({ id: item.productId, name: item.name, price: item.promoPrice || item.basePrice });
    toggle(item);
  };

  if (variant === "inline") {
    return (
      <button
        type="button"
        onClick={onClick}
        aria-pressed={active}
        className={`inline-flex items-center gap-2 text-[12px] tracking-[0.12em] uppercase transition-colors ${
          active ? "text-promo" : "text-cocoa hover:text-ink"
        } ${className}`}
      >
        <IconHeart className="w-[18px] h-[18px]" filled={active} />
        {active ? "Dans vos favoris" : "Ajouter aux favoris"}
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={active ? "Retirer des favoris" : "Ajouter aux favoris"}
      aria-pressed={active}
      className={`flex items-center justify-center w-9 h-9 rounded-full bg-white/90 backdrop-blur-sm shadow-sm transition-all ${
        active ? "text-promo" : "text-ink/70 hover:text-ink"
      } ${className}`}
    >
      <IconHeart className="w-[18px] h-[18px]" filled={active} />
    </button>
  );
}
