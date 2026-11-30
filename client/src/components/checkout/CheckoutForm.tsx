"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useCart, unitPrice } from "@/contexts/CartContext";
import { cloudinaryUrl } from "@/lib/cloudinary";
import { track } from "@/lib/analytics";
import { API_URL, formatPrice, whatsappLink, type PaymentOption, type PublicSettings, type ShippingZone } from "@/lib/site";
import { IconCheck, IconWhatsApp } from "@/components/Icons";

type Props = {
  zones: ShippingZone[];
  paymentMethods: PaymentOption[];
  depositPercent: number;
  shipping: PublicSettings["shipping"];
  store: PublicSettings["store"] | null;
  abandonedCartEnabled: boolean;
};

type Promo = { code: string; discount: number; description?: string | null };

const PAYMENT_HINTS: Record<string, string> = {
  wave: "Vous recevrez le numéro Wave et la référence à indiquer juste après validation.",
  orange_money: "Vous recevrez le numéro Orange Money et la référence à indiquer juste après validation.",
  carte: "Paiement sécurisé par carte.",
  especes: "Vous réglez la totalité à la réception de votre commande.",
  atelier: "Vous réglez lors de votre passage à l’atelier.",
};

export default function CheckoutForm({ zones, paymentMethods, depositPercent, shipping, store, abandonedCartEnabled }: Props) {
  const router = useRouter();
  const { items, totalPrice, clearCart, isHydrated } = useCart();

  const [customer, setCustomer] = useState({ fullName: "", phone: "", email: "" });
  const [deliveryMethod, setDeliveryMethod] = useState<"livraison" | "retrait">(shipping.enabled ? "livraison" : "retrait");
  const [zoneId, setZoneId] = useState(zones[0]?._id || "");
  const [address, setAddress] = useState({ line1: "", city: "Dakar", notes: "" });
  const [promoInput, setPromoInput] = useState("");
  const [promo, setPromo] = useState<Promo | null>(null);
  const [promoError, setPromoError] = useState<string | null>(null);
  const [paymentMethod, setPaymentMethod] = useState(paymentMethods[0]?.method || "");
  const [notes, setNotes] = useState("");
  const [consent, setConsent] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const beganCheckout = useRef(false);
  const savedCart = useRef<string>("");

  // Pre-remplir depuis un compte connecte
  useEffect(() => {
    try {
      const stored = localStorage.getItem("user");
      if (stored) {
        const user = JSON.parse(stored);
        // eslint-disable-next-line react-hooks/set-state-in-effect -- hydratation depuis le navigateur / synchronisation URL : setState volontaire dans l'effet
        setCustomer((c) => ({ ...c, fullName: user.fullName || c.fullName, email: user.email || c.email, phone: user.phone || c.phone }));
      }
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    if (isHydrated && items.length > 0 && !beganCheckout.current) {
      beganCheckout.current = true;
      track.beginCheckout(items.map((i) => ({ id: i.productId, name: i.name, price: unitPrice(i), quantity: i.quantity })), totalPrice);
    }
  }, [isHydrated, items, totalPrice]);

  const zone = zones.find((z) => z._id === zoneId) || null;
  const discount = promo?.discount || 0;
  const afterDiscount = Math.max(0, totalPrice - discount);
  const shippingFee =
    deliveryMethod === "livraison" && zone ? (zone.freeAbove != null && afterDiscount >= zone.freeAbove ? 0 : zone.fee) : 0;
  const total = afterDiscount + shippingFee;
  const selectedPayment = paymentMethods.find((m) => m.method === paymentMethod);
  const deposit = selectedPayment?.deferred ? 0 : Math.round((total * depositPercent) / 100);

  const emailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customer.email);

  /** Panier enregistre pour relance, uniquement avec consentement explicite. */
  const saveAbandonedCart = async () => {
    if (!abandonedCartEnabled || !consent || !emailValid || items.length === 0) return;
    const signature = `${customer.email}|${items.map((i) => i.key + i.quantity).join(",")}`;
    if (savedCart.current === signature) return;
    savedCart.current = signature;
    try {
      await fetch(`${API_URL}/api/carts/abandoned`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: customer.email,
          phone: customer.phone || undefined,
          consent: true,
          total: totalPrice,
          items: items.map((i) => ({ productId: i.productId, name: i.name, slug: i.slug, size: i.size, color: i.color, quantity: i.quantity, unitPrice: unitPrice(i) })),
        }),
      });
    } catch {
      // silencieux : ce n'est qu'une relance
    }
  };

  const applyPromo = async () => {
    setPromoError(null);
    if (!promoInput.trim()) return;
    try {
      const res = await fetch(`${API_URL}/api/promos/validate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: promoInput.trim(), subtotal: totalPrice }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        setPromo(null);
        setPromoError(json.message || "Code invalide");
        return;
      }
      setPromo(json.data);
    } catch {
      setPromoError("Impossible de vérifier le code pour le moment");
    }
  };

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);
    if (!customer.fullName.trim() || !customer.phone.trim() || !emailValid) {
      setError("Renseignez votre nom, votre téléphone et un email valide.");
      return;
    }
    if (deliveryMethod === "livraison" && (!zoneId || !address.line1.trim() || !address.city.trim())) {
      setError("Indiquez la zone et l’adresse de livraison.");
      return;
    }
    if (!paymentMethod) {
      setError("Choisissez un mode de paiement.");
      return;
    }
    setSubmitting(true);
    try {
      const token = localStorage.getItem("token");
      const res = await fetch(`${API_URL}/api/orders/checkout`, {
        method: "POST",
        headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
        body: JSON.stringify({
          items: items.map((i) => ({
            productId: i.productId,
            quantity: i.quantity,
            size: i.size || undefined,
            color: i.color || undefined,
            selectedOptions: (i.selectedOptions || []).map((o) => ({ name: o.name })),
            measurements: i.measurements || undefined,
          })),
          customer,
          deliveryMethod,
          shippingZoneId: deliveryMethod === "livraison" ? zoneId : undefined,
          shippingAddress: deliveryMethod === "livraison" ? { line1: address.line1, city: address.city, notes: address.notes || undefined, country: "Sénégal" } : undefined,
          promoCode: promo?.code,
          paymentMethod,
          notes: notes || undefined,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        setError(json.message || "La commande n’a pas pu être enregistrée.");
        setSubmitting(false);
        return;
      }
      const order = json.data.order;
      track.purchase(
        order.orderNumber,
        items.map((i) => ({ id: i.productId, name: i.name, price: unitPrice(i), quantity: i.quantity })),
        order.totalPrice,
        order.shippingFee
      );
      clearCart();
      router.push(`/commande/${order.trackingToken}?nouvelle=1`);
    } catch {
      setError("Connexion impossible. Vérifiez votre réseau et réessayez.");
      setSubmitting(false);
    }
  };

  const steps = useMemo(() => ["Coordonnées", "Livraison", "Paiement"], []);

  if (!isHydrated) return <div className="min-h-[60vh]" />;

  if (items.length === 0) {
    return (
      <section className="max-w-xl mx-auto px-5 py-24 text-center">
        <h1 className="font-serif text-3xl text-ink mb-3">Votre panier est vide</h1>
        <p className="text-cocoa/80 mb-8">Ajoutez une création pour passer commande.</p>
        <Link href="/collections" className="btn-primary">Voir les créations</Link>
      </section>
    );
  }

  return (
    <form onSubmit={submit} className="max-w-6xl mx-auto px-5 sm:px-8 lg:px-12 pt-8 md:pt-14 pb-24">
      <div className="mb-8 md:mb-12">
        <p className="eyebrow mb-3">Commande</p>
        <h1 className="font-serif text-[36px] md:text-[52px] leading-[1.02] text-ink">Finaliser ma commande</h1>
        <ol className="flex items-center gap-3 mt-5 text-[11px] uppercase tracking-[0.18em] text-clay">
          {steps.map((step, i) => (
            <li key={step} className="flex items-center gap-3">
              <span className="w-6 h-6 rounded-full border border-sand flex items-center justify-center text-[10px] text-ink">{i + 1}</span>
              <span className="hidden sm:inline">{step}</span>
              {i < steps.length - 1 && <span className="w-6 h-px bg-sand" />}
            </li>
          ))}
        </ol>
      </div>

      <div className="lg:grid lg:grid-cols-[1fr_400px] lg:gap-14 items-start">
        <div className="space-y-12">
          {/* 1. Coordonnees */}
          <section>
            <h2 className="font-serif text-2xl text-ink mb-5">1. Vos coordonnées</h2>
            <div className="grid sm:grid-cols-2 gap-4">
              <label className="block sm:col-span-2">
                <span className="block text-xs text-cocoa mb-1.5">Nom complet *</span>
                <input required value={customer.fullName} onChange={(e) => setCustomer({ ...customer, fullName: e.target.value })} className="input" autoComplete="name" />
              </label>
              <label className="block">
                <span className="block text-xs text-cocoa mb-1.5">Téléphone (WhatsApp) *</span>
                <input required type="tel" inputMode="tel" value={customer.phone} onChange={(e) => setCustomer({ ...customer, phone: e.target.value })} placeholder="+221 77 000 00 00" className="input" autoComplete="tel" />
              </label>
              <label className="block">
                <span className="block text-xs text-cocoa mb-1.5">Email *</span>
                <input required type="email" value={customer.email} onChange={(e) => setCustomer({ ...customer, email: e.target.value })} onBlur={saveAbandonedCart} className="input" autoComplete="email" />
              </label>
            </div>
            {abandonedCartEnabled && (
              <label className="flex items-start gap-3 mt-4 text-xs text-cocoa/80 cursor-pointer">
                <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} className="accent-ink mt-0.5" />
                <span>J’accepte qu’Ibag Couture me rappelle mon panier par email ou WhatsApp si je ne termine pas ma commande. (facultatif)</span>
              </label>
            )}
          </section>

          {/* 2. Livraison */}
          <section>
            <h2 className="font-serif text-2xl text-ink mb-5">2. Livraison</h2>
            <div className="grid sm:grid-cols-2 gap-3">
              {shipping.enabled && (
                <OptionCard active={deliveryMethod === "livraison"} onClick={() => setDeliveryMethod("livraison")} title="Livraison à domicile" text={zones.length ? `À partir de ${formatPrice(Math.min(...zones.map((z) => z.fee)))} FCFA` : "Tarif selon la zone"} />
              )}
              {shipping.pickupEnabled && (
                <OptionCard active={deliveryMethod === "retrait"} onClick={() => setDeliveryMethod("retrait")} title={shipping.pickupLabel || "Retrait à l’atelier"} text={store?.address || "Gratuit"} />
              )}
            </div>

            {deliveryMethod === "livraison" && (
              <div className="mt-5 space-y-4 animate-fadeIn">
                {zones.length === 0 ? (
                  <p className="text-sm text-promo">Aucune zone de livraison n’est configurée. Choisissez le retrait ou contactez-nous.</p>
                ) : (
                  <fieldset>
                    <legend className="text-xs text-cocoa mb-2">Zone de livraison *</legend>
                    <div className="grid sm:grid-cols-2 gap-2">
                      {zones.map((z) => (
                        <label key={z._id} className={`flex items-start justify-between gap-3 p-3.5 border cursor-pointer ${zoneId === z._id ? "border-ink bg-paper" : "border-sand hover:border-clay"}`}>
                          <span className="flex items-start gap-3">
                            <input type="radio" name="zone" checked={zoneId === z._id} onChange={() => setZoneId(z._id)} className="accent-ink mt-1" />
                            <span>
                              <span className="block text-sm text-ink">{z.name}</span>
                              {(z.delayText || z.description) && <span className="block text-xs text-clay">{[z.delayText, z.description].filter(Boolean).join(" · ")}</span>}
                              {z.freeAbove != null && <span className="block text-xs text-gold-deep">Offerte dès {formatPrice(z.freeAbove)} FCFA</span>}
                            </span>
                          </span>
                          <span className="text-sm text-ink tabular-nums whitespace-nowrap">{z.fee === 0 ? "Offerte" : `${formatPrice(z.fee)} F`}</span>
                        </label>
                      ))}
                    </div>
                  </fieldset>
                )}
                <div className="grid sm:grid-cols-2 gap-4">
                  <label className="block sm:col-span-2">
                    <span className="block text-xs text-cocoa mb-1.5">Adresse (quartier, rue, repère) *</span>
                    <input value={address.line1} onChange={(e) => setAddress({ ...address, line1: e.target.value })} className="input" autoComplete="street-address" />
                  </label>
                  <label className="block">
                    <span className="block text-xs text-cocoa mb-1.5">Ville *</span>
                    <input value={address.city} onChange={(e) => setAddress({ ...address, city: e.target.value })} className="input" autoComplete="address-level2" />
                  </label>
                  <label className="block">
                    <span className="block text-xs text-cocoa mb-1.5">Indications pour le livreur</span>
                    <input value={address.notes} onChange={(e) => setAddress({ ...address, notes: e.target.value })} className="input" placeholder="Étage, horaires, personne à appeler…" />
                  </label>
                </div>
                {shipping.note && <p className="text-xs text-clay">{shipping.note}</p>}
              </div>
            )}
          </section>

          {/* 3. Paiement */}
          <section>
            <h2 className="font-serif text-2xl text-ink mb-2">3. Paiement</h2>
            <p className="text-sm text-cocoa/80 mb-5">
              Acompte de {depositPercent} % à la commande pour lancer la confection, solde à la livraison. Le paiement en ligne n’est jamais débité sans votre action.
            </p>
            {paymentMethods.length === 0 ? (
              <p className="text-sm text-promo">Aucun mode de paiement n’est disponible. Contactez-nous sur WhatsApp.</p>
            ) : (
              <div className="grid sm:grid-cols-2 gap-3">
                {paymentMethods.map((m) => (
                  <OptionCard
                    key={m.method}
                    active={paymentMethod === m.method}
                    onClick={() => setPaymentMethod(m.method)}
                    title={m.label}
                    text={m.online ? "Paiement en ligne sécurisé" : PAYMENT_HINTS[m.method] || m.instructions}
                  />
                ))}
              </div>
            )}
            <label className="block mt-6">
              <span className="block text-xs text-cocoa mb-1.5">Un mot pour l’atelier (facultatif)</span>
              <textarea rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} className="input" placeholder="Date de l’événement, préférences, précisions…" />
            </label>
          </section>
        </div>

        {/* Recapitulatif */}
        <aside className="mt-12 lg:mt-0 bg-paper border border-sand p-6 lg:sticky lg:top-28">
          <h2 className="font-serif text-2xl text-ink mb-5">Votre commande</h2>
          <ul className="divide-y divide-sand/70 max-h-[320px] overflow-y-auto -mx-1 px-1">
            {items.map((item) => (
              <li key={item.key} className="flex gap-3 py-3">
                <div className="w-14 h-[72px] bg-sand-light overflow-hidden flex-shrink-0">
                  {item.mainImage && <img src={cloudinaryUrl(item.mainImage, { w: 160 })} alt="" className="w-full h-full object-cover object-[center_12%]" />}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm text-ink leading-snug line-clamp-2">{item.name}</p>
                  <p className="text-xs text-clay">{[item.color, item.size === "sur-mesure" ? "Sur mesure" : item.size, `× ${item.quantity}`].filter(Boolean).join(" · ")}</p>
                </div>
                <p className="text-sm text-ink tabular-nums">{formatPrice(unitPrice(item) * item.quantity)}</p>
              </li>
            ))}
          </ul>

          <div className="mt-4 flex gap-2">
            <input value={promoInput} onChange={(e) => setPromoInput(e.target.value.toUpperCase())} placeholder="Code promo" className="input !py-2.5 text-sm uppercase" aria-label="Code promo" />
            <button type="button" onClick={applyPromo} className="px-4 text-[11px] uppercase tracking-[0.12em] border border-ink text-ink hover:bg-ink hover:text-ivory">OK</button>
          </div>
          {promoError && <p className="text-xs text-promo mt-1.5">{promoError}</p>}
          {promo && (
            <p className="text-xs text-gold-deep mt-1.5 flex items-center gap-1.5">
              <IconCheck className="w-3.5 h-3.5" /> Code {promo.code} appliqué{promo.description ? ` — ${promo.description}` : ""}
              <button type="button" onClick={() => { setPromo(null); setPromoInput(""); }} className="ml-auto text-clay underline">retirer</button>
            </p>
          )}

          <dl className="mt-5 space-y-2 text-sm">
            <div className="flex justify-between"><dt className="text-cocoa">Sous-total</dt><dd className="text-ink tabular-nums">{formatPrice(totalPrice)} FCFA</dd></div>
            {discount > 0 && <div className="flex justify-between"><dt className="text-cocoa">Remise</dt><dd className="text-gold-deep tabular-nums">− {formatPrice(discount)} FCFA</dd></div>}
            <div className="flex justify-between"><dt className="text-cocoa">Livraison</dt><dd className="text-ink tabular-nums">{deliveryMethod === "retrait" ? "Retrait" : shippingFee === 0 ? "Offerte" : `${formatPrice(shippingFee)} FCFA`}</dd></div>
          </dl>
          <div className="border-t border-sand mt-4 pt-4 space-y-1">
            <div className="flex justify-between items-baseline">
              <span className="text-ink">Total</span>
              <span className="text-xl text-ink tabular-nums">{formatPrice(total)} <span className="text-xs text-clay">FCFA</span></span>
            </div>
            {deposit > 0 ? (
              <>
                <div className="flex justify-between text-sm"><span className="text-cocoa">Acompte à régler ({depositPercent} %)</span><span className="text-ink tabular-nums">{formatPrice(deposit)} FCFA</span></div>
                <div className="flex justify-between text-xs"><span className="text-clay">Solde à la livraison</span><span className="text-clay tabular-nums">{formatPrice(total - deposit)} FCFA</span></div>
              </>
            ) : (
              <p className="text-xs text-clay">Rien à régler maintenant.</p>
            )}
          </div>

          {error && <p role="alert" className="mt-4 text-sm text-promo bg-promo/5 border border-promo/20 p-3">{error}</p>}

          <button type="submit" disabled={submitting} className="btn-primary w-full !py-4 mt-6 disabled:opacity-60">
            {submitting ? "Enregistrement…" : "Confirmer ma commande"}
          </button>
          <p className="text-[11px] text-clay text-center mt-3 leading-relaxed">
            En confirmant, vous acceptez nos <Link href="/cgv" className="underline">conditions de vente</Link>. Aucun montant n’est débité automatiquement.
          </p>
          <a href={whatsappLink(store?.whatsapp, "Bonjour Ibag Couture, j'ai une question avant de commander.")} target="_blank" rel="noopener noreferrer" className="flex items-center justify-center gap-2 mt-4 text-xs text-whatsapp-deep">
            <IconWhatsApp className="w-4 h-4" /> Une question ? Écrivez-nous
          </a>
        </aside>
      </div>
    </form>
  );
}

function OptionCard({ active, onClick, title, text }: { active: boolean; onClick: () => void; title: string; text?: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`text-left p-4 border transition-colors ${active ? "border-ink bg-paper" : "border-sand hover:border-clay"}`}
    >
      <span className="flex items-center gap-3">
        <span className={`w-4 h-4 rounded-full border flex items-center justify-center ${active ? "border-ink" : "border-sand"}`}>
          {active && <span className="w-2 h-2 rounded-full bg-ink" />}
        </span>
        <span className="text-sm text-ink">{title}</span>
      </span>
      {text && <span className="block text-xs text-clay mt-1.5 pl-7">{text}</span>}
    </button>
  );
}
