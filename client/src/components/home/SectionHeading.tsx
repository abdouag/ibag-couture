import Link from "next/link";
import { IconArrow } from "@/components/Icons";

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
  const linkColor = tone === "dark" ? "text-ivory hover:text-gold" : "text-ink hover:text-gold-text";

  return (
    <div className={`flex items-end justify-between gap-6 mb-8 md:mb-12 ${align === "center" ? "flex-col items-center text-center" : ""}`}>
      <div className={align === "center" ? "max-w-2xl" : "max-w-xl"}>
        {eyebrow && <p className="eyebrow mb-3">{eyebrow}</p>}
        <h2 className={`font-serif text-[32px] leading-[1.05] md:text-[44px] ${titleColor}`}>{title}</h2>
        {text && <p className={`mt-4 text-[15px] md:text-base leading-relaxed ${textColor}`}>{text}</p>}
      </div>
      {href && (
        <Link href={href} className={`hidden sm:inline-flex items-center gap-2 flex-shrink-0 text-[13px] transition-colors ${linkColor}`}>
          {linkLabel} <IconArrow className="w-4 h-4" />
        </Link>
      )}
    </div>
  );
}
