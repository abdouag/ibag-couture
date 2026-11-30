"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useCart, type CartMeasurements } from "@/contexts/CartContext";
import SizeGuideModal from "@/components/SizeGuideModal";
import FavoriteButton from "@/components/FavoriteButton";
import { track } from "@/lib/analytics";
import { AVAILABILITY_LABELS, displayPrice, formatPrice, hasPromo, isOutOfStock, whatsappLink, type Product } from "@/lib/site";
import { IconCheck, IconWhatsApp } from "@/components/Icons";

type Props = {
  product: Product;
  whatsapp?: string;
  depositPercent?: number;
};

const STANDARD_ORDER = ["XS", "S", "M", "L", "XL", "XXL", "3XL"];
const sortSizes = (a: string, b: string) => {
  const ia = STANDARD_ORDER.indexOf(a);
  const ib = STANDARD_ORDER.indexOf(b);
  if (ia !== -1 && ib !== -1) return ia - ib;
  const na = Number(a);
  const nb = Number(b);
  if (!Number.isNaN(na) && !Number.isNaN(nb)) return na - nb;
  return a.localeCompare(b);
};

const MEASURE_FIELDS: { key: keyof CartMeasurements; label: string; required?: boolean; hint: string }[] = [
  { key: "shoulders", label: "Épaules", required: true, hint: "d’une pointe d’épaule à l’autre" },
  { key: "chest", label: "Tour de poitrine", required: true, hint: "au plus fort" },
  { key: "waist", label: "Tour de taille", required: true, hint: "au creux de la taille" },
  { key: "hips", label: "Tour de hanches", required: true, hint: "au plus fort" },
  { key: "garmentLength", label: "Longueur souhaitée", hint: "de l’épaule à l’ourlet" },
  { key: "sleeveLength", label: "Longueur de manche", hint: "épaule → poignet" },
];

/**
 * Bloc d'achat : couleur, taille (standard, pointure ou sur mesure), options,
 * quantite, ajout au panier, commande immediate et WhatsApp. Les mesures ne
 * sont demandees que si le client choisit « sur mesure ».
 */
