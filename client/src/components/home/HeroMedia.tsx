"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { formatPrice } from "@/lib/site";

type HeroImage = { url: string; alt: string; href?: string; label?: string; price?: number };

type Props = {
  images: HeroImage[];
  videoUrl?: string;
  posterUrl?: string;
  interval?: number;
};

/**
 * Media du hero : video muette en boucle si l'admin en a fourni une, sinon
 * diaporama en fondu. L'ordre des images est celui fourni par le serveur
 * (pas de tirage au sort, pour eviter une erreur d'hydratation).
 */
export default function HeroMedia({ images, videoUrl, posterUrl, interval = 7000 }: Props) {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (videoUrl || images.length <= 1) return;
    const timer = setInterval(() => setIndex((i) => (i + 1) % images.length), interval);
    return () => clearInterval(timer);
  }, [images.length, interval, videoUrl]);

  if (videoUrl) {
    return (
      <div className="absolute inset-0 overflow-hidden bg-ink">
        <video
          className="w-full h-full object-cover object-[center_20%]"
          src={videoUrl}
          poster={posterUrl || undefined}
          autoPlay
          muted
          loop
          playsInline
          preload="metadata"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-ink/85 via-ink/25 to-ink/5 lg:from-ink/30 lg:via-transparent lg:to-transparent" />
      </div>
    );
  }

  if (images.length === 0) {
    return (
      <div className="absolute inset-0 bg-cocoa">
        <div className="absolute inset-0 bg-gradient-to-t from-ink/80 to-transparent" />
      </div>
    );
  }

  return (
    <div className="absolute inset-0 overflow-hidden bg-ink">
      {images.map((image, i) => (
        <div
          key={image.url + i}
          className={`absolute inset-0 transition-opacity duration-[1200ms] ease-in-out ${i === index ? "opacity-100" : "opacity-0"}`}
          aria-hidden={i !== index}
        >
          <div className={i === index ? "absolute inset-0 animate-hero-zoom" : "absolute inset-0"}>
            <img
              src={image.url}
              alt={image.alt}
              className="w-full h-full object-cover"
              style={{ objectPosition: "center 15%" }}
              loading={i === 0 ? "eager" : "lazy"}
              fetchPriority={i === 0 ? "high" : undefined}
            />
          </div>
        </div>
      ))}
      <div className="absolute inset-0 bg-gradient-to-t from-ink/85 via-ink/30 to-ink/10 lg:from-ink/35 lg:via-transparent lg:to-transparent" />

      {/* Etiquette « achetable » de la photo affichee */}
      {images[index]?.href && (
        <Link
          href={images[index].href as string}
          className="absolute z-20 top-4 right-4 lg:top-auto lg:right-auto lg:left-8 lg:bottom-8 inline-flex items-center gap-3 bg-paper/95 text-ink pl-3 pr-4 py-2 text-[12px] hover:bg-paper transition-colors"
        >
          <span className="w-1.5 h-1.5 rounded-full bg-gold" aria-hidden="true" />
          <span className="max-w-[200px] truncate">{images[index].label}</span>
          {images[index].price != null && <span className="text-clay tabular-nums">{formatPrice(images[index].price)} F</span>}
        </Link>
      )}

      {images.length > 1 && (
        <div className="absolute bottom-5 left-1/2 -translate-x-1/2 lg:left-auto lg:right-8 lg:translate-x-0 flex gap-2 z-20">
          {images.slice(0, 6).map((_, i) => (
            <button
              key={i}
              onClick={() => setIndex(i)}
              className={`h-1.5 rounded-full transition-[width,background-color] duration-300 ${i === index ? "bg-gold w-6" : "bg-white/40 hover:bg-white/70 w-1.5"}`}
              aria-label={`Voir l’image ${i + 1}`}
            />
          ))}
        </div>
      )}
    </div>
  );
}
