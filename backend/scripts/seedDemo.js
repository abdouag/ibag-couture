/**
 * Donnees de demonstration — ENVIRONNEMENT LOCAL UNIQUEMENT.
 *
 * Refuse de s'executer si NODE_ENV=production ou si DATABASE_URL ne pointe
 * pas vers localhost. Tous les produits crees sont des BROUILLONS
 * (isActive=false) sauf si --publish est passe explicitement : ils ne doivent
 * jamais apparaitre comme reellement en vente. Les photos reutilisent celles
 * du catalogue Cloudinary existant quand il y en a, sinon aucune image.
 *
 *   node scripts/seedDemo.js            # brouillons
 *   node scripts/seedDemo.js --publish  # actifs (pour les captures locales)
 */
require('dotenv').config();

const { prisma, disconnectPrisma } = require('../config/prisma');
const { slugify } = require('../utils/slug');
const { seedCatalogue } = require('./seedCatalogue');

const isLocal = /localhost|127\.0\.0\.1/.test(process.env.DATABASE_URL || '');
if (process.env.NODE_ENV === 'production' || !isLocal) {
  console.error('Refus : ce script ne tourne que sur une base locale.');
  process.exit(1);
}

const publish = process.argv.includes('--publish');

const DEMO_PRODUCTS = [
  { name: 'Costume trois pièces Dakar', category: 'homme', cat: 'costumes-africains', type: 'vetement', price: 185000, sizes: ['M', 'L', 'XL'], colors: [{ name: 'Noir', hex: '#111111' }, { name: 'Bleu nuit', hex: '#1F2A44' }], materials: ['Laine', 'Viscose'], availability: 'on_order', custom: true, featured: true },
  { name: 'Grand boubou bazin brodé or', category: 'homme', cat: 'boubous', type: 'vetement', price: 145000, sizes: ['L', 'XL', 'XXL'], colors: [{ name: 'Ivoire', hex: '#F3EEE4' }, { name: 'Bleu royal', hex: '#1E3A8A' }], materials: ['Bazin riche'], availability: 'on_order', custom: true, featured: true },
  { name: 'Robe de cérémonie wax & soie', category: 'femme', cat: 'costumes-africains', type: 'vetement', price: 120000, sizes: ['S', 'M', 'L'], colors: [{ name: 'Terracotta', hex: '#B5522B' }], materials: ['Wax', 'Soie'], availability: 'on_order', custom: true },
  { name: 'Chemise lin col mao', category: 'homme', cat: 'pret-a-porter', type: 'vetement', price: 35000, sizes: ['S', 'M', 'L', 'XL'], colors: [{ name: 'Sable', hex: '#D8C9B5' }, { name: 'Blanc', hex: '#FFFFFF' }], materials: ['Lin'], availability: 'immediate', stock: 12 },
  { name: 'Ensemble tunique & pantalon', category: 'femme', cat: 'pret-a-porter', type: 'vetement', price: 55000, sizes: ['S', 'M', 'L'], colors: [{ name: 'Cacao', hex: '#382B23' }], materials: ['Coton'], availability: 'immediate', stock: 6 },
  { name: 'Mocassins cuir cognac', category: 'homme', cat: 'chaussures', type: 'chaussure', price: 48000, freeSizes: ['40', '41', '42', '43', '44', '45'], colors: [{ name: 'Cognac', hex: '#8A4B2A' }, { name: 'Noir', hex: '#111111' }], materials: ['Cuir pleine fleur'], availability: 'immediate', stock: 9 },
  { name: 'Babouches brodées', category: 'homme', cat: 'chaussures', type: 'chaussure', price: 28000, freeSizes: ['39', '40', '41', '42', '43', '44'], colors: [{ name: 'Or', hex: '#B49A68' }, { name: 'Ivoire', hex: '#F3EEE4' }], materials: ['Cuir', 'Fil doré'], availability: 'immediate', stock: 2 },
  { name: 'Pochette de costume en wax', category: 'homme', cat: 'accessoires', type: 'accessoire', price: 8000, freeSizes: ['Unique'], colors: [{ name: 'Indigo', hex: '#2E3A87' }], materials: ['Wax'], availability: 'immediate', stock: 20 },
  { name: 'Chapeau fez brodé', category: 'traditionnel', cat: 'accessoires', type: 'accessoire', price: 15000, freeSizes: ['56', '58', '60'], colors: [{ name: 'Bordeaux', hex: '#6B1F2A' }], materials: ['Feutre'], availability: 'immediate', stock: 5 },
  { name: 'Kaftan moderne lin lavé', category: 'moderne', cat: 'boubous', type: 'vetement', price: 65000, sizes: ['M', 'L', 'XL'], colors: [{ name: 'Olive', hex: '#5C6B3A' }], materials: ['Lin'], availability: 'on_order', custom: true },
  { name: 'Chemise bazin col officier', category: 'homme', cat: 'pret-a-porter', type: 'vetement', price: 42000, sizes: ['S', 'M', 'L', 'XL'], colors: [{ name: 'Blanc', hex: '#FFFFFF' }, { name: 'Bleu royal', hex: '#1E3A8A' }], materials: ['Bazin'], availability: 'immediate', stock: 8 },
  { name: 'Pantalon lin taille haute', category: 'femme', cat: 'pret-a-porter', type: 'vetement', price: 38000, sizes: ['S', 'M', 'L'], colors: [{ name: 'Sable', hex: '#D8C9B5' }], materials: ['Lin'], availability: 'immediate', stock: 5 },
  { name: 'Costume deux pièces bleu nuit', category: 'homme', cat: 'costumes-africains', type: 'vetement', price: 165000, sizes: ['M', 'L', 'XL'], colors: [{ name: 'Bleu nuit', hex: '#1F2A44' }], materials: ['Laine'], availability: 'on_order', custom: true },
  { name: 'Ensemble brodé cérémonie', category: 'femme', cat: 'costumes-africains', type: 'vetement', price: 140000, sizes: ['S', 'M', 'L'], colors: [{ name: 'Ivoire', hex: '#F3EEE4' }, { name: 'Or', hex: '#B49A68' }], materials: ['Bazin riche', 'Fil doré'], availability: 'on_order', custom: true },
  { name: 'Boubou trois pièces getzner', category: 'homme', cat: 'boubous', type: 'vetement', price: 190000, sizes: ['L', 'XL', 'XXL'], colors: [{ name: 'Blanc', hex: '#FFFFFF' }], materials: ['Getzner'], availability: 'on_order', custom: true, featured: true },
  { name: 'Boubou femme brodé main', category: 'femme', cat: 'boubous', type: 'vetement', price: 125000, sizes: ['S', 'M', 'L', 'XL'], colors: [{ name: 'Terracotta', hex: '#B5522B' }, { name: 'Olive', hex: '#5C6B3A' }], materials: ['Bazin riche'], availability: 'on_order', custom: true },
  { name: 'Sandales cuir tressé', category: 'homme', cat: 'chaussures', type: 'chaussure', price: 32000, freeSizes: ['40', '41', '42', '43', '44'], colors: [{ name: 'Cognac', hex: '#8A4B2A' }], materials: ['Cuir'], availability: 'immediate', stock: 7 },
  { name: 'Derbies cuir noir', category: 'homme', cat: 'chaussures', type: 'chaussure', price: 55000, freeSizes: ['40', '41', '42', '43', '44', '45'], colors: [{ name: 'Noir', hex: '#111111' }], materials: ['Cuir pleine fleur'], availability: 'immediate', stock: 4 },
  { name: 'Écharpe en soie wax', category: 'femme', cat: 'accessoires', type: 'accessoire', price: 12000, freeSizes: ['Unique'], colors: [{ name: 'Indigo', hex: '#2E3A87' }, { name: 'Terracotta', hex: '#B5522B' }], materials: ['Soie'], availability: 'immediate', stock: 10 },
  { name: 'Ceinture cuir boucle laiton', category: 'homme', cat: 'accessoires', type: 'accessoire', price: 18000, freeSizes: ['90', '95', '100', '105'], colors: [{ name: 'Cognac', hex: '#8A4B2A' }, { name: 'Noir', hex: '#111111' }], materials: ['Cuir'], availability: 'immediate', stock: 6 },
];

