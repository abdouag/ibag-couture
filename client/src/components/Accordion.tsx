"use client";

import { useState, type ReactNode } from "react";

type Item = { id: string; title: string; content: ReactNode };

/**
 * Accordeon sobre : un seul panneau ouvert a la fois, le premier par defaut.
 */
export default function Accordion({ items, defaultOpen }: { items: Item[]; defaultOpen?: string }) {
  const [open, setOpen] = useState<string | null>(defaultOpen ?? items[0]?.id ?? null);
  if (items.length === 0) return null;

  return (
    <div className="divide-y divide-sand border-y border-sand">
      {items.map((item) => {
        const expanded = open === item.id;
        return (
          <div key={item.id}>
            <button
              type="button"
              onClick={() => setOpen(expanded ? null : item.id)}
              aria-expanded={expanded}
              aria-controls={`accordion-${item.id}`}
              className="w-full flex items-center justify-between py-4 text-left"
            >
              <span className="text-[12px] tracking-[0.22em] uppercase text-ink">{item.title}</span>
              <span className={`relative w-4 h-4 flex-shrink-0 text-clay transition-transform duration-300 ${expanded ? "rotate-45" : ""}`} aria-hidden="true">
                <span className="absolute left-1/2 top-0 bottom-0 w-px bg-current -translate-x-1/2" />
                <span className="absolute top-1/2 left-0 right-0 h-px bg-current -translate-y-1/2" />
              </span>
            </button>
            <div
              id={`accordion-${item.id}`}
              className={`grid transition-[grid-template-rows] duration-300 ease-out ${expanded ? "grid-rows-[1fr]" : "grid-rows-[0fr]"}`}
            >
              <div className="overflow-hidden">
                <div className="pb-5 text-[15px] text-cocoa leading-relaxed">{item.content}</div>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