export default function PurchasePanel({ product, whatsapp, depositPercent = 50 }: Props) {
  const router = useRouter();
  const { addItem, setIsCartOpen } = useCart();

  const colors = (product.colors || []).filter((c) => c?.name);
  const standardSizes = [...(product.availableSizes || [])];
  const freeSizes = [...(product.sizes || [])];
  const sizes = [...new Set([...standardSizes, ...freeSizes])].sort(sortSizes);
  const customAvailable = Boolean(product.isCustomAvailable) || product.availability === "custom";
  const options = product.options || [];
  const outOfStock = isOutOfStock(product);
  const unit = displayPrice(product);
  const promo = hasPromo(product);

  const [color, setColor] = useState<string | null>(colors.length === 1 ? colors[0].name : null);
  const [size, setSize] = useState<string | null>(sizes.length === 1 && !customAvailable ? sizes[0] : sizes.length === 0 && customAvailable ? "sur-mesure" : null);
  const [quantity, setQuantity] = useState(1);
  const [selectedOptions, setSelectedOptions] = useState<string[]>([]);
  const [measurements, setMeasurements] = useState<CartMeasurements>({});
  const [error, setError] = useState<string | null>(null);
  const [added, setAdded] = useState(false);

  useEffect(() => {
    track.viewItem({ id: product._id, name: product.name, price: unit, category: product.productCategory?.name });
  }, [product._id, product.name, unit, product.productCategory?.name]);

  const isCustom = size === "sur-mesure";
  const variantStock = useMemo(() => {
    const variant = (product.variants || []).find((v) => (!v.size || v.size === size) && (!v.color || v.color === color));
    return variant ? variant.stock : null;
  }, [product.variants, size, color]);
  const maxQuantity = isCustom ? null : variantStock ?? (product.hasStock ? product.stockQuantity ?? null : null);
  const variantOut = !isCustom && maxQuantity != null && maxQuantity <= 0;

  const optionsPrice = selectedOptions.reduce((sum, name) => sum + (options.find((o) => o.name === name)?.price || 0), 0);
  const customSurcharge = isCustom ? product.customPriceImpact || 0 : 0;
  const lineTotal = (unit + optionsPrice + customSurcharge) * quantity;

  const validate = (): string | null => {
    if (colors.length > 0 && !color) return "Choisissez une couleur.";
    if ((sizes.length > 0 || customAvailable) && !size) return product.productType === "chaussure" ? "Choisissez votre pointure." : "Choisissez votre taille.";
    if (isCustom) {
      const missing = MEASURE_FIELDS.filter((f) => f.required && !measurements[f.key]);
      if (missing.length) return `Renseignez : ${missing.map((f) => f.label.toLowerCase()).join(", ")}.`;
    }
    if (variantOut) return "Cette variante est épuisée.";
    return null;
  };

  const buildItem = () => ({
    productId: product._id,
    slug: product.slug,
    name: product.name,
    category: product.productCategory?.name || product.category,
    basePrice: product.basePrice,
    promoPrice: product.promoPrice,
    mainImage: product.mainImage || product.images?.[0] || null,
    quantity,
    size,
    color,
    selectedOptions: options.filter((o) => selectedOptions.includes(o.name)),
    customSurcharge,
    measurements: isCustom ? measurements : null,
    availability: product.availability,
    maxQuantity,
  });

  const handleAdd = (goToCheckout = false) => {
    const problem = validate();
    if (problem) {
      setError(problem);
      return;
    }
    setError(null);
    addItem(buildItem());
    track.addToCart({ id: product._id, name: product.name, price: unit + optionsPrice + customSurcharge, quantity, variant: [color, size].filter(Boolean).join(" / ") });
    if (goToCheckout) {
      router.push("/checkout");
      return;
    }
    setAdded(true);
    setIsCartOpen(true);
    setTimeout(() => setAdded(false), 2000);
  };

  const whatsappMessage = `Bonjour Ibag Couture, je suis intéressé(e) par « ${product.name} »${size ? ` en taille ${size}` : ""}${color ? `, coloris ${color}` : ""}.`;
  const availability = AVAILABILITY_LABELS[product.availability || "on_order"];

  return (
    <div className="space-y-7">
      {/* Prix */}
      <div>
        <div className="flex items-baseline gap-3 flex-wrap">
          <p className="text-[26px] lg:text-[30px] text-ink tabular-nums">
            {formatPrice(unit)} <span className="text-sm text-clay">FCFA</span>
          </p>
          {promo && (
            <>
              <p className="text-base text-clay line-through tabular-nums">{formatPrice(product.basePrice)}</p>
              <span className="text-[11px] tracking-wider uppercase text-promo">−{Math.round((1 - unit / product.basePrice) * 100)} %</span>
            </>
          )}
        </div>
        <p className="mt-2 text-[13px] text-cocoa/80">
          <span className={`inline-block w-1.5 h-1.5 rounded-full mr-2 align-middle ${outOfStock ? "bg-promo" : "bg-gold"}`} aria-hidden="true" />
          {outOfStock ? "Épuisé pour le moment" : availability?.label}
          {!outOfStock && product.availability !== "immediate" && product.productionTime ? ` · ${product.productionTime} jours ouvrés` : ""}
          {!outOfStock && product.availability === "immediate" && maxQuantity != null && maxQuantity < 5 ? ` · plus que ${maxQuantity}` : ""}
        </p>
      </div>

      {/* Couleurs */}
      {colors.length > 0 && (
        <fieldset>
          <legend className="flex items-center justify-between w-full mb-3">
            <span className="text-[11px] tracking-[0.25em] uppercase text-clay">Couleur</span>
            {color && <span className="text-sm text-ink">{color}</span>}
          </legend>
          <div className="flex flex-wrap gap-2.5">
            {colors.map((c) => {
              const active = color === c.name;
              return (
                <button
                  key={c.name}
                  type="button"
                  onClick={() => setColor(c.name)}
                  aria-pressed={active}
                  aria-label={c.name}
                  title={c.name}
                  className={`w-10 h-10 rounded-full p-[3px] border transition-colors ${active ? "border-ink" : "border-sand hover:border-clay"}`}
                >
                  <span className="block w-full h-full rounded-full border border-ink/10" style={{ backgroundColor: c.hex || "#ccc" }} />
                </button>
              );
            })}
          </div>
        </fieldset>
      )}

      {/* Tailles */}
      {(sizes.length > 0 || customAvailable) && (
        <fieldset>
          <legend className="flex items-center justify-between w-full mb-3">
            <span className="text-[11px] tracking-[0.25em] uppercase text-clay">
              {product.productType === "chaussure" ? "Pointure" : product.productType === "accessoire" ? "Taille" : "Taille"}
            </span>
            {product.productType !== "accessoire" && (
              <SizeGuideModal availableSizes={standardSizes} isCustomAvailable={customAvailable} type={product.productType} />
            )}
          </legend>
          <div className="flex flex-wrap gap-2">
            {sizes.map((s) => {
              const active = size === s;
              const variant = (product.variants || []).find((v) => v.size === s && (!v.color || v.color === color));
              const disabled = variant ? variant.stock <= 0 : false;
              return (
                <button
                  key={s}
                  type="button"
                  disabled={disabled}
                  onClick={() => setSize(s)}
                  aria-pressed={active}
                  className={`min-w-[48px] h-12 px-3 inline-flex items-center justify-center border text-sm transition-colors ${
                    active ? "border-ink bg-ink text-ivory" : disabled ? "border-sand text-clay/50 line-through cursor-not-allowed" : "border-sand text-ink hover:border-ink"
                  }`}
                >
                  {s}
                </button>
              );
            })}
            {customAvailable && (
              <button
                type="button"
                onClick={() => setSize("sur-mesure")}
                aria-pressed={isCustom}
                className={`h-12 px-4 inline-flex items-center justify-center border text-sm transition-colors ${
                  isCustom ? "border-gold bg-gold text-ink" : "border-gold text-ink hover:bg-gold/10"
                }`}
              >
                Sur mesure
                {product.customPriceImpact ? <span className="ml-2 text-xs opacity-70">+{formatPrice(product.customPriceImpact)} F</span> : null}
              </button>
            )}
          </div>
        </fieldset>
      )}

      {/* Mesures sur mesure */}
      {isCustom && (
        <div className="bg-paper border border-sand p-5 animate-fadeIn">
          <p className="text-[11px] tracking-[0.25em] uppercase text-clay mb-1">Vos mesures (cm)</p>
          <p className="text-xs text-cocoa/70 mb-4">Quatre mesures suffisent pour commencer ; nous affinons avec vous sur WhatsApp ou à l’atelier.</p>
          <div className="grid grid-cols-2 gap-3">
            {MEASURE_FIELDS.map((field) => (
              <label key={field.key} className="block">
                <span className="block text-xs text-ink mb-1">
                  {field.label}
                  {field.required && <span className="text-promo"> *</span>}
                </span>
                <input
                  type="number"
                  inputMode="decimal"
                  min={10}
                  max={250}
                  value={measurements[field.key] ?? ""}
                  onChange={(e) => setMeasurements((m) => ({ ...m, [field.key]: e.target.value === "" ? undefined : Number(e.target.value) }))}
                  placeholder={field.hint}
                  className="input !py-2.5 text-sm"
                />
              </label>
            ))}
          </div>
          <label className="block mt-3">
            <span className="block text-xs text-ink mb-1">Précisions (coupe, col, broderie…)</span>
            <textarea
              rows={2}
              value={measurements.notes ?? ""}
              onChange={(e) => setMeasurements((m) => ({ ...m, notes: e.target.value }))}
              className="input !py-2.5 text-sm"
            />
          </label>
        </div>
      )}

      {/* Options */}
      {options.length > 0 && (
        <fieldset>
          <legend className="text-[11px] tracking-[0.25em] uppercase text-clay mb-3">Personnalisation</legend>
          <ul className="divide-y divide-sand border-y border-sand">
            {options.map((option) => {
              const checked = selectedOptions.includes(option.name);
              return (
                <li key={option.name}>
                  <label className="flex items-center justify-between gap-4 py-3 cursor-pointer">
                    <span className="flex items-center gap-3 text-sm text-ink">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => setSelectedOptions((prev) => (checked ? prev.filter((n) => n !== option.name) : [...prev, option.name]))}
                        className="accent-ink w-4 h-4"
                      />
                      {option.name}
                    </span>
                    <span className="text-sm text-cocoa tabular-nums">+{formatPrice(option.price)} FCFA</span>
                  </label>
                </li>
              );
            })}
          </ul>
        </fieldset>
      )}

      {/* Quantite + total */}
      <div className="flex items-center justify-between gap-4">
        <div className="inline-flex items-center border border-sand">
          <button type="button" onClick={() => setQuantity((q) => Math.max(1, q - 1))} className="w-11 h-12 text-lg text-cocoa hover:text-ink" aria-label="Réduire la quantité">−</button>
          <span className="w-10 text-center text-sm text-ink tabular-nums" aria-live="polite">{quantity}</span>
          <button type="button" onClick={() => setQuantity((q) => (maxQuantity != null ? Math.min(maxQuantity, q + 1) : q + 1))} className="w-11 h-12 text-lg text-cocoa hover:text-ink" aria-label="Augmenter la quantité">+</button>
        </div>
        <p className="text-sm text-cocoa">
          Total <span className="text-ink tabular-nums text-base ml-1">{formatPrice(lineTotal)} FCFA</span>
        </p>
      </div>

      {error && <p role="alert" className="text-sm text-promo -mt-3">{error}</p>}

      {/* Actions */}
      <div className="space-y-3" id="purchase-actions">
        {outOfStock ? (
          <>
            <div className="w-full py-4 text-center text-[11px] tracking-[0.2em] uppercase bg-sand text-clay">Épuisé</div>
            <a href={whatsappLink(whatsapp, `Bonjour Ibag Couture, « ${product.name} » est épuisé : pouvez-vous me prévenir de son retour ?`)} target="_blank" rel="noopener noreferrer" className="btn-whatsapp w-full">
              <IconWhatsApp className="w-4 h-4" /> Être prévenu du retour
            </a>
          </>
        ) : (
          <>
            <button type="button" onClick={() => handleAdd(false)} className="btn-primary w-full !py-4">
              {added ? (<><IconCheck className="w-4 h-4" /> Ajouté au panier</>) : "Ajouter au panier"}
            </button>
            <button type="button" onClick={() => handleAdd(true)} className="btn-gold w-full !py-4">
              Commander maintenant
            </button>
            <a href={whatsappLink(whatsapp, whatsappMessage)} target="_blank" rel="noopener noreferrer" onClick={() => track.contact("whatsapp_product")} className="btn-whatsapp w-full">
              <IconWhatsApp className="w-4 h-4" /> Commander via WhatsApp
            </a>
          </>
        )}
        <div className="flex items-center justify-between pt-1">
          <FavoriteButton
            variant="inline"
            item={{ productId: product._id, slug: product.slug, name: product.name, basePrice: product.basePrice, promoPrice: product.promoPrice, mainImage: product.mainImage || product.images?.[0], categoryLabel: product.productCategory?.name }}
          />
          <p className="text-[11px] text-clay">
            Acompte {depositPercent} % · solde à la livraison
          </p>
        </div>
      </div>

      {/* Barre mobile fixe */}
      {!outOfStock && (
        <div className="fixed bottom-0 left-0 right-0 lg:hidden z-50 bg-paper/95 backdrop-blur-sm border-t border-sand px-4 py-3">
          <div className="flex items-center gap-3">
            <div className="flex-1 min-w-0 leading-tight">
              <p className="text-[17px] text-ink tabular-nums">{formatPrice(lineTotal)} <span className="text-xs text-clay">FCFA</span></p>
              <p className="text-[11px] text-clay truncate">{[color, size === "sur-mesure" ? "Sur mesure" : size].filter(Boolean).join(" · ") || "Choisir les options"}</p>
            </div>
            <a href={whatsappLink(whatsapp, whatsappMessage)} target="_blank" rel="noopener noreferrer" aria-label="Commander via WhatsApp" className="flex items-center justify-center w-12 h-12 border border-whatsapp text-whatsapp-deep">
              <IconWhatsApp className="w-6 h-6" />
            </a>
            <button type="button" onClick={() => handleAdd(false)} className="flex-1 max-w-[190px] h-12 bg-ink text-ivory text-[11px] tracking-[0.2em] uppercase">
              Ajouter
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
