"use client";

import { useEffect, useState } from "react";
import { adminGet } from "@/lib/adminApi";
import { Card, Field, inputClass, TagInput, Toggle } from "@/components/admin/ui";

export type ExtendedProductFields = {
  categoryId: string;
  productType: "vetement" | "chaussure" | "accessoire";
  availability: "immediate" | "on_order" | "custom";
  sizes: string[];
  colors: { name: string; hex: string }[];
  materials: string[];
  careInstructions: string;
  shortDescription: string;
  details: { label: string; value: string }[];
  tags: string[];
  isFeatured: boolean;
  collectionIds: string[];
  videoUrl: string;
  seoTitle: string;
  seoDescription: string;
};

export const emptyExtendedFields = (): ExtendedProductFields => ({
  categoryId: "",
  productType: "vetement",
  availability: "on_order",
  sizes: [],
  colors: [],
  materials: [],
  careInstructions: "",
  shortDescription: "",
  details: [],
  tags: [],
  isFeatured: false,
  collectionIds: [],
  videoUrl: "",
  seoTitle: "",
  seoDescription: "",
});

/** Reconstruit les champs etendus a partir d'un produit renvoye par l'API. */
export const extendedFromProduct = (p: Record<string, unknown>): ExtendedProductFields => ({
  categoryId: (p.categoryId as string) || "",
  productType: (p.productType as ExtendedProductFields["productType"]) || "vetement",
  availability: (p.availability as ExtendedProductFields["availability"]) || "on_order",
  sizes: (p.sizes as string[]) || [],
  colors: ((p.colors as { name: string; hex?: string }[]) || []).map((c) => ({ name: c.name, hex: c.hex || "#111111" })),
  materials: (p.materials as string[]) || [],
  careInstructions: (p.careInstructions as string) || "",
  shortDescription: (p.shortDescription as string) || "",
  details: (p.details as { label: string; value: string }[]) || [],
  tags: (p.tags as string[]) || [],
  isFeatured: Boolean(p.isFeatured),
  collectionIds: ((p.collections as { _id: string }[]) || []).map((c) => c._id),
  videoUrl: (p.videoUrl as string) || "",
  seoTitle: (p.seoTitle as string) || "",
  seoDescription: (p.seoDescription as string) || "",
});

/** Prepare les champs pour l'API (chaines vides -> null/absent). */
export const extendedToPayload = (e: ExtendedProductFields) => ({
  categoryId: e.categoryId || null,
  productType: e.productType,
  availability: e.availability,
  sizes: e.sizes,
  colors: e.colors.filter((c) => c.name.trim()).map((c) => ({ name: c.name.trim(), hex: c.hex })),
  materials: e.materials,
  careInstructions: e.careInstructions || null,
  shortDescription: e.shortDescription || null,
  details: e.details.filter((d) => d.label.trim() && d.value.trim()),
  tags: e.tags.map((t) => t.toLowerCase()),
  isFeatured: e.isFeatured,
  collectionIds: e.collectionIds,
  videoUrl: e.videoUrl || null,
  seoTitle: e.seoTitle || null,
  seoDescription: e.seoDescription || null,
});

const SIZE_PRESETS: Record<ExtendedProductFields["productType"], string[]> = {
  vetement: ["XS", "3XL", "Unique"],
  chaussure: ["39", "40", "41", "42", "43", "44", "45", "46"],
  accessoire: ["Unique", "56", "58", "60"],
};

const MATERIAL_PRESETS = ["Bazin riche", "Wax", "Lin", "Coton", "Soie", "Laine", "Viscose", "Cuir", "Daim", "Getzner", "Brocart"];

const COLOR_PRESETS = [
  { name: "Noir", hex: "#111111" }, { name: "Blanc", hex: "#FFFFFF" }, { name: "Ivoire", hex: "#F3EEE4" }, { name: "Sable", hex: "#D8C9B5" },
  { name: "Or", hex: "#B49A68" }, { name: "Bleu nuit", hex: "#1F2A44" }, { name: "Bleu royal", hex: "#1E3A8A" }, { name: "Bordeaux", hex: "#6B1F2A" },
  { name: "Terracotta", hex: "#B5522B" }, { name: "Olive", hex: "#5C6B3A" }, { name: "Cognac", hex: "#8A4B2A" }, { name: "Cacao", hex: "#382B23" },
];

type Props = { value: ExtendedProductFields; onChange: (next: ExtendedProductFields) => void };

