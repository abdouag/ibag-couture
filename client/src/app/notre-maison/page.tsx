import type { Metadata } from "next";
import Link from "next/link";
import Footer from "@/components/Footer";
import CraftSection from "@/components/home/CraftSection";
import { cloudinaryUrl } from "@/lib/cloudinary";
import { getProducts, getPublicSettings } from "@/lib/site";

export const metadata: Metadata = {
  title: "Notre maison — Atelier de couture à Dakar",
  description: "Ibag Couture, maison de couture dakaroise : costumes, boubous et tenues de cérémonie entre héritage africain et élégance contemporaine.",
  alternates: { canonical: "/notre-maison" },
};

export default async function HousePage() {
  const [settings, { items }] = await Promise.all([getPublicSettings(), getProducts({ isActive: "true", limit: 12 })]);
  const house = settings?.homepage.house;
  const craft = settings?.homepage.craft;
  const image = house?.image || items[0]?.mainImage;
  const gallery = items.map((p) => p.mainImage || p.images?.[0]).filter(Boolean).slice(0, 6) as string[];

  return (
    <main className="min-h-screen bg-ivory">
      <section className="relative bg-ink text-ivory overflow-hidden min-h-[60vh] flex items-end">
        {image && <img src={cloudinaryUrl(image, { w: 1800 })} alt="" className="absolute inset-0 w-full h-full object-cover object-[center_20%] opacity-70" />}
        <div className="absolute inset-0 bg-gradient-to-t from-ink via-ink/40 to-transparent" />
        <div className="relative max-w-7xl mx-auto w-full px-5 sm:px-8 lg:px-12 pb-14 pt-32">
          <p className="eyebrow mb-3">La maison</p>
          <h1 className="font-serif text-[44px] md:text-[72px] leading-[1.0]">{house?.title || "Notre maison"}</h1>
        </div>
      </section>

      <section className="py-16 md:py-24">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-12 lg:grid lg:grid-cols-12 lg:gap-12">
          <div className="lg:col-span-7">
            <p className="font-serif text-2xl md:text-[30px] leading-snug text-ink whitespace-pre-line">{house?.text}</p>
            <div className="mt-10 grid sm:grid-cols-3 gap-8 text-sm">
              <div className="border-t border-sand pt-4"><p className="text-[11px] uppercase tracking-[0.22em] text-clay mb-2">Atelier</p><p className="text-cocoa">{settings?.store.address}</p></div>
              <div className="border-t border-sand pt-4"><p className="text-[11px] uppercase tracking-[0.22em] text-clay mb-2">Horaires</p><p className="text-cocoa">{settings?.store.hours}</p></div>
              <div className="border-t border-sand pt-4"><p className="text-[11px] uppercase tracking-[0.22em] text-clay mb-2">Contact</p><p className="text-cocoa">{settings?.store.phone}<br />{settings?.store.email}</p></div>
            </div>
          </div>
          <div className="lg:col-span-5 mt-10 lg:mt-0 grid grid-cols-2 gap-3">
            {gallery.slice(0, 4).map((img, i) => (
              <div key={img + i} className={`overflow-hidden bg-sand-light ${i % 3 === 0 ? "aspect-[3/4]" : "aspect-square"}`}>
                <img src={cloudinaryUrl(img, { w: 600 })} alt="" className="w-full h-full object-cover object-[center_12%]" loading="lazy" />
              </div>
            ))}
          </div>
        </div>
      </section>

      {craft && <CraftSection craft={craft} products={items} />}

      <section className="py-16 md:py-24 bg-ink text-ivory pattern-adinkra text-center">
        <div className="max-w-2xl mx-auto px-5">
          <h2 className="font-serif text-[32px] md:text-[44px] mb-5">Venez nous rencontrer</h2>
          <p className="text-ivory/70 mb-8">Essayez nos pièces, choisissez vos tissus et prenez vos mesures à l’atelier de Pikine.</p>
          <div className="flex flex-wrap gap-3 justify-center">
            <Link href="/contact" className="btn-gold">Nous contacter</Link>
            <Link href="/collections" className="btn-outline">Voir les créations</Link>
          </div>
        </div>
      </section>

      <Footer />
    </main>
  );
}
