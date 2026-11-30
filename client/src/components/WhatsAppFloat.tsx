"use client";

import { usePathname } from "next/navigation";
import { whatsappLink } from "@/lib/site";
import { IconWhatsApp } from "@/components/Icons";

/**
 * Bouton WhatsApp flottant.
 *
 * A Dakar, WhatsApp est le premier canal de contact d'un client hesitant :
 * il doit etre accessible d'un pouce, sur toutes les pages. La fiche produit
 * et le tunnel de commande ont leur propre barre d'action fixe en bas d'ecran,
 * ou WhatsApp est deja present : le bouton flottant s'y efface.
 */
export default function WhatsAppFloat({ number }: { number?: string }) {
  const pathname = usePathname();

  const hidden =
    pathname.startsWith("/admin") ||
    pathname.startsWith("/produits/") ||
    pathname.startsWith("/commander/") ||
    pathname.startsWith("/checkout");

  if (hidden) return null;

  return (
    <a
      href={whatsappLink(number, "Bonjour Ibag Couture, j'ai une question.")}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Nous écrire sur WhatsApp"
      className="fixed bottom-5 right-5 z-40 flex items-center justify-center w-14 h-14 rounded-full bg-whatsapp text-white shadow-[0_8px_24px_rgba(37,211,102,0.35)] hover:scale-105 transition-transform"
    >
      <IconWhatsApp className="w-7 h-7" />
    </a>
  );
}
