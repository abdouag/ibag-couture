"use client";

import { useCallback, useEffect, useState } from "react";
import { adminDelete, adminGet, adminPost, adminPut, formatFcfa } from "@/lib/adminApi";
import { Badge, Card, DangerButton, Field, inputClass, Modal, Notice, PrimaryButton, SecondaryButton, Toggle } from "@/components/admin/ui";

type Promo = {
  _id: string;
  code: string;
  description?: string | null;
  type: "percent" | "fixed";
  value: number;
  minOrderAmount?: number | null;
  maxUses?: number | null;
  usedCount: number;
  startsAt?: string | null;
  endsAt?: string | null;
  isActive: boolean;
};

const toInput = (iso?: string | null) => (iso ? new Date(iso).toISOString().slice(0, 10) : "");
const empty = (): Partial<Promo> => ({ code: "", description: "", type: "percent", value: 10, minOrderAmount: null, maxUses: null, startsAt: "", endsAt: "", isActive: true });

export default function AdminPromosPage() {
  const [items, setItems] = useState<Promo[]>([]);
  const [editing, setEditing] = useState<Partial<Promo> | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const res = await adminGet<{ data: Promo[] }>("/api/promos");
      setItems(res.data);
    } catch (e) {
      setError((e as Error).message);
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
      const { _id, usedCount, ...payload } = editing;
      void usedCount;
      const body = { ...payload, minOrderAmount: payload.minOrderAmount || null, maxUses: payload.maxUses || null, startsAt: payload.startsAt || null, endsAt: payload.endsAt || null };
      if (_id) await adminPut(`/api/promos/${_id}`, body);
      else await adminPost("/api/promos", body);
      setEditing(null);
      await load();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const remove = async (promo: Promo) => {
    if (!confirm(`Supprimer le code ${promo.code} ?`)) return;
    await adminDelete(`/api/promos/${promo._id}`);
    await load();
  };

  const status = (p: Promo) => {
    const now = Date.now();
    if (!p.isActive) return <Badge tone="red">Désactivé</Badge>;
    if (p.endsAt && new Date(p.endsAt).getTime() < now) return <Badge>Expiré</Badge>;
    if (p.startsAt && new Date(p.startsAt).getTime() > now) return <Badge tone="blue">À venir</Badge>;
    if (p.maxUses != null && p.usedCount >= p.maxUses) return <Badge>Épuisé</Badge>;
    return <Badge tone="green">Actif</Badge>;
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold text-stone-900">Codes promo</h2>
          <p className="text-sm text-stone-500">Remise en pourcentage ou montant fixe, avec minimum d’achat, limite d’utilisations et période.</p>
        </div>
        <PrimaryButton onClick={() => setEditing(empty())}>+ Nouveau code</PrimaryButton>
      </div>
      {error && <Notice kind="error">{error}</Notice>}

      <Card>
        {items.length === 0 ? (
          <p className="text-sm text-stone-500">Aucun code promo.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead><tr className="text-left text-xs uppercase tracking-wider text-stone-500 border-b border-stone-200"><th className="py-2 pr-4">Code</th><th className="py-2 pr-4">Remise</th><th className="py-2 pr-4">Conditions</th><th className="py-2 pr-4">Utilisations</th><th className="py-2 pr-4">Statut</th><th /></tr></thead>
              <tbody className="divide-y divide-stone-100">
                {items.map((p) => (
                  <tr key={p._id}>
                    <td className="py-3 pr-4"><span className="font-mono font-semibold text-stone-900">{p.code}</span>{p.description && <p className="text-xs text-stone-500">{p.description}</p>}</td>
                    <td className="py-3 pr-4 text-stone-800">{p.type === "percent" ? `${p.value} %` : formatFcfa(p.value)}</td>
                    <td className="py-3 pr-4 text-xs text-stone-500">
                      {p.minOrderAmount ? <div>Dès {formatFcfa(p.minOrderAmount)}</div> : null}
                      {(p.startsAt || p.endsAt) && <div>{p.startsAt ? `du ${new Date(p.startsAt).toLocaleDateString("fr-FR")} ` : ""}{p.endsAt ? `au ${new Date(p.endsAt).toLocaleDateString("fr-FR")}` : ""}</div>}
                    </td>
                    <td className="py-3 pr-4 text-stone-800">{p.usedCount}{p.maxUses != null ? ` / ${p.maxUses}` : ""}</td>
                    <td className="py-3 pr-4">{status(p)}</td>
                    <td className="py-3 text-right whitespace-nowrap">
                      <SecondaryButton type="button" onClick={() => setEditing({ ...p, startsAt: toInput(p.startsAt), endsAt: toInput(p.endsAt) })} className="!py-1.5 !px-3">Modifier</SecondaryButton>
                      <DangerButton type="button" onClick={() => remove(p)}>✕</DangerButton>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {editing && (
        <Modal title={editing._id ? `Code ${editing.code}` : "Nouveau code promo"} onClose={() => setEditing(null)}>
          <form onSubmit={save} className="space-y-4">
            <div className="grid sm:grid-cols-2 gap-4">
              <Field label="Code *" hint="Majuscules, sans espaces."><input required value={editing.code || ""} onChange={(e) => setEditing({ ...editing, code: e.target.value.toUpperCase().replace(/\s/g, "") })} className={`${inputClass} font-mono`} /></Field>
              <Field label="Description interne"><input value={editing.description || ""} onChange={(e) => setEditing({ ...editing, description: e.target.value })} className={inputClass} /></Field>
              <Field label="Type">
                <select value={editing.type} onChange={(e) => setEditing({ ...editing, type: e.target.value as Promo["type"] })} className={inputClass}>
                  <option value="percent">Pourcentage</option><option value="fixed">Montant fixe (FCFA)</option>
                </select>
              </Field>
              <Field label={editing.type === "percent" ? "Pourcentage *" : "Montant (FCFA) *"}><input required type="number" min={0} max={editing.type === "percent" ? 100 : undefined} value={editing.value ?? ""} onChange={(e) => setEditing({ ...editing, value: Number(e.target.value) })} className={inputClass} /></Field>
              <Field label="Minimum d’achat (FCFA)"><input type="number" min={0} value={editing.minOrderAmount ?? ""} onChange={(e) => setEditing({ ...editing, minOrderAmount: e.target.value ? Number(e.target.value) : null })} className={inputClass} /></Field>
              <Field label="Nombre max d’utilisations"><input type="number" min={1} value={editing.maxUses ?? ""} onChange={(e) => setEditing({ ...editing, maxUses: e.target.value ? Number(e.target.value) : null })} className={inputClass} /></Field>
              <Field label="Début"><input type="date" value={editing.startsAt || ""} onChange={(e) => setEditing({ ...editing, startsAt: e.target.value })} className={inputClass} /></Field>
              <Field label="Fin"><input type="date" value={editing.endsAt || ""} onChange={(e) => setEditing({ ...editing, endsAt: e.target.value })} className={inputClass} /></Field>
            </div>
            <Toggle checked={editing.isActive ?? true} onChange={(v) => setEditing({ ...editing, isActive: v })} label="Code actif" />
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
