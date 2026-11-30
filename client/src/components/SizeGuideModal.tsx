"use client";

import { useState, useCallback } from "react";

// Size chart data (cm)
const SIZE_CHART = [
  { size: "S",   chest: [82, 88],  waist: [64, 70],  hips: [88, 94],  shoulders: [38, 40] },
  { size: "M",   chest: [88, 94],  waist: [70, 76],  hips: [94, 100], shoulders: [40, 42] },
  { size: "L",   chest: [94, 100], waist: [76, 82],  hips: [100, 106], shoulders: [42, 44] },
  { size: "XL",  chest: [100, 108], waist: [82, 90], hips: [106, 114], shoulders: [44, 46] },
  { size: "XXL", chest: [108, 116], waist: [90, 98], hips: [114, 122], shoulders: [46, 48] },
];

type Tab = "chart" | "measure" | "recommend";

// Pointures (EU) et longueur du pied en cm
const SHOE_CHART = [
  { eu: "39", cm: "24.5", uk: "5.5" }, { eu: "40", cm: "25.0", uk: "6.5" }, { eu: "41", cm: "25.5", uk: "7" },
  { eu: "42", cm: "26.5", uk: "8" }, { eu: "43", cm: "27.0", uk: "9" }, { eu: "44", cm: "28.0", uk: "9.5" },
  { eu: "45", cm: "28.5", uk: "10.5" }, { eu: "46", cm: "29.5", uk: "11" },
];

