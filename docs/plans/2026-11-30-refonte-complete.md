# Refonte complète — Ibag Couture

> Date : 2026-11-30
> Branche : `claude/ibagcouture-project-analysis-49sox7`
> Statut : livré sur la branche, voir `2026-11-30-refonte-rapport.md` — aucun déploiement production avant validation

## 1. Audit de l'existant (synthèse)

**Stack.** Next.js 16 (App Router, Turbopack) + Tailwind 4 sur Vercel ;
Express 5 + Prisma 6 + PostgreSQL sur Render ; Cloudinary pour les images ;
Gemini pour la génération de fiches ; SMTP Nodemailer ; export Excel.

**Ce qui marche.** API stable sur PostgreSQL (69 tests), admin complet
(produits, commandes, clients, atelier, finances), génération IA de fiches,
pages vitrine redessinées en octobre (accueil, collections, fiche produit).

**Points bloquants pour un vrai e-commerce.**

| Constat | Conséquence |
|---|---|
| Catégories figées dans un enum (`homme/femme/traditionnel/moderne`) | Impossible d'ajouter Boubous, Chaussures, Accessoires sans redéploiement |
| Pas de couleurs, pas de pointures, pas de matières, pas d'entretien | Fiche produit incomplète pour du prêt-à-porter et des chaussures |
| Commande = 1 produit (`Order.product`) | Pas de panier multi-articles, pas de livraison, pas de code promo |
| Panier local uniquement, commande via WhatsApp | Aucune conversion mesurable, pas de tunnel |
| Textes de l'accueil et bandeau codés en dur | L'admin ne peut rien changer sans développeur |
| Aucun avis, aucune galerie Instagram, pas de pixel/GA4 | Site non prêt pour les campagnes Meta |
| Palette ancienne (`#0D0D0D`, `#C9A45C`) dispersée dans 200 occurrences | Pas de design system |

**Marketing existant.** Aucun GA4, aucun Meta Pixel, aucun tag manager dans
le code. Pas de doublon à craindre : l'intégration part de zéro, pilotée par
l'admin (identifiants publics) et soumise au consentement.

## 2. Direction artistique

Luxe épuré, chaleur africaine contenue. Beaucoup de blanc cassé, photos
plein cadre, typographie serif pour les titres, sans pour le corps. L'or
n'est jamais une surface : un filet, une puce, un label.

| Rôle | Couleur | Usage |
|---|---|---|
| Ink | `#111111` | Texte, header, boutons primaires, footer |
| Ivory | `#F8F5EF` | Fond de page |
| Sand | `#D8C9B5` | Bordures, fonds de carte, séparateurs |
| Cocoa | `#382B23` | Texte secondaire, surfaces sombres chaudes |
| Gold | `#B49A68` | Accents (labels, puces, états actifs) |
| Clay | `#8A6E58` | Texte tertiaire |
| Promo | `#9C2F2F` | Prix barrés, remises |

Typographie : **Cormorant Garamond** (titres, 400/500, italique pour l'emphase)
et **Geist** (corps, labels majuscules espacés). Motifs africains : filigrane
géométrique très léger (`.pattern-adinkra`) dans les sections sombres.

Animations : apparitions au scroll (ScrollReveal existant), transitions
d'image 500–700 ms, aucune animation décorative permanente.

## 3. Design system (`client/src/app/globals.css`)

Tokens CSS (`--ink`, `--ivory`, `--sand`, `--cocoa`, `--gold`, `--clay`),
exposés à Tailwind via `@theme` (`bg-ink`, `text-gold`, `border-sand`…).
Composants : `.btn-primary`, `.btn-outline`, `.btn-gold`, `.label`,
`.eyebrow`, `.input`, `.card`. Les anciens tokens restent en alias pendant la
migration des pages.

## 4. Modèle de données (migration additive)

- `product_categories` : catégories administrables (type vêtement /
  chaussure / accessoire, image, SEO, ordre, menu).
- `collections` ↔ `products` (many-to-many).
- `products` : `categoryId`, `productType`, `availability`
  (immediate / on_order / custom), `sizes` libres, `colors`, `variants`,
  `materials`, `careInstructions`, `details`, `shortDescription`,
  `isFeatured`, `salesCount`, `videoUrl`, SEO.
- `orders` : `items[]` (`order_items`), adresse et zone de livraison,
  `shippingFee`, `discountCode`/`discountAmount`, `depositAmount`,
  `paymentMethod`, `trackingToken`, `source`. Les anciens champs
  mono-produit restent pour les commandes historiques.
- `shipping_zones`, `promo_codes`, `reviews` (approuvés par l'admin),
  `custom_requests`, `abandoned_carts` (consentement), `settings` (clé/JSON).

## 5. Phases d'exécution

| # | Phase | Livrable |
|---|---|---|
| A | Socle données + API | Migration, seed des catégories, contrôleurs, tests |
| B | Design system + header mega menu + footer | Tokens, `Header.tsx`, `Footer.tsx`, bandeau admin |
| C | Accueil immersif piloté par l'admin | Sections réordonnables, données réelles uniquement |
| D | Catalogue : catégories, collections, filtres, fiche produit, favoris | `/categorie/[slug]`, `/collections/[slug]`, `/produits/[slug]`, `/favoris`, `/sur-mesure` |
| E | Panier latéral, checkout invité, confirmation, suivi | `/panier`, `/checkout`, `/commande/[token]` |
| F | Admin étendu | Catégories, collections, réglages, promos, avis, demandes, livraison, dashboard |
| G | SEO & marketing | JSON-LD, sitemap, GA4 + Pixel sous consentement, événements e-commerce |
| H | Qualité & rapport | Build, lint, tests, captures mobile/desktop, rapport final |

## 6. Règles non négociables

- Aucun avis, témoignage ou chiffre inventé. Les avis affichés sont ceux
  saisis/approuvés par l'admin.
- Aucun faux produit présenté comme disponible : les données de démo sont
  des brouillons (`isActive=false`) en environnement local uniquement.
- Aucun paiement simulé comme réussi. Sans prestataire configuré, Wave et
  Orange Money sont des **instructions de paiement** et l'encaissement est
  enregistré par l'admin après vérification.
- Aucune suppression de données de production.
- Aucun déploiement production avant validation explicite ; le travail est
  poussé sur la branche dédiée et présenté en PR.

## 7. Décisions ouvertes (pour l'utilisateur)

- Numéros Wave / Orange Money marchands à afficher au client.
- Zones et tarifs de livraison réels (Dakar, banlieue, régions, international).
- Pourcentage d'acompte (50 % par défaut).
- Identifiants GA4 et Meta Pixel.
- Avis clients réels et posts Instagram à référencer.
- Visuels : solde Higgsfield insuffisant (≈9 crédits) ; les photos
  produits réelles restent la source des visuels du site.
