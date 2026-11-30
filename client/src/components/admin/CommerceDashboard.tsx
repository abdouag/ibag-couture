"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { adminGet, formatFcfa } from "@/lib/adminApi";
import { Card } from "@/components/admin/ui";

type Order = {
  _id: string;
  status: string;
  paymentStatus: string;
  totalPrice: number;
  depositAmount?: number;
  createdAt: string;
  source?: string;
  items?: { name: string; productId?: string | null; quantity: number; lineTotal: number }[];
  product?: { name: string } | null;
};

type Stats = {
  revenue30: number;
  orders30: number;
  average30: number;
  awaitingDeposit: number;
  top: { name: string; quantity: number; revenue: number }[];
  pendingReviews: number;
  newRequests: number;
  abandoned: number;
};

/**
 * Indicateurs commerciaux des 30 derniers jours, calcules sur les commandes
 * non annulees. Tout est reel : aucune valeur par defaut n'est inventee.
 */
export default function CommerceDashboard() {
  const [stats, setStats] = useState<Stats | null>(null);

  useEffect(() => {
    const load = async () => {
      try {
        const [orders, reviews, requests, carts] = await Promise.all([
          adminGet<{ data: Order[] }>("/api/orders?limit=100&sort=-createdAt"),
          adminGet<{ total: number }>("/api/reviews/admin?approved=false&limit=1"),
          adminGet<{ total: number }>("/api/custom-requests?status=nouvelle&limit=1"),
          adminGet<{ count: number }>("/api/carts/abandoned"),
        ]);
        const since = Date.now() - 30 * 24 * 60 * 60 * 1000;
        const recent = orders.data.filter((o) => o.status !== "cancelled" && new Date(o.createdAt).getTime() >= since);
        const revenue30 = recent.reduce((sum, o) => sum + (o.totalPrice || 0), 0);
        const topMap: Record<string, { name: string; quantity: number; revenue: number }> = {};
        for (const o of recent) {
          const lines = o.items?.length ? o.items : o.product ? [{ name: o.product.name, quantity: 1, lineTotal: o.totalPrice }] : [];
          for (const line of lines) {
            const entry = (topMap[line.name] ||= { name: line.name, quantity: 0, revenue: 0 });
            entry.quantity += line.quantity;
            entry.revenue += line.lineTotal || 0;
          }
        }
        setStats({
          revenue30,
          orders30: recent.length,
          average30: recent.length ? Math.round(revenue30 / recent.length) : 0,
          awaitingDeposit: orders.data.filter((o) => o.status === "pending" && o.paymentStatus === "non_paye" && (o.depositAmount || 0) > 0).length,
          top: Object.values(topMap).sort((a, b) => b.revenue - a.revenue).slice(0, 5),
          pendingReviews: reviews.total || 0,
          newRequests: requests.total || 0,
          abandoned: carts.count || 0,
        });
      } catch {
        // tableau de bord secondaire : silencieux si l'API refuse
      }
    };
    load();
  }, []);

  if (!stats) return null;

  const actions = [
    { label: "Acomptes à confirmer", value: stats.awaitingDeposit, href: "/admin/orders?status=pending", tone: "text-amber-700 bg-amber-50" },
    { label: "Demandes sur mesure", value: stats.newRequests, href: "/admin/requests", tone: "text-blue-700 bg-blue-50" },
    { label: "Avis à valider", value: stats.pendingReviews, href: "/admin/reviews", tone: "text-stone-700 bg-stone-100" },
    { label: "Paniers à relancer", value: stats.abandoned, href: "/admin/carts", tone: "text-stone-700 bg-stone-100" },
  ];

  return (
    <div className="grid lg:grid-cols-3 gap-4 mb-8">
      <Card title="30 derniers jours" className="lg:col-span-1">
        <dl className="space-y-3">
          <div className="flex justify-between items-baseline"><dt className="text-sm text-stone-500">Chiffre d’affaires commandé</dt><dd className="text-xl font-bold text-stone-900">{formatFcfa(stats.revenue30)}</dd></div>
          <div className="flex justify-between items-baseline"><dt className="text-sm text-stone-500">Commandes</dt><dd className="font-semibold text-stone-900">{stats.orders30}</dd></div>
          <div className="flex justify-between items-baseline"><dt className="text-sm text-stone-500">Panier moyen</dt><dd className="font-semibold text-stone-900">{formatFcfa(stats.average30)}</dd></div>
        </dl>
      </Card>
      <Card title="À traiter" className="lg:col-span-1">
        <ul className="space-y-2">
          {actions.map((a) => (
            <li key={a.label}>
              <Link href={a.href} className="flex items-center justify-between px-3 py-2 rounded-lg hover:bg-stone-50">
                <span className="text-sm text-stone-700">{a.label}</span>
                <span className={`min-w-[28px] text-center px-2 py-0.5 rounded-full text-xs font-semibold ${a.value > 0 ? a.tone : "text-stone-400 bg-stone-50"}`}>{a.value}</span>
              </Link>
            </li>
          ))}
        </ul>
      </Card>
      <Card title="Meilleures ventes (30 j)" className="lg:col-span-1">
        {stats.top.length === 0 ? (
          <p className="text-sm text-stone-500">Aucune vente sur la période.</p>
        ) : (
          <ol className="space-y-2">
            {stats.top.map((t, i) => (
              <li key={t.name} className="flex items-center gap-3 text-sm">
                <span className="w-5 text-stone-400 tabular-nums">{i + 1}.</span>
                <span className="flex-1 truncate text-stone-800">{t.name}</span>
                <span className="text-stone-500 text-xs">× {t.quantity}</span>
                <span className="text-stone-900 tabular-nums">{formatFcfa(t.revenue)}</span>
              </li>
            ))}
          </ol>
        )}
      </Card>
    </div>
  );
}
