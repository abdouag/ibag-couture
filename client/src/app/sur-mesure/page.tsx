import type { Metadata } from "next";
import Footer from "@/components/Footer";
import CustomRequestForm from "@/components/CustomRequestForm";
import { cloudinaryUrl } from "@/lib/cloudinary";
import { getProducts, getPublicSettings, whatsappLink } from "@/lib/site";
import { IconWhatsApp } from "@/components/Icons";

export const metadata: Metadata = {
  title: "Sur mesure — Votre tenue, à vos mesures",
  description:
    "Costume, boubou, robe de cérémonie : décrivez votre projet, nous prenons vos mesures et confectionnons une pièce unique dans notre atelier de Dakar.",
  alternates: { canonical: "/sur-mesure" },
};

const STEPS = [
  { title: "Vous décrivez votre projet", text: "Occasion, type de tenue, tissus et inspirations. Joignez des photos si vous en avez." },
  { title: "Nous échangeons", text: "Sous 24h, une couturière vous rappelle ou vous écrit sur WhatsApp pour affiner le modèle, le tissu et le devis." },
  { title: "Prise de mesures", text: "À l’atelier de Pikine, ou guidée à distance avec notre guide des mesures." },
  { title: "Confection & essayage", text: "Coupe, couture et broderies à la main. Un essayage, des retouches incluses." },
  { title: "Livraison", text: "À Dakar sous 48h après finition, ou expédition dans tout le Sénégal. Solde à la réception." },
];

export default async function CustomPage() {
  const [settings, { items }] = await Promise.all([getPublicSettings(), getProducts({ isActive: "true", availability: "custom", limit: 6 })]);
  const customProducts = items.length ? items : (await getProducts({ isActive: "true", limit: 40 })).items.filter((p) => p.isCustomAvailable).slice(0, 6);
  const heroImage = settings?.homepage.custom.image || customProducts[0]?.mainImage;

  return (
    <main className="min-h-screen bg-ivory">
      <section className="relative bg-ink text-ivory overflow-hidden lg:grid lg:grid-cols-2 lg:min-h-[70vh]">
        <div className="relative aspect-[4/3] lg:aspect-auto lg:order-2">
          {heroImage && <img src={cloudinaryUrl(heroImage, { w: 1400 })} alt="Atelier Ibag Couture" className="absolute inset-0 w-full h-full object-cover object-[center_15%]" />}
          <div className="absolute inset-0 bg-gradient-to-t from-ink/70 to-transparent lg:bg-gradient-to-r lg:from-ink lg:to-transparent" />
        </div>
        <div className="relative px-5 sm:px-8 lg:px-16 py-14 lg:py-24 flex flex-col justify-center pattern-adinkra lg:order-1">
          <p className="eyebrow mb-4">Service sur mesure</p>
          <h1 className="font-serif text-[40px] md:text-[60px] leading-[1.02] mb-5">{settings?.homepage.custom.title || "Le service sur mesure"}</h1>
          <p className="text-ivory/70 text-[15px] md:text-lg leading-relaxed max-w-md mb-8">{settings?.homepage.custom.text}</p>
          <div className="flex flex-wrap gap-3">
            <a href="#demande" className="btn-gold">Décrire mon projet</a>
            <a href={whatsappLink(settings?.store.whatsapp, "Bonjour Ibag Couture, je souhaite une création sur mesure.")} target="_blank" rel="noopener noreferrer" className="btn-outline">
              <IconWhatsApp className="w-4 h-4" /> WhatsApp
            </a>
          </div>
        </div>
      </section>

      <section className="py-16 md:py-24">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-12">
          <p className="eyebrow mb-3">Comment ça marche</p>
          <h2 className="font-serif text-[32px] md:text-[44px] text-ink mb-10">Cinq étapes, une pièce unique</h2>
          <ol className="grid sm:grid-cols-2 lg:grid-cols-5 gap-8">
            {STEPS.map((step, i) => (
              <li key={step.title} className="border-t border-sand pt-5">
                <span className="font-serif text-2xl text-gold tabular-nums">0{i + 1}</span>
                <h3 className="font-serif text-xl text-ink mt-2 mb-2">{step.title}</h3>
                <p className="text-sm text-cocoa/80 leading-relaxed">{step.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {customProducts.length > 0 && (
        <section className="pb-16 md:pb-24">
          <div className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-12">
            <p className="eyebrow mb-3">Inspirations</p>
            <h2 className="font-serif text-[32px] md:text-[40px] text-ink mb-8">Modèles réalisables à vos mesures</h2>
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
              {customProducts.map((p) => {
                const img = p.mainImage || p.images?.[0];
                return (
                  <a key={p._id} href={`/produits/${p.slug}`} className="group block">
                    <div className="aspect-[3/4] overflow-hidden bg-sand-light mb-2">
                      {img && <img src={cloudinaryUrl(img, { w: 400 })} alt={p.name} className="w-full h-full object-cover object-[center_12%] transition-transform duration-700 group-hover:scale-[1.04]" loading="lazy" />}
                    </div>
                    <p className="text-xs text-ink line-clamp-1 group-hover:text-gold">{p.name}</p>
                  </a>
                );
              })}
            </div>
          </div>
        </section>
      )}

      <section id="demande" className="py-16 md:py-24 bg-paper border-t border-sand">
        <div className="max-w-3xl mx-auto px-5 sm:px-8">
          <p className="eyebrow mb-3">Votre projet</p>
          <h2 className="font-serif text-[32px] md:text-[44px] text-ink mb-3">Décrivez-nous votre envie</h2>
          <p className="text-cocoa/80 mb-10">Quelques lignes suffisent. Nous revenons vers vous sous 24h ouvrées avec des propositions et un devis.</p>
          <CustomRequestForm />
        </div>
      </section>

      <Footer />
    </main>
  );
}
