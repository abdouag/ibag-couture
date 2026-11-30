import { IconCheck, IconRuler, IconTruck, IconWhatsApp } from "@/components/Icons";

const ITEMS = [
  { icon: IconTruck, title: "Livraison 48h à Dakar", text: "Expédition partout au Sénégal" },
  { icon: IconRuler, title: "Retouches incluses", text: "Ajustement parfait garanti" },
  { icon: IconCheck, title: "Acompte, solde à la livraison", text: "Wave, Orange Money, espèces" },
  { icon: IconWhatsApp, title: "Conseil WhatsApp", text: "Une couturière vous répond" },
];

export default function Reassurance() {
  return (
    <section aria-label="Nos engagements" className="border-b border-sand bg-paper">
      <ul className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-12 grid grid-cols-2 lg:grid-cols-4 divide-x divide-sand/70">
        {ITEMS.map(({ icon: Icon, title, text }) => (
          <li key={title} className="flex items-start gap-3 py-5 md:py-6 px-3 first:pl-0 lg:px-6">
            <Icon className="w-5 h-5 text-gold flex-shrink-0 mt-0.5" />
            <div>
              <p className="text-[12px] md:text-[13px] text-ink tracking-wide">{title}</p>
              <p className="text-[11px] md:text-xs text-clay mt-0.5 hidden sm:block">{text}</p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
