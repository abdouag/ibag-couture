import type { Metadata } from "next";
import Footer from "@/components/Footer";
import { getPublicSettings } from "@/lib/site";

export const metadata: Metadata = { title: "Conditions générales de vente", alternates: { canonical: "/cgv" } };

export default async function TermsPage() {
  const settings = await getPublicSettings();
  const deposit = settings?.payments.depositPercent ?? 50;
  const sections = [
    { title: "1. Objet", text: "Les présentes conditions régissent les ventes de vêtements, chaussures et accessoires, en prêt-à-porter ou sur mesure, réalisées par Ibag Couture via le site www.ibagcouture.com, WhatsApp ou à l’atelier." },
    { title: "2. Commande", text: "La commande est enregistrée lorsque le client valide son panier et ses coordonnées. Un numéro de commande et un lien de suivi lui sont communiqués par email. Ibag Couture se réserve le droit de refuser une commande en cas de rupture ou d’impossibilité technique ; le client en est informé et tout acompte versé est remboursé." },
    { title: "3. Prix", text: "Les prix sont exprimés en francs CFA (XOF), toutes taxes comprises, hors frais de livraison indiqués avant validation. Les suppléments (options, sur mesure) sont affichés sur la fiche produit et récapitulés au paiement." },
    { title: "4. Acompte et paiement", text: `Un acompte de ${deposit} % du montant total confirme la commande et déclenche la confection. Le solde est réglé à la livraison, au retrait ou avant expédition hors Dakar. Modes acceptés : Wave, Orange Money, espèces, et carte bancaire lorsque ce mode est proposé. Aucun paiement n’est prélevé automatiquement.` },
    { title: "5. Délais", text: "Les délais de confection sont indiqués sur chaque fiche produit en jours ouvrés à compter de la réception de l’acompte et, pour le sur mesure, des mesures complètes. Les délais de livraison s’y ajoutent. Un retard n’ouvre pas droit à annulation si la pièce est en cours de confection, sauf dépassement supérieur à 15 jours ouvrés." },
    { title: "6. Sur mesure", text: "Les mesures communiquées par le client relèvent de sa responsabilité ; Ibag Couture peut les vérifier à l’atelier ou à distance. Les retouches d’ajustement sont incluses dans les 15 jours suivant la livraison. Une pièce sur mesure ou personnalisée n’est ni reprise ni remboursée, hors défaut de confection." },
    { title: "7. Échanges du prêt-à-porter", text: "Un article de prêt-à-porter non porté, non lavé, avec ses étiquettes, peut être échangé sous 7 jours contre une autre taille ou un avoir. Les frais de retour sont à la charge du client sauf erreur d’Ibag Couture." },
    { title: "8. Annulation", text: "Une commande peut être annulée sans frais tant que la confection n’a pas commencé. Au-delà, l’acompte reste acquis à hauteur des tissus achetés et du travail engagé." },
    { title: "9. Litiges", text: "Les présentes conditions sont soumises au droit sénégalais. En cas de litige, une solution amiable sera recherchée avant toute action devant les tribunaux compétents de Dakar." },
  ];
  return (
    <main className="min-h-screen bg-ivory">
      <section className="max-w-3xl mx-auto px-5 sm:px-8 pt-12 md:pt-20 pb-16 md:pb-24">
        <p className="eyebrow mb-3">Légal</p>
        <h1 className="font-serif text-[40px] md:text-[52px] leading-[1.02] text-ink mb-3">Conditions générales de vente</h1>
        <p className="text-sm text-clay mb-10">Version du 30 novembre 2026 — à valider par Ibag Couture avant mise en ligne.</p>
        <div className="space-y-8 text-[15px] text-cocoa leading-relaxed">
          {sections.map((s) => (
            <section key={s.title}><h2 className="font-serif text-2xl text-ink mb-2">{s.title}</h2><p>{s.text}</p></section>
          ))}
        </div>
      </section>
      <Footer variant="compact" />
    </main>
  );
}
