# Refonte complète — Rapport de livraison

> Date : 2026-11-30
> Branche : `claude/ibagcouture-project-analysis-49sox7` (3 commits de refonte)
> Statut : **prêt pour validation**. Rien n'a été déployé en production.

## 1. Ce qui a été livré

### Socle données et API (backend Express + Prisma)

| Domaine | Détail |
|---|---|
| Migration | `20261130100000_refonte_ecommerce_catalogue`, additive (aucune colonne supprimée, aucune donnée perdue) |
| Catalogue | `product_categories` (arbre, type vêtement/chaussure/accessoire, image, SEO, ordre, menu), `collections` ↔ produits, produits enrichis (type, disponibilité, tailles libres, couleurs, variantes, matières, entretien, détails, mots-clés, mise en avant, vidéo, SEO) |
| Commandes | `order_items` (panier multi-articles), livraison (zone, adresse, frais), remise (code), acompte, mode de paiement, jeton de suivi public, source |
| Marketing | `reviews` (approbation admin), `promo_codes`, `shipping_zones`, `custom_requests`, `abandoned_carts` (consentement), `settings` (clé/JSON fusionné avec des défauts) |
| API publique | catégories, collections, facettes et tris, produits complémentaires, réglages publics, avis approuvés, zones, validation de code promo, checkout, suivi par jeton, recherche de commande, demande sur mesure, panier abandonné |
| API admin | CRUD complet sur tout ce qui précède, réordonnancement des catégories, réglages par clé |
| Paiement | registre de prestataires : sans clé configurée, Wave / Orange Money produisent des **instructions** (numéro + référence) et l'admin confirme ; squelette PawaPay (webhook signé, idempotent, `COMPLETED` uniquement). **Aucun paiement n'est jamais marqué réglé automatiquement.** |
| Tests | 81 tests `node:test` (dont 12 nouveaux : checkout, promos, catalogue, avis, réglages, paiement) — tous verts |

### Vitrine (Next.js 16)

- **Design system** : palette du brief en tokens (`ink`, `ivory`, `sand`, `cocoa`, `gold`, `clay`), Cormorant Garamond pour les titres, Geist pour le corps, boutons/champs/étiquettes, filigrane géométrique léger sur les sections sombres.
- **Header** : bandeau d'annonce administrable, mega menu par catégorie (sous-catégories, univers, collections, visuel), recherche, compte, favoris, panier ; tiroir mobile plein écran.
- **Accueil** : hero (images choisies, photos produits ou vidéo), réassurance, univers, nouveautés, incontournables sur ventes réelles (sinon « sélection de la maison »), collections, shop the look, art du détail, service sur mesure, notre maison, avis approuvés, Instagram réel, footer complet. Ordre et visibilité pilotés depuis l'admin ; une section sans contenu réel disparaît.
- **Catalogue** : `/categorie/[slug]`, `/collections`, `/collections/[slug]` avec filtres dans l'URL (prix, taille, couleur, matière, disponibilité, univers), tris, pagination, facettes.
- **Fiche produit** : galerie, couleurs, tailles / pointures / sur mesure avec mesures guidées, options, quantité, stock par variante, guide des tailles (vêtement et chaussure), accordéons (description, matières & entretien, détails, livraison & paiement), avis vérifiés, complémentaires, barre d'achat mobile, WhatsApp, JSON-LD `Product`.
- **Panier & checkout** : tiroir et page panier multi-variantes, checkout invité (coordonnées, livraison ou retrait, zones, code promo, modes de paiement, note, consentement relance), confirmation avec instructions d'acompte, suivi public `/commande/[token]`, recherche `/suivi`.
- **Pages** : favoris, sur mesure (formulaire → admin), notre maison, guide des tailles, livraison & paiement, contact, mentions légales, CGV, confidentialité (textes juridiques à valider, champs `[à compléter]` signalés).
- **Marketing / SEO** : GA4 et Meta Pixel chargés uniquement après consentement, événements e-commerce (vue produit, ajout panier, favoris, début de commande, achat, lead, contact), JSON-LD boutique / produit / fil d'Ariane, sitemap dynamique, robots.

### Administration

Nouvelles sections : Catégories, Collections, Codes promo, Avis clients, Demandes sur mesure, Paniers abandonnés, Réglages du site (8 onglets). Formulaire produit étendu (champs catalogue partagés création/édition). Commandes multi-articles dans la liste et le détail. Tableau de bord commercial (CA 30 j, panier moyen, meilleures ventes réelles, file des actions).

### Passe design (après retour « le design peut être amélioré » et référence gorbi-sn.com)

