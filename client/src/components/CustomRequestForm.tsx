"use client";

import { useState } from "react";
import { API_URL } from "@/lib/site";
import { track } from "@/lib/analytics";
import { IconCheck } from "@/components/Icons";

const GARMENTS = ["Costume", "Boubou / Kaftan", "Robe de cérémonie", "Ensemble tunique & pantalon", "Tenue de mariage", "Tenue enfant", "Autre"];
const OCCASIONS = ["Mariage", "Baptême / Cérémonie", "Tabaski / Korité", "Bureau", "Quotidien", "Autre"];
const BUDGETS = ["Moins de 50 000 F", "50 000 – 100 000 F", "100 000 – 200 000 F", "Plus de 200 000 F", "Je ne sais pas encore"];

export default function CustomRequestForm() {
  const [form, setForm] = useState({ fullName: "", phone: "", email: "", garmentType: "", occasion: "", description: "", budget: "", deadline: "" });
  const [status, setStatus] = useState<"idle" | "sending" | "sent">("idle");
  const [error, setError] = useState<string | null>(null);

  const update = (key: keyof typeof form, value: string) => setForm((f) => ({ ...f, [key]: value }));

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);
    if (form.description.trim().length < 10) {
      setError("Décrivez votre projet en quelques phrases (10 caractères minimum).");
      return;
    }
    setStatus("sending");
    try {
      const res = await fetch(`${API_URL}/api/custom-requests`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, email: form.email || undefined, deadline: form.deadline || undefined }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        setError(json.message || json.errors?.[0]?.msg || "Envoi impossible");
        setStatus("idle");
        return;
      }
      track.lead("custom_request");
      setStatus("sent");
    } catch {
      setError("Connexion impossible pour le moment");
      setStatus("idle");
    }
  };

  if (status === "sent") {
    return (
      <div className="bg-ivory border border-gold/50 p-8 text-center animate-fadeInUp">
        <span className="w-12 h-12 mx-auto rounded-full bg-gold/15 text-gold-deep flex items-center justify-center mb-4"><IconCheck className="w-6 h-6" /></span>
        <p className="font-serif text-2xl text-ink mb-2">Demande envoyée</p>
        <p className="text-cocoa/80">Merci {form.fullName.split(" ")[0]}. Nous vous recontactons sous 24h ouvrées au {form.phone}.</p>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="space-y-5">
      <div className="grid sm:grid-cols-2 gap-4">
        <label className="block"><span className="block text-xs text-cocoa mb-1.5">Nom complet *</span><input required value={form.fullName} onChange={(e) => update("fullName", e.target.value)} className="input" autoComplete="name" /></label>
        <label className="block"><span className="block text-xs text-cocoa mb-1.5">Téléphone (WhatsApp) *</span><input required type="tel" value={form.phone} onChange={(e) => update("phone", e.target.value)} className="input" autoComplete="tel" /></label>
        <label className="block sm:col-span-2"><span className="block text-xs text-cocoa mb-1.5">Email</span><input type="email" value={form.email} onChange={(e) => update("email", e.target.value)} className="input" autoComplete="email" /></label>
        <label className="block">
          <span className="block text-xs text-cocoa mb-1.5">Type de tenue</span>
          <select value={form.garmentType} onChange={(e) => update("garmentType", e.target.value)} className="input">
            <option value="">Choisir…</option>
            {GARMENTS.map((g) => <option key={g}>{g}</option>)}
          </select>
        </label>
        <label className="block">
          <span className="block text-xs text-cocoa mb-1.5">Occasion</span>
          <select value={form.occasion} onChange={(e) => update("occasion", e.target.value)} className="input">
            <option value="">Choisir…</option>
            {OCCASIONS.map((o) => <option key={o}>{o}</option>)}
          </select>
        </label>
        <label className="block">
          <span className="block text-xs text-cocoa mb-1.5">Budget indicatif</span>
          <select value={form.budget} onChange={(e) => update("budget", e.target.value)} className="input">
            <option value="">Choisir…</option>
            {BUDGETS.map((b) => <option key={b}>{b}</option>)}
          </select>
        </label>
        <label className="block"><span className="block text-xs text-cocoa mb-1.5">Date souhaitée</span><input type="date" value={form.deadline} onChange={(e) => update("deadline", e.target.value)} className="input" /></label>
      </div>
      <label className="block">
        <span className="block text-xs text-cocoa mb-1.5">Votre projet *</span>
        <textarea required rows={5} value={form.description} onChange={(e) => update("description", e.target.value)} className="input" placeholder="Décrivez la tenue, les couleurs, le tissu (bazin, wax, lin…), les détails souhaités. Vous pourrez nous envoyer des photos sur WhatsApp." />
      </label>
      {error && <p className="text-sm text-promo">{error}</p>}
      <button type="submit" disabled={status === "sending"} className="btn-primary w-full sm:w-auto disabled:opacity-60">
        {status === "sending" ? "Envoi…" : "Envoyer ma demande"}
      </button>
      <p className="text-xs text-clay">Vos informations servent uniquement à traiter votre demande.</p>
    </form>
  );
}
