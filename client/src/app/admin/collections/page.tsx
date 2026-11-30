"use client";

import { useCallback, useEffect, useState } from "react";
import ImageUpload from "@/components/admin/ImageUpload";
import { adminDelete, adminGet, adminPost, adminPut } from "@/lib/adminApi";
import { Badge, Card, DangerButton, Field, inputClass, Modal, Notice, PrimaryButton, SecondaryButton, Toggle } from "@/components/admin/ui";

type Collection = {
  _id: string;
  slug: string;
  name: string;
  subtitle?: string | null;
  description?: string | null;
  image?: string | null;
  coverImage?: string | null;
  isActive: boolean;
  isFeatured: boolean;
  sortOrder: number;
  seoTitle?: string | null;
  seoDescription?: string | null;
  productCount?: number;
};

type ProductLite = { _id: string; name: string; mainImage?: string | null; isActive: boolean };

const empty = (): Partial<Collection> & { productIds: string[] } => ({ name: "", subtitle: "", description: "", image: "", coverImage: "", isActive: true, isFeatured: false, sortOrder: 0, productIds: [] });

export default function AdminCollectionsPage() {
  const [items, setItems] = useState<Collection[]>([]);
  const [products, setProducts] = useState<ProductLite[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<(Partial<Collection> & { productIds: string[] }) | null>(null);
  const [search, setSearch] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const [cols, prods] = await Promise.all([
        adminGet<{ data: Collection[] }>("/api/collections?all=true"),
        adminGet<{ data: ProductLite[] }>("/api/products?limit=200&sort=name"),
      ]);
      setItems(cols.data);
      setProducts(prods.data);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const openEdit = async (collection: Collection) => {
    try {
      const res = await adminGet<{ data: ProductLite[] }>(`/api/collections/${collection._id}/products`);
      setEditing({ ...collection, productIds: res.data.map((p) => p._id) });
    } catch (e) {
      setError((e as Error).message);
    }
  };

  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!editing) return;
    setSaving(true);
    setError(null);
    try {
      const { _id, slug, productCount, ...payload } = editing;
      void slug;
      void productCount;
      if (_id) await adminPut(`/api/collections/${_id}`, payload);
      else await adminPost("/api/collections", payload);
      setMessage(_id ? "Collection mise à jour" : "Collection créée");
      setEditing(null);
      await load();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const remove = async (collection: Collection) => {
    if (!confirm(`Supprimer la collection « ${collection.name} » ? Les produits ne sont pas supprimés.`)) return;
    try {
      await adminDelete(`/api/collections/${collection._id}`);
      await load();
    } catch (e) {
      setError((e as Error).message);
    }
  };

  const filteredProducts = products.filter((p) => p.name.toLowerCase().includes(search.toLowerCase()));

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold text-stone-900">Collections</h2>
          <p className="text-sm text-stone-500">Regroupez des pièces par thème (Cérémonie, Tabaski, Essentiels…). Les collections « mises en avant » apparaissent sur l’accueil et dans le menu.</p>
        </div>
        <PrimaryButton onClick={() => setEditing(empty())}>+ Nouvelle collection</PrimaryButton>
      </div>

      {message && <Notice kind="success">{message}</Notice>}
      {error && <Notice kind="error">{error}</Notice>}

      <Card>
        {loading ? (
          <p className="text-sm text-stone-500">Chargement…</p>
        ) : items.length === 0 ? (
          <p className="text-sm text-stone-500">Aucune collection pour le moment.</p>
        ) : (
          <ul className="divide-y divide-stone-100">
            {items.map((c) => (
              <li key={c._id} className="flex items-center gap-3 py-3">
                <div className="w-14 h-14 rounded-lg bg-stone-100 overflow-hidden flex-shrink-0">{(c.image || c.coverImage) && <img src={c.image || c.coverImage || ""} alt="" className="w-full h-full object-cover" />}</div>
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-stone-900 truncate">{c.name}</p>
                  <p className="text-xs text-stone-500">/collections/{c.slug} · {c.productCount ?? 0} produit(s) actif(s){c.subtitle ? ` · ${c.subtitle}` : ""}</p>
                </div>
                <div className="hidden sm:flex gap-1.5">
                  {c.isFeatured && <Badge tone="amber">En avant</Badge>}
                  {!c.isActive && <Badge tone="red">Inactive</Badge>}
                </div>
                <SecondaryButton type="button" onClick={() => openEdit(c)} className="!py-1.5 !px-3">Modifier</SecondaryButton>
                <DangerButton type="button" onClick={() => remove(c)} aria-label="Supprimer">✕</DangerButton>
              </li>
            ))}
          </ul>
        )}
      </Card>

      {editing && (
        <Modal title={editing._id ? "Modifier la collection" : "Nouvelle collection"} onClose={() => setEditing(null)} wide>
          <form onSubmit={save} className="space-y-4">
            <div className="grid sm:grid-cols-2 gap-4">
              <Field label="Nom *"><input required value={editing.name || ""} onChange={(e) => setEditing({ ...editing, name: e.target.value })} className={inputClass} /></Field>
              <Field label="Sous-titre"><input value={editing.subtitle || ""} onChange={(e) => setEditing({ ...editing, subtitle: e.target.value })} className={inputClass} placeholder="Tenues de fête et de mariage" /></Field>
            </div>
            <Field label="Description"><textarea rows={3} value={editing.description || ""} onChange={(e) => setEditing({ ...editing, description: e.target.value })} className={inputClass} /></Field>
            <div className="grid sm:grid-cols-2 gap-4">
              <Field label="Image (vignette)"><ImageUpload currentImage={editing.image || undefined} onImageUploaded={(url) => setEditing({ ...editing, image: url })} onImageRemoved={() => setEditing({ ...editing, image: "" })} /></Field>
              <Field label="Image de couverture (page)"><ImageUpload currentImage={editing.coverImage || undefined} onImageUploaded={(url) => setEditing({ ...editing, coverImage: url })} onImageRemoved={() => setEditing({ ...editing, coverImage: "" })} /></Field>
            </div>
            <div className="grid sm:grid-cols-3 gap-4">
              <Toggle checked={editing.isActive ?? true} onChange={(v) => setEditing({ ...editing, isActive: v })} label="Active" />
              <Toggle checked={editing.isFeatured ?? false} onChange={(v) => setEditing({ ...editing, isFeatured: v })} label="Mise en avant" hint="Accueil + menu" />
              <Field label="Ordre"><input type="number" value={editing.sortOrder ?? 0} onChange={(e) => setEditing({ ...editing, sortOrder: Number(e.target.value) })} className={inputClass} /></Field>
            </div>

            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-medium text-stone-700">Produits ({editing.productIds.length})</span>
                <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Rechercher…" className={`${inputClass} !w-48 !py-1.5`} />
              </div>
              <div className="max-h-64 overflow-y-auto border border-stone-200 rounded-lg divide-y divide-stone-100">
                {filteredProducts.map((p) => {
                  const checked = editing.productIds.includes(p._id);
                  return (
                    <label key={p._id} className="flex items-center gap-3 px-3 py-2 cursor-pointer hover:bg-stone-50">
                      <input type="checkbox" checked={checked} onChange={() => setEditing({ ...editing, productIds: checked ? editing.productIds.filter((id) => id !== p._id) : [...editing.productIds, p._id] })} className="accent-stone-900" />
                      <span className="w-8 h-10 bg-stone-100 overflow-hidden rounded">{p.mainImage && <img src={p.mainImage} alt="" className="w-full h-full object-cover" />}</span>
                      <span className="text-sm text-stone-800 flex-1 truncate">{p.name}</span>
                      {!p.isActive && <Badge>Brouillon</Badge>}
                    </label>
                  );
                })}
              </div>
            </div>

            <details className="border border-stone-200 rounded-lg p-3">
              <summary className="text-sm font-medium text-stone-700 cursor-pointer">Référencement (SEO)</summary>
              <div className="mt-3 space-y-3">
                <Field label="Titre SEO"><input maxLength={160} value={editing.seoTitle || ""} onChange={(e) => setEditing({ ...editing, seoTitle: e.target.value })} className={inputClass} /></Field>
                <Field label="Description SEO"><textarea rows={2} maxLength={320} value={editing.seoDescription || ""} onChange={(e) => setEditing({ ...editing, seoDescription: e.target.value })} className={inputClass} /></Field>
              </div>
            </details>
            <div className="flex justify-end gap-2 pt-2">
              <SecondaryButton type="button" onClick={() => setEditing(null)}>Annuler</SecondaryButton>
              <PrimaryButton type="submit" loading={saving}>Enregistrer</PrimaryButton>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
