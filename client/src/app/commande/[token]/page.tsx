import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import Footer from "@/components/Footer";
import { cloudinaryUrl } from "@/lib/cloudinary";
import { fetchJson, formatPrice, getPublicSettings, whatsappLink } from "@/lib/site";
import { IconCheck, IconWhatsApp } from "@/components/Icons";

export const metadata: Metadata = { title: "Suivi de commande", robots: { index: false, follow: false } };

type OrderItem = { _id: string; name: string; size?: string | null; color?: string | null; quantity: number; lineTotal: number; productSnapshot?: { mainImage?: string | null; slug?: string } };
type TrackedOrder = {
  orderNumber: string;
  status: string;
  paymentStatus: string;
  paymentMethod?: string | null;
  deliveryMethod: string;
  shippingAddress?: { line1?: string; city?: string; notes?: string } | null;
  customer: { fullName: string; phone: string; email: string };
  subtotal: number;
  shippingFee: number;
  discountAmount: number;
  discountCode?: string | null;
  totalPrice: number;
  depositAmount: number;
  amountPaid: number;
  expectedDeliveryDate?: string | null;
  createdAt: string;
  items: OrderItem[];
  shippingZone?: { name: string; delayText?: string | null } | null;
  product?: { name: string; mainImage?: string | null } | null;
  productSnapshot?: { name?: string; mainImage?: string | null } | null;
  size?: string | null;
};

const STEPS = [
  { key: "pending", label: "Reçue" },
  { key: "confirmed", label: "Confirmée" },
  { key: "in_production", label: "En confection" },
  { key: "ready", label: "Prête" },
  { key: "shipped", label: "En livraison" },
  { key: "delivered", label: "Livrée" },
];

const PAYMENT_LABELS: Record<string, string> = { wave: "Wave", orange_money: "Orange Money", carte: "Carte bancaire", especes: "À la livraison", atelier: "À l’atelier", autre: "Autre" };

type Props = { params: Promise<{ token: string }>; searchParams: Promise<{ nouvelle?: string }> };

