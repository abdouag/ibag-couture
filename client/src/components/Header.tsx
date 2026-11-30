"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { useCart } from "@/contexts/CartContext";
import { useFavorites } from "@/contexts/FavoritesContext";
import SearchBar from "@/components/SearchBar";
import MiniCart from "@/components/MiniCart";
import { cloudinaryUrl } from "@/lib/cloudinary";
import { UNIVERSE_LABELS, whatsappLink, type CategorySummary, type CollectionSummary, type PublicSettings } from "@/lib/site";
import { IconBag, IconChevron, IconClose, IconHeart, IconMenu, IconSearch, IconUser, IconWhatsApp } from "@/components/Icons";

type User = { _id: string; email: string; fullName?: string; role: string };

type Props = {
  categories: CategorySummary[];
  collections: CollectionSummary[];
  announcement: PublicSettings["announcement"] | null;
  store: PublicSettings["store"] | null;
};

type NavItem = {
  key: string;
  label: string;
  href: string;
  category?: CategorySummary;
  /** Panneau deroulant : categories (univers + sous-categories) ou collections */
  panel?: "category" | "collections";
};

const ANNOUNCEMENT_STORAGE_KEY = "ibag-announcement-dismissed";

const buildNav = (categories: CategorySummary[], collections: CollectionSummary[]): NavItem[] => [
  { key: "home", label: "Accueil", href: "/" },
  ...categories.map((category) => ({
    key: category.slug,
    label: category.name,
    href: `/categorie/${category.slug}`,
    category,
    panel: "category" as const,
  })),
  { key: "collections", label: "Collections", href: "/collections", panel: collections.length ? ("collections" as const) : undefined },
  { key: "custom", label: "Sur mesure", href: "/sur-mesure" },
];

