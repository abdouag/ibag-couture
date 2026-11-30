"use client";

import { useEffect, useState } from "react";
import Script from "next/script";
import { usePathname } from "next/navigation";

type Props = { ga4Id: string; metaPixelId: string };

const CONSENT_KEY = "ibag-consent";
type Consent = "granted" | "denied";

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
    fbq?: (...args: unknown[]) => void;
  }
}

/**
 * Lit le consentement enregistre. Exporte pour que les evenements
 * e-commerce (lib/analytics) sachent s'ils peuvent partir.
 */
export const readConsent = (): Consent | null => {
  try {
    const value = localStorage.getItem(CONSENT_KEY);
    return value === "granted" || value === "denied" ? value : null;
  } catch {
    return null;
  }
};

/**
 * GA4 et Meta Pixel, charges uniquement apres consentement explicite et
 * seulement si l'admin a renseigne les identifiants. Les identifiants sont
 * publics par nature ; aucun secret ne transite ici.
 */
export default function Analytics({ ga4Id, metaPixelId }: Props) {
  const pathname = usePathname();
  const [consent, setConsent] = useState<Consent | null>(null);
  const [ready, setReady] = useState(false);
  const hasTags = Boolean(ga4Id || metaPixelId);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- hydratation depuis le navigateur / synchronisation URL : setState volontaire dans l'effet
    setConsent(readConsent());
    setReady(true);
  }, []);

  // Page vue a chaque navigation (App Router ne recharge pas la page)
  useEffect(() => {
    if (consent !== "granted") return;
    if (ga4Id && window.gtag) window.gtag("event", "page_view", { page_path: pathname });
    if (metaPixelId && window.fbq) window.fbq("track", "PageView");
  }, [pathname, consent, ga4Id, metaPixelId]);

  const decide = (value: Consent) => {
    try {
      localStorage.setItem(CONSENT_KEY, value);
    } catch {
      // Stockage indisponible : le choix vaut pour la session
    }
    setConsent(value);
    window.dispatchEvent(new CustomEvent("ibag:consent", { detail: value }));
  };

  if (!hasTags || pathname.startsWith("/admin")) return null;

  return (
    <>
      {consent === "granted" && ga4Id && (
        <>
          <Script src={`https://www.googletagmanager.com/gtag/js?id=${ga4Id}`} strategy="afterInteractive" />
          <Script id="ga4-init" strategy="afterInteractive">
            {`window.dataLayer = window.dataLayer || [];
function gtag(){dataLayer.push(arguments);}
window.gtag = gtag;
gtag('js', new Date());
gtag('config', '${ga4Id}', { anonymize_ip: true, send_page_view: false });`}
          </Script>
        </>
      )}
      {consent === "granted" && metaPixelId && (
        <Script id="meta-pixel" strategy="afterInteractive">
          {`!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');
fbq('init', '${metaPixelId}');`}
        </Script>
      )}

      {ready && consent === null && (
        <div
          role="dialog"
          aria-label="Cookies et mesure d'audience"
          className="fixed bottom-0 left-0 right-0 z-[65] p-4 sm:p-5 pointer-events-none"
        >
          <div className="pointer-events-auto max-w-2xl mx-auto bg-paper border border-sand shadow-[0_24px_48px_-16px_rgba(17,17,17,0.3)] p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center gap-4 animate-fadeInUp">
            <p className="text-sm text-cocoa leading-relaxed flex-1">
              Nous utilisons des cookies de mesure d’audience et de publicité (Google Analytics, Meta) pour améliorer la boutique.
              Vous pouvez refuser : le site fonctionne sans.
            </p>
            <div className="flex gap-2 flex-shrink-0">
              <button onClick={() => decide("denied")} className="px-4 py-2.5 text-[11px] uppercase tracking-[0.15em] border border-sand text-cocoa hover:border-ink hover:text-ink">
                Refuser
              </button>
              <button onClick={() => decide("granted")} className="px-4 py-2.5 text-[11px] uppercase tracking-[0.15em] bg-ink text-ivory hover:bg-cocoa">
                Accepter
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
