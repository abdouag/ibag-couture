"use client";

import { useCallback, useEffect, useState } from "react";
import ImageUpload from "@/components/admin/ImageUpload";
import { adminDelete, adminGet, adminPost, adminPut } from "@/lib/adminApi";
import { Badge, Card, DangerButton, Field, inputClass, Notice, PrimaryButton, SecondaryButton, Toggle } from "@/components/admin/ui";
import type { PublicSettings, ShippingZone } from "@/lib/site";

type Settings = Omit<PublicSettings, "payments"> & {
  payments: {
    depositPercent: number;
    methods: Record<string, { enabled: boolean; label: string; instructions: string }>;
  };
};

type Tab = "announcement" | "hero" | "homepage" | "store" | "social" | "payments" | "shipping" | "seo";

const TABS: { key: Tab; label: string }[] = [
  { key: "announcement", label: "Bandeau" },
  { key: "hero", label: "Hero" },
  { key: "homepage", label: "Sections accueil" },
  { key: "store", label: "Boutique" },
  { key: "social", label: "Réseaux & Instagram" },
  { key: "payments", label: "Paiement" },
  { key: "shipping", label: "Livraison" },
  { key: "seo", label: "SEO & marketing" },
];

const SECTION_LABELS: Record<string, string> = {
  categories: "Nos univers (catégories)",
  showcases: "Rails par catégorie (onglets + bannières)",
  new: "Nouveautés",
  bestsellers: "Incontournables / sélection",
  collections: "Collections du moment",
  look: "Shop the look",
  craft: "L’art du détail",
  custom: "Service sur mesure",
  house: "Notre maison",
  reviews: "Avis clients",
  instagram: "Galerie Instagram",
};

const METHOD_LABELS: Record<string, string> = { wave: "Wave", orange_money: "Orange Money", carte: "Carte bancaire", especes: "Paiement à la livraison", atelier: "Paiement en atelier" };

