/**
 * Valeurs par defaut des reglages du site.
 *
 * Chaque cle correspond a une ligne de la table `settings`. L'API renvoie la
 * valeur stockee fusionnee avec ces defauts : un reglage jamais touche par
 * l'admin a toujours une valeur coherente, et l'ajout d'un nouveau champ ne
 * casse pas les lignes existantes.
 *
 * Aucun contenu ici n'est une donnee commerciale inventee : pas d'avis, pas de
 * chiffres, pas de produits. Les textes sont la copie editoriale du site.
 */

const WHATSAPP_NUMBER = '221770470928';

const DEFAULT_SETTINGS = {
  // Bandeau d'annonce au-dessus du header
  announcement: {
    enabled: true,
    text: 'Livraison à Dakar sous 48h ouvrées · Acompte, solde à la livraison',
    link: '',
    linkLabel: '',
  },

  // Hero de la page d'accueil
  hero: {
    mode: 'images', // 'images' | 'video' | 'products'
    images: [], // URLs Cloudinary choisies par l'admin ; vide = photos produits
    videoUrl: '',
    posterUrl: '',
    eyebrow: 'Ibag Couture — Dakar',
    title: 'Costumes & tenues africaines,\nsur mesure.',
    subtitle: 'Confectionnés à la main dans notre atelier de Dakar. Livrés en 48h.',
    primaryCta: { label: 'Découvrir la collection', href: '/collections' },
    secondaryCta: { label: 'Commander sur mesure', href: '/sur-mesure' },
  },

  // Sections de l'accueil : ordre et visibilite
  homepage: {
    sections: [
      { key: 'new', enabled: true },
      { key: 'categories', enabled: true },
      { key: 'showcases', enabled: true },
      { key: 'bestsellers', enabled: true },
      { key: 'custom', enabled: true },
      { key: 'collections', enabled: true },
      { key: 'reviews', enabled: true },
      { key: 'instagram', enabled: true },
      { key: 'look', enabled: true },
      { key: 'craft', enabled: false },
      { key: 'house', enabled: false },
    ],
    // "Shop the look" : une photo + les produits portes
    look: {
      image: '',
      title: 'Composer la tenue',
      text: 'Un ensemble pensé pour être porté avec ses accessoires.',
      productSlugs: [],
    },
    // "L'art du détail"
    craft: {
      title: "L'art du détail",
      text:
        'Chaque pièce est coupée et cousue à la main dans notre atelier de Dakar. Broderies, finitions, boutonnières : rien n’est laissé au hasard.',
      images: [],
      points: [
        { title: 'Tissus sélectionnés', text: 'Bazin riche, wax, lin et coton choisis pour leur tenue.' },
        { title: 'Coupe ajustée', text: 'Patronage à vos mesures, essayage et retouches incluses.' },
        { title: 'Finitions main', text: 'Broderies et finitions réalisées par nos artisans.' },
      ],
    },
    // "Notre maison"
    house: {
      title: 'Notre maison',
      text:
        'Ibag Couture est une maison de couture dakaroise. Nous créons des costumes, boubous et tenues de cérémonie qui marient l’héritage africain et une élégance contemporaine.',
      image: '',
      link: '/notre-maison',
    },
    // Sur mesure
    custom: {
      title: 'Le service sur mesure',
      text: 'Décrivez votre projet, nous prenons vos mesures et créons une pièce unique.',
      image: '',
    },
  },

  // Reseaux sociaux et galerie Instagram (liens vers de vrais posts)
  social: {
    instagram: 'https://instagram.com/ibagcouture',
    facebook: 'https://facebook.com/ibagcouture',
    tiktok: '',
    whatsapp: WHATSAPP_NUMBER,
    // [{ image: url, href: url du post, alt }]
    instagramPosts: [],
  },

  // Coordonnees de la maison
  store: {
    name: 'Ibag Couture',
    phone: '+221 77 047 09 28',
    whatsapp: WHATSAPP_NUMBER,
    email: 'contact@ibagcouture.com',
    address: 'Pikine Rue 10, Dakar, Sénégal',
    hours: 'Lun – Sam · 9h – 19h',
    mapsUrl: 'https://www.google.com/maps/search/Ibag+Couture+Pikine+Dakar+Senegal',
  },

  // Modes de paiement proposes au checkout. Les paiements en ligne (Wave,
  // Orange Money, carte) ne sont actives que si un prestataire est configure
  // cote serveur ; sinon ils apparaissent comme "paiement a la confirmation".
  payments: {
    depositPercent: 50,
    methods: {
      wave: { enabled: true, label: 'Wave', instructions: 'Acompte par Wave au numéro communiqué à la confirmation.' },
      orange_money: { enabled: true, label: 'Orange Money', instructions: 'Acompte par Orange Money au numéro communiqué à la confirmation.' },
      carte: { enabled: false, label: 'Carte bancaire', instructions: '' },
      especes: { enabled: true, label: 'Paiement à la livraison', instructions: 'Solde réglé en espèces à la réception, à Dakar.' },
      atelier: { enabled: true, label: 'Paiement en atelier', instructions: 'Réglez lors de votre passage à l’atelier (Pikine Rue 10).' },
    },
  },

  // Livraison : texte general ; les zones et tarifs sont dans `shipping_zones`
  shipping: {
    enabled: true,
    pickupEnabled: true,
    pickupLabel: 'Retrait à l’atelier (Pikine, Dakar)',
    note: 'Délais indicatifs, hors confection.',
  },

  // SEO global
  seo: {
    siteTitle: 'Ibag Couture | Couture africaine sur mesure à Dakar',
    siteDescription:
      'Maison de couture africaine à Dakar. Costumes, boubous, tenues de cérémonie, chaussures et accessoires. Prêt-à-porter et sur mesure, livraison 48h.',
    ogImage: '',
  },

  // Marketing : identifiants publics (jamais de secrets ici)
  marketing: {
    ga4Id: '',
    metaPixelId: '',
    abandonedCartEnabled: true,
  },
};

module.exports = { DEFAULT_SETTINGS, WHATSAPP_NUMBER };