Référence analysée : boutique dense et commerciale (header sur une ligne, hero court, rails produits par catégorie avec onglets, bannières de catégorie, « Tout voir → », strip de réassurance). Repris dans notre direction, en plus sobre :

- Header sur une ligne : logo et wordmark à gauche, navigation au centre, recherche et outils à droite ; mega menu sous la ligne.
- Hero plus court (72 vh), colonne photo élargie, filet or, étiquette « achetable » (nom + prix de la pièce portée, lien vers la fiche), masquée sur mobile.
- Nouvelle section **Rails par catégorie** (clé `showcases`, activable et ordonnable dans l'admin) : un rail par catégorie principale ayant au moins 4 produits actifs, onglets par sous-catégorie ou par univers, « Tout voir → », et entre deux rails une **bannière de catégorie** construite à partir de l'image et de la description de la catégorie (Admin › Catégories).
- Une seule bande sombre après le hero ; or réservé aux accents (filet, puces, eyebrows) et contraste des eyebrows corrigé sur ivoire ; motif tissé redessiné, réservé au pied de page.
- Fiche produit : une action primaire, une secondaire, WhatsApp en lien ; libellés et accordéons en bas de casse serif.
- Plus de zoom au survol, badges plus sobres, une seule courbe d'animation.

Capture de la référence : `docs/captures/reference-gorbi-desktop.png`.

## 2. Vérifications effectuées

- `tsc --noEmit` : 0 erreur. `next build` : voir section 5.
- ESLint : 5 erreurs restantes, toutes préexistantes dans des fichiers non modifiés fonctionnellement (`account/layout`, `account/page`, `CartToast`, `FooterMap`, `PageLoader`, règle `react-hooks/set-state-in-effect`).
- Parcours Playwright mobile de bout en bout : fiche chaussure (couleur + pointure) → panier → fiche costume sur mesure (mesures) → checkout (livraison, code promo, Wave) → commande `IC-2026-0001` créée → page de confirmation → panier vidé. Aucune erreur console.
- Captures mobile et desktop : accueil, mega menu, menu mobile, catégorie, fiche produit, panier, checkout, confirmation, admin (tableau de bord, réglages, catégories, produit, commandes).

## 3. Ce qui n'a pas été fait, et pourquoi

| Point | Raison | Suite |
|---|---|---|
| Visuels Higgsfield | Solde ≈ 9 crédits, insuffisant pour une série cohérente | Les photos produits réelles alimentent tout le site ; les emplacements admin (hero, art du détail, maison, Instagram) acceptent n'importe quelle image |
| Paiement en ligne réel | Aucune clé de prestataire fournie | Le mode « instructions » est actif. Pour activer PawaPay : `PAWAPAY_API_TOKEN`, `PAWAPAY_WEBHOOK_SECRET`, `PAWAPAY_API_BASE`, `FRONTEND_URL` sur Render |
| Relance automatique des paniers | Pas de planificateur ni d'accord sur le canal | Les paniers consentis sont listés dans l'admin avec un lien de relance WhatsApp/email en un clic |
| Avis et posts Instagram | Jamais inventés | À saisir dans l'admin (Avis clients, Réglages › Réseaux) |
| Mentions légales | Forme sociale, NINEA, RCCM inconnus | Champs signalés `[à compléter]` |

## 4. Décisions à prendre par Ibag Couture

1. Numéros marchands Wave / Orange Money à afficher (Réglages › Boutique › WhatsApp, et instructions de paiement).
2. Zones et tarifs de livraison réels (Réglages › Livraison). Sans zone, seul le retrait est proposé.
3. Pourcentage d'acompte (50 % par défaut).
4. Identifiants GA4 et Meta Pixel (Réglages › SEO & marketing).
5. Textes CGV / mentions légales à faire valider.

## 5. Mise en production (après validation)

1. Ouvrir la PR depuis la branche, relire, fusionner dans `main`.
2. Render déploie l'API : le Pre-Deploy `npm run db:deploy` applique la migration et crée les 5 catégories par défaut (idempotent). Ajouter `FRONTEND_URL=https://www.ibagcouture.com` dans les variables.
3. Vercel déploie le front ; vérifier qu'aucun **Instant Rollback** n'épingle une ancienne version (voir diagnostic précédent : promouvoir le dernier déploiement).
4. Dans l'admin : rattacher les produits aux catégories (champ « Catégorie commerciale »), compléter couleurs/tailles/matières, activer les fiches prêtes, régler bandeau/hero/coordonnées/paiement/livraison.
5. Lancer les campagnes sur les URLs `/produits/...` et `/categorie/...`.