export default function Header({ categories, collections, announcement, store }: Props) {
  const pathname = usePathname();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isAccountMenuOpen, setIsAccountMenuOpen] = useState(false);
  const [openPanel, setOpenPanel] = useState<string | null>(null);
  const [mobileExpanded, setMobileExpanded] = useState<string | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [isScrolled, setIsScrolled] = useState(false);
  const [showAnnouncement, setShowAnnouncement] = useState(false);
  const accountMenuRef = useRef<HTMLDivElement>(null);
  const panelTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const { totalItems, setIsCartOpen, isHydrated } = useCart();
  const favorites = useFavorites();

  const isAdmin = pathname.startsWith("/admin");
  const nav = buildNav(categories, collections);

  useEffect(() => {
    if (isAdmin || !announcement?.enabled || !announcement.text) return;
    const dismissed = sessionStorage.getItem(ANNOUNCEMENT_STORAGE_KEY);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- hydratation depuis le navigateur / synchronisation URL : setState volontaire dans l'effet
    if (!dismissed) setShowAnnouncement(true);
  }, [isAdmin, announcement]);

  useEffect(() => {
    if (isAdmin) return;
    const storedUser = localStorage.getItem("user");
    if (storedUser) {
      try {
        // eslint-disable-next-line react-hooks/set-state-in-effect -- hydratation depuis le navigateur / synchronisation URL : setState volontaire dans l'effet
        setUser(JSON.parse(storedUser));
      } catch {
        localStorage.removeItem("user");
      }
    }
    const handleScroll = () => setIsScrolled(window.scrollY > 10);
    const handleClickOutside = (event: MouseEvent) => {
      if (accountMenuRef.current && !accountMenuRef.current.contains(event.target as Node)) {
        setIsAccountMenuOpen(false);
      }
    };
    window.addEventListener("scroll", handleScroll, { passive: true });
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      window.removeEventListener("scroll", handleScroll);
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [isAdmin]);

  // Fermer les menus a chaque navigation
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- hydratation depuis le navigateur / synchronisation URL : setState volontaire dans l'effet
    setIsMenuOpen(false);
    setOpenPanel(null);
    setIsSearchOpen(false);
    setIsAccountMenuOpen(false);
  }, [pathname]);

  // Bloquer le defilement derriere le menu mobile
  useEffect(() => {
    document.body.style.overflow = isMenuOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [isMenuOpen]);

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    setUser(null);
    setIsAccountMenuOpen(false);
    window.location.href = "/";
  };

  const dismissAnnouncement = () => {
    setShowAnnouncement(false);
    sessionStorage.setItem(ANNOUNCEMENT_STORAGE_KEY, "1");
  };

  const openPanelNow = (key: string | null) => {
    if (panelTimer.current) clearTimeout(panelTimer.current);
    setOpenPanel(key);
  };
  const closePanelSoon = () => {
    if (panelTimer.current) clearTimeout(panelTimer.current);
    panelTimer.current = setTimeout(() => setOpenPanel(null), 120);
  };

  if (isAdmin) return null;

  const activePanel = nav.find((item) => item.key === openPanel && item.panel);
  const whatsapp = whatsappLink(store?.whatsapp, "Bonjour Ibag Couture, j'ai une question.");

  return (
    <>
      <div className={`sticky top-0 z-50 ${isScrolled ? "shadow-[0_1px_0_rgba(17,17,17,0.08),0_8px_24px_-16px_rgba(17,17,17,0.25)]" : ""}`}>
        {/* Bandeau d'annonce (administrable) */}
        {showAnnouncement && announcement && (
          <div role="region" aria-label="Annonce" className="bg-ink text-ivory/85">
            <div className="max-w-7xl mx-auto px-4 py-2 flex items-center justify-center relative">
              <p className="text-[11px] sm:text-xs tracking-[0.08em] text-center pr-8 leading-snug">
                {announcement.text}
                {announcement.link && announcement.linkLabel && (
                  <Link href={announcement.link} className="ml-2 text-gold underline-offset-4 hover:underline">
                    {announcement.linkLabel}
                  </Link>
                )}
              </p>
              <button
                onClick={dismissAnnouncement}
                aria-label="Fermer le bandeau"
                className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 text-ivory/60 hover:text-ivory"
              >
                <IconClose className="w-3.5 h-3.5" strokeWidth={2} />
              </button>
            </div>
          </div>
        )}

        <header className="bg-paper/95 backdrop-blur-sm border-b border-sand" onMouseLeave={closePanelSoon}>
          {/* Rangee principale : outils | logo | compte, favoris, panier */}
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-[1fr_auto_1fr] items-center h-16 md:h-[76px]">
              <div className="flex items-center gap-1">
                <button
                  onClick={() => setIsMenuOpen(true)}
                  className="lg:hidden p-2.5 -ml-2 text-ink hover:text-gold"
                  aria-label="Ouvrir le menu"
                  aria-expanded={isMenuOpen}
                >
                  <IconMenu className="w-6 h-6" />
                </button>
                <button
                  onClick={() => setIsSearchOpen((v) => !v)}
                  className="lg:hidden p-2.5 text-ink hover:text-gold"
                  aria-label="Rechercher"
                  aria-expanded={isSearchOpen}
                >
                  <IconSearch className="w-[22px] h-[22px]" />
                </button>
                <div className="hidden lg:block w-full max-w-xs">
                  <SearchBar />
                </div>
              </div>

              <Link href="/" className="flex items-center justify-center px-3" aria-label="Ibag Couture — accueil">
                <img src="/logo.png" alt="Ibag Couture" className="h-12 md:h-16 w-auto object-contain" />
              </Link>

              <div className="flex items-center justify-end gap-0.5 sm:gap-2">
                <div className="relative" ref={accountMenuRef}>
                  {user ? (
                    <button
                      onClick={() => setIsAccountMenuOpen((v) => !v)}
                      className="p-2.5 text-ink hover:text-gold"
                      aria-label="Mon compte"
                      aria-expanded={isAccountMenuOpen}
                    >
                      <IconUser className="w-[22px] h-[22px]" />
                    </button>
                  ) : (
                    <Link href="/login" className="p-2.5 inline-flex text-ink hover:text-gold" aria-label="Connexion">
                      <IconUser className="w-[22px] h-[22px]" />
                    </Link>
                  )}
                  {user && isAccountMenuOpen && (
                    <div className="absolute right-0 mt-2 w-64 bg-paper shadow-[0_20px_40px_-12px_rgba(17,17,17,0.25)] border border-sand py-2 animate-fadeIn z-50">
                      <div className="px-5 py-3 border-b border-sand">
                        <p className="text-sm text-ink">{user.fullName || "Client"}</p>
                        <p className="text-xs text-clay truncate">{user.email}</p>
                      </div>
                      <div className="py-1 text-sm">
                        {[
                          { href: "/account", label: "Mon compte" },
                          { href: "/account/orders", label: "Mes commandes" },
                          { href: "/account/measures", label: "Mes mesures" },
                          { href: "/favoris", label: "Mes favoris" },
                          ...(user.role === "admin" ? [{ href: "/admin", label: "Administration" }] : []),
                        ].map((link) => (
                          <Link key={link.href} href={link.href} className="block px-5 py-2.5 text-cocoa hover:text-ink hover:bg-ivory">
                            {link.label}
                          </Link>
                        ))}
                      </div>
                      <div className="border-t border-sand pt-1">
                        <button onClick={handleLogout} className="w-full text-left px-5 py-2.5 text-sm text-promo hover:bg-ivory">
                          Déconnexion
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                <Link href="/favoris" className="relative p-2.5 inline-flex text-ink hover:text-gold" aria-label="Mes favoris">
                  <IconHeart className="w-[22px] h-[22px]" filled={favorites.isHydrated && favorites.count > 0} />
                  {favorites.isHydrated && favorites.count > 0 && (
                    <span className="absolute top-1 right-0.5 min-w-[17px] h-[17px] px-1 rounded-full bg-gold text-ink text-[10px] font-medium flex items-center justify-center">
                      {favorites.count > 9 ? "9+" : favorites.count}
                    </span>
                  )}
                </Link>

                <button onClick={() => setIsCartOpen(true)} className="relative p-2.5 text-ink hover:text-gold" aria-label="Panier">
                  <IconBag className="w-[22px] h-[22px]" />
                  {isHydrated && totalItems > 0 && (
                    <span className="absolute top-1 right-0.5 min-w-[17px] h-[17px] px-1 rounded-full bg-ink text-ivory text-[10px] font-medium flex items-center justify-center">
                      {totalItems > 9 ? "9+" : totalItems}
                    </span>
                  )}
                </button>
              </div>
            </div>

            {isSearchOpen && (
              <div className="lg:hidden pb-3 animate-fadeIn">
                <SearchBar isMobile />
              </div>
            )}
          </div>

          {/* Navigation desktop + mega menu */}
          <nav aria-label="Navigation principale" className="hidden lg:block border-t border-sand/70">
            <div className="max-w-7xl mx-auto px-8">
              <ul className="flex items-center justify-center gap-9 h-11">
                {nav.map((item) => {
                  const isActive = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
                  return (
                    <li
                      key={item.key}
                      onMouseEnter={() => (item.panel ? openPanelNow(item.key) : openPanelNow(null))}
                      onFocus={() => item.panel && openPanelNow(item.key)}
                    >
                      <Link
                        href={item.href}
                        className={`relative inline-flex items-center h-11 text-[11px] uppercase tracking-[0.18em] transition-colors ${
                          isActive || openPanel === item.key ? "text-ink" : "text-cocoa hover:text-ink"
                        }`}
                      >
                        {item.label}
                        <span
                          className={`absolute left-0 right-0 -bottom-px h-px bg-gold transition-opacity ${
                            isActive || openPanel === item.key ? "opacity-100" : "opacity-0"
                          }`}
                        />
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>

            {activePanel && (
              <div
                className="absolute left-0 right-0 bg-paper border-t border-sand shadow-[0_32px_48px_-24px_rgba(17,17,17,0.3)] animate-fadeIn"
                onMouseEnter={() => openPanelNow(activePanel.key)}
              >
                <div className="max-w-7xl mx-auto px-8 py-9">
                  {activePanel.panel === "category" && activePanel.category && (
                    <MegaCategory category={activePanel.category} collections={collections} />
                  )}
                  {activePanel.panel === "collections" && <MegaCollections collections={collections} />}
                </div>
              </div>
            )}
          </nav>
        </header>
      </div>

      {/* Menu mobile : tiroir plein ecran */}
      {isMenuOpen && (
        <div className="fixed inset-0 z-[70] lg:hidden">
          <div className="absolute inset-0 bg-ink/50 animate-fadeInBackdrop" onClick={() => setIsMenuOpen(false)} />
          <div className="absolute inset-y-0 left-0 w-[88%] max-w-sm bg-paper flex flex-col animate-slideInLeft">
            <div className="flex items-center justify-between h-16 px-5 border-b border-sand">
              <img src="/logo.png" alt="Ibag Couture" className="h-10 w-auto" />
              <button onClick={() => setIsMenuOpen(false)} className="p-2 -mr-2 text-ink" aria-label="Fermer le menu">
                <IconClose className="w-6 h-6" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto">
              <ul className="py-2">
                {nav.map((item) => {
                  const children = item.category?.children || [];
                  const hasPanel = item.panel === "category" || (item.panel === "collections" && collections.length > 0);
                  const expanded = mobileExpanded === item.key;
                  return (
                    <li key={item.key} className="border-b border-sand/60">
                      <div className="flex items-stretch">
                        <Link
                          href={item.href}
                          onClick={() => setIsMenuOpen(false)}
                          className="flex-1 px-5 py-4 font-serif text-[22px] text-ink"
                        >
                          {item.label}
                        </Link>
                        {hasPanel && (
                          <button
                            onClick={() => setMobileExpanded(expanded ? null : item.key)}
                            className="px-5 text-clay"
                            aria-label={expanded ? `Replier ${item.label}` : `Déplier ${item.label}`}
                            aria-expanded={expanded}
                          >
                            <IconChevron className={`w-4 h-4 transition-transform ${expanded ? "rotate-90" : ""}`} />
                          </button>
                        )}
                      </div>
                      {expanded && (
                        <div className="px-5 pb-4 animate-fadeIn">
                          {item.panel === "category" && item.category && (
                            <div className="grid grid-cols-2 gap-x-4 gap-y-2.5 text-sm text-cocoa">
                              <Link href={item.href} onClick={() => setIsMenuOpen(false)} className="text-ink">
                                Tout voir
                              </Link>
                              {children.map((child) => (
                                <Link key={child._id} href={`/categorie/${child.slug}`} onClick={() => setIsMenuOpen(false)}>
                                  {child.name}
                                </Link>
                              ))}
                              {item.category.type === "vetement" &&
                                Object.entries(UNIVERSE_LABELS).map(([slug, label]) => (
                                  <Link key={slug} href={`${item.href}?univers=${slug}`} onClick={() => setIsMenuOpen(false)}>
                                    {label}
                                  </Link>
                                ))}
                            </div>
                          )}
                          {item.panel === "collections" && (
                            <div className="grid grid-cols-1 gap-2.5 text-sm text-cocoa">
                              {collections.map((collection) => (
                                <Link key={collection._id} href={`/collections/${collection.slug}`} onClick={() => setIsMenuOpen(false)}>
                                  {collection.name}
                                </Link>
                              ))}
                            </div>
                          )}
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>

              <div className="px-5 py-5 space-y-3 text-sm">
                <Link href="/favoris" onClick={() => setIsMenuOpen(false)} className="flex items-center gap-3 text-cocoa">
                  <IconHeart className="w-5 h-5" /> Mes favoris
                </Link>
                <Link href="/suivi" onClick={() => setIsMenuOpen(false)} className="flex items-center gap-3 text-cocoa">
                  <IconBag className="w-5 h-5" /> Suivre ma commande
                </Link>
                {user ? (
                  <>
                    <Link href="/account" onClick={() => setIsMenuOpen(false)} className="flex items-center gap-3 text-cocoa">
                      <IconUser className="w-5 h-5" /> {user.fullName || "Mon compte"}
                    </Link>
                    <button onClick={handleLogout} className="text-promo">Déconnexion</button>
                  </>
                ) : (
                  <Link href="/login" onClick={() => setIsMenuOpen(false)} className="flex items-center gap-3 text-cocoa">
                    <IconUser className="w-5 h-5" /> Connexion / Créer un compte
                  </Link>
                )}
              </div>
            </div>

            <div className="p-5 border-t border-sand">
              <a href={whatsapp} target="_blank" rel="noopener noreferrer" className="btn-whatsapp w-full">
                <IconWhatsApp className="w-5 h-5" /> Écrire sur WhatsApp
              </a>
            </div>
          </div>
        </div>
      )}

      <MiniCart />
    </>
  );
}

/* ------------------------------------------------------------------------- */

function MegaCategory({ category, collections }: { category: CategorySummary; collections: CollectionSummary[] }) {
  const children = category.children || [];
  const image = category.image ? cloudinaryUrl(category.image, { w: 700 }) : null;
  const universes = category.type === "vetement" ? Object.entries(UNIVERSE_LABELS) : [];

  return (
    <div className="grid grid-cols-12 gap-10">
      <div className="col-span-3">
        <p className="eyebrow mb-4">{category.name}</p>
        <ul className="space-y-2.5 text-sm">
          <li>
            <Link href={`/categorie/${category.slug}`} className="text-ink hover:text-gold">
              Tout voir
            </Link>
          </li>
          {children.map((child) => (
            <li key={child._id}>
              <Link href={`/categorie/${child.slug}`} className="text-cocoa hover:text-ink">
                {child.name}
              </Link>
            </li>
          ))}
          <li>
            <Link href={`/categorie/${category.slug}?sort=new`} className="text-cocoa hover:text-ink">
              Nouveautés
            </Link>
          </li>
          <li>
            <Link href={`/categorie/${category.slug}?availability=immediate`} className="text-cocoa hover:text-ink">
              Disponible immédiatement
            </Link>
          </li>
        </ul>
      </div>

      {universes.length > 0 && (
        <div className="col-span-2">
          <p className="eyebrow mb-4">Univers</p>
          <ul className="space-y-2.5 text-sm">
            {universes.map(([slug, label]) => (
              <li key={slug}>
                <Link href={`/categorie/${category.slug}?univers=${slug}`} className="text-cocoa hover:text-ink">
                  {label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}

      {collections.length > 0 && (
        <div className={universes.length ? "col-span-3" : "col-span-5"}>
          <p className="eyebrow mb-4">Collections</p>
          <ul className="space-y-2.5 text-sm">
            {collections.slice(0, 6).map((collection) => (
              <li key={collection._id}>
                <Link href={`/collections/${collection.slug}`} className="text-cocoa hover:text-ink">
                  {collection.name}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}

      <Link
        href={`/categorie/${category.slug}`}
        className={`group relative overflow-hidden bg-sand-light aspect-[16/9] max-h-[260px] ${collections.length ? "col-span-4" : "col-span-7"}`}
      >
        {image && (
          <img src={image} alt={category.name} className="absolute inset-0 w-full h-full object-cover object-[center_20%] transition-transform duration-700 group-hover:scale-[1.03]" />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-ink/70 via-ink/10 to-transparent" />
        <div className="absolute bottom-0 left-0 right-0 p-5">
          <p className="font-serif text-2xl text-white">{category.name}</p>
          {category.description && <p className="text-white/70 text-xs mt-1 line-clamp-2">{category.description}</p>}
        </div>
      </Link>
    </div>
  );
}

function MegaCollections({ collections }: { collections: CollectionSummary[] }) {
  return (
    <div className="grid grid-cols-4 gap-6">
      {collections.slice(0, 4).map((collection) => {
        const image = collection.image || collection.coverImage;
        return (
          <Link key={collection._id} href={`/collections/${collection.slug}`} className="group">
            <div className="relative aspect-[4/5] overflow-hidden bg-sand-light mb-3">
              {image && (
                <img
                  src={cloudinaryUrl(image, { w: 600 })}
                  alt={collection.name}
                  className="w-full h-full object-cover object-[center_15%] transition-transform duration-700 group-hover:scale-[1.03]"
                />
              )}
            </div>
            <p className="font-serif text-lg text-ink group-hover:text-gold">{collection.name}</p>
            {collection.subtitle && <p className="text-xs text-clay mt-0.5">{collection.subtitle}</p>}
          </Link>
        );
      })}
      {collections.length > 4 && (
        <Link href="/collections" className="col-span-4 text-[11px] uppercase tracking-[0.2em] text-ink border-b border-ink w-fit pb-1 hover:text-gold hover:border-gold">
          Toutes les collections
        </Link>
      )}
    </div>
  );
}
