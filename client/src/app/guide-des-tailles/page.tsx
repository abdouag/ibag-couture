import type { Metadata } from "next";
import Link from "next/link";
import Footer from "@/components/Footer";

export const metadata: Metadata = {
  title: "Guide des tailles et des mesures",
  description: "Tableau des tailles S à XXL, pointures et guide pour prendre vos mesures à la maison avant une commande sur mesure.",
  alternates: { canonical: "/guide-des-tailles" },
};

const SIZE_CHART = [
  { size: "S", chest: "82–88", waist: "64–70", hips: "88–94", shoulders: "38–40" },
  { size: "M", chest: "88–94", waist: "70–76", hips: "94–100", shoulders: "40–42" },
  { size: "L", chest: "94–100", waist: "76–82", hips: "100–106", shoulders: "42–44" },
  { size: "XL", chest: "100–108", waist: "82–90", hips: "106–114", shoulders: "44–46" },
  { size: "XXL", chest: "108–116", waist: "90–98", hips: "114–122", shoulders: "46–48" },
];

const SHOES = [
  ["39", "24,5"], ["40", "25,0"], ["41", "25,5"], ["42", "26,5"], ["43", "27,0"], ["44", "28,0"], ["45", "28,5"], ["46", "29,5"],
];

const MEASURES = [
  { label: "Épaules", text: "D’une pointe d’épaule à l’autre, dans le dos." },
  { label: "Tour de poitrine", text: "Au niveau le plus fort, mètre bien horizontal." },
  { label: "Tour de taille", text: "Au creux naturel de la taille, sans serrer." },
  { label: "Tour de hanches", text: "Au niveau le plus fort des hanches." },
  { label: "Longueur de manche", text: "De la pointe de l’épaule au poignet, bras légèrement plié." },
  { label: "Longueur du vêtement", text: "De la pointe de l’épaule à la longueur souhaitée (genou, mollet, cheville)." },
  { label: "Longueur de pantalon", text: "De la taille à la cheville, le long de la jambe." },
];

export default function SizeGuidePage() {
  return (
    <main className="min-h-screen bg-ivory">
      <section className="max-w-4xl mx-auto px-5 sm:px-8 pt-12 md:pt-20 pb-16 md:pb-24">
        <p className="eyebrow mb-3">Guide</p>
        <h1 className="font-serif text-[40px] md:text-[56px] leading-[1.02] text-ink mb-4">Tailles & mesures</h1>
        <p className="text-cocoa/80 max-w-2xl mb-12">Nos tailles standard couvrent du S au XXL. Pour un ajustement parfait, chaque modèle signalé « sur mesure » est coupé à vos mesures : quatre mesures suffisent pour commencer.</p>

        <h2 className="font-serif text-2xl text-ink mb-4">Vêtements (cm)</h2>
        <div className="overflow-x-auto bg-paper border border-sand mb-12">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-sand text-[11px] uppercase tracking-[0.18em] text-clay">
                <th className="py-3 px-4 text-left">Taille</th><th className="py-3 px-4">Poitrine</th><th className="py-3 px-4">Taille</th><th className="py-3 px-4">Hanches</th><th className="py-3 px-4">Épaules</th>
              </tr>
            </thead>
            <tbody>
              {SIZE_CHART.map((row) => (
                <tr key={row.size} className="border-b border-sand/60 last:border-0 text-center text-cocoa">
                  <td className="py-3 px-4 text-left"><span className="inline-flex w-10 h-10 items-center justify-center bg-ink text-ivory">{row.size}</span></td>
                  <td>{row.chest}</td><td>{row.waist}</td><td>{row.hips}</td><td>{row.shoulders}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <h2 className="font-serif text-2xl text-ink mb-4">Chaussures</h2>
        <p className="text-sm text-cocoa/80 mb-4">Mesurez votre pied du talon au bout du gros orteil, debout, en fin de journée. Entre deux pointures, prenez la plus grande.</p>
        <div className="overflow-x-auto bg-paper border border-sand mb-12">
          <table className="w-full text-sm text-center">
            <thead><tr className="border-b border-sand text-[11px] uppercase tracking-[0.18em] text-clay"><th className="py-3 px-4">Pointure EU</th>{SHOES.map(([eu]) => <th key={eu} className="py-3 px-2">{eu}</th>)}</tr></thead>
            <tbody><tr className="text-cocoa"><td className="py-3 px-4 text-left text-clay">Pied (cm)</td>{SHOES.map(([eu, cm]) => <td key={eu} className="py-3 px-2">{cm}</td>)}</tr></tbody>
          </table>
        </div>

        <h2 className="font-serif text-2xl text-ink mb-4">Prendre ses mesures</h2>
        <ul className="grid sm:grid-cols-2 gap-4 mb-10">
          {MEASURES.map((m) => (
            <li key={m.label} className="bg-paper border border-sand p-4"><p className="text-sm text-ink mb-1">{m.label}</p><p className="text-xs text-cocoa/80 leading-relaxed">{m.text}</p></li>
          ))}
        </ul>
        <div className="bg-ink text-ivory p-6 md:p-8 pattern-adinkra">
          <p className="font-serif text-2xl mb-2">Un doute ?</p>
          <p className="text-ivory/70 text-sm mb-5">Envoyez-nous vos mesures ou une photo sur WhatsApp : une couturière vous confirme la taille. Et si l’ajustement n’est pas parfait, les retouches sont incluses.</p>
          <Link href="/contact" className="btn-gold">Nous écrire</Link>
        </div>
      </section>
      <Footer variant="compact" />
    </main>
  );
}
