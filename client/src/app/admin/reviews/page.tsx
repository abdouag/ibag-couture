"use client";

import { useCallback, useEffect, useState } from "react";
import { adminDelete, adminGet, adminPost, adminPut } from "@/lib/adminApi";
import { Badge, Card, DangerButton, Field, inputClass, Modal, Notice, PrimaryButton, SecondaryButton, Toggle } from "@/components/admin/ui";

type Review = {
  _id: string;
  authorName: string;
  authorCity?: string | null;
  rating: number;
  title?: string | null;
  content: string;
  source: string;
  orderNumber?: string | null;
  productId?: string | null;
  product?: { _id: string; name: string } | null;
  isApproved: boolean;
  isFeatured: boolean;
  createdAt: string;
};

const SOURCES = [
  { value: "whatsapp", label: "Reçu sur WhatsApp" },
  { value: "instagram", label: "Reçu sur Instagram" },
  { value: "google", label: "Avis Google" },
  { value: "atelier", label: "Recueilli à l’atelier" },
  { value: "site", label: "Déposé sur le site" },
];

export default function AdminReviewsPage() {
  const [items, setItems] = useState<Review[]>([]);
  const [filter, setFilter] = useState<"pending" | "approved" | "all">("pending");
  const [products, setProducts] = useState<{ _id: string; name: string }[]>([]);
  const [creating, setCreating] = useState<Partial<Review> | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const query = filter === "all" ? "" : `?approved=${filter === "approved"}`;
      const res = await adminGet<{ data: Review[] }>(`/api/reviews/admin${query}`);
      setItems(res.data);
    } catch (e) {
      setError((e as Error).message);
    }
  }, [filter]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    adminGet<{ data: { _id: string; name: string }[] }>("/api/products?limit=200&sort=name").then((r) => setProducts(r.data)).catch(() => {});
  }, []);

  const update = async (review: Review, patch: Partial<Review>) => {
    try {
      await adminPut(`/api/reviews/${review._id}`, patch);
      await load();
    } catch (e) {
      setError((e as Error).message);
    }
  };

  const remove = async (review: Review) => {
    if (!confirm("Supprimer cet avis ?")) return;
    await adminDelete(`/api/reviews/${review._id}`);
    await load();
  };

  const create = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!creating) return;
    setSaving(true);
    setError(null);
    try {
      await adminPost("/api/reviews/admin", { ...creating, productId: creating.productId || null });
      setCreating(null);
      await load();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold text-stone-900">Avis clients</h2>
          <p className="text-sm text-stone-500">Seuls les avis approuvés sont publiés. Saisissez ici les retours réels reçus hors site (WhatsApp, Instagram…) en indiquant leur source.</p>
        </div>
        <PrimaryButton onClick={() => setCreating({ authorName: "", authorCity: "", rating: 5, title: "", content: "", source: "whatsapp", productId: "", isApproved: true, isFeatured: false })}>+ Saisir un avis reçu</PrimaryButton>
      </div>
      {error && <Notice kind="error">{error}</Notice>}
      <Notice>Ne publiez jamais un avis qui n’a pas été réellement formulé par un client : c’est trompeur pour les acheteurs et interdit par les plateformes publicitaires.</Notice>

      <div className="flex gap-2">
        {(["pending", "approved", "all"] as const).map((f) => (
          <button key={f} type="button" onClick={() => setFilter(f)} className={`px-3 py-1.5 text-sm rounded-full border ${filter === f ? "bg-stone-900 text-white border-stone-900" : "border-stone-200 text-stone-600"}`}>
            {f === "pending" ? "À valider" : f === "approved" ? "Publiés" : "Tous"}
          </button>
        ))}
      </div>

      <Card>
        {items.length === 0 ? (
          <p className="text-sm text-stone-500">Aucun avis dans cette vue.</p>
        ) : (
          <ul className="divide-y divide-stone-100">
            {items.map((r) => (
              <li key={r._id} className="py-4 flex flex-col sm:flex-row gap-4">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-amber-500 text-sm">{"★".repeat(r.rating)}{"☆".repeat(5 - r.rating)}</span>
                    <span className="font-medium text-stone-900">{r.authorName}</span>
                    {r.authorCity && <span className="text-xs text-stone-500">· {r.authorCity}</span>}
                    <Badge>{SOURCES.find((s) => s.value === r.source)?.label || r.source}</Badge>
                    {r.orderNumber && <Badge tone="blue">{r.orderNumber}</Badge>}
                    {r.isApproved ? <Badge tone="green">Publié</Badge> : <Badge tone="amber">En attente</Badge>}
                    {r.isFeatured && <Badge tone="amber">Accueil</Badge>}
                  </div>
                  {r.title && <p className="text-sm font-medium text-stone-800 mt-1">{r.title}</p>}
                  <p className="text-sm text-stone-600 mt-1">{r.content}</p>
                  <p className="text-xs text-stone-400 mt-1">{r.product?.name ? `${r.product.name} · ` : ""}{new Date(r.createdAt).toLocaleDateString("fr-FR")}</p>
                </div>
                <div className="flex sm:flex-col gap-2 flex-shrink-0">
                  {r.isApproved ? (
                    <SecondaryButton type="button" onClick={() => update(r, { isApproved: false, isFeatured: false })} className="!py-1.5 !px-3">Dépublier</SecondaryButton>
                  ) : (
                    <PrimaryButton type="button" onClick={() => update(r, { isApproved: true })} className="!py-1.5 !px-3">Publier</PrimaryButton>
                  )}
                  {r.isApproved && (
                    <SecondaryButton type="button" onClick={() => update(r, { isFeatured: !r.isFeatured })} className="!py-1.5 !px-3">{r.isFeatured ? "Retirer de l’accueil" : "Mettre sur l’accueil"}</SecondaryButton>
                  )}
                  <DangerButton type="button" onClick={() => remove(r)}>Supprimer</DangerButton>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>

      {creating && (
        <Modal title="Saisir un avis reçu" onClose={() => setCreating(null)}>
          <form onSubmit={create} className="space-y-4">
            <div className="grid sm:grid-cols-2 gap-4">
              <Field label="Nom du client *"><input required value={creating.authorName || ""} onChange={(e) => setCreating({ ...creating, authorName: e.target.value })} className={inputClass} /></Field>
              <Field label="Ville"><input value={creating.authorCity || ""} onChange={(e) => setCreating({ ...creating, authorCity: e.target.value })} className={inputClass} /></Field>
              <Field label="Source *">
                <select value={creating.source} onChange={(e) => setCreating({ ...creating, source: e.target.value })} className={inputClass}>
                  {SOURCES.filter((s) => s.value !== "site").map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
                </select>
              </Field>
              <Field label="Note *">
                <select value={creating.rating} onChange={(e) => setCreating({ ...creating, rating: Number(e.target.value) })} className={inputClass}>
                  {[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{n} / 5</option>)}
                </select>
              </Field>
              <Field label="Produit concerné" className="sm:col-span-2">
                <select value={creating.productId || ""} onChange={(e) => setCreating({ ...creating, productId: e.target.value })} className={inputClass}>
                  <option value="">— Général —</option>
                  {products.map((p) => <option key={p._id} value={p._id}>{p.name}</option>)}
                </select>
              </Field>
            </div>
            <Field label="Titre"><input value={creating.title || ""} onChange={(e) => setCreating({ ...creating, title: e.target.value })} className={inputClass} /></Field>
            <Field label="Avis (texte exact du client) *"><textarea required rows={4} value={creating.content || ""} onChange={(e) => setCreating({ ...creating, content: e.target.value })} className={inputClass} /></Field>
            <div className="grid sm:grid-cols-2 gap-4">
              <Toggle checked={creating.isApproved ?? true} onChange={(v) => setCreating({ ...creating, isApproved: v })} label="Publier immédiatement" />
              <Toggle checked={creating.isFeatured ?? false} onChange={(v) => setCreating({ ...creating, isFeatured: v })} label="Afficher sur l’accueil" />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <SecondaryButton type="button" onClick={() => setCreating(null)}>Annuler</SecondaryButton>
              <PrimaryButton type="submit" loading={saving}>Enregistrer</PrimaryButton>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
