"use client";

import { useCallback, useEffect, useState } from "react";
import { adminGet, adminPatch, formatFcfa } from "@/lib/adminApi";
import { Badge, Card, Notice, SecondaryButton } from "@/components/admin/ui";

type Cart = {
  _id: string;
  email: string;
  phone?: string | null;
  items: { name: string; slug?: string; size?: string | null; color?: string | null; quantity: number; unitPrice: number }[];
  total: number;
  recoveredAt?: string | null;
  remindedAt?: string | null;
  updatedAt: string;
};

export default function AdminAbandonedCartsPage() {
  const [items, setItems] = useState<Cart[]>([]);
  const [recovered, setRecovered] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const res = await adminGet<{ data: Cart[] }>(`/api/carts/abandoned${recovered ? "?recovered=true" : ""}`);
      setItems(res.data);
    } catch (e) {
      setError((e as Error).message);
    }
  }, [recovered]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- hydratation depuis le navigateur / synchronisation URL : setState volontaire dans l'effet
    load();
  }, [load]);

  const reminderLink = (cart: Cart) => {
    const lines = cart.items.map((i) => `- ${i.name}${i.size ? ` (${i.size})` : ""} × ${i.quantity}`).join("\n");
    const text = `Bonjour, ici Ibag Couture. Vous aviez commencé une commande :\n${lines}\nTotal : ${formatFcfa(cart.total)}.\nSouhaitez-vous que nous la finalisions ensemble ?`;
    return cart.phone ? `https://wa.me/${cart.phone.replace(/\D/g, "")}?text=${encodeURIComponent(text)}` : `mailto:${cart.email}?subject=${encodeURIComponent("Votre commande Ibag Couture")}&body=${encodeURIComponent(text)}`;
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div>
        <h2 className="text-xl font-semibold text-stone-900">Paniers abandonnés</h2>
        <p className="text-sm text-stone-500">Paniers enregistrés au checkout avec le consentement du client. Relancez par WhatsApp ou email, une seule fois.</p>
      </div>
      {error && <Notice kind="error">{error}</Notice>}
      <div className="flex gap-2">
        <button type="button" onClick={() => setRecovered(false)} className={`px-3 py-1.5 text-sm rounded-full border ${!recovered ? "bg-stone-900 text-white border-stone-900" : "border-stone-200 text-stone-600"}`}>À relancer</button>
        <button type="button" onClick={() => setRecovered(true)} className={`px-3 py-1.5 text-sm rounded-full border ${recovered ? "bg-stone-900 text-white border-stone-900" : "border-stone-200 text-stone-600"}`}>Convertis</button>
      </div>
      <Card>
        {items.length === 0 ? (
          <p className="text-sm text-stone-500">Aucun panier dans cette vue.</p>
        ) : (
          <ul className="divide-y divide-stone-100">
            {items.map((c) => (
              <li key={c._id} className="py-4 flex flex-col sm:flex-row gap-4">
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-stone-900">{c.email}{c.phone ? <span className="text-stone-500 font-normal"> · {c.phone}</span> : null}</p>
                  <p className="text-xs text-stone-400 mb-2">{new Date(c.updatedAt).toLocaleString("fr-FR")}{c.remindedAt ? ` · relancé le ${new Date(c.remindedAt).toLocaleDateString("fr-FR")}` : ""}</p>
                  <ul className="text-sm text-stone-600 space-y-0.5">
                    {c.items.map((i, idx) => <li key={idx}>{i.name}{i.size ? ` · ${i.size}` : ""}{i.color ? ` · ${i.color}` : ""} × {i.quantity}</li>)}
                  </ul>
                </div>
                <div className="text-right flex-shrink-0 space-y-2">
                  <p className="font-semibold text-stone-900">{formatFcfa(c.total)}</p>
                  {c.recoveredAt ? (
                    <Badge tone="green">Commande passée</Badge>
                  ) : (
                    <a href={reminderLink(c)} target="_blank" rel="noopener noreferrer" onClick={() => adminPatch(`/api/carts/abandoned/${c._id}/reminded`, {}).then(load)}>
                      <SecondaryButton type="button">{c.remindedAt ? "Relancer à nouveau" : "Relancer"}</SecondaryButton>
                    </a>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