async function main() {
  await seedCatalogue();
  const categories = await prisma.productCategory.findMany();
  const bySlug = Object.fromEntries(categories.map((c) => [c.slug, c.id]));

  // Photos existantes (restaurees depuis Cloudinary) pour habiller la demo
  const withImages = await prisma.product.findMany({ where: { mainImage: { not: null } }, select: { mainImage: true, images: true }, take: 20 });

  let created = 0;
  for (const [index, demo] of DEMO_PRODUCTS.entries()) {
    const slug = slugify(demo.name);
    if (await prisma.product.findUnique({ where: { slug } })) continue;
    const photo = withImages[index % Math.max(1, withImages.length)];
    await prisma.product.create({
      data: {
        name: demo.name,
        slug,
        category: demo.category,
        categoryId: bySlug[demo.cat] || null,
        productType: demo.type,
        availability: demo.availability,
        basePrice: demo.price,
        promoPrice: index === 3 ? Math.round(demo.price * 0.8) : null,
        mainImage: photo?.mainImage || null,
        images: photo?.images || [],
        availableSizes: demo.sizes || [],
        sizes: demo.freeSizes || [],
        colors: demo.colors,
        materials: demo.materials,
        careInstructions: demo.type === 'chaussure' ? 'Nourrir le cuir une fois par mois. Éviter l’eau.' : 'Nettoyage à sec recommandé. Repassage doux sur l’envers.',
        shortDescription: `${demo.name} — pièce de démonstration (brouillon).`,
        description: 'Fiche de démonstration créée en local pour tester la boutique. Remplacez par la vraie description.',
        details: [{ label: 'Coupe', value: 'Ajustée' }, { label: 'Origine', value: 'Atelier de Dakar' }],
        isCustomAvailable: Boolean(demo.custom),
        customPriceImpact: demo.custom ? 15000 : 0,
        productionTime: demo.availability === 'immediate' ? 2 : 10,
        hasStock: demo.stock != null,
        stockQuantity: demo.stock ?? null,
        isFeatured: Boolean(demo.featured),
        isActive: publish,
      },
    });
    created += 1;
  }

  const zones = [
    { name: 'Dakar centre', fee: 2000, delayText: '24 à 48h', sortOrder: 1 },
    { name: 'Banlieue de Dakar', fee: 3000, delayText: '48h', sortOrder: 2 },
    { name: 'Régions du Sénégal', fee: 6000, delayText: '3 à 5 jours', sortOrder: 3 },
  ];
  for (const zone of zones) {
    const exists = await prisma.shippingZone.findFirst({ where: { name: zone.name } });
    if (!exists) await prisma.shippingZone.create({ data: zone });
  }

  if (!(await prisma.promoCode.findUnique({ where: { code: 'BIENVENUE10' } }))) {
    await prisma.promoCode.create({ data: { code: 'BIENVENUE10', type: 'percent', value: 10, description: 'Code de test local' } });
  }

  console.log(`Démo : ${created} produit(s) ${publish ? 'ACTIFS (local)' : 'en brouillon'}, ${zones.length} zones, 1 code promo.`);
}

main()
  .catch((error) => {
    console.error('Seed démo échoué :', error.message);
    process.exitCode = 1;
  })
  .finally(disconnectPrisma);
