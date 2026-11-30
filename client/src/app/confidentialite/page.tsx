import type { Metadata } from "next";
import Footer from "@/components/Footer";
import { getPublicSettings } from "@/lib/site";

export const metadata: Metadata = { title: "Politique de confidentialité", alternates: { canonical: "/confidentialite" } };

export default async function PrivacyPage() {
  const settings = await getPublicSettings();
  const sections = [
    { title: "Données collectées", text: "Lors d’une commande : nom, téléphone, email, adresse de livraison, mesures si vous commandez sur mesure, et le contenu de votre commande. Lors d’une demande sur mesure ou d’un avis : les informations que vous saisissez. Les favoris et le panier sont conservés uniquement dans votre navigateur." },
    { title: "Finalités", text: "Traiter et livrer vos commandes, vous informer de leur avancement (email, WhatsApp), répondre à vos demandes, et, si vous l’avez accepté, vous rappeler un panier non finalisé. Nous n’envoyons pas de newsletter sans votre accord." },
    { title: "Mesure d’audience et publicité", text: "Avec votre consentement (bandeau cookies), nous utilisons Google Analytics 4 et le pixel Meta pour mesurer l’audience et nos campagnes. Sans consentement, aucun de ces outils n’est chargé et le site fonctionne normalement. Vous pouvez changer d’avis en effaçant les données du site dans votre navigateur." },
    { title: "Destinataires et sous-traitants", text: "Vos données sont traitées par Ibag Couture et ses prestataires techniques : hébergement (Vercel, Render), images (Cloudinary), envoi d’emails (serveur SMTP de notre fournisseur), et, le cas échéant, prestataires de paiement mobile. Elles ne sont jamais vendues." },
    { title: "Conservation", text: "Les données de commande sont conservées le temps nécessaire au suivi, aux retouches et aux obligations comptables. Les paniers enregistrés pour relance sont supprimés après 90 jours." },
    { title: "Vos droits", text: `Vous pouvez demander l’accès, la rectification ou la suppression de vos données en écrivant à ${settings?.store.email || "contact@ibagcouture.com"} ou sur WhatsApp au ${settings?.store.phone || "+221 77 047 09 28"}.` },
  ];
  return (
    <main className="min-h-screen bg-ivory">
      <section className="max-w-3xl mx-auto px-5 sm:px-8 pt-12 md:pt-20 pb-16 md:pb-24">
        <p className="eyebrow mb-3">Légal</p>
        <h1 className="font-serif text-[40px] md:text-[52px] leading-[1.02] text-ink mb-10">Confidentialité</h1>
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
