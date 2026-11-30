import Link from "next/link";
import FooterMapWrapper from "@/components/FooterMapWrapper";
import { getCategories, getPublicSettings, whatsappLink } from "@/lib/site";
import { IconFacebook, IconInstagram, IconMail, IconPhone, IconPin, IconTikTok, IconWhatsApp } from "@/components/Icons";

type FooterProps = {
  variant?: "full" | "compact";
};

/**
 * Pied de page. Composant serveur : il lit ses donnees lui-meme (categories,
 * coordonnees, reseaux) pour que chaque page puisse l'inclure sans rien passer.
 */
export default async function Footer({ variant = "full" }: FooterProps) {
  const [settings, categories] = await Promise.all([getPublicSettings(), getCategories()]);
  const store = settings?.store;
  const social = settings?.social;
  const payments = settings?.payments?.methods ?? [];
  const menuCategories = categories.filter((c) => !c.parentId && !c.parent).slice(0, 6);
  const whatsapp = whatsappLink(store?.whatsapp, "Bonjour Ibag Couture, j'ai une question.");
  const year = new Date().getFullYear();

  if (variant === "compact") {
    return (
      <footer className="bg-ink text-ivory/70 py-10 border-t border-ivory/10">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 flex flex-col md:flex-row items-center justify-between gap-5 text-sm">
          <Link href="/" className="font-serif text-xl text-ivory tracking-wide">
            Ibag <span className="font-light">Couture</span>
          </Link>
          <nav className="flex flex-wrap justify-center gap-x-6 gap-y-2">
            <Link href="/collections" className="hover:text-gold">Collections</Link>
            <Link href="/sur-mesure" className="hover:text-gold">Sur mesure</Link>
            <Link href="/suivi" className="hover:text-gold">Suivi de commande</Link>
            <Link href="/contact" className="hover:text-gold">Contact</Link>
          </nav>
          <p className="text-ivory/40 text-xs">&copy; {year} Ibag Couture</p>
        </div>
      </footer>
    );
  }

  return (
    <footer id="contact" className="bg-ink text-ivory/70 pattern-adinkra">
      <div className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-12 pt-16 pb-10">
        <div className="grid grid-cols-2 md:grid-cols-12 gap-x-8 gap-y-10">
          {/* Maison */}
          <div className="col-span-2 md:col-span-4">
            <Link href="/" className="font-serif text-3xl text-ivory tracking-wide">
              Ibag <span className="font-light italic">Couture</span>
            </Link>
            <span className="block rule-gold my-5" aria-hidden="true" />
            <p className="text-ivory/60 leading-relaxed max-w-sm text-[15px]">
              Maison de couture à Dakar. Costumes, boubous et tenues de cérémonie confectionnés à la main, en prêt-à-porter ou à vos mesures.
            </p>
            <div className="flex items-center gap-4 mt-6">
              {social?.instagram && (
                <a href={social.instagram} target="_blank" rel="noopener noreferrer" className="text-ivory/60 hover:text-gold" aria-label="Instagram">
                  <IconInstagram className="w-5 h-5" />
                </a>
              )}
              {social?.facebook && (
                <a href={social.facebook} target="_blank" rel="noopener noreferrer" className="text-ivory/60 hover:text-gold" aria-label="Facebook">
                  <IconFacebook className="w-5 h-5" />
                </a>
              )}
              {social?.tiktok && (
                <a href={social.tiktok} target="_blank" rel="noopener noreferrer" className="text-ivory/60 hover:text-gold" aria-label="TikTok">
                  <IconTikTok className="w-5 h-5" />
                </a>
              )}
              <a href={whatsapp} target="_blank" rel="noopener noreferrer" className="text-gold hover:text-ivory" aria-label="WhatsApp">
                <IconWhatsApp className="w-5 h-5" />
              </a>
            </div>
          </div>

          {/* Boutique */}
          <div className="md:col-span-2">
            <h4 className="text-[11px] uppercase tracking-[0.25em] text-ivory mb-5">Boutique</h4>
            <ul className="space-y-2.5 text-sm">
              {menuCategories.map((category) => (
                <li key={category._id}>
                  <Link href={`/categorie/${category.slug}`} className="hover:text-gold">{category.name}</Link>
                </li>
              ))}
              <li><Link href="/collections" className="hover:text-gold">Collections</Link></li>
              <li><Link href="/sur-mesure" className="hover:text-gold">Sur mesure</Link></li>
            </ul>
          </div>

          {/* Aide */}
          <div className="md:col-span-2">
            <h4 className="text-[11px] uppercase tracking-[0.25em] text-ivory mb-5">Aide</h4>
            <ul className="space-y-2.5 text-sm">
              <li><Link href="/suivi" className="hover:text-gold">Suivre ma commande</Link></li>
              <li><Link href="/livraison-et-paiement" className="hover:text-gold">Livraison &amp; paiement</Link></li>
              <li><Link href="/guide-des-tailles" className="hover:text-gold">Guide des tailles</Link></li>
              <li><Link href="/notre-maison" className="hover:text-gold">Notre maison</Link></li>
              <li><Link href="/contact" className="hover:text-gold">Contact</Link></li>
              <li><Link href="/favoris" className="hover:text-gold">Mes favoris</Link></li>
            </ul>
          </div>

          {/* Contact */}
          <div className="col-span-2 md:col-span-4">
            <h4 className="text-[11px] uppercase tracking-[0.25em] text-ivory mb-5">Nous trouver</h4>
            <ul className="space-y-3 text-sm">
              {store?.address && (
                <li>
                  <a href={store.mapsUrl || "#"} target="_blank" rel="noopener noreferrer" className="flex items-start gap-3 hover:text-gold">
                    <IconPin className="w-4 h-4 mt-0.5 flex-shrink-0 text-gold" />
                    <span>{store.address}{store.hours ? <span className="block text-ivory/45 text-xs mt-0.5">{store.hours}</span> : null}</span>
                  </a>
                </li>
              )}
              {store?.phone && (
                <li>
                  <a href={`tel:${store.phone.replace(/\s/g, "")}`} className="flex items-center gap-3 hover:text-gold">
                    <IconPhone className="w-4 h-4 flex-shrink-0 text-gold" /> {store.phone}
                  </a>
                </li>
              )}
              {store?.email && (
                <li>
                  <a href={`mailto:${store.email}`} className="flex items-center gap-3 hover:text-gold">
                    <IconMail className="w-4 h-4 flex-shrink-0 text-gold" /> {store.email}
                  </a>
                </li>
              )}
            </ul>
            <div className="mt-5 h-[160px] overflow-hidden border border-ivory/10">
              <FooterMapWrapper />
            </div>
          </div>
        </div>

        {/* Paiement & legal */}
        <div className="mt-14 pt-7 border-t border-ivory/10 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[10px] uppercase tracking-[0.2em] text-ivory/40 mr-2">Paiement</span>
            {payments.map((method) => (
              <span key={method.method} className="px-2.5 py-1 border border-ivory/15 text-[11px] text-ivory/70">
                {method.label}
              </span>
            ))}
          </div>
          <div className="flex flex-wrap gap-x-5 gap-y-2 text-xs text-ivory/45">
            <Link href="/mentions-legales" className="hover:text-gold">Mentions légales</Link>
            <Link href="/cgv" className="hover:text-gold">Conditions de vente</Link>
            <Link href="/confidentialite" className="hover:text-gold">Confidentialité</Link>
            <span>&copy; {year} Ibag Couture</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
