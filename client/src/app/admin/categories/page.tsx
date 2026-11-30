"use client";

import { useCallback, useEffect, useState } from "react";
import ImageUpload from "@/components/admin/ImageUpload";
import { adminDelete, adminGet, adminPatch, adminPost, adminPut } from "@/lib/adminApi";
import { Badge, Card, DangerButton, Field, inputClass, Modal, Notice, PrimaryButton, SecondaryButton, Toggle } from "@/components/admin/ui";

type Category = {
  _id: string;
  slug: string;
  name: string;
  description?: string | null;
  image?: string | null;
  type: "vetement" | "chaussure" | "accessoire";
  parentId?: string | null;
  parent?: { _id: string; name: string } | null;
  sortOrder: number;
  isActive: boolean;
  showInMenu: boolean;
  seoTitle?: string | null;
  seoDescription?: string | null;
  productCount?: number;
};

const TYPE_LABELS = { vetement: "Vêtement", chaussure: "Chaussure", accessoire: "Accessoire" };

const empty = (): Partial<Category> => ({ name: "", description: "", image: "", type: "vetement", parentId: "", isActive: true, showInMenu: true, seoTitle: "", seoDescription: "" });

export default function AdminCategoriesPage() {
  const [items, setItems] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<Partial<Category> | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const res = await adminGet<{ data: Category[] }>("/api/categories?all=true");
      setItems(res.data);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!editing) return;
    setSaving(true);
    setError(null);
    try {
      const payload = { ...editing, parentId: editing.parentId || null, image: editing.image || null };
      delete payload._id;
      delete payload.parent;
      delete payload.productCount;
      delete payload.slug;
      if (editing._id) await adminPut(`/api/categories/${editing._id}`, payload);
      else await adminPost("/api/categories", payload);
      setMessage(editing._id ? "Catégorie mise à jour" : "Catégorie créée");
      setEditing(null);
      await load();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const remove = async (category: Category) => {
    if (!confirm(`Supprimer « ${category.name} » ? Les produits resteront, sans catégorie.`)) return;
    try {
      await adminDelete(`/api/categories/${category._id}`);
      await load();
    } catch (e) {
      setError((e as Error).message);
    }
  };

  const move = async (index: number, direction: -1 | 1) => {
    const roots = items.filter((c) => !c.parentId);
    const target = index + direction;
    if (target < 0 || target >= roots.length) return;
    const reordered = [...roots];
    [reordered[index], reordered[target]] = [reordered[target], reordered[index]];
    await adminPatch("/api/categories/reorder", { ids: reordered.map((c) => c._id) });
    await load();
  };

  const roots = items.filter((c) => !c.parentId);
  const childrenOf = (id: string) => items.filter((c) => c.parentId === id);

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold text-stone-900">Catégories</h2>
          <p className="text-sm text-stone-500">Prêt-à-porter, costumes, boubous, chaussures, accessoires… Ordre = ordre du menu.</p>
        </div>
        <PrimaryButton onClick={() => setEditing(empty())}>+ Nouvelle catégorie</PrimaryButton>
      </div>

      {message && <Notice kind="success">{message}</Notice>}
      {error && <Notice kind="error">{error}</Notice>}

      <Card>
        {loading ? (
          <p className="text-sm text-stone-500">Chargement…</p>
        ) : roots.length === 0 ? (
          <p className="text-sm text-stone-500">Aucune catégorie. Lancez <code>npm run seed:catalogue</code> côté API ou créez-les ici.</p>
        ) : (
          <ul className="divide-y divide-stone-100">
            {roots.map((category, index) => (
              <li key={category._id}>
                <Row category={category} onEdit={() => setEditing({ ...category, parentId: category.parentId || "" })} onDelete={() => remove(category)} onUp={() => move(index, -1)} onDown={() => move(index, 1)} />
                {childrenOf(category._id).map((child) => (
                  <Row key={child._id} category={child} child onEdit={() => setEditing({ ...child, parentId: child.parentId || "" })} onDelete={() => remove(child)} />
                ))}
              </li>
            ))}
          </ul>
        )}
      </Card>

      {editing && (
        <Modal title={editing._id ? "Modifier la catégorie" : "Nouvelle catégorie"} onClose={() => setEditing(null)}>
          <form onSubmit={save} className="space-y-4">
            <Field label="Nom *"><input required value={editing.name || ""} onChange={(e) => setEditing({ ...editing, name: e.target.value })} className={inputClass} /></Field>
            <div className="grid sm:grid-cols-2 gap-4">
              <Field label="Type d’articles">
                <select value={editing.type} onChange={(e) => setEditing({ ...editing, type: e.target.value as Category["type"] })} className={inputClass}>
                  <option value="vetement">Vêtement</option><option value="chaussure">Chaussure</option><option value="accessoire">Accessoire</option>
                </select>
              </Field>
              <Field label="Catégorie parente">
                <select value={editing.parentId || ""} onChange={(e) => setEditing({ ...editing, parentId: e.target.value })} className={inputClass}>
                  <option value="">— Aucune (niveau principal) —</option>
                  {roots.filter((c) => c._id !== editing._id).map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}
                </select>
              </Field>
            </div>
            <Field label="Description" hint="Affichée en haut de la page catégorie et dans le mega menu.">
              <textarea rows={2} value={editing.description || ""} onChange={(e) => setEditing({ ...editing, description: e.target.value })} className={inputClass} />
            </Field>
            <Field label="Image" hint="Visuel du menu et de l’en-tête de page. Sans image : la photo d’un produit de la catégorie.">
              <ImageUpload currentImage={editing.image || undefined} onImageUploaded={(url) => setEditing({ ...editing, image: url })} onImageRemoved={() => setEditing({ ...editing, image: "" })} />
            </Field>
            <div className="grid sm:grid-cols-2 gap-4">
              <Toggle checked={editing.isActive ?? true} onChange={(v) => setEditing({ ...editing, isActive: v })} label="Active" hint="Inactive : invisible sur le site." />
              <Toggle checked={editing.showInMenu ?? true} onChange={(v) => setEditing({ ...editing, showInMenu: v })} label="Dans le menu" />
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

function Row({ category, child = false, onEdit, onDelete, onUp, onDown }: { category: Category; child?: boolean; onEdit: () => void; onDelete: () => void; onUp?: () => void; onDown?: () => void }) {
  return (
    <div className={`flex items-center gap-3 py-3 ${child ? "pl-10" : ""}`}>
      <div className="w-12 h-12 rounded-lg bg-stone-100 overflow-hidden flex-shrink-0">
        {category.image && <img src={category.image} alt="" className="w-full h-full object-cover" />}
      </div>
      <div className="flex-1 min-w-0">
        <p className="font-medium text-stone-900 truncate">{child && "↳ "}{category.name}</p>
        <p className="text-xs text-stone-500">/{category.slug} · {TYPE_LABELS[category.type]} · {category.productCount ?? 0} produit(s) actif(s)</p>
      </div>
      <div className="hidden sm:flex items-center gap-1.5">
        {!category.isActive && <Badge tone="red">Inactive</Badge>}
        {!category.showInMenu && <Badge>Hors menu</Badge>}
      </div>
      {onUp && (
        <div className="flex flex-col">
          <button type="button" onClick={onUp} className="text-stone-400 hover:text-stone-900 px-1 leading-none" aria-label="Monter">▲</button>
          <button type="button" onClick={onDown} className="text-stone-400 hover:text-stone-900 px-1 leading-none" aria-label="Descendre">▼</button>
        </div>
      )}
      <SecondaryButton type="button" onClick={onEdit} className="!py-1.5 !px-3">Modifier</SecondaryButton>
      <DangerButton type="button" onClick={onDelete} aria-label="Supprimer">✕</DangerButton>
    </div>
  );
}
