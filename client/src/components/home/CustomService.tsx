import Link from "next/link";
import { cloudinaryUrl } from "@/lib/cloudinary";
import { whatsappLink, type PublicSettings } from "@/lib/site";
import { IconWhatsApp } from "@/components/Icons";

type Props = { custom: PublicSettings["homepage"]["custom"]; whatsapp?: string; fallbackImage?: string | null };

const STEPS = [
  { title: "Vous décrivez", text: "Votre projet, l’occasion, vos envies de tissu et de coupe." },
  { title: "Nous prenons vos mesures", text: "À l’atelier, ou guidé pas à pas à distance." },
  { title: "Nous confectionnons", text: "Essayage, retouches incluses, livraison à Dakar ou partout au Sénégal." },
];

export default function CustomService({ custom, whatsapp, fallbackImage }: Props) {
  const image = custom.image || fallbackImage;
  return (
    <section className="bg-cocoa text-ivory pattern-adinkra">
      <div className="max-w-7xl mx-auto lg:grid lg:grid-cols-2">
        <div className="relative aspect-[4/3] lg:aspect-auto lg:min-h-[560px] overflow-hidden">
          {image ? (
            <img src={cloudinaryUrl(image, { w: 1200 })} alt="Atelier Ibag Couture" className="absolute inset-0 w-full h-full object-cover object-[center_15%]" loading="lazy" />
          ) : (
            <div className="absolute inset-0 bg-ink/40" />
          )}
        </div>
        <div className="px-5 sm:px-8 lg:px-16 py-14 md:py-20 flex flex-col justify-center">
          <p className="eyebrow mb-3">Sur mesure</p>
          <h2 className="font-serif text-[32px] md:text-[44px] leading-[1.05] mb-4">{custom.title}</h2>
          {custom.text && <p className="text-ivory/70 leading-relaxed mb-10 max-w-md">{custom.text}</p>}
          <ol className="space-y-6 mb-10">
            {STEPS.map((step, index) => (
              <li key={step.title} className="flex gap-5">
                <span className="font-serif text-2xl text-gold tabular-nums leading-none pt-0.5">0{index + 1}</span>
                <div>
                  <h3 className="text-[15px] text-ivory mb-1">{step.title}</h3>
                  <p className="text-sm text-ivory/60 leading-relaxed">{step.text}</p>
                </div>
              </li>
            ))}
          </ol>
          <div className="flex flex-wrap gap-3">
            <Link href="/sur-mesure" className="btn-gold">Démarrer mon projet</Link>
            <a href={whatsappLink(whatsapp, "Bonjour Ibag Couture, je souhaite une création sur mesure.")} target="_blank" rel="noopener noreferrer" className="btn-outline">
              <IconWhatsApp className="w-4 h-4" /> WhatsApp
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
