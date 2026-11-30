import { cloudinaryUrl } from "@/lib/cloudinary";
import { IconInstagram } from "@/components/Icons";
import type { PublicSettings } from "@/lib/site";

type Props = { social: PublicSettings["social"] };

/**
 * Galerie Instagram : posts reels renseignes par l'admin (image + lien du
 * post). Aucun contenu simule : sans post, la section n'apparait pas.
 */
export default function InstagramGallery({ social }: Props) {
  const posts = (social.instagramPosts || []).filter((p) => p.image).slice(0, 8);
  if (posts.length === 0) return null;
  const handle = social.instagram ? social.instagram.replace(/\/$/, "").split("/").pop() : "";

  return (
    <section className="py-16 md:py-24 bg-paper border-t border-sand">
      <div className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-12">
        <div className="flex flex-col items-center text-center mb-8 md:mb-12">
          <p className="eyebrow mb-3">Instagram</p>
          <h2 className="font-serif text-[32px] md:text-[44px] leading-[1.05] text-ink">Suivez l’atelier</h2>
          {social.instagram && (
            <a href={social.instagram} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 mt-4 text-sm text-cocoa hover:text-ink">
              <IconInstagram className="w-4 h-4" /> @{handle}
            </a>
          )}
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-3">
          {posts.map((post, index) => (
            <a
              key={post.image + index}
              href={post.href || social.instagram}
              target="_blank"
              rel="noopener noreferrer"
              className="group relative aspect-square overflow-hidden bg-sand-light"
            >
              <img src={cloudinaryUrl(post.image, { w: 600 })} alt={post.alt || "Publication Instagram Ibag Couture"} className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-[1.05]" loading="lazy" />
              <span className="absolute inset-0 bg-ink/0 group-hover:bg-ink/30 transition-colors flex items-center justify-center">
                <IconInstagram className="w-6 h-6 text-ivory opacity-0 group-hover:opacity-100 transition-opacity" />
              </span>
            </a>
          ))}
        </div>
      </div>
    </section>
  );
}