/**
 * Champs catalogue ajoutes par la refonte : categorie commerciale, type,
 * disponibilite, tailles libres, couleurs, matieres, entretien, details,
 * collections, SEO. Partage par la creation et l'edition de produit.
 */
export default function ProductExtendedFields({ value, onChange }: Props) {
  const [categories, setCategories] = useState<{ _id: string; name: string; type: string; parentId?: string | null }[]>([]);
  const [collections, setCollections] = useState<{ _id: string; name: string }[]>([]);

  useEffect(() => {
    adminGet<{ data: typeof categories }>("/api/categories?all=true").then((r) => setCategories(r.data || [])).catch(() => {});
    adminGet<{ data: typeof collections }>("/api/collections?all=true").then((r) => setCollections(r.data || [])).catch(() => {});
  }, []);

  const set = <K extends keyof ExtendedProductFields>(key: K, v: ExtendedProductFields[K]) => onChange({ ...value, [key]: v });

  const onCategoryChange = (id: string) => {
    const category = categories.find((c) => c._id === id);
    // Le type suit la categorie choisie (chaussures -> pointures)
    onChange({ ...value, categoryId: id, productType: (category?.type as ExtendedProductFields["productType"]) || value.productType });
  };

  return (
    <>
      <Card title="Catalogue & disponibilité">
        <div className="grid sm:grid-cols-3 gap-4">
          <Field label="Catégorie commerciale" hint="Affichée dans le menu et les filtres. Créez-les dans Catalogue › Catégories.">
            <select value={value.categoryId} onChange={(e) => onCategoryChange(e.target.value)} className={inputClass}>
              <option value="">— Aucune —</option>
              {categories.map((c) => (
                <option key={c._id} value={c._id}>{c.parentId ? "↳ " : ""}{c.name}</option>
              ))}
            </select>
          </Field>
          <Field label="Type d’article" hint="Détermine le type de tailles proposées.">
            <select value={value.productType} onChange={(e) => set("productType", e.target.value as ExtendedProductFields["productType"])} className={inputClass}>
              <option value="vetement">Vêtement</option>
              <option value="chaussure">Chaussure</option>
              <option value="accessoire">Accessoire</option>
            </select>
          </Field>
          <Field label="Disponibilité">
            <select value={value.availability} onChange={(e) => set("availability", e.target.value as ExtendedProductFields["availability"])} className={inputClass}>
              <option value="immediate">Disponible immédiatement (stock)</option>
              <option value="on_order">Confectionné à la commande</option>
              <option value="custom">Sur mesure uniquement</option>
            </select>
          </Field>
        </div>
        <div className="mt-4">
          <Toggle checked={value.isFeatured} onChange={(v) => set("isFeatured", v)} label="Mettre en avant" hint="Apparaît dans « La sélection de la maison » sur l’accueil." />
        </div>
      </Card>

      <Card title={value.productType === "chaussure" ? "Pointures" : "Tailles libres"}>
        <p className="text-xs text-stone-500 mb-3">
          {value.productType === "chaussure"
            ? "Pointures disponibles (EU). Les tailles S–XXL ci-dessus ne s’appliquent pas aux chaussures."
            : "Tailles en plus des standards S–XXL : taille unique, enfant, tour de tête…"}
        </p>
        <TagInput value={value.sizes} onChange={(v) => set("sizes", v)} placeholder="Ajouter une taille puis Entrée" suggestions={SIZE_PRESETS[value.productType]} />
      </Card>

      <Card
        title="Couleurs"
        action={
          <button type="button" onClick={() => set("colors", [...value.colors, { name: "", hex: "#111111" }])} className="text-sm text-stone-700 hover:text-stone-900 font-medium">
            + Ajouter
          </button>
        }
      >
        <div className="space-y-2">
          {value.colors.map((color, index) => (
            <div key={index} className="flex items-center gap-2">
              <input type="color" value={color.hex} onChange={(e) => set("colors", value.colors.map((c, i) => (i === index ? { ...c, hex: e.target.value } : c)))} className="w-10 h-10 rounded border border-stone-200 p-0.5 bg-white" aria-label="Teinte" />
              <input type="text" value={color.name} onChange={(e) => set("colors", value.colors.map((c, i) => (i === index ? { ...c, name: e.target.value } : c)))} placeholder="Nom (ex. Bleu nuit)" className={inputClass} />
              <button type="button" onClick={() => set("colors", value.colors.filter((_, i) => i !== index))} className="p-2 text-red-500 hover:bg-red-50 rounded-lg" aria-label="Retirer">×</button>
            </div>
          ))}
          {value.colors.length === 0 && <p className="text-sm text-stone-500">Aucune couleur : le client n’aura pas à en choisir.</p>}
        </div>
        <div className="flex flex-wrap gap-1.5 mt-3">
          {COLOR_PRESETS.filter((p) => !value.colors.some((c) => c.name === p.name)).map((p) => (
            <button key={p.name} type="button" onClick={() => set("colors", [...value.colors, p])} className="inline-flex items-center gap-1.5 px-2 py-0.5 text-xs border border-stone-200 rounded-full text-stone-600 hover:border-stone-400">
              <span className="w-3 h-3 rounded-full border border-black/10" style={{ backgroundColor: p.hex }} /> {p.name}
            </button>
          ))}
        </div>
      </Card>

      <Card title="Matières, entretien & détails">
        <div className="space-y-4">
          <Field label="Accroche courte" hint="Une phrase sous le titre de la fiche (300 caractères max).">
            <input type="text" maxLength={300} value={value.shortDescription} onChange={(e) => set("shortDescription", e.target.value)} className={inputClass} />
          </Field>
          <Field label="Matières">
            <TagInput value={value.materials} onChange={(v) => set("materials", v)} placeholder="Ajouter une matière puis Entrée" suggestions={MATERIAL_PRESETS} />
          </Field>
          <Field label="Conseils d’entretien">
            <textarea rows={2} value={value.careInstructions} onChange={(e) => set("careInstructions", e.target.value)} className={inputClass} placeholder="Nettoyage à sec recommandé. Repassage doux sur l’envers." />
          </Field>
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-sm font-medium text-stone-700">Détails (coupe, doublure, origine…)</span>
              <button type="button" onClick={() => set("details", [...value.details, { label: "", value: "" }])} className="text-sm text-stone-700 font-medium">+ Ajouter</button>
            </div>
            <div className="space-y-2">
              {value.details.map((d, index) => (
                <div key={index} className="flex gap-2">
                  <input type="text" value={d.label} onChange={(e) => set("details", value.details.map((x, i) => (i === index ? { ...x, label: e.target.value } : x)))} placeholder="Libellé" className={inputClass} />
                  <input type="text" value={d.value} onChange={(e) => set("details", value.details.map((x, i) => (i === index ? { ...x, value: e.target.value } : x)))} placeholder="Valeur" className={inputClass} />
                  <button type="button" onClick={() => set("details", value.details.filter((_, i) => i !== index))} className="p-2 text-red-500 hover:bg-red-50 rounded-lg" aria-label="Retirer">×</button>
                </div>
              ))}
            </div>
          </div>
          <Field label="Mots-clés (recherche interne)">
            <TagInput value={value.tags} onChange={(v) => set("tags", v)} placeholder="mariage, tabaski, bazin…" />
          </Field>
          <Field label="Vidéo (URL mp4 ou Cloudinary)" hint="Facultatif : affichée dans la galerie à terme.">
            <input type="url" value={value.videoUrl} onChange={(e) => set("videoUrl", e.target.value)} className={inputClass} />
          </Field>
        </div>
      </Card>

      <Card title="Collections">
        {collections.length === 0 ? (
          <p className="text-sm text-stone-500">Aucune collection. Créez-en dans Catalogue › Collections.</p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {collections.map((c) => {
              const active = value.collectionIds.includes(c._id);
              return (
                <button key={c._id} type="button" onClick={() => set("collectionIds", active ? value.collectionIds.filter((id) => id !== c._id) : [...value.collectionIds, c._id])} className={`px-3 py-1.5 text-sm rounded-full border transition-colors ${active ? "bg-stone-900 text-white border-stone-900" : "border-stone-200 text-stone-600 hover:border-stone-400"}`}>
                  {c.name}
                </button>
              );
            })}
          </div>
        )}
      </Card>

      <Card title="Référencement (SEO)">
        <div className="grid sm:grid-cols-2 gap-4">
          <Field label="Titre SEO" hint={`${value.seoTitle.length}/160 — vide : généré depuis le nom.`}>
            <input type="text" maxLength={160} value={value.seoTitle} onChange={(e) => set("seoTitle", e.target.value)} className={inputClass} />
          </Field>
          <Field label="Description SEO" hint={`${value.seoDescription.length}/320`}>
            <textarea rows={2} maxLength={320} value={value.seoDescription} onChange={(e) => set("seoDescription", e.target.value)} className={inputClass} />
          </Field>
        </div>
      </Card>
    </>
  );
}
