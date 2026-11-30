import type { Metadata } from "next";
import Footer from "@/components/Footer";
import OrderLookupForm from "@/components/checkout/OrderLookupForm";

export const metadata: Metadata = {
  title: "Suivre ma commande",
  description: "Retrouvez l’avancement de votre commande Ibag Couture avec votre numéro de commande et votre téléphone.",
  alternates: { canonical: "/suivi" },
};

export default function TrackingLookupPage() {
  return (
    <main className="min-h-screen bg-ivory">
      <section className="max-w-xl mx-auto px-5 sm:px-8 pt-12 md:pt-20 pb-20 md:pb-28">
        <p className="eyebrow mb-3">Suivi</p>
        <h1 className="font-serif text-[36px] md:text-[52px] leading-[1.02] text-ink mb-4">Suivre ma commande</h1>
        <p className="text-cocoa/80 mb-8">Entrez le numéro reçu par email (ex. IC-2026-0012) et le téléphone utilisé lors de la commande.</p>
        <OrderLookupForm />
      </section>
      <Footer variant="compact" />
    </main>
  );
}
