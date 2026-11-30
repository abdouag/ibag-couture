"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";

export type CartMeasurements = {
  shoulders?: number;
  chest?: number;
  waist?: number;
  hips?: number;
  garmentLength?: number;
  sleeveLength?: number;
  pantsLength?: number;
  notes?: string;
};

export type CartItem = {
  /** Cle unique de la ligne : produit + taille + couleur */
  key: string;
  productId: string;
  slug: string;
  name: string;
  category: string;
  basePrice: number;
  promoPrice?: number | null;
  mainImage?: string | null;
  quantity: number;
  size?: string | null;
  color?: string | null;
  selectedOptions?: { name: string; price: number }[];
  /** Supplement sur-mesure affiche (le serveur recalcule) */
  customSurcharge?: number;
  measurements?: CartMeasurements | null;
  availability?: string;
  maxQuantity?: number | null;
};

export type CartItemInput = Omit<CartItem, "key" | "quantity"> & { quantity?: number };

type CartContextType = {
  items: CartItem[];
  addItem: (item: CartItemInput) => void;
  removeItem: (key: string) => void;
  updateQuantity: (key: string, quantity: number) => void;
  clearCart: () => void;
  totalItems: number;
  totalPrice: number;
  isCartOpen: boolean;
  setIsCartOpen: (open: boolean) => void;
  isHydrated: boolean;
  lastAddedItem: CartItem | null;
};

const CartContext = createContext<CartContextType | null>(null);

const STORAGE_KEY = "ibag-cart";

export const lineKey = (productId: string, size?: string | null, color?: string | null) =>
  [productId, size || "", color || ""].join("|");

/** Prix unitaire d'une ligne : promo si valable, options et supplement inclus. */
export const unitPrice = (item: CartItem) => {
  const base =
    item.promoPrice != null && item.promoPrice > 0 && item.promoPrice < item.basePrice ? item.promoPrice : item.basePrice;
  const options = (item.selectedOptions || []).reduce((sum, option) => sum + (Number(option.price) || 0), 0);
  return base + options + (item.customSurcharge || 0);
};

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isHydrated, setIsHydrated] = useState(false);
  const [lastAddedItem, setLastAddedItem] = useState<CartItem | null>(null);

  useEffect(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored) as Partial<CartItem>[];
        // Migration des paniers enregistres avant les variantes (sans `key`)
        // eslint-disable-next-line react-hooks/set-state-in-effect -- hydratation depuis le navigateur / synchronisation URL : setState volontaire dans l'effet
        setItems(
          parsed
            .filter((i) => i && i.productId)
            .map((i) => ({
              ...(i as CartItem),
              key: i.key || lineKey(i.productId as string, i.size, i.color),
              quantity: Math.max(1, Number(i.quantity) || 1),
            }))
        );
      }
    } catch {
      // Donnees invalides : panier vide
    }
    setIsHydrated(true);
  }, []);

  useEffect(() => {
    if (!isHydrated) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {
      // Stockage indisponible
    }
  }, [items, isHydrated]);

  const addItem = useCallback((input: CartItemInput) => {
    const quantity = Math.max(1, input.quantity || 1);
    // Une ligne sur mesure a ses propres mesures : toujours une nouvelle ligne
    const key =
      input.size === "sur-mesure"
        ? `${lineKey(input.productId, input.size, input.color)}|${Date.now()}`
        : lineKey(input.productId, input.size, input.color);
    let added: CartItem | null = null;
    setItems((prev) => {
      const existing = prev.find((i) => i.key === key);
      if (existing) {
        const max = existing.maxQuantity ?? Infinity;
        added = { ...existing, quantity: Math.min(max, existing.quantity + quantity) };
        return prev.map((i) => (i.key === key ? (added as CartItem) : i));
      }
      added = { ...input, key, quantity };
      return [...prev, added];
    });
    setLastAddedItem({ ...input, key, quantity });
    setTimeout(() => setLastAddedItem(null), 3500);
  }, []);

  const removeItem = useCallback((key: string) => {
    setItems((prev) => prev.filter((i) => i.key !== key));
  }, []);

  const updateQuantity = useCallback((key: string, quantity: number) => {
    if (quantity <= 0) {
      setItems((prev) => prev.filter((i) => i.key !== key));
      return;
    }
    setItems((prev) =>
      prev.map((i) => (i.key === key ? { ...i, quantity: Math.min(i.maxQuantity ?? Infinity, quantity) } : i))
    );
  }, []);

  const clearCart = useCallback(() => setItems([]), []);

  const totalItems = useMemo(() => items.reduce((sum, i) => sum + i.quantity, 0), [items]);
  const totalPrice = useMemo(() => items.reduce((sum, i) => sum + unitPrice(i) * i.quantity, 0), [items]);

  return (
    <CartContext.Provider
      value={{ items, addItem, removeItem, updateQuantity, clearCart, totalItems, totalPrice, isCartOpen, setIsCartOpen, isHydrated, lastAddedItem }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error("useCart must be used within a CartProvider");
  }
  return context;
}