function ShoeChartTable() {
  return (
    <div className="space-y-4">
      <p className="text-sm text-clay">Mesurez votre pied du talon au bout du gros orteil, debout, en fin de journée.</p>
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b-2 border-sand">
            <th className="py-3 px-3 text-left text-xs tracking-[0.2em] uppercase text-clay font-medium">EU</th>
            <th className="py-3 px-3 text-center text-xs tracking-[0.2em] uppercase text-clay font-medium">Pied (cm)</th>
            <th className="py-3 px-3 text-center text-xs tracking-[0.2em] uppercase text-clay font-medium">UK</th>
          </tr>
        </thead>
        <tbody>
          {SHOE_CHART.map((row) => (
            <tr key={row.eu} className="border-b border-sand/70">
              <td className="py-3 px-3"><span className="inline-flex items-center justify-center w-10 h-10 bg-ink text-ivory">{row.eu}</span></td>
              <td className="py-3 px-3 text-center text-cocoa">{row.cm}</td>
              <td className="py-3 px-3 text-center text-cocoa">{row.uk}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="text-xs text-clay">Entre deux pointures, choisissez la plus grande : nos chaussures sont en cuir et se font au pied.</p>
    </div>
  );
}

function findRecommendedSize(chest: number, waist: number, hips: number) {
  let bestSize = "";
  let bestScore = Infinity;

  for (const row of SIZE_CHART) {
    const midChest = (row.chest[0] + row.chest[1]) / 2;
    const midWaist = (row.waist[0] + row.waist[1]) / 2;
    const midHips = (row.hips[0] + row.hips[1]) / 2;
    const score =
      Math.abs(chest - midChest) +
      Math.abs(waist - midWaist) +
      Math.abs(hips - midHips);
    if (score < bestScore) {
      bestScore = score;
      bestSize = row.size;
    }
  }

  return bestSize;
}

function SizeChartTable({ availableSizes }: { availableSizes?: string[] }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm md:text-base">
        <thead>
          <tr className="border-b-2 border-sand">
            <th className="py-3 px-3 text-left text-xs tracking-[0.2em] uppercase text-clay font-medium">Taille</th>
            <th className="py-3 px-3 text-center text-xs tracking-[0.2em] uppercase text-clay font-medium">Poitrine</th>
            <th className="py-3 px-3 text-center text-xs tracking-[0.2em] uppercase text-clay font-medium">Taille</th>
            <th className="py-3 px-3 text-center text-xs tracking-[0.2em] uppercase text-clay font-medium">Hanches</th>
            <th className="py-3 px-3 text-center text-xs tracking-[0.2em] uppercase text-clay font-medium hidden sm:table-cell">Épaules</th>
          </tr>
        </thead>
        <tbody>
          {SIZE_CHART.map((row) => {
            const isAvailable = !availableSizes || availableSizes.length === 0 || availableSizes.includes(row.size);
            return (
              <tr
                key={row.size}
                className={`border-b border-sand/70 transition-colors ${
                  isAvailable ? "hover:bg-ivory" : "opacity-40"
                }`}
              >
                <td className="py-3.5 px-3">
                  <span className={`inline-flex items-center justify-center w-10 h-10  font-medium text-base ${
                    isAvailable
                      ? "bg-ink text-ivory"
                      : "bg-sand text-clay"
                  }`}>
                    {row.size}
                  </span>
                </td>
                <td className="py-3.5 px-3 text-center text-cocoa">{row.chest[0]}–{row.chest[1]} cm</td>
                <td className="py-3.5 px-3 text-center text-cocoa">{row.waist[0]}–{row.waist[1]} cm</td>
                <td className="py-3.5 px-3 text-center text-cocoa">{row.hips[0]}–{row.hips[1]} cm</td>
                <td className="py-3.5 px-3 text-center text-cocoa hidden sm:table-cell">{row.shoulders[0]}–{row.shoulders[1]} cm</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function BodyDiagram() {
  return (
    <div className="flex flex-col items-center gap-6">
      <svg viewBox="0 0 280 420" className="w-full max-w-[260px] h-auto" fill="none" xmlns="http://www.w3.org/2000/svg">
        {/* Body silhouette */}
        <path
          d="M140 40 C140 40 155 40 160 55 C165 70 160 85 160 85 L165 95 C175 100 195 110 200 120 L215 150 C220 160 218 165 210 165 L195 160 L185 155 L180 170 L182 240 L190 310 L188 370 C188 380 178 385 170 385 L155 385 C150 385 148 380 148 375 L150 310 L145 260 L140 310 L138 375 C138 380 135 385 130 385 L115 385 C107 385 97 380 97 370 L95 310 L103 240 L105 170 L100 155 L90 160 L75 165 C67 165 65 160 70 150 L85 120 C90 110 110 100 120 95 L125 85 C125 85 120 70 125 55 C130 40 140 40 140 40 Z"
          fill="#EFE8DC"
          stroke="#8A6E58"
          strokeWidth="1.5"
        />
        {/* Head */}
        <circle cx="140" cy="25" r="20" fill="#EFE8DC" stroke="#8A6E58" strokeWidth="1.5" />

        {/* Shoulder line */}
        <line x1="85" y1="118" x2="195" y2="118" stroke="#B49A68" strokeWidth="2" strokeDasharray="6 3" />
        <circle cx="85" cy="118" r="4" fill="#B49A68" />
        <circle cx="195" cy="118" r="4" fill="#B49A68" />

        {/* Chest line */}
        <line x1="98" y1="155" x2="182" y2="155" stroke="#B49A68" strokeWidth="2" strokeDasharray="6 3" />
        <circle cx="98" cy="155" r="4" fill="#B49A68" />
        <circle cx="182" cy="155" r="4" fill="#B49A68" />

        {/* Waist line */}
        <line x1="103" y1="200" x2="177" y2="200" stroke="#B49A68" strokeWidth="2" strokeDasharray="6 3" />
        <circle cx="103" cy="200" r="4" fill="#B49A68" />
        <circle cx="177" cy="200" r="4" fill="#B49A68" />

        {/* Hips line */}
        <line x1="97" y1="240" x2="183" y2="240" stroke="#B49A68" strokeWidth="2" strokeDasharray="6 3" />
        <circle cx="97" cy="240" r="4" fill="#B49A68" />
        <circle cx="183" cy="240" r="4" fill="#B49A68" />

        {/* Labels */}
        <text x="218" y="122" fill="#382B23" fontSize="12" fontFamily="sans-serif">Épaules</text>
        <text x="205" y="159" fill="#382B23" fontSize="12" fontFamily="sans-serif">Poitrine</text>
        <text x="200" y="204" fill="#382B23" fontSize="12" fontFamily="sans-serif">Taille</text>
        <text x="206" y="244" fill="#382B23" fontSize="12" fontFamily="sans-serif">Hanches</text>

        {/* Connecting lines to labels */}
        <line x1="195" y1="118" x2="215" y2="118" stroke="#D8C9B5" strokeWidth="1" />
        <line x1="182" y1="155" x2="202" y2="155" stroke="#D8C9B5" strokeWidth="1" />
        <line x1="177" y1="200" x2="197" y2="200" stroke="#D8C9B5" strokeWidth="1" />
        <line x1="183" y1="240" x2="203" y2="240" stroke="#D8C9B5" strokeWidth="1" />
      </svg>

      <div className="w-full grid grid-cols-2 gap-3">
        {[
          { label: "Épaules", desc: "D'une pointe d'épaule à l'autre" },
          { label: "Poitrine", desc: "Au niveau le plus fort de la poitrine" },
          { label: "Taille", desc: "Au creux naturel de la taille" },
          { label: "Hanches", desc: "Au niveau le plus fort des hanches" },
        ].map((m) => (
          <div key={m.label} className="p-3 bg-ivory  border border-sand/70">
            <p className="text-sm font-medium text-ink mb-0.5">{m.label}</p>
            <p className="text-xs text-clay leading-snug">{m.desc}</p>
          </div>
        ))}
      </div>

      <div className="w-full p-4 bg-ivory border border-sand ">
        <p className="text-sm text-ink font-medium mb-2">Conseils de mesure</p>
        <ul className="text-xs text-cocoa space-y-1.5">
          <li className="flex items-start gap-2">
            <span className="mt-0.5 w-1.5 h-1.5 rounded-full bg-gold flex-shrink-0" />
            Utilisez un mètre ruban souple
          </li>
          <li className="flex items-start gap-2">
            <span className="mt-0.5 w-1.5 h-1.5 rounded-full bg-gold flex-shrink-0" />
            Tenez-vous droit, bras le long du corps
          </li>
          <li className="flex items-start gap-2">
            <span className="mt-0.5 w-1.5 h-1.5 rounded-full bg-gold flex-shrink-0" />
            Ne serrez pas trop le ruban
          </li>
          <li className="flex items-start gap-2">
            <span className="mt-0.5 w-1.5 h-1.5 rounded-full bg-gold flex-shrink-0" />
            Faites-vous aider si possible
          </li>
        </ul>
      </div>
    </div>
  );
}

function SizeRecommender() {
  const [chest, setChest] = useState("");
  const [waist, setWaist] = useState("");
  const [hips, setHips] = useState("");
  const [result, setResult] = useState<string | null>(null);

  const handleRecommend = useCallback(() => {
    const c = parseFloat(chest);
    const w = parseFloat(waist);
    const h = parseFloat(hips);
    if (!c || !w || !h) return;
    setResult(findRecommendedSize(c, w, h));
  }, [chest, waist, hips]);

  const allFilled = chest.trim() !== "" && waist.trim() !== "" && hips.trim() !== "";

  return (
    <div className="space-y-5">
      <p className="text-sm text-clay">
        Entrez vos mensurations et nous vous recommanderons la taille idéale.
      </p>

      <div className="space-y-3">
        {[
          { label: "Tour de poitrine", value: chest, setter: setChest, placeholder: "ex: 92" },
          { label: "Tour de taille", value: waist, setter: setWaist, placeholder: "ex: 74" },
          { label: "Tour de hanches", value: hips, setter: setHips, placeholder: "ex: 98" },
        ].map((field) => (
          <div key={field.label}>
            <label className="block text-sm font-medium text-cocoa mb-1.5">{field.label}</label>
            <div className="relative">
              <input
                type="number"
                min="40"
                max="200"
                value={field.value}
                onChange={(e) => { field.setter(e.target.value); setResult(null); }}
                placeholder={field.placeholder}
                className="w-full px-4 py-3 pr-12 border border-sand  text-ink focus:outline-none focus:border-ink transition-colors"
              />
              <span className="absolute right-4 top-1/2 -translate-y-1/2 text-sm text-clay">cm</span>
            </div>
          </div>
        ))}
      </div>

      <button
        onClick={handleRecommend}
        disabled={!allFilled}
        className={`w-full py-3.5 text-sm tracking-[0.15em] uppercase font-medium  transition-all duration-300 ${
          allFilled
            ? "bg-ink text-ivory hover:bg-cocoa cursor-pointer"
            : "bg-sand text-clay cursor-not-allowed"
        }`}
      >
        Trouver ma taille
      </button>

      {result && (
        <div className="animate-fadeIn text-center p-6 bg-gradient-to-b from-ivory to-paper border border-sand ">
          <p className="text-sm text-clay mb-2">Taille recommandée</p>
          <span className="inline-flex items-center justify-center w-16 h-16 bg-ink text-ivory text-2xl font-luxury  shadow-lg">
            {result}
          </span>
          <p className="text-xs text-clay mt-3">
            En cas de doute entre deux tailles, optez pour la taille supérieure.
          </p>
        </div>
      )}
    </div>
  );
}

export default function SizeGuideModal({
  availableSizes,
  isCustomAvailable,
  type = "vetement",
}: {
  availableSizes?: string[];
  isCustomAvailable?: boolean;
  type?: "vetement" | "chaussure" | "accessoire";
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<Tab>("chart");

  const tabs: { key: Tab; label: string }[] =
    type === "chaussure"
      ? [{ key: "chart", label: "Pointures" }]
      : [
          { key: "chart", label: "Tableau" },
          { key: "measure", label: "Comment mesurer" },
          { key: "recommend", label: "Ma taille" },
        ];

  return (
    <>
      {/* Trigger button */}
      <button
        onClick={() => setIsOpen(true)}
        className="inline-flex items-center gap-2 text-[12px] text-ink hover:text-gold underline-offset-4 transition-colors duration-200 cursor-pointer group"
      >
        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.5}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 3.75v4.5m0-4.5h4.5m-4.5 0L9 9M3.75 20.25v-4.5m0 4.5h4.5m-4.5 0L9 15M20.25 3.75h-4.5m4.5 0v4.5m0-4.5L15 9m5.25 11.25h-4.5m4.5 0v-4.5m0 4.5L15 15" />
        </svg>
        <span className="group-hover:underline underline-offset-4">{type === "chaussure" ? "Guide des pointures" : "Guide des tailles"}</span>
      </button>

      {/* Modal */}
      {isOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          {/* Backdrop */}
          <div
            className="absolute inset-0 bg-black/50 animate-fadeInBackdrop"
            onClick={() => setIsOpen(false)}
          />

          {/* Panel */}
          <div className="relative bg-white w-full max-w-xl max-h-[85vh] overflow-hidden  shadow-2xl animate-scaleIn flex flex-col">
            {/* Header */}
            <div className="flex items-center justify-between px-6 py-5 border-b border-sand">
              <h2 className="text-xl md:text-2xl font-luxury text-ink">Guide de taille</h2>
              <button
                onClick={() => setIsOpen(false)}
                className="w-10 h-10 flex items-center justify-center rounded-full hover:bg-sand-light transition-colors"
              >
                <svg className="w-5 h-5 text-clay" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            {/* Tabs */}
            <div className="flex border-b border-sand px-6">
              {tabs.map((tab) => (
                <button
                  key={tab.key}
                  onClick={() => setActiveTab(tab.key)}
                  className={`px-4 py-3 text-sm font-medium transition-colors relative ${
                    activeTab === tab.key
                      ? "text-ink"
                      : "text-clay hover:text-cocoa"
                  }`}
                >
                  {tab.label}
                  {activeTab === tab.key && (
                    <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-gold" />
                  )}
                </button>
              ))}
            </div>

            {/* Content */}
            <div className="flex-1 overflow-y-auto px-6 py-5">
              {activeTab === "chart" && type === "chaussure" && <ShoeChartTable />}
              {activeTab === "chart" && type !== "chaussure" && (
                <div className="space-y-4">
                  <p className="text-sm text-clay">
                    Toutes les mesures sont en centimètres (cm). Comparez vos mensurations au tableau ci-dessous.
                  </p>
                  <SizeChartTable availableSizes={availableSizes} />
                  {isCustomAvailable && (
                    <div className="flex items-center gap-3 p-4 bg-ivory border border-sand ">
                      <svg className="w-5 h-5 text-cocoa flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.5}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09z" />
                      </svg>
                      <p className="text-sm text-cocoa">
                        Ce modèle est aussi disponible <strong>sur-mesure</strong> pour un ajustement parfait.
                      </p>
                    </div>
                  )}
                </div>
              )}

              {activeTab === "measure" && <BodyDiagram />}

              {activeTab === "recommend" && <SizeRecommender />}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
