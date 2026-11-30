import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import Footer from "@/components/Footer";
import ProductGallery from "@/components/ProductGallery";
import PurchasePanel from "@/components/product/PurchasePanel";
import Accordion from "@/components/Accordion";
import ShareButtons from "@/components/ShareButtons";
import HowItWorks from "@/components/HowItWorks";
import ProductRail from "@/components/home/ProductRail";
import { Stars } from "@/components/home/ReviewsSection";
import { cloudinaryUrl } from "@/lib/cloudinary";
import {
  AVAILABILITY_LABELS,
  displayPrice,
  getProduct,
  getPublicSettings,
  getRelatedProducts,
  getReviews,
  isOutOfStock,
  SITE_URL,
  UNIVERSE_LABELS,
} from "@/lib/site";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const product = await getProduct(slug);
  if (!product?.name || product.isActive === false) return { title: "Produit — Ibag Couture" };

  const title = product.seoTitle || `${product.name} — ${product.productCategory?.name || "Création"} Ibag Couture`;
  const description =
    product.seoDescription ||
    product.shortDescription ||
    product.description?.slice(0, 160) ||
    `${product.name} par Ibag Couture. Confection à Dakar, prêt-à-porter ou sur mesure.`;
  const ogImage = cloudinaryUrl(product.mainImage || product.images?.[0], { w: 1200 }) || undefined;

  return {
    title,
    description,
    alternates: { canonical: `/produits/${slug}` },
    openGraph: { title, description, url: `/produits/${slug}`, type: "website", ...(ogImage && { images: [{ url: ogImage, alt: product.name }] }) },
    twitter: { card: "summary_large_image", title, description, ...(ogImage && { images: [ogImage] }) },
  };
}

