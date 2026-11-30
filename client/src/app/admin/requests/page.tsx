"use client";

import { useCallback, useEffect, useState } from "react";
import { adminDelete, adminGet, adminPatch } from "@/lib/adminApi";
import { Badge, Card, DangerButton, inputClass, Notice, PrimaryButton } from "@/components/admin/ui";

type CustomRequest = {
  _id: string;
  fullName: string;
  phone: string;
  email?: string | null;
  garmentType?: string | null;
  occasion?: string | null;
  description: string;
  budget?: string | null;
  deadline?: string | null;
  images: string[];
  status: "nouvelle" | "en_discussion" | "devis_envoye" | "acceptee" | "refusee" | "terminee";
  adminNotes?: string | null;
  createdAt: string;
};

const STATUS: Record<CustomRequest["status"], { label: string; tone: "stone" | "green" | "amber" | "red" | "blue" }> = {
  nouvelle: { label: "Nouvelle", tone: "amber" },
  en_discussion: { label: "En discussion", tone: "blue" },
  devis_envoye: { label: "Devis envoyé", tone: "blue" },
  acceptee: { label: "Acceptée", tone: "green" },
  refusee: { label: "Refusée", tone: "red" },
  terminee: { label: "Terminée", tone: "stone" },
};

export default function AdminCustomRequestsPage() {
  const [items, setItems] = useState<CustomRequest[]>([]);
  const [filter, setFilter] = useState<string>("");
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const res = await adminGet<{ data: CustomRequest[] }>(`/api/custom-requests${filter ? `?status=${filter}` : ""}`);
      setItems(res.data);
      setNotes(Object.fromEntries(res.data.map((r) => [r._id, r.adminNotes || ""])));
    } catch (e) {
      setError((e as Error).message);
    }
  }, [filter]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- hydratation depuis le navigateur / synchronisation URL : setState volontaire dans l'effet
    load();
  }, [load]);

  const update = async (id: string, patch: { status?: string; adminNotes?: string }) => {
    try {
      await adminPatch(`/api/custom-requests/${id}`, patch);
      await load();
    } catch (e) {
      setError((e as Error).message);
    }
  };

  const remove = async (id: string) => {
    if (!confirm("Supprimer cette demande ?")) return;
    await adminDelete(`/api/custom-requests/${id}`);
    await load();
  };

  const whatsapp = (r: CustomRequest) =>
    `https://wa.me/${r.phone.replace(/\D/g, "")}?text=${encodeURIComponent(`Bonjour ${r.fullName.split(" ")[0]}, ici Ibag Couture. Merci pour votre demande${r.garmentType ? ` (${r.garmentType})` : ""} : parlons-en !`)}`;

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div>
        <h2 className="text-xl font-semibold text-stone-900">Demandes sur mesure</h2>
        <p className="text-sm text-stone-500">Projets déposés depuis la page « Sur mesure ». Répondez sous 24h ouvrées.</p>
      </div>
      {error && <Notice kind="error">{error}</Notice>}

      <div className="flex gap-2 flex-wrap">
        <button type="button" onClick={() => setFilter("")} className={`px-3 py-1.5 text-sm rounded-full border ${!filter ? "bg-stone-900 text-white border-stone-900" : "border-stone-200 text-stone-600"}`}>Toutes</button>
        {Object.entries(STATUS).map(([key, s]) => (
          <button key={key} type="button" onClick={() => setFilter(key)} className={`px-3 py-1.5 text-sm rounded-full border ${filter === key ? "bg-stone-900 text-white border-stone-900" : "border-stone-200 text-stone-600"}`}>{s.label}</button>
        ))}
      </div>

      {items.length === 0 ? (
        <Card><p className="text-sm text-stone-500">Aucune demande.</p></Card>
      ) : (
        items.map((r) => (
          <Card key={r._id}>
            <div className="flex flex-col lg:flex-row gap-5">
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap mb-2">
                  <span className="font-semibold text-stone-900">{r.fullName}</span>
                  <Badge tone={STATUS[r.status].tone}>{STATUS[r.status].label}</Badge>
                  <span className="text-xs text-stone-400">{new Date(r.createdAt).toLocaleString("fr-FR")}</span>
                </div>
                <p className="text-sm text-stone-600">
                  {[r.garmentType, r.occasion, r.budget, r.deadline ? `pour le ${new Date(r.deadline).toLocaleDateString("fr-FR")}` : null].filter(Boolean).join(" · ")}
                </p>
                <p className="text-sm text-stone-800 mt-2 whitespace-pre-line">{r.description}</p>
                <p className="text-xs text-stone-500 mt-2">{r.phone}{r.email ? ` · ${r.email}` : ""}</p>
                {r.images.length > 0 && (
                  <div className="flex gap-2 mt-3">
                    {r.images.map((img) => <a key={img} href={img} target="_blank" rel="noopener noreferrer"><img src={img} alt="" className="w-16 h-16 object-cover rounded" /></a>)}
                  </div>
                )}
              </div>
              <div className="lg:w-72 space-y-3 flex-shrink-0">
                <a href={whatsapp(r)} target="_blank" rel="noopener noreferrer" className="block"><PrimaryButton type="button" className="w-full !bg-green-600 hover:!bg-green-700">Répondre sur WhatsApp</PrimaryButton></a>
                <select value={r.status} onChange={(e) => update(r._id, { status: e.target.value })} className={inputClass}>
                  {Object.entries(STATUS).map(([key, s]) => <option key={key} value={key}>{s.label}</option>)}
                </select>
                <textarea rows={3} value={notes[r._id] ?? ""} onChange={(e) => setNotes({ ...notes, [r._id]: e.target.value })} onBlur={() => notes[r._id] !== (r.adminNotes || "") && update(r._id, { adminNotes: notes[r._id] })} placeholder="Notes internes (devis, tissu, mesures…)" className={inputClass} />
                <DangerButton type="button" onClick={() => remove(r._id)}>Supprimer</DangerButton>
              </div>
            </div>
          </Card>
        ))
      )}
    </div>
  );
}
