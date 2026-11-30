import type { Metadata } from "next";
import CheckoutForm from "@/components/checkout/CheckoutForm";
import { getPublicSettings, getShippingZones } from "@/lib/site";

export const metadata: Metadata = {
  title: "Commande",
  robots: { index: false, follow: false },
};

export default async function CheckoutPage() {
  const [settings, zones] = await Promise.all([getPublicSettings(), getShippingZones()]);
  return (
    <main className="min-h-screen bg-ivory">
      <CheckoutForm
        zones={zones}
        paymentMethods={settings?.payments.methods ?? []}
        depositPercent={settings?.payments.depositPercent ?? 50}
        shipping={settings?.shipping ?? { enabled: true, pickupEnabled: true, pickupLabel: "Retrait à l’atelier", note: "" }}
        store={settings?.store ?? null}
        abandonedCartEnabled={settings?.marketing.abandonedCartEnabled ?? false}
      />
    </main>
  );
}
