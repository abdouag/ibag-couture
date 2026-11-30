"use client";

import Link from "next/link";
import { useState } from "react";
import ProductCard from "@/components/ProductCard";
import { IconArrow } from "@/components/Icons";
import type { Product } from "@/lib/site";

export type ShowcaseTab = { key: string; label: string; products: Product[] };

type Props = {
  title: string;
  eyebrow?: string;
  href: string;
  tabs: ShowcaseTab[];
  /** Produits affiches quand aucun onglet n'est choisi */
  all: Product[];
  limit?: number;
};

/**
 * Rail de categorie avec onglets (sous-categories ou univers) : la structure
 * marchande d'une boutique, dans la direction de la maison. Le changement
 * d'onglet se fait sans rechargement, sur les produits deja charges.
 */
export default function CategoryShowcase({ title, eyebrow, href, tabs, all, limit = 8 }: Props) {
  const [active, setActive] = useState<string>("all");
  const products = (active === "all" ? all : tabs.find((t) => t.key === active)?.products || all).slice(0, limit);
  const showTabs = tabs.length > 1;

  return (
    <section className="py-14 md:py-20 border-t border-sand">
      <div className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-12">
        <div className="flex items-end justify-between gap-6 mb-6 md:mb-8">
          <div>
            {eyebrow && <p className="eyebrow mb-2">{eyebrow}</p>}
            <h2 className="font-serif text-[30px] md:text-[40px] leading-[1.05] text-ink">{title}</h2>
          </div>
          <Link href={href} className="inline-flex items-center gap-2 text-[13px] text-ink hover:text-gold-text whitespace-nowrap">
            Tout voir <IconArrow className="w-4 h-4" />
          </Link>
        </div>

        {showTabs && (
          <div className="-mx-5 px-5 sm:mx-0 sm:px-0 flex gap-2 overflow-x-auto scrollbar-hide mb-6 md:mb-8" role="tablist" aria-label={`Filtrer ${title}`}>
            {[{ key: "all", label: "Tout" }, ...tabs].map((tab) => {
              const selected = active === tab.key;
              return (
                <button
                  key={tab.key}
                  role="tab"
                  aria-selected={selected}
                  onClick={() => setActive(tab.key)}
                  className={`flex-shrink-0 h-9 px-4 text-[13px] border transition-colors ${
                    selected ? "bg-ink text-ivory border-ink" : "bg-paper text-cocoa border-sand hover:border-ink hover:text-ink"
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        )}

        <div className="-mx-5 px-5 sm:mx-0 sm:px-0 flex gap-4 overflow-x-auto pb-3 snap-x snap-mandatory scrollbar-hide md:grid md:grid-cols-3 lg:grid-cols-4 md:gap-x-6 lg:gap-x-8 md:gap-y-10 md:overflow-visible md:pb-0">
          {products.map((product) => (
            <div key={product._id} className="flex-shrink-0 w-[68%] xs:w-[58%] sm:w-[42%] md:w-auto snap-start">
              <ProductCard product={product} />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
