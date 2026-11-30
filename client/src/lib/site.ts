/**
 * Acces aux donnees du site cote serveur (App Router) et types partages.
 *
 * Toutes les lectures passent par `fetchJson`, qui ne jette jamais : une API
 * indisponible rend une page degradee (sans produits) plutot qu'une erreur.
 * Les erreurs sont journalisees cote serveur pour ne plus masquer une panne.
 */

export const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";
export const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://www.ibagcouture.com";
export const DEFAULT_WHATSAPP = "221770470928";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export type ProductColor = { name: string; hex?: string | null; image?: string | null };
export type ProductOption = { name: string; price: number };
export type ProductDetail = { label: string; value: string };

export type CategorySummary = {
  _id: string;
  slug: string;
  name: string;
  type: "vetement" | "chaussure" | "accessoire";
  image?: string | null;
  description?: string | null;
  parentId?: string | null;
  parent?: { _id: string; slug: string; name: string } | null;
  children?: CategorySummary[];
  productCount?: number;
  showInMenu?: boolean;
  isActive?: boolean;
  sortOrder?: number;
  seoTitle?: string | null;
  seoDescription?: string | null;
};

export type CollectionSummary = {
  _id: string;
  slug: string;
  name: string;
  subtitle?: string | null;
  description?: string | null;
  image?: string | null;
  coverImage?: string | null;
  isFeatured?: boolean;
  productCount?: number;
  seoTitle?: string | null;
  seoDescription?: string | null;
};

export type Product = {
  _id: string;
  name: string;
  slug: string;
  category: string;
  categoryId?: string | null;
  productCategory?: { _id: string; slug: string; name: string; type: string } | null;
  collections?: { _id: string; slug: string; name: string }[];
  productType?: "vetement" | "chaussure" | "accessoire";
  availability?: "immediate" | "on_order" | "custom";
  basePrice: number;
  promoPrice?: number | null;
  mainImage?: string | null;
  images?: string[];
  videoUrl?: string | null;
  availableSizes?: string[];
  sizes?: string[];
  colors?: ProductColor[];
  variants?: { color?: string; size?: string; stock: number; sku?: string }[];
  isCustomAvailable?: boolean;
  customPriceImpact?: number;
  options?: ProductOption[];
  shortDescription?: string | null;
  description?: string | null;
  materials?: string[];
  careInstructions?: string | null;
  details?: ProductDetail[];
  tags?: string[];
  productionTime?: number;
  hasStock?: boolean;
  stockQuantity?: number | null;
  isFeatured?: boolean;
  salesCount?: number;
  seoTitle?: string | null;
  seoDescription?: string | null;
  isActive?: boolean;
  createdAt?: string;
  reviews?: Review[];
};

export type Review = {
  _id: string;
  authorName: string;
  authorCity?: string | null;
  rating: number;
  title?: string | null;
  content: string;
  source?: string;
  createdAt: string;
  product?: { _id: string; name: string; slug: string; mainImage?: string | null } | null;
};

export type ShippingZone = {
  _id: string;
  name: string;
  description?: string | null;
  fee: number;
  freeAbove?: number | null;
  delayText?: string | null;
};

export type PaymentOption = {
  method: "wave" | "orange_money" | "carte" | "especes" | "atelier";
  label: string;
  instructions: string;
  online: boolean;
  provider: string;
  deferred: boolean;
};

export type HomepageSectionKey =
  | "categories" | "new" | "showcases" | "bestsellers" | "collections" | "look" | "craft" | "custom" | "house" | "reviews" | "instagram";

export type PublicSettings = {
  announcement: { enabled: boolean; text: string; link: string; linkLabel: string };
  hero: {
    mode: "images" | "video" | "products";
    images: string[];
    videoUrl: string;
    posterUrl: string;
    eyebrow: string;
    title: string;
    subtitle: string;
    primaryCta: { label: string; href: string };
    secondaryCta: { label: string; href: string };
  };
  homepage: {
    sections: { key: HomepageSectionKey; enabled: boolean }[];
    look: { image: string; title: string; text: string; productSlugs: string[] };
    craft: { title: string; text: string; images: string[]; points: { title: string; text: string }[] };
    house: { title: string; text: string; image: string; link: string };
    custom: { title: string; text: string; image: string };
  };
  social: {
    instagram: string;
    facebook: string;
    tiktok: string;
    whatsapp: string;
    instagramPosts: { image: string; href: string; alt?: string }[];
  };
  store: { name: string; phone: string; whatsapp: string; email: string; address: string; hours: string; mapsUrl: string };
  shipping: { enabled: boolean; pickupEnabled: boolean; pickupLabel: string; note: string };
  seo: { siteTitle: string; siteDescription: string; ogImage: string };
  marketing: { ga4Id: string; metaPixelId: string; abandonedCartEnabled: boolean };
  payments: { depositPercent: number; methods: PaymentOption[] };
};

// ---------------------------------------------------------------------------
// Fetch
// ---------------------------------------------------------------------------

type FetchOptions = { revalidate?: number | false };

