"use client";

import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";

export type FavoriteItem = {
  productId: string;
  slug: string;
  name: string;
  basePrice: number;
  promoPrice?: number | null;
  mainImage?: string | null;
  categoryLabel?: string;
};

type FavoritesContextType = {
  items: FavoriteItem[];
  isFavorite: (productId: string) => boolean;
  toggle: (item: FavoriteItem) => void;
  remove: (productId: string) => void;
  count: number;
  isHydrated: boolean;
};

const FavoritesContext = createContext<FavoritesContextType | null>(null);
const STORAGE_KEY = "ibag-favorites";

/**
 * Favoris conserves dans le navigateur : pas de compte requis, ce qui compte
 * pour un visiteur venu d'une publicite. Un compte pourra les synchroniser
 * plus tard.
 */
export function FavoritesProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<FavoriteItem[]>([]);
  const [isHydrated, setIsHydrated] = useState(false);

  useEffect(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      // eslint-disable-next-line react-hooks/set-state-in-effect -- hydratation depuis le navigateur / synchronisation URL : setState volontaire dans l'effet
      if (stored) setItems(JSON.parse(stored));
    } catch {
      // Donnees invalides : on repart de zero
    }
    setIsHydrated(true);
  }, []);

  useEffect(() => {
    if (!isHydrated) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {
      // Stockage indisponible (navigation privee) : les favoris restent en memoire
    }
  }, [items, isHydrated]);

  const isFavorite = useCallback((productId: string) => items.some((i) => i.productId === productId), [items]);

  const toggle = useCallback((item: FavoriteItem) => {
    setItems((prev) =>
      prev.some((i) => i.productId === item.productId)
        ? prev.filter((i) => i.productId !== item.productId)
        : [item, ...prev]
    );
  }, []);

  const remove = useCallback((productId: string) => {
    setItems((prev) => prev.filter((i) => i.productId !== productId));
  }, []);

  return (
    <FavoritesContext.Provider value={{ items, isFavorite, toggle, remove, count: items.length, isHydrated }}>
      {children}
    </FavoritesContext.Provider>
  );
}

export function useFavorites() {
  const context = useContext(FavoritesContext);
  if (!context) throw new Error("useFavorites must be used within a FavoritesProvider");
  return context;
}