export default async function ProductPage({ params }: Props) {
  const { slug } = await params;
  const product = await getProduct(slug);

  // Un produit desactive ne doit pas etre accessible par lien direct : il
  // s'agit soit d'un brouillon, soit d'un article retire de la vente.
  if (!product || product.isActive === false) notFound();

  const [settings, related, reviews] = await Promise.all([
    getPublicSettings(),
    getRelatedProducts(slug, 8),
    getReviews({ productId: product._id, limit: 6 }),
  ]);

  const price = displayPrice(product);
  const outOfStock = isOutOfStock(product);
  const categoryLabel = product.productCategory?.name || UNIVERSE_LABELS[product.category] || product.category;
  const categoryHref = product.productCategory ? `/categorie/${product.productCategory.slug}` : `/collections?univers=${product.category}`;
  const ogImage = cloudinaryUrl(product.mainImage || product.images?.[0], { w: 1200 }) || undefined;
  const availability = AVAILABILITY_LABELS[product.availability || "on_order"];
  const whatsapp = settings?.store.whatsapp;

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    description: product.shortDescription || product.description || `${product.name}, création Ibag Couture.`,
    ...(ogImage && { image: [ogImage, ...(product.images || []).slice(1, 4).map((i) => cloudinaryUrl(i, { w: 1200 }))] }),
    brand: { "@type": "Brand", name: "Ibag Couture" },
    sku: product._id,
    category: categoryLabel,
    ...(product.materials?.length ? { material: product.materials.join(", ") } : {}),
    ...(product.colors?.length ? { color: product.colors.map((c) => c.name).join(", ") } : {}),
    offers: {
      "@type": "Offer",
      url: `${SITE_URL}/produits/${product.slug}`,
      priceCurrency: "XOF",
      price,
      itemCondition: "https://schema.org/NewCondition",
      availability: outOfStock
        ? "https://schema.org/OutOfStock"
        : product.availability === "immediate"
          ? "https://schema.org/InStock"
          : "https://schema.org/PreOrder",
      seller: { "@type": "Organization", name: "Ibag Couture" },
    },
    ...(reviews.total > 0 && reviews.average
      ? { aggregateRating: { "@type": "AggregateRating", ratingValue: reviews.average, reviewCount: reviews.total } }
      : {}),
  };

  const accordionItems = [
    product.description && {
      id: "description",
      title: "Description",
      content: <div className="whitespace-pre-line">{product.description}</div>,
    },
    (product.materials?.length || product.careInstructions) && {
      id: "care",
      title: "Matières & entretien",
      content: (
        <div className="space-y-3">
          {product.materials?.length ? (
            <p>
              <span className="text-clay">Matières : </span>
              {product.materials.join(", ")}
            </p>
          ) : null}
          {product.careInstructions && <p className="whitespace-pre-line">{product.careInstructions}</p>}
        </div>
      ),
    },
    product.details?.length && {
      id: "details",
      title: "Détails",
      content: (
        <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 text-sm">
          {product.details.map((d) => (
            <div key={d.label} className="contents">
              <dt className="text-clay">{d.label}</dt>
              <dd className="text-ink">{d.value}</dd>
            </div>
          ))}
        </dl>
      ),
    },
    {
      id: "delivery",
      title: "Livraison & paiement",
      content: (
        <ul className="space-y-2 text-sm">
          <li>
            {availability?.label} — {availability?.detail}
            {product.availability !== "immediate" && product.productionTime ? ` (${product.productionTime} jours ouvrés)` : ""}.
          </li>
          <li>Livraison à Dakar sous 48h ouvrées après confection, expédition dans tout le Sénégal.</li>
          <li>Acompte de {settings?.payments.depositPercent ?? 50} % à la commande (Wave, Orange Money), solde à la livraison ou à l’atelier.</li>
          <li>Retouches incluses si l’ajustement n’est pas parfait.</li>
          <li>
            <Link href="/livraison-et-paiement" className="underline underline-offset-4 hover:text-ink">En savoir plus</Link>
          </li>
        </ul>
      ),
    },
  ].filter(Boolean) as { id: string; title: string; content: React.ReactNode }[];

  return (
    <main className="min-h-screen bg-ivory">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />

      <nav aria-label="Fil d'ariane" className="hidden lg:block max-w-7xl mx-auto px-8 pt-6 text-[11px] tracking-[0.15em] uppercase text-clay">
        <Link href="/" className="hover:text-ink">Accueil</Link>
        <span className="mx-3">/</span>
        <Link href={categoryHref} className="hover:text-ink">{categoryLabel}</Link>
        <span className="mx-3">/</span>
        <span className="text-ink">{product.name}</span>
      </nav>

      <section className="max-w-7xl mx-auto lg:px-8 lg:pt-6 lg:pb-20">
        <div className="lg:grid lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] lg:gap-16 xl:gap-24">
          <div className="lg:sticky lg:top-28 lg:self-start">
            <ProductGallery mainImage={product.mainImage || undefined} images={product.images} productName={product.name} />
          </div>

          <div className="px-5 pt-6 pb-10 sm:px-8 lg:px-0 lg:pt-2 space-y-9 lg:space-y-10">
            <header>
              <p className="eyebrow mb-3">
                <Link href={categoryHref} className="hover:text-ink">{categoryLabel}</Link>
                {product.collections?.[0] && (
                  <>
                    <span className="text-clay"> · </span>
                    <Link href={`/collections/${product.collections[0].slug}`} className="text-clay hover:text-ink">{product.collections[0].name}</Link>
                  </>
                )}
              </p>
              <h1 className="font-serif text-[32px] leading-[1.1] sm:text-4xl lg:text-[46px] text-ink">{product.name}</h1>
              {reviews.total > 0 && reviews.average && (
                <a href="#avis" className="inline-flex items-center gap-2 mt-3 text-xs text-cocoa hover:text-ink">
                  <Stars rating={reviews.average} /> {reviews.average.toFixed(1)} · {reviews.total} avis
                </a>
              )}
              {product.shortDescription && <p className="mt-4 text-[15px] text-cocoa/85 leading-relaxed">{product.shortDescription}</p>}
            </header>

            <PurchasePanel product={product} whatsapp={whatsapp} depositPercent={settings?.payments.depositPercent} />

            <Accordion items={accordionItems} defaultOpen="description" />

            <HowItWorks productionTime={product.productionTime} isCustomAvailable={product.isCustomAvailable} />

            <ShareButtons productName={product.name} slug={product.slug} />
          </div>
        </div>
      </section>

      {reviews.items.length > 0 && (
        <section id="avis" className="border-t border-sand py-14 md:py-20">
          <div className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-12">
            <p className="eyebrow mb-2">Avis vérifiés</p>
            <h2 className="font-serif text-3xl text-ink mb-8">Ce qu’en disent nos clients</h2>
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
              {reviews.items.map((review) => (
                <figure key={review._id} className="bg-paper border border-sand p-6">
                  <Stars rating={review.rating} />
                  {review.title && <p className="font-serif text-lg text-ink mt-3">{review.title}</p>}
                  <blockquote className="text-sm text-cocoa leading-relaxed mt-2">« {review.content} »</blockquote>
                  <figcaption className="mt-4 text-xs text-clay">{review.authorName}{review.authorCity ? ` · ${review.authorCity}` : ""}</figcaption>
                </figure>
              ))}
            </div>
          </div>
        </section>
      )}

      <div className="border-t border-sand">
        <ProductRail eyebrow="Pour compléter" title="Vous aimerez aussi" products={related} href={categoryHref} linkLabel={`Tout ${categoryLabel}`} />
      </div>

      <Footer />
      <div className="h-20 lg:hidden" aria-hidden="true" />
    </main>
  );
}