export async function fetchJson<T>(path: string, options: FetchOptions = {}): Promise<T | null> {
  try {
    const init: RequestInit & { next?: { revalidate: number } } =
      options.revalidate === undefined || options.revalidate === false
        ? { cache: "no-store" }
        : { next: { revalidate: options.revalidate } };
    const res = await fetch(`${API_URL}${path}`, init);
    if (!res.ok) {
      if (res.status !== 404) console.error(`[site] ${path} -> ${res.status}`);
      return null;
    }
    return (await res.json()) as T;
  } catch (error) {
    // Next signale par une exception qu'une page doit etre rendue a la
    // demande (fetch sans cache pendant le prerendu) : on la laisse remonter.
    const err = error as Error & { digest?: string };
    if (err?.digest === "DYNAMIC_SERVER_USAGE" || err?.message?.includes("Dynamic server usage")) throw error;
    console.error(`[site] ${path} injoignable :`, err?.message);
    return null;
  }
}

type ListResponse<T> = { success: boolean; data: T[]; total?: number; count?: number };
type ItemResponse<T> = { success: boolean; data: T };

export async function getPublicSettings(): Promise<PublicSettings | null> {
  const res = await fetchJson<ItemResponse<PublicSettings>>("/api/settings/public", { revalidate: 60 });
  return res?.data ?? null;
}

export async function getCategories(): Promise<CategorySummary[]> {
  const res = await fetchJson<ListResponse<CategorySummary>>("/api/categories", { revalidate: 60 });
  return res?.data ?? [];
}

export async function getCollections(featuredOnly = false): Promise<CollectionSummary[]> {
  const res = await fetchJson<ListResponse<CollectionSummary>>(
    `/api/collections${featuredOnly ? "?featured=true" : ""}`,
    { revalidate: 60 }
  );
  return res?.data ?? [];
}

export async function getProducts(params: Record<string, string | number | undefined>): Promise<{ items: Product[]; total: number }> {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== "") query.set(key, String(value));
  }
  const res = await fetchJson<ListResponse<Product>>(`/api/products?${query.toString()}`);
  return { items: res?.data ?? [], total: res?.total ?? 0 };
}

export async function getProduct(slug: string): Promise<Product | null> {
  const res = await fetchJson<ItemResponse<Product>>(`/api/products/${encodeURIComponent(slug)}`);
  return res?.data ?? null;
}

export async function getRelatedProducts(slug: string, limit = 8): Promise<Product[]> {
  const res = await fetchJson<ListResponse<Product>>(`/api/products/${encodeURIComponent(slug)}/related?limit=${limit}`);
  return res?.data ?? [];
}

export async function getReviews(params: { featured?: boolean; productId?: string; limit?: number } = {}) {
  const query = new URLSearchParams();
  if (params.featured) query.set("featured", "true");
  if (params.productId) query.set("productId", params.productId);
  if (params.limit) query.set("limit", String(params.limit));
  const res = await fetchJson<ListResponse<Review> & { average: number | null; total: number }>(`/api/reviews?${query}`, { revalidate: 60 });
  return { items: res?.data ?? [], average: res?.average ?? null, total: res?.total ?? 0 };
}

export async function getShippingZones(): Promise<ShippingZone[]> {
  const res = await fetchJson<ListResponse<ShippingZone>>("/api/shipping-zones", { revalidate: 60 });
  return res?.data ?? [];
}

/**
 * Arbre des categories du menu : parents visibles, enfants attaches.
 */
export function buildMenuTree(categories: CategorySummary[]): CategorySummary[] {
  const visible = categories.filter((c) => c.isActive !== false && c.showInMenu !== false);
  const byParent: Record<string, CategorySummary[]> = {};
  for (const cat of visible) {
    const parent = cat.parentId || cat.parent?._id || "";
    if (parent) (byParent[parent] ||= []).push(cat);
  }
  return visible
    .filter((c) => !(c.parentId || c.parent?._id))
    .map((c) => ({ ...c, children: byParent[c._id] || [] }));
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

export const formatPrice = (value: number | null | undefined) =>
  value == null ? "" : Math.round(value).toLocaleString("fr-FR");

export const whatsappLink = (number: string | undefined, message: string) =>
  `https://wa.me/${(number || DEFAULT_WHATSAPP).replace(/\D/g, "")}?text=${encodeURIComponent(message)}`;

export const UNIVERSE_LABELS: Record<string, string> = {
  homme: "Homme",
  femme: "Femme",
  traditionnel: "Traditionnel",
  moderne: "Moderne",
};

export const AVAILABILITY_LABELS: Record<string, { label: string; detail: string }> = {
  immediate: { label: "Disponible immédiatement", detail: "Expédié sous 48h ouvrées" },
  on_order: { label: "Confectionné à la commande", detail: "Délai de confection indiqué sur la fiche" },
  custom: { label: "Sur mesure uniquement", detail: "Réalisé à vos mesures dans notre atelier" },
};

export const hasPromo = (p: Pick<Product, "basePrice" | "promoPrice">) =>
  p.promoPrice != null && p.promoPrice > 0 && p.promoPrice < p.basePrice;

export const displayPrice = (p: Pick<Product, "basePrice" | "promoPrice">) =>
  hasPromo(p) ? (p.promoPrice as number) : p.basePrice;

export const isOutOfStock = (p: Pick<Product, "hasStock" | "stockQuantity">) =>
  p.hasStock === true && (p.stockQuantity == null || p.stockQuantity <= 0);
