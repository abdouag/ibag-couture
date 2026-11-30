import type { Metadata } from "next";
import Footer from "@/components/Footer";
import { getPublicSettings } from "@/lib/site";

export const metadata: Metadata = { title: "Mentions légales", alternates: { canonical: "/mentions-legales" }, robots: { index: true } };

/**
 * Les informations juridiques (forme sociale, NINEA, RCCM, hebergeur) doivent
 * etre renseignees par Ibag Couture : les champs signales [à compléter] ne sont
 * pas inventes.
 */
export default async function LegalPage() {
  const settings = await getPublicSettings();
  const store = settings?.store;
  return (
    <main className="min-h-screen bg-ivory">
      <section className="max-w-3xl mx-auto px-5 sm:px-8 pt-12 md:pt-20 pb-16 md:pb-24 prose-ibag">
        <p className="eyebrow mb-3">Légal</p>
        <h1 className="font-serif text-[40px] md:text-[52px] leading-[1.02] text-ink mb-10">Mentions légales</h1>
        <div className="space-y-8 text-[15px] text-cocoa leading-relaxed">
          <section>
            <h2 className="font-serif text-2xl text-ink mb-2">Éditeur du site</h2>
            <p>{store?.name || "Ibag Couture"}<br />{store?.address}<br />Téléphone : {store?.phone}<br />Email : {store?.email}</p>
            <p className="mt-2 text-clay text-sm">Forme juridique, NINEA et RCCM : [à compléter par Ibag Couture]</p>
          </section>
          <section>
            <h2 className="font-serif text-2xl text-ink mb-2">Hébergement</h2>
            <p>Site hébergé par Vercel Inc. (440 N Barranca Ave #4133, Covina, CA 91723, États-Unis). API et base de données hébergées par Render Services, Inc. (San Francisco, États-Unis). Images hébergées par Cloudinary Ltd.</p>
          </section>
          <section>
            <h2 className="font-serif text-2xl text-ink mb-2">Propriété intellectuelle</h2>
            <p>Les photographies, textes, créations et la marque Ibag Couture présentés sur ce site sont la propriété exclusive d’Ibag Couture. Toute reproduction sans autorisation écrite est interdite.</p>
          </section>
          <section>
            <h2 className="font-serif text-2xl text-ink mb-2">Données personnelles</h2>
            <p>Les informations collectées lors d’une commande ou d’une demande servent uniquement à leur traitement. Voir notre <a href="/confidentialite" className="underline underline-offset-4">politique de confidentialité</a>.</p>
          </section>
        </div>
      </section>
      <Footer variant="compact" />
    </main>
  );
}
