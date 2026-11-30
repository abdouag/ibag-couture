/**
 * Evenements e-commerce (GA4 + Meta Pixel), envoyes uniquement si le visiteur
 * a accepte la mesure d'audience et si les scripts sont charges.
 */
import { readConsent } from "@/components/Analytics";

type Item = { id: string; name: string; price: number; quantity?: number; category?: string; variant?: string };

const allowed = () => typeof window !== "undefined" && readConsent() === "granted";

const ga = (event: string, params: Record<string, unknown>) => {
  if (allowed() && window.gtag) window.gtag("event", event, params);
};
const fb = (event: string, params: Record<string, unknown>) => {
  if (allowed() && window.fbq) window.fbq("track", event, params);
};

const gaItems = (items: Item[]) =>
  items.map((i) => ({ item_id: i.id, item_name: i.name, price: i.price, quantity: i.quantity ?? 1, item_category: i.category, item_variant: i.variant }));

export const track = {
  viewItem(item: Item) {
    ga("view_item", { currency: "XOF", value: item.price, items: gaItems([item]) });
    fb("ViewContent", { content_ids: [item.id], content_name: item.name, content_type: "product", value: item.price, currency: "XOF" });
  },
  addToCart(item: Item) {
    const value = item.price * (item.quantity ?? 1);
    ga("add_to_cart", { currency: "XOF", value, items: gaItems([item]) });
    fb("AddToCart", { content_ids: [item.id], content_name: item.name, content_type: "product", value, currency: "XOF" });
  },
  addToWishlist(item: Item) {
    ga("add_to_wishlist", { currency: "XOF", value: item.price, items: gaItems([item]) });
    fb("AddToWishlist", { content_ids: [item.id], content_name: item.name, value: item.price, currency: "XOF" });
  },
  beginCheckout(items: Item[], value: number) {
    ga("begin_checkout", { currency: "XOF", value, items: gaItems(items) });
    fb("InitiateCheckout", { content_ids: items.map((i) => i.id), num_items: items.length, value, currency: "XOF" });
  },
  purchase(orderNumber: string, items: Item[], value: number, shipping: number) {
    ga("purchase", { transaction_id: orderNumber, currency: "XOF", value, shipping, items: gaItems(items) });
    fb("Purchase", { content_ids: items.map((i) => i.id), content_type: "product", value, currency: "XOF" });
  },
  lead(label: string) {
    ga("generate_lead", { label });
    fb("Lead", { content_name: label });
  },
  contact(channel: string) {
    ga("contact", { channel });
    fb("Contact", { channel });
  },
};
