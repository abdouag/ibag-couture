import type { MetadataRoute } from "next";
import { API_URL, SITE_URL } from "@/lib/site";

type Slugged = { slug: string; updatedAt?: string };
type ListResponse = { success: boolean; data: Slugged[] };

const fetchSlugs = async (path: string): Promise<Slugged[]> => {
  try {
    const res = await fetch(`${API_URL}${path}`, { cache: "no-store" });
    if (!res.ok) return [];
    const data: ListResponse = await res.json();
    return data?.data || [];
  } catch {
    return [];
  }
};

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();
  const staticPages: MetadataRoute.Sitemap = [
    { url: SITE_URL, lastModified: now, changeFrequency: "daily", priority: 1.0 },
    { url: `${SITE_URL}/collections`, lastModified: now, changeFrequency: "daily", priority: 0.9 },
    { url: `${SITE_URL}/sur-mesure`, lastModified: now, changeFrequency: "monthly", priority: 0.8 },
    { url: `${SITE_URL}/notre-maison`, lastModified: now, changeFrequency: "monthly", priority: 0.6 },
    { url: `${SITE_URL}/guide-des-tailles`, lastModified: now, changeFrequency: "yearly", priority: 0.4 },
    { url: `${SITE_URL}/livraison-et-paiement`, lastModified: now, changeFrequency: "monthly", priority: 0.4 },
    { url: `${SITE_URL}/contact`, lastModified: now, changeFrequency: "yearly", priority: 0.5 },
    { url: `${SITE_URL}/cgv`, lastModified: now, changeFrequency: "yearly", priority: 0.2 },
    { url: `${SITE_URL}/mentions-legales`, lastModified: now, changeFrequency: "yearly", priority: 0.2 },
    { url: `${SITE_URL}/confidentialite`, lastModified: now, changeFrequency: "yearly", priority: 0.2 },
  ];

  const [products, categories, collections] = await Promise.all([
    fetchSlugs("/api/products?limit=200&isActive=true&sort=-updatedAt"),
    fetchSlugs("/api/categories"),
    fetchSlugs("/api/collections"),
  ]);

  const toEntry = (prefix: string, priority: number, changeFrequency: "weekly" | "daily") => (item: Slugged): MetadataRoute.Sitemap[number] => ({
    url: `${SITE_URL}/${prefix}/${item.slug}`,
    lastModified: item.updatedAt ? new Date(item.updatedAt) : now,
    changeFrequency,
    priority,
  });

  return [
    ...staticPages,
    ...categories.map(toEntry("categorie", 0.9, "daily")),
    ...collections.map(toEntry("collections", 0.8, "weekly")),
    ...products.map(toEntry("produits", 0.8, "weekly")),
  ];
}
