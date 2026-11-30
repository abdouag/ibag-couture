"use client";

import { useEffect, useState, useTransition } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { IconClose } from "@/components/Icons";
import { formatPrice, UNIVERSE_LABELS } from "@/lib/site";

export type Facets = {
  total: number;
  price: { min: number; max: number };
  sizes: { value: string; count: number }[];
  colors: { name: string; hex: string | null; count: number }[];
  materials: { value: string; count: number }[];
  availability: { value: string; count: number }[];
};

type Props = {
  facets: Facets | null;
  total: number;
  /** Afficher le filtre « univers » (categories de vetements) */
  showUniverse?: boolean;
};

const SORT_OPTIONS = [
  { value: "", label: "Sélection de la maison" },
  { value: "new", label: "Nouveautés" },
  { value: "popular", label: "Meilleures ventes" },
  { value: "price", label: "Prix croissant" },
  { value: "-price", label: "Prix décroissant" },
];

const AVAILABILITY_LABELS: Record<string, string> = {
  immediate: "Disponible immédiatement",
  on_order: "Confectionné à la commande",
  custom: "Sur mesure",
  rupture: "Épuisé",
};

const SIZE_ORDER = ["XS", "S", "M", "L", "XL", "XXL", "3XL"];
const sortSizes = (a: string, b: string) => {
  const ia = SIZE_ORDER.indexOf(a);
  const ib = SIZE_ORDER.indexOf(b);
  if (ia !== -1 && ib !== -1) return ia - ib;
  if (ia !== -1) return -1;
  if (ib !== -1) return 1;
  const na = Number(a);
  const nb = Number(b);
  if (!Number.isNaN(na) && !Number.isNaN(nb)) return na - nb;
  return a.localeCompare(b);
};

const FILTER_KEYS = ["size", "color", "material", "availability", "univers", "minPrice", "maxPrice"] as const;

/**
 * Barre de filtres et de tri. L'etat vit dans l'URL : une page filtree se
 * partage, se met en favori et se retrouve avec « retour ».
 */
