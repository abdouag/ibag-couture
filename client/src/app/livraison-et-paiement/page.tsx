import type { Metadata } from "next";
import Link from "next/link";
import Footer from "@/components/Footer";
import { formatPrice, getPublicSettings, getShippingZones } from "@/lib/site";

export const metadata: Metadata = {
  title: "Livraison, paiement et retouches",
  description: "Zones et délais de livraison, modes de paiement acceptés (Wave, Orange Money, espèces), acompte et politique de retouches d’Ibag Couture.",
  alternates: { canonical: "/livraison-et-paiement" },
};

export default async function ShippingPage() {
  const [settings, zones] = await Promise.all([getPublicSettings(), getShippingZones()]);
  const methods = settings?.payments.methods ?? [];
  const deposit = settings?.payments.depositPercent ?? 50;

  return (
    <main className="min-h-screen bg-ivory">
      <section className="max-w-4xl mx-auto px-5 sm:px-8 pt-12 md:pt-20 pb-16 md:pb-24 space-y-14">
        <div>
          <p className="eyebrow mb-3">Informations</p>
          <h1 className="font-serif text-[40px] md:text-[56px] leading-[1.02] text-ink">Livraison & paiement</h1>
        </div>

        <section>
          <h2 className="font-serif text-2xl text-ink mb-4">Livraison</h2>
          {zones.length > 0 ? (
            <div className="bg-paper border border-sand divide-y divide-sand">
              {zones.map((z) => (
                <div key={z._id} className="flex items-center justify-between gap-4 px-5 py-4 text-sm">
                  <div><p className="text-ink">{z.name}</p><p className="text-xs text-clay">{[z.delayText, z.description].filter(Boolean).join(" · ")}{z.freeAbove != null ? ` · offerte dès ${formatPrice(z.freeAbove)} FCFA` : ""}</p></div>
                  <p className="text-ink tabular-nums whitespace-nowrap">{z.fee === 0 ? "Offerte" : `${formatPrice(z.fee)} FCFA`}</p>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-cocoa/80">Les tarifs de livraison vous sont communiqués à la commande.</p>
          )}
          <ul className="mt-5 space-y-2 text-sm text-cocoa/85">
            <li>Les délais s’entendent après confection : une pièce « disponible immédiatement » part sous 48h ouvrées, une pièce confectionnée à la commande suit le délai indiqué sur sa fiche.</li>
            {settings?.shipping.pickupEnabled && <li>{settings.shipping.pickupLabel} : sans frais, {settings.store.hours}.</li>}
            {settings?.shipping.note && <li>{settings.shipping.note}</li>}
          </ul>
        </section>

        <section>
          <h2 className="font-serif text-2xl text-ink mb-4">Paiement</h2>
          <p className="text-sm text-cocoa/85 mb-5">Un acompte de <strong>{deposit} %</strong> confirme votre commande et lance la confection. Le solde se règle à la livraison ou au retrait. Aucun paiement n’est débité sans votre action.</p>
          <div className="grid sm:grid-cols-2 gap-3">
            {methods.map((m) => (
              <div key={m.method} className="bg-paper border border-sand p-4"><p className="text-sm text-ink mb-1">{m.label}</p><p className="text-xs text-cocoa/80 leading-relaxed">{m.instructions || (m.online ? "Paiement sécurisé en ligne." : "")}</p></div>
            ))}
          </div>
        </section>

        <section>
          <h2 className="font-serif text-2xl text-ink mb-4">Retouches & échanges</h2>
          <ul className="space-y-2 text-sm text-cocoa/85">
            <li>Si l’ajustement d’une pièce confectionnée à vos mesures n’est pas parfait, les retouches sont incluses.</li>
            <li>Le prêt-à-porter non porté, avec ses étiquettes, peut être échangé sous 7 jours contre une autre taille ou un avoir.</li>
            <li>Les pièces sur mesure et personnalisées ne sont ni reprises ni remboursées, hors défaut de confection.</li>
          </ul>
          <p className="text-sm text-cocoa/85 mt-4">Détails dans nos <Link href="/cgv" className="underline underline-offset-4">conditions de vente</Link>.</p>
        </section>
      </section>
      <Footer variant="compact" />
    </main>
  );
}
