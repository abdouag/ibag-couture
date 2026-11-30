import ProductCard from "@/components/ProductCard";
import SectionHeading from "@/components/home/SectionHeading";
import type { Product } from "@/lib/site";

type Props = {
  eyebrow?: string;
  title: string;
  text?: string;
  href?: string;
  linkLabel?: string;
  products: Product[];
  tone?: "light" | "paper";
  eagerCount?: number;
};

/**
 * Rangee de produits : defilement horizontal avec accroche sur mobile,
 * grille sur desktop.
 */
export default function ProductRail({ eyebrow, title, text, href, linkLabel, products, tone = "light", eagerCount = 0 }: Props) {
  if (products.length === 0) return null;
  return (
    <section className={`py-16 md:py-24 ${tone === "paper" ? "bg-paper" : ""}`}>
      <div className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-12">
        <SectionHeading eyebrow={eyebrow} title={title} text={text} href={href} linkLabel={linkLabel} />
        <div className="-mx-5 px-5 sm:mx-0 sm:px-0 flex gap-4 overflow-x-auto pb-3 snap-x snap-mandatory scrollbar-hide md:grid md:grid-cols-3 lg:grid-cols-4 md:gap-x-6 lg:gap-x-8 md:gap-y-10 md:overflow-visible md:pb-0">
          {products.slice(0, 8).map((product, index) => (
            <div key={product._id} className="flex-shrink-0 w-[68%] xs:w-[58%] sm:w-[42%] md:w-auto snap-start">
              <ProductCard product={product} eager={index < eagerCount} />
            </div>
          ))}
        </div>
        {href && (
          <div className="mt-8 text-center sm:hidden">
            <a href={href} className="btn-ghost">{linkLabel || "Tout voir"}</a>
          </div>
        )}
      </div>
    </section>
  );
}