export default function FilterBar({ facets, total, showUniverse = true }: Props) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const [minPrice, setMinPrice] = useState(params.get("minPrice") || "");
  const [maxPrice, setMaxPrice] = useState(params.get("maxPrice") || "");

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- hydratation depuis le navigateur / synchronisation URL : setState volontaire dans l'effet
    setMinPrice(params.get("minPrice") || "");
    setMaxPrice(params.get("maxPrice") || "");
  }, [params]);

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  const selected = (key: string) => (params.get(key) || "").split(",").filter(Boolean);

  const push = (next: URLSearchParams) => {
    next.delete("page");
    startTransition(() => router.replace(`${pathname}${next.toString() ? `?${next}` : ""}`, { scroll: false }));
  };

  const toggleValue = (key: string, value: string) => {
    const next = new URLSearchParams(params.toString());
    const values = selected(key);
    const updated = values.includes(value) ? values.filter((v) => v !== value) : [...values, value];
    if (updated.length) next.set(key, updated.join(","));
    else next.delete(key);
    push(next);
  };

  const setSingle = (key: string, value: string) => {
    const next = new URLSearchParams(params.toString());
    if (value) next.set(key, value);
    else next.delete(key);
    push(next);
  };

  const applyPrice = () => {
    const next = new URLSearchParams(params.toString());
    if (minPrice) next.set("minPrice", minPrice);
    else next.delete("minPrice");
    if (maxPrice) next.set("maxPrice", maxPrice);
    else next.delete("maxPrice");
    push(next);
  };

  const clearAll = () => {
    const next = new URLSearchParams(params.toString());
    for (const key of FILTER_KEYS) next.delete(key);
    push(next);
  };

  const activeChips: { key: string; value: string; label: string }[] = [];
  for (const key of ["size", "color", "material", "availability", "univers"]) {
    for (const value of selected(key)) {
      const label =
        key === "availability" ? AVAILABILITY_LABELS[value] || value : key === "univers" ? UNIVERSE_LABELS[value] || value : value;
      activeChips.push({ key, value, label });
    }
  }
  if (params.get("minPrice") || params.get("maxPrice")) {
    activeChips.push({ key: "price", value: "", label: `${params.get("minPrice") ? formatPrice(Number(params.get("minPrice"))) : "0"} – ${params.get("maxPrice") ? formatPrice(Number(params.get("maxPrice"))) : "…"} FCFA` });
  }

  const removeChip = (chip: { key: string; value: string }) => {
    if (chip.key === "price") {
      const next = new URLSearchParams(params.toString());
      next.delete("minPrice");
      next.delete("maxPrice");
      push(next);
    } else toggleValue(chip.key, chip.value);
  };

  const sizes = [...(facets?.sizes || [])].sort((a, b) => sortSizes(a.value, b.value));
  const filterCount = activeChips.length;

  const panel = (
    <div className="space-y-8">
      {showUniverse && (
        <FilterGroup title="Univers">
          <div className="flex flex-wrap gap-2">
            {Object.entries(UNIVERSE_LABELS).map(([value, label]) => (
              <Chip key={value} active={selected("univers").includes(value)} onClick={() => toggleValue("univers", value)}>
                {label}
              </Chip>
            ))}
          </div>
        </FilterGroup>
      )}

      {sizes.length > 0 && (
        <FilterGroup title="Taille">
          <div className="flex flex-wrap gap-2">
            {sizes.map((size) => (
              <Chip key={size.value} active={selected("size").includes(size.value)} onClick={() => toggleValue("size", size.value)} square>
                {size.value === "sur-mesure" ? "Sur mesure" : size.value}
              </Chip>
            ))}
          </div>
        </FilterGroup>
      )}

      {(facets?.colors.length || 0) > 0 && (
        <FilterGroup title="Couleur">
          <div className="flex flex-wrap gap-2.5">
            {facets!.colors.map((color) => {
              const active = selected("color").includes(color.name);
              return (
                <button
                  key={color.name}
                  type="button"
                  onClick={() => toggleValue("color", color.name)}
                  aria-pressed={active}
                  title={color.name}
                  className={`flex items-center gap-2 pr-3 pl-1 py-1 border text-xs transition-colors ${active ? "border-ink text-ink" : "border-sand text-cocoa hover:border-clay"}`}
                >
                  <span className="w-5 h-5 rounded-full border border-ink/10" style={{ backgroundColor: color.hex || "#ccc" }} />
                  {color.name}
                </button>
              );
            })}
          </div>
        </FilterGroup>
      )}

      {(facets?.materials.length || 0) > 0 && (
        <FilterGroup title="Matière">
          <div className="flex flex-wrap gap-2">
            {facets!.materials.map((m) => (
              <Chip key={m.value} active={selected("material").includes(m.value)} onClick={() => toggleValue("material", m.value)}>
                {m.value}
              </Chip>
            ))}
          </div>
        </FilterGroup>
      )}

      {(facets?.availability.length || 0) > 0 && (
        <FilterGroup title="Disponibilité">
          <div className="flex flex-col gap-2">
            {facets!.availability
              .filter((a) => a.value !== "rupture")
              .map((a) => {
                const active = selected("availability").includes(a.value);
                return (
                  <label key={a.value} className="flex items-center gap-3 text-sm text-cocoa cursor-pointer">
                    <input type="checkbox" checked={active} onChange={() => toggleValue("availability", a.value)} className="accent-ink w-4 h-4" />
                    {AVAILABILITY_LABELS[a.value] || a.value}
                    <span className="text-clay text-xs">({a.count})</span>
                  </label>
                );
              })}
          </div>
        </FilterGroup>
      )}

      <FilterGroup title="Prix">
        <div className="flex items-center gap-2">
          <input type="number" inputMode="numeric" value={minPrice} onChange={(e) => setMinPrice(e.target.value)} placeholder={facets ? String(facets.price.min) : "Min"} className="input !py-2.5 text-sm" aria-label="Prix minimum" />
          <span className="text-clay">–</span>
          <input type="number" inputMode="numeric" value={maxPrice} onChange={(e) => setMaxPrice(e.target.value)} placeholder={facets ? String(facets.price.max) : "Max"} className="input !py-2.5 text-sm" aria-label="Prix maximum" />
          <button type="button" onClick={applyPrice} className="px-3 py-2.5 text-[11px] uppercase tracking-[0.12em] border border-ink text-ink hover:bg-ink hover:text-ivory">
            OK
          </button>
        </div>
      </FilterGroup>
    </div>
  );

  return (
    <div className="sticky top-16 md:top-[76px] z-40 bg-ivory/95 backdrop-blur-sm border-y border-sand">
      <div className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-12">
        <div className="flex items-center justify-between gap-3 h-14">
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="inline-flex items-center gap-2 text-[11px] uppercase tracking-[0.18em] text-ink"
            aria-expanded={open}
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.5} aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 3c2.755 0 5.455.232 8.083.678.533.09.917.556.917 1.096v1.044a2.25 2.25 0 01-.659 1.591l-5.432 5.432a2.25 2.25 0 00-.659 1.591v2.927a2.25 2.25 0 01-1.244 2.013L9.75 21v-6.568a2.25 2.25 0 00-.659-1.591L3.659 7.409A2.25 2.25 0 013 5.818V4.774c0-.54.384-1.006.917-1.096A48.32 48.32 0 0112 3z" />
            </svg>
            Filtrer{filterCount > 0 && <span className="ml-1 w-5 h-5 rounded-full bg-ink text-ivory text-[10px] flex items-center justify-center">{filterCount}</span>}
          </button>

          <p className="hidden sm:block text-xs text-clay tabular-nums">
            {total} {total > 1 ? "modèles" : "modèle"}{pending ? " …" : ""}
          </p>

          <label className="inline-flex items-center gap-2 text-[11px] uppercase tracking-[0.18em] text-ink">
            <span className="hidden sm:inline">Trier</span>
            <select
              value={params.get("sort") || ""}
              onChange={(e) => setSingle("sort", e.target.value)}
              className="bg-transparent text-[11px] uppercase tracking-[0.12em] text-ink py-2 pr-6 border-b border-sand focus:border-ink outline-none cursor-pointer"
            >
              {SORT_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>{option.label}</option>
              ))}
            </select>
          </label>
        </div>

        {activeChips.length > 0 && (
          <div className="flex items-center gap-2 pb-3 overflow-x-auto scrollbar-hide">
            {activeChips.map((chip) => (
              <button key={chip.key + chip.value} type="button" onClick={() => removeChip(chip)} className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-paper border border-sand text-xs text-ink whitespace-nowrap hover:border-ink">
                {chip.label} <IconClose className="w-3 h-3" strokeWidth={2} />
              </button>
            ))}
            <button type="button" onClick={clearAll} className="text-xs text-clay underline underline-offset-4 whitespace-nowrap ml-1">
              Tout effacer
            </button>
          </div>
        )}
      </div>

      {open && (
        <div className="fixed inset-0 z-[70]">
          <div className="absolute inset-0 bg-ink/50 animate-fadeInBackdrop" onClick={() => setOpen(false)} />
          <aside className="absolute inset-y-0 left-0 w-[90%] max-w-sm bg-paper flex flex-col animate-slideInLeft" aria-label="Filtres">
            <div className="flex items-center justify-between h-16 px-5 border-b border-sand">
              <p className="font-serif text-2xl text-ink">Filtres</p>
              <button type="button" onClick={() => setOpen(false)} className="p-2 -mr-2 text-ink" aria-label="Fermer les filtres">
                <IconClose className="w-6 h-6" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto px-5 py-6">{panel}</div>
            <div className="p-5 border-t border-sand flex gap-3">
              <button type="button" onClick={clearAll} className="flex-1 btn-ghost !px-4">Effacer</button>
              <button type="button" onClick={() => setOpen(false)} className="flex-1 btn-primary !px-4">
                Voir {total} {total > 1 ? "modèles" : "modèle"}
              </button>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}

function FilterGroup({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <fieldset>
      <legend className="text-[11px] uppercase tracking-[0.25em] text-clay mb-3">{title}</legend>
      {children}
    </fieldset>
  );
}

function Chip({ active, onClick, children, square = false }: { active: boolean; onClick: () => void; children: React.ReactNode; square?: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`${square ? "min-w-[44px] h-11 px-3" : "px-3.5 py-2"} text-sm border transition-colors ${
        active ? "border-ink bg-ink text-ivory" : "border-sand text-cocoa hover:border-ink hover:text-ink"
      }`}
    >
      {children}
    </button>
  );
}