export default async function OrderTrackingPage({ params, searchParams }: Props) {
  const [{ token }, query, settings] = await Promise.all([params, searchParams, getPublicSettings()]);
  const res = await fetchJson<{ data: TrackedOrder }>(`/api/orders/track/${encodeURIComponent(token)}`);
  const order = res?.data;
  if (!order) notFound();

  const isNew = query.nouvelle === "1";
  const cancelled = order.status === "cancelled";
  const stepIndex = Math.max(0, STEPS.findIndex((s) => s.key === order.status));
  const remainingDeposit = Math.max(0, order.depositAmount - order.amountPaid);
  const method = order.paymentMethod || "";
  const methodSetting = settings?.payments.methods.find((m) => m.method === method);
  const needsOnlineDeposit = remainingDeposit > 0 && ["wave", "orange_money", "carte"].includes(method);
  const merchant = settings?.store.whatsapp || settings?.store.phone || "";
  const items: OrderItem[] =
    order.items.length > 0
      ? order.items
      : [{ _id: "legacy", name: order.product?.name || order.productSnapshot?.name || "Article", size: order.size, quantity: 1, lineTotal: order.totalPrice, productSnapshot: { mainImage: order.product?.mainImage || order.productSnapshot?.mainImage } }];

  const whatsappConfirm = whatsappLink(
    settings?.store.whatsapp,
    `Bonjour Ibag Couture, je viens de régler l’acompte de ${formatPrice(remainingDeposit)} FCFA pour la commande ${order.orderNumber} par ${PAYMENT_LABELS[method] || method}.`
  );

  return (
    <main className="min-h-screen bg-ivory">
      <section className="max-w-4xl mx-auto px-5 sm:px-8 pt-10 md:pt-16 pb-16 md:pb-24">
        {isNew && !cancelled && (
          <div className="flex items-start gap-4 bg-paper border border-gold/50 p-5 mb-8 animate-fadeInUp">
            <span className="w-9 h-9 rounded-full bg-gold/15 text-gold-deep flex items-center justify-center flex-shrink-0"><IconCheck className="w-5 h-5" /></span>
            <div>
              <p className="font-serif text-2xl text-ink">Merci, {order.customer.fullName.split(" ")[0]} !</p>
              <p className="text-sm text-cocoa/85 mt-1">Votre commande <strong>{order.orderNumber}</strong> est enregistrée. Un récapitulatif a été envoyé à {order.customer.email}. Gardez cette page : elle vous permet de suivre votre commande.</p>
            </div>
          </div>
        )}

        <p className="eyebrow mb-3">Commande {order.orderNumber}</p>
        <h1 className="font-serif text-[36px] md:text-[52px] leading-[1.02] text-ink mb-2">
          {cancelled ? "Commande annulée" : STEPS[stepIndex]?.label === "Livrée" ? "Commande livrée" : "Suivi de votre commande"}
        </h1>
        <p className="text-sm text-clay mb-10">Passée le {new Date(order.createdAt).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" })}</p>

        {/* Etapes */}
        {!cancelled && (
          <ol className="grid grid-cols-3 sm:grid-cols-6 gap-y-6 mb-12">
            {STEPS.map((step, i) => {
              const done = i <= stepIndex;
              return (
                <li key={step.key} className="relative flex flex-col items-center text-center">
                  {i > 0 && <span className={`absolute top-3 right-1/2 w-full h-px ${i <= stepIndex ? "bg-gold" : "bg-sand"}`} aria-hidden="true" />}
                  <span className={`relative z-10 w-6 h-6 rounded-full border flex items-center justify-center ${done ? "bg-gold border-gold text-ink" : "bg-ivory border-sand"}`}>
                    {done && <IconCheck className="w-3 h-3" strokeWidth={2.5} />}
                  </span>
                  <span className={`mt-2 text-[10px] uppercase tracking-[0.12em] ${done ? "text-ink" : "text-clay"}`}>{step.label}</span>
                </li>
              );
            })}
          </ol>
        )}

        {/* Paiement de l'acompte */}
        {!cancelled && remainingDeposit > 0 && (
          <section className="bg-ink text-ivory p-6 md:p-8 mb-10 pattern-adinkra">
            <p className="eyebrow mb-2">Acompte à régler</p>
            <p className="font-serif text-3xl mb-3">{formatPrice(remainingDeposit)} FCFA</p>
            {needsOnlineDeposit ? (
              <>
                <p className="text-ivory/80 text-sm leading-relaxed">
                  {methodSetting?.instructions || `Réglez l’acompte par ${PAYMENT_LABELS[method]}`}
                  {merchant ? <> au <strong className="text-ivory">{merchant}</strong></> : null}, en indiquant la référence <strong className="text-ivory">{order.orderNumber}</strong>. Nous confirmons la réception et lançons la confection.
                </p>
                <a href={whatsappConfirm} target="_blank" rel="noopener noreferrer" className="btn-gold mt-5">
                  <IconWhatsApp className="w-4 h-4" /> J’ai payé, prévenir l’atelier
                </a>
              </>
            ) : (
              <p className="text-ivory/80 text-sm">{methodSetting?.instructions || "Nous vous contactons pour le règlement."}</p>
            )}
          </section>
        )}
        {!cancelled && order.depositAmount > 0 && remainingDeposit === 0 && (
          <p className="flex items-center gap-2 text-sm text-gold-deep mb-10"><IconCheck className="w-4 h-4" /> Acompte reçu. Solde à la livraison : {formatPrice(order.totalPrice - order.amountPaid)} FCFA.</p>
        )}

        <div className="md:grid md:grid-cols-[1fr_300px] md:gap-10">
          <section>
            <h2 className="font-serif text-2xl text-ink mb-4">Articles</h2>
            <ul className="divide-y divide-sand border-y border-sand">
              {items.map((item) => (
                <li key={item._id} className="flex gap-4 py-4">
                  <div className="w-16 h-20 bg-sand-light overflow-hidden flex-shrink-0">
                    {item.productSnapshot?.mainImage && <img src={cloudinaryUrl(item.productSnapshot.mainImage, { w: 200 })} alt="" className="w-full h-full object-cover object-[center_12%]" />}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-serif text-lg text-ink leading-tight">{item.name}</p>
                    <p className="text-xs text-clay mt-0.5">{[item.color, item.size === "sur-mesure" ? "Sur mesure" : item.size, `× ${item.quantity}`].filter(Boolean).join(" · ")}</p>
                  </div>
                  <p className="text-sm text-ink tabular-nums">{formatPrice(item.lineTotal)} F</p>
                </li>
              ))}
            </ul>
            <dl className="mt-4 space-y-1.5 text-sm">
              <div className="flex justify-between"><dt className="text-cocoa">Sous-total</dt><dd className="tabular-nums">{formatPrice(order.subtotal || order.totalPrice)} FCFA</dd></div>
              {order.discountAmount > 0 && <div className="flex justify-between"><dt className="text-cocoa">Remise {order.discountCode}</dt><dd className="tabular-nums text-gold-deep">− {formatPrice(order.discountAmount)} FCFA</dd></div>}
              <div className="flex justify-between"><dt className="text-cocoa">Livraison</dt><dd className="tabular-nums">{order.deliveryMethod === "retrait" ? "Retrait" : order.shippingFee ? `${formatPrice(order.shippingFee)} FCFA` : "Offerte"}</dd></div>
              <div className="flex justify-between border-t border-sand pt-2 mt-2 text-base"><dt className="text-ink">Total</dt><dd className="tabular-nums text-ink">{formatPrice(order.totalPrice)} FCFA</dd></div>
              {order.amountPaid > 0 && <div className="flex justify-between"><dt className="text-cocoa">Déjà réglé</dt><dd className="tabular-nums">{formatPrice(order.amountPaid)} FCFA</dd></div>}
            </dl>
          </section>

          <aside className="mt-10 md:mt-0 space-y-6 text-sm">
            <div>
              <h3 className="text-[11px] uppercase tracking-[0.22em] text-clay mb-2">Livraison</h3>
              {order.deliveryMethod === "retrait" ? (
                <p className="text-cocoa">Retrait à l’atelier<br />{settings?.store.address}</p>
              ) : (
                <p className="text-cocoa">
                  {order.shippingAddress?.line1}<br />{order.shippingAddress?.city}
                  {order.shippingZone && <><br /><span className="text-clay">{order.shippingZone.name}{order.shippingZone.delayText ? ` · ${order.shippingZone.delayText}` : ""}</span></>}
                </p>
              )}
              {order.expectedDeliveryDate && <p className="text-clay mt-1">Prévue le {new Date(order.expectedDeliveryDate).toLocaleDateString("fr-FR")}</p>}
            </div>
            <div>
              <h3 className="text-[11px] uppercase tracking-[0.22em] text-clay mb-2">Paiement</h3>
              <p className="text-cocoa">{PAYMENT_LABELS[method] || "—"} · {order.paymentStatus === "paye" ? "Réglé" : order.paymentStatus === "acompte" ? "Acompte reçu" : "En attente"}</p>
            </div>
            <div>
              <h3 className="text-[11px] uppercase tracking-[0.22em] text-clay mb-2">Contact</h3>
              <p className="text-cocoa">{order.customer.fullName}<br />{order.customer.phone}</p>
            </div>
            <a href={whatsappLink(settings?.store.whatsapp, `Bonjour Ibag Couture, j’ai une question sur ma commande ${order.orderNumber}.`)} target="_blank" rel="noopener noreferrer" className="btn-whatsapp w-full">
              <IconWhatsApp className="w-4 h-4" /> Une question ?
            </a>
            <Link href="/collections" className="block text-center text-[11px] uppercase tracking-[0.18em] text-cocoa hover:text-ink">Continuer mes achats</Link>
          </aside>
        </div>
      </section>
      <Footer variant="compact" />
    </main>
  );
}