export default function AdminSettingsPage() {
  const [settings, setSettings] = useState<Settings | null>(null);
  const [tab, setTab] = useState<Tab>("announcement");
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [zones, setZones] = useState<ShippingZone[]>([]);

  const load = useCallback(async () => {
    try {
      const [res, z] = await Promise.all([adminGet<{ data: Settings }>("/api/settings"), adminGet<{ data: ShippingZone[] }>("/api/shipping-zones?all=true")]);
      setSettings(res.data);
      setZones(z.data);
    } catch (e) {
      setError((e as Error).message);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const save = async (key: keyof Settings) => {
    if (!settings) return;
    setSaving(true);
    setError(null);
    setMessage(null);
    try {
      await adminPut(`/api/settings/${key}`, settings[key]);
      setMessage("Enregistré. Le site se met à jour sous une minute.");
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const update = <K extends keyof Settings>(key: K, patch: Partial<Settings[K]>) =>
    setSettings((s) => (s ? { ...s, [key]: { ...s[key], ...patch } } : s));

  if (!settings) return <p className="text-sm text-stone-500">{error || "Chargement…"}</p>;

  const SaveBar = ({ k }: { k: keyof Settings }) => (
    <div className="flex items-center justify-end gap-3 pt-2">
      {message && <span className="text-sm text-green-700">{message}</span>}
      {error && <span className="text-sm text-red-600">{error}</span>}
      <PrimaryButton type="button" loading={saving} onClick={() => save(k)}>Enregistrer</PrimaryButton>
    </div>
  );

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div>
        <h2 className="text-xl font-semibold text-stone-900">Réglages du site</h2>
        <p className="text-sm text-stone-500">Tout ce que le client voit sans passer par une fiche produit : bandeau, hero, sections de l’accueil, coordonnées, paiement, livraison, SEO.</p>
      </div>

      <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-hide">
        {TABS.map((t) => (
          <button key={t.key} type="button" onClick={() => { setTab(t.key); setMessage(null); setError(null); }} className={`px-3.5 py-2 text-sm rounded-full border whitespace-nowrap ${tab === t.key ? "bg-stone-900 text-white border-stone-900" : "border-stone-200 text-stone-600 hover:border-stone-400"}`}>
            {t.label}
          </button>
        ))}
      </div>

      {tab === "announcement" && (
        <Card title="Bandeau d’annonce">
          <div className="space-y-4">
            <Toggle checked={settings.announcement.enabled} onChange={(v) => update("announcement", { enabled: v })} label="Afficher le bandeau" />
            <Field label="Texte"><input value={settings.announcement.text} onChange={(e) => update("announcement", { text: e.target.value })} className={inputClass} /></Field>
            <div className="grid sm:grid-cols-2 gap-4">
              <Field label="Lien (facultatif)"><input value={settings.announcement.link} onChange={(e) => update("announcement", { link: e.target.value })} className={inputClass} placeholder="/collections/ceremonie" /></Field>
              <Field label="Libellé du lien"><input value={settings.announcement.linkLabel} onChange={(e) => update("announcement", { linkLabel: e.target.value })} className={inputClass} placeholder="Découvrir" /></Field>
            </div>
            <SaveBar k="announcement" />
          </div>
        </Card>
      )}

      {tab === "hero" && (
        <Card title="Hero de l’accueil">
          <div className="space-y-4">
            <div className="grid sm:grid-cols-3 gap-4">
              <Field label="Média">
                <select value={settings.hero.mode} onChange={(e) => update("hero", { mode: e.target.value as Settings["hero"]["mode"] })} className={inputClass}>
                  <option value="images">Images choisies</option>
                  <option value="products">Photos des produits (automatique)</option>
                  <option value="video">Vidéo</option>
                </select>
              </Field>
              <Field label="Surtitre"><input value={settings.hero.eyebrow} onChange={(e) => update("hero", { eyebrow: e.target.value })} className={inputClass} /></Field>
              <Field label="Vidéo (URL mp4)"><input value={settings.hero.videoUrl} onChange={(e) => update("hero", { videoUrl: e.target.value })} className={inputClass} placeholder="https://res.cloudinary.com/.../video.mp4" /></Field>
            </div>
            <Field label="Titre" hint="Un retour à la ligne passe la suite en italique."><textarea rows={2} value={settings.hero.title} onChange={(e) => update("hero", { title: e.target.value })} className={inputClass} /></Field>
            <Field label="Sous-titre"><input value={settings.hero.subtitle} onChange={(e) => update("hero", { subtitle: e.target.value })} className={inputClass} /></Field>
            <div className="grid sm:grid-cols-2 gap-4">
              <Field label="Bouton principal"><div className="flex gap-2"><input value={settings.hero.primaryCta.label} onChange={(e) => update("hero", { primaryCta: { ...settings.hero.primaryCta, label: e.target.value } })} className={inputClass} placeholder="Libellé" /><input value={settings.hero.primaryCta.href} onChange={(e) => update("hero", { primaryCta: { ...settings.hero.primaryCta, href: e.target.value } })} className={inputClass} placeholder="/collections" /></div></Field>
              <Field label="Bouton secondaire"><div className="flex gap-2"><input value={settings.hero.secondaryCta.label} onChange={(e) => update("hero", { secondaryCta: { ...settings.hero.secondaryCta, label: e.target.value } })} className={inputClass} placeholder="Libellé" /><input value={settings.hero.secondaryCta.href} onChange={(e) => update("hero", { secondaryCta: { ...settings.hero.secondaryCta, href: e.target.value } })} className={inputClass} placeholder="/sur-mesure" /></div></Field>
            </div>
            <ImageList label="Images du hero (diaporama)" images={settings.hero.images} onChange={(images) => update("hero", { images })} hint="Portraits plein cadre, visage vers le haut. 1400 px de large minimum." />
            <SaveBar k="hero" />
          </div>
        </Card>
      )}

      {tab === "homepage" && (
        <div className="space-y-6">
          <Card title="Ordre et visibilité des sections">
            <ul className="divide-y divide-stone-100">
              {settings.homepage.sections.map((section, index) => (
                <li key={section.key} className="flex items-center gap-3 py-2.5">
                  <div className="flex flex-col">
                    <button type="button" disabled={index === 0} onClick={() => { const s = [...settings.homepage.sections]; [s[index - 1], s[index]] = [s[index], s[index - 1]]; update("homepage", { sections: s }); }} className="text-stone-400 hover:text-stone-900 disabled:opacity-20 leading-none px-1">▲</button>
                    <button type="button" disabled={index === settings.homepage.sections.length - 1} onClick={() => { const s = [...settings.homepage.sections]; [s[index + 1], s[index]] = [s[index], s[index + 1]]; update("homepage", { sections: s }); }} className="text-stone-400 hover:text-stone-900 disabled:opacity-20 leading-none px-1">▼</button>
                  </div>
                  <span className="flex-1 text-sm text-stone-800">{SECTION_LABELS[section.key] || section.key}</span>
                  <Toggle checked={section.enabled} onChange={(v) => update("homepage", { sections: settings.homepage.sections.map((s) => (s.key === section.key ? { ...s, enabled: v } : s)) })} label={section.enabled ? "Visible" : "Masquée"} />
                </li>
              ))}
            </ul>
            <p className="text-xs text-stone-500 mt-3">Une section sans contenu réel (pas d’avis approuvé, pas de post Instagram, pas de produit) reste masquée même si elle est activée.</p>
          </Card>

          <Card title="Shop the look">
            <div className="space-y-4">
              <div className="grid sm:grid-cols-2 gap-4">
                <Field label="Titre"><input value={settings.homepage.look.title} onChange={(e) => update("homepage", { look: { ...settings.homepage.look, title: e.target.value } })} className={inputClass} /></Field>
                <Field label="Produits (slugs, séparés par des virgules)" hint="Au moins 2 pour afficher la section."><input value={settings.homepage.look.productSlugs.join(", ")} onChange={(e) => update("homepage", { look: { ...settings.homepage.look, productSlugs: e.target.value.split(",").map((s) => s.trim()).filter(Boolean) } })} className={inputClass} placeholder="costume-trois-pieces, mocassins-cuir" /></Field>
              </div>
              <Field label="Texte"><textarea rows={2} value={settings.homepage.look.text} onChange={(e) => update("homepage", { look: { ...settings.homepage.look, text: e.target.value } })} className={inputClass} /></Field>
              <Field label="Photo de la silhouette"><ImageUpload currentImage={settings.homepage.look.image || undefined} onImageUploaded={(url) => update("homepage", { look: { ...settings.homepage.look, image: url } })} onImageRemoved={() => update("homepage", { look: { ...settings.homepage.look, image: "" } })} /></Field>
            </div>
          </Card>

          <Card title="L’art du détail">
            <div className="space-y-4">
              <Field label="Titre"><input value={settings.homepage.craft.title} onChange={(e) => update("homepage", { craft: { ...settings.homepage.craft, title: e.target.value } })} className={inputClass} /></Field>
              <Field label="Texte"><textarea rows={3} value={settings.homepage.craft.text} onChange={(e) => update("homepage", { craft: { ...settings.homepage.craft, text: e.target.value } })} className={inputClass} /></Field>
              <ImageList label="Trois gros plans" images={settings.homepage.craft.images} onChange={(images) => update("homepage", { craft: { ...settings.homepage.craft, images } })} max={3} />
              <div className="grid sm:grid-cols-3 gap-3">
                {settings.homepage.craft.points.map((point, i) => (
                  <div key={i} className="space-y-2 border border-stone-200 rounded-lg p-3">
                    <input value={point.title} onChange={(e) => update("homepage", { craft: { ...settings.homepage.craft, points: settings.homepage.craft.points.map((p, j) => (j === i ? { ...p, title: e.target.value } : p)) } })} className={inputClass} placeholder="Titre" />
                    <textarea rows={2} value={point.text} onChange={(e) => update("homepage", { craft: { ...settings.homepage.craft, points: settings.homepage.craft.points.map((p, j) => (j === i ? { ...p, text: e.target.value } : p)) } })} className={inputClass} placeholder="Texte" />
                  </div>
                ))}
              </div>
            </div>
          </Card>

          <Card title="Service sur mesure & Notre maison">
            <div className="grid lg:grid-cols-2 gap-6">
              <div className="space-y-3">
                <p className="text-sm font-medium text-stone-800">Sur mesure</p>
                <input value={settings.homepage.custom.title} onChange={(e) => update("homepage", { custom: { ...settings.homepage.custom, title: e.target.value } })} className={inputClass} placeholder="Titre" />
                <textarea rows={3} value={settings.homepage.custom.text} onChange={(e) => update("homepage", { custom: { ...settings.homepage.custom, text: e.target.value } })} className={inputClass} placeholder="Texte" />
                <ImageUpload currentImage={settings.homepage.custom.image || undefined} onImageUploaded={(url) => update("homepage", { custom: { ...settings.homepage.custom, image: url } })} onImageRemoved={() => update("homepage", { custom: { ...settings.homepage.custom, image: "" } })} />
              </div>
              <div className="space-y-3">
                <p className="text-sm font-medium text-stone-800">Notre maison</p>
                <input value={settings.homepage.house.title} onChange={(e) => update("homepage", { house: { ...settings.homepage.house, title: e.target.value } })} className={inputClass} placeholder="Titre" />
                <textarea rows={5} value={settings.homepage.house.text} onChange={(e) => update("homepage", { house: { ...settings.homepage.house, text: e.target.value } })} className={inputClass} placeholder="Histoire de la maison" />
                <ImageUpload currentImage={settings.homepage.house.image || undefined} onImageUploaded={(url) => update("homepage", { house: { ...settings.homepage.house, image: url } })} onImageRemoved={() => update("homepage", { house: { ...settings.homepage.house, image: "" } })} />
              </div>
            </div>
            <SaveBar k="homepage" />
          </Card>
        </div>
      )}

      {tab === "store" && (
        <Card title="Coordonnées de la maison">
          <div className="grid sm:grid-cols-2 gap-4">
            <Field label="Nom"><input value={settings.store.name} onChange={(e) => update("store", { name: e.target.value })} className={inputClass} /></Field>
            <Field label="Téléphone affiché"><input value={settings.store.phone} onChange={(e) => update("store", { phone: e.target.value })} className={inputClass} /></Field>
            <Field label="Numéro WhatsApp (chiffres, indicatif inclus)" hint="Utilisé pour tous les boutons WhatsApp et comme numéro de paiement mobile."><input value={settings.store.whatsapp} onChange={(e) => update("store", { whatsapp: e.target.value.replace(/\D/g, "") })} className={inputClass} /></Field>
            <Field label="Email"><input value={settings.store.email} onChange={(e) => update("store", { email: e.target.value })} className={inputClass} /></Field>
            <Field label="Adresse"><input value={settings.store.address} onChange={(e) => update("store", { address: e.target.value })} className={inputClass} /></Field>
            <Field label="Horaires"><input value={settings.store.hours} onChange={(e) => update("store", { hours: e.target.value })} className={inputClass} /></Field>
            <Field label="Lien Google Maps" className="sm:col-span-2"><input value={settings.store.mapsUrl} onChange={(e) => update("store", { mapsUrl: e.target.value })} className={inputClass} /></Field>
          </div>
          <SaveBar k="store" />
        </Card>
      )}

      {tab === "social" && (
        <Card title="Réseaux sociaux & galerie Instagram">
          <div className="space-y-4">
            <div className="grid sm:grid-cols-3 gap-4">
              <Field label="Instagram"><input value={settings.social.instagram} onChange={(e) => update("social", { instagram: e.target.value })} className={inputClass} /></Field>
              <Field label="Facebook"><input value={settings.social.facebook} onChange={(e) => update("social", { facebook: e.target.value })} className={inputClass} /></Field>
              <Field label="TikTok"><input value={settings.social.tiktok} onChange={(e) => update("social", { tiktok: e.target.value })} className={inputClass} /></Field>
            </div>
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-medium text-stone-700">Publications Instagram (image + lien du post réel)</span>
                <SecondaryButton type="button" onClick={() => update("social", { instagramPosts: [...settings.social.instagramPosts, { image: "", href: "", alt: "" }] })} className="!py-1.5">+ Ajouter</SecondaryButton>
              </div>
              <div className="grid sm:grid-cols-2 gap-3">
                {settings.social.instagramPosts.map((post, i) => (
                  <div key={i} className="border border-stone-200 rounded-lg p-3 space-y-2">
                    <ImageUpload currentImage={post.image || undefined} onImageUploaded={(url) => update("social", { instagramPosts: settings.social.instagramPosts.map((p, j) => (j === i ? { ...p, image: url } : p)) })} onImageRemoved={() => update("social", { instagramPosts: settings.social.instagramPosts.map((p, j) => (j === i ? { ...p, image: "" } : p)) })} />
                    <input value={post.href} onChange={(e) => update("social", { instagramPosts: settings.social.instagramPosts.map((p, j) => (j === i ? { ...p, href: e.target.value } : p)) })} className={inputClass} placeholder="https://www.instagram.com/p/…" />
                    <div className="flex justify-end"><DangerButton type="button" onClick={() => update("social", { instagramPosts: settings.social.instagramPosts.filter((_, j) => j !== i) })}>Retirer</DangerButton></div>
                  </div>
                ))}
              </div>
              {settings.social.instagramPosts.length === 0 && <p className="text-xs text-stone-500">Aucune publication : la galerie n’apparaît pas sur l’accueil.</p>}
            </div>
            <SaveBar k="social" />
          </div>
        </Card>
      )}

      {tab === "payments" && (
        <Card title="Modes de paiement">
          <div className="space-y-5">
            <Notice>Sans prestataire de paiement configuré côté serveur, Wave et Orange Money fonctionnent en « instructions » : le client reçoit votre numéro et sa référence, vous confirmez la réception dans la commande. Aucun paiement n’est jamais marqué réglé automatiquement.</Notice>
            <Field label="Acompte à la commande (%)" hint="0 = pas d’acompte. Le solde se règle à la livraison."><input type="number" min={0} max={100} value={settings.payments.depositPercent} onChange={(e) => update("payments", { depositPercent: Number(e.target.value) })} className={`${inputClass} !w-32`} /></Field>
            <div className="space-y-3">
              {Object.entries(settings.payments.methods).map(([key, method]) => (
                <div key={key} className="border border-stone-200 rounded-lg p-4 space-y-3">
                  <div className="flex items-center justify-between gap-3">
                    <Toggle checked={method.enabled} onChange={(v) => update("payments", { methods: { ...settings.payments.methods, [key]: { ...method, enabled: v } } })} label={METHOD_LABELS[key] || key} />
                    {["wave", "orange_money", "carte"].includes(key) && <Badge tone="amber">Instructions (pas de prestataire)</Badge>}
                  </div>
                  {method.enabled && (
                    <div className="grid sm:grid-cols-[200px_1fr] gap-3">
                      <input value={method.label} onChange={(e) => update("payments", { methods: { ...settings.payments.methods, [key]: { ...method, label: e.target.value } } })} className={inputClass} placeholder="Libellé" />
                      <input value={method.instructions} onChange={(e) => update("payments", { methods: { ...settings.payments.methods, [key]: { ...method, instructions: e.target.value } } })} className={inputClass} placeholder="Instructions affichées au client" />
                    </div>
                  )}
                </div>
              ))}
            </div>
            <SaveBar k="payments" />
          </div>
        </Card>
      )}

      {tab === "shipping" && (
        <div className="space-y-6">
          <Card title="Options de livraison">
            <div className="grid sm:grid-cols-2 gap-4">
              <Toggle checked={settings.shipping.enabled} onChange={(v) => update("shipping", { enabled: v })} label="Livraison à domicile" />
              <Toggle checked={settings.shipping.pickupEnabled} onChange={(v) => update("shipping", { pickupEnabled: v })} label="Retrait à l’atelier" />
              <Field label="Libellé du retrait"><input value={settings.shipping.pickupLabel} onChange={(e) => update("shipping", { pickupLabel: e.target.value })} className={inputClass} /></Field>
              <Field label="Note affichée au checkout"><input value={settings.shipping.note} onChange={(e) => update("shipping", { note: e.target.value })} className={inputClass} /></Field>
            </div>
            <SaveBar k="shipping" />
          </Card>
          <ZonesCard zones={zones} onChange={load} />
        </div>
      )}

      {tab === "seo" && (
        <div className="space-y-6">
          <Card title="Référencement">
            <div className="space-y-4">
              <Field label="Titre du site" hint={`${settings.seo.siteTitle.length}/70 recommandé`}><input value={settings.seo.siteTitle} onChange={(e) => update("seo", { siteTitle: e.target.value })} className={inputClass} /></Field>
              <Field label="Description" hint={`${settings.seo.siteDescription.length}/160 recommandé`}><textarea rows={2} value={settings.seo.siteDescription} onChange={(e) => update("seo", { siteDescription: e.target.value })} className={inputClass} /></Field>
              <Field label="Image de partage (1200×630)"><ImageUpload currentImage={settings.seo.ogImage || undefined} onImageUploaded={(url) => update("seo", { ogImage: url })} onImageRemoved={() => update("seo", { ogImage: "" })} /></Field>
              <SaveBar k="seo" />
            </div>
          </Card>
          <Card title="Mesure d’audience & publicité">
            <div className="space-y-4">
              <Notice>Les scripts ne se chargent qu’après consentement du visiteur (bandeau cookies). Aucun identifiant ici n’est secret.</Notice>
              <div className="grid sm:grid-cols-2 gap-4">
                <Field label="Google Analytics 4 (G-XXXXXXX)"><input value={settings.marketing.ga4Id} onChange={(e) => update("marketing", { ga4Id: e.target.value.trim() })} className={inputClass} placeholder="G-" /></Field>
                <Field label="Meta Pixel ID"><input value={settings.marketing.metaPixelId} onChange={(e) => update("marketing", { metaPixelId: e.target.value.trim() })} className={inputClass} /></Field>
              </div>
              <Toggle checked={settings.marketing.abandonedCartEnabled} onChange={(v) => update("marketing", { abandonedCartEnabled: v })} label="Proposer la relance de panier" hint="Case à cocher facultative au checkout ; les paniers apparaissent dans « Paniers abandonnés »." />
              <SaveBar k="marketing" />
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}

function ImageList({ label, images, onChange, max = 6, hint }: { label: string; images: string[]; onChange: (images: string[]) => void; max?: number; hint?: string }) {
  return (
    <div>
      <div className="flex items-center justify-between mb-2">
        <span className="text-sm font-medium text-stone-700">{label} ({images.length}/{max})</span>
        {images.length < max && <SecondaryButton type="button" onClick={() => onChange([...images, ""])} className="!py-1.5">+ Ajouter</SecondaryButton>}
      </div>
      {hint && <p className="text-xs text-stone-500 mb-2">{hint}</p>}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        {images.map((img, i) => (
          <div key={i} className="border border-stone-200 rounded-lg p-2 space-y-2">
            <ImageUpload currentImage={img || undefined} onImageUploaded={(url) => onChange(images.map((x, j) => (j === i ? url : x)))} onImageRemoved={() => onChange(images.filter((_, j) => j !== i))} />
            <div className="flex justify-between">
              <button type="button" disabled={i === 0} onClick={() => { const a = [...images]; [a[i - 1], a[i]] = [a[i], a[i - 1]]; onChange(a); }} className="text-xs text-stone-500 disabled:opacity-30">◀</button>
              <DangerButton type="button" onClick={() => onChange(images.filter((_, j) => j !== i))} className="!py-0.5">Retirer</DangerButton>
              <button type="button" disabled={i === images.length - 1} onClick={() => { const a = [...images]; [a[i + 1], a[i]] = [a[i], a[i + 1]]; onChange(a); }} className="text-xs text-stone-500 disabled:opacity-30">▶</button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function ZonesCard({ zones, onChange }: { zones: ShippingZone[]; onChange: () => void }) {
  const [draft, setDraft] = useState<Partial<ShippingZone & { isActive: boolean; sortOrder: number }> | null>(null);
  const [error, setError] = useState<string | null>(null);

  const save = async () => {
    if (!draft?.name || draft.fee == null) return;
    setError(null);
    try {
      const payload = { name: draft.name, description: draft.description || null, fee: Number(draft.fee), freeAbove: draft.freeAbove ? Number(draft.freeAbove) : null, delayText: draft.delayText || null, isActive: draft.isActive ?? true, sortOrder: draft.sortOrder ?? 0 };
      if (draft._id) await adminPut(`/api/shipping-zones/${draft._id}`, payload);
      else await adminPost("/api/shipping-zones", payload);
      setDraft(null);
      onChange();
    } catch (e) {
      setError((e as Error).message);
    }
  };

  const remove = async (zone: ShippingZone) => {
    if (!confirm(`Supprimer la zone « ${zone.name} » ?`)) return;
    await adminDelete(`/api/shipping-zones/${zone._id}`);
    onChange();
  };

  return (
    <Card title="Zones et tarifs de livraison" action={<SecondaryButton type="button" onClick={() => setDraft({ name: "", fee: 0, delayText: "", isActive: true, sortOrder: zones.length })}>+ Zone</SecondaryButton>}>
      {error && <Notice kind="error">{error}</Notice>}
      {zones.length === 0 && !draft && <p className="text-sm text-stone-500">Aucune zone : la livraison à domicile ne sera pas proposée au checkout. Ajoutez par exemple « Dakar », « Banlieue », « Régions ».</p>}
      <ul className="divide-y divide-stone-100">
        {zones.map((z) => (
          <li key={z._id} className="flex items-center gap-3 py-3">
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-stone-900">{z.name} {(z as ShippingZone & { isActive?: boolean }).isActive === false && <Badge tone="red">Inactive</Badge>}</p>
              <p className="text-xs text-stone-500">{[z.delayText, z.description, z.freeAbove != null ? `offerte dès ${z.freeAbove.toLocaleString("fr-FR")} F` : null].filter(Boolean).join(" · ")}</p>
            </div>
            <span className="text-sm text-stone-800 tabular-nums">{z.fee.toLocaleString("fr-FR")} FCFA</span>
            <SecondaryButton type="button" onClick={() => setDraft({ ...(z as ShippingZone & { isActive: boolean; sortOrder: number }) })} className="!py-1.5 !px-3">Modifier</SecondaryButton>
            <DangerButton type="button" onClick={() => remove(z)}>✕</DangerButton>
          </li>
        ))}
      </ul>
      {draft && (
        <div className="mt-4 border border-stone-200 rounded-lg p-4 grid sm:grid-cols-2 gap-3">
          <Field label="Nom *"><input value={draft.name || ""} onChange={(e) => setDraft({ ...draft, name: e.target.value })} className={inputClass} placeholder="Dakar centre" /></Field>
          <Field label="Tarif (FCFA) *"><input type="number" min={0} value={draft.fee ?? ""} onChange={(e) => setDraft({ ...draft, fee: Number(e.target.value) })} className={inputClass} /></Field>
          <Field label="Délai affiché"><input value={draft.delayText || ""} onChange={(e) => setDraft({ ...draft, delayText: e.target.value })} className={inputClass} placeholder="24 à 48h" /></Field>
          <Field label="Offerte à partir de (FCFA)"><input type="number" min={0} value={draft.freeAbove ?? ""} onChange={(e) => setDraft({ ...draft, freeAbove: e.target.value ? Number(e.target.value) : null })} className={inputClass} /></Field>
          <Field label="Description" className="sm:col-span-2"><input value={draft.description || ""} onChange={(e) => setDraft({ ...draft, description: e.target.value })} className={inputClass} placeholder="Plateau, Almadies, Mermoz…" /></Field>
          <Toggle checked={draft.isActive ?? true} onChange={(v) => setDraft({ ...draft, isActive: v })} label="Zone active" />
          <div className="flex justify-end gap-2">
            <SecondaryButton type="button" onClick={() => setDraft(null)}>Annuler</SecondaryButton>
            <PrimaryButton type="button" onClick={save}>Enregistrer</PrimaryButton>
          </div>
        </div>
      )}
    </Card>
  );
}
