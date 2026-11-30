import Link from "next/link";

type Props = {
  eyebrow?: string;
  title: string;
  text?: string;
  href?: string;
  linkLabel?: string;
  align?: "left" | "center";
  tone?: "light" | "dark";
};

export default function SectionHeading({ eyebrow, title, text, href, linkLabel = "Tout voir", align = "left", tone = "light" }: Props) {
  const titleColor = tone === "dark" ? "text-ivory" : "text-ink";
  const textColor = tone === "dark" ? "text-ivory/65" : "text-cocoa/80";
  const linkColor = tone === "dark" ? "text-ivory border-ivory/50 hover:text-gold hover:border-gold" : "text-ink border-ink hover:text-gold hover:border-gold";

  return (
    <div className={`flex items-end justify-between gap-6 mb-8 md:mb-12 ${align === "center" ? "flex-col items-center text-center" : ""}`}>
      <div className={align === "center" ? "max-w-2xl" : "max-w-xl"}>
        {eyebrow && <p className="eyebrow mb-3">{eyebrow}</p>}
        <h2 className={`font-serif text-[32px] leading-[1.05] md:text-[44px] ${titleColor}`}>{title}</h2>
        {text && <p className={`mt-4 text-[15px] md:text-base leading-relaxed ${textColor}`}>{text}</p>}
      </div>
      {href && (
        <Link href={href} className={`hidden sm:inline-block flex-shrink-0 text-[11px] tracking-[0.2em] uppercase border-b pb-1 transition-colors ${linkColor}`}>
          {linkLabel}
        </Link>
      )}
    </div>
  );
}
