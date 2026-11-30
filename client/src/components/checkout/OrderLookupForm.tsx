"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { API_URL } from "@/lib/site";

export default function OrderLookupForm() {
  const router = useRouter();
  const [orderNumber, setOrderNumber] = useState("");
  const [phone, setPhone] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch(`${API_URL}/api/orders/lookup`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderNumber: orderNumber.trim(), phone: phone.trim() }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        setError(json.message || "Aucune commande trouvée");
        setLoading(false);
        return;
      }
      router.push(`/commande/${json.data.trackingToken}`);
    } catch {
      setError("Connexion impossible pour le moment");
      setLoading(false);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-4 bg-paper border border-sand p-6">
      <label className="block">
        <span className="block text-xs text-cocoa mb-1.5">Numéro de commande</span>
        <input value={orderNumber} onChange={(e) => setOrderNumber(e.target.value.toUpperCase())} placeholder="IC-2026-0001" className="input uppercase" required />
      </label>
      <label className="block">
        <span className="block text-xs text-cocoa mb-1.5">Téléphone</span>
        <input type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+221 77 000 00 00" className="input" required />
      </label>
      {error && <p className="text-sm text-promo">{error}</p>}
      <button type="submit" disabled={loading} className="btn-primary w-full disabled:opacity-60">
        {loading ? "Recherche…" : "Voir ma commande"}
      </button>
    </form>
  );
}
