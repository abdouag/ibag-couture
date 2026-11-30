/**
 * Seed des categories commerciales par defaut.
 *
 * Idempotent : chaque categorie est creee si son slug n'existe pas, et n'est
 * jamais ecrasee ensuite (l'admin reste maitre des noms, images et ordre).
 * Aucun produit n'est cree ici : ce script est sans danger en production.
 *
 *   node scripts/seedCatalogue.js
 */
require('dotenv').config();

const { prisma, disconnectPrisma } = require('../config/prisma');

const DEFAULT_CATEGORIES = [
  {
    slug: 'pret-a-porter',
    name: 'Prêt-à-porter',
    type: 'vetement',
    sortOrder: 1,
    description: 'Chemises, ensembles et pièces du quotidien, disponibles en tailles standard.',
  },
  {
    slug: 'costumes-africains',
    name: 'Costumes africains',
    type: 'vetement',
    sortOrder: 2,
    description: 'Costumes et ensembles de cérémonie, coupe ajustée, finitions main.',
  },
  {
    slug: 'boubous',
    name: 'Boubous',
    type: 'vetement',
    sortOrder: 3,
    description: 'Grands boubous et kaftans en bazin riche, brodés dans notre atelier.',
  },
  {
    slug: 'chaussures',
    name: 'Chaussures',
    type: 'chaussure',
    sortOrder: 4,
    description: 'Mocassins, babouches et sandales pour accompagner vos tenues.',
  },
  {
    slug: 'accessoires',
    name: 'Accessoires',
    type: 'accessoire',
    sortOrder: 5,
    description: 'Chapeaux, écharpes, pochettes et bijoux de tenue.',
  },
];

async function seedCatalogue() {
  let created = 0;
  for (const category of DEFAULT_CATEGORIES) {
    const existing = await prisma.productCategory.findUnique({ where: { slug: category.slug } });
    if (existing) continue;
    await prisma.productCategory.create({ data: category });
    created += 1;
  }
  return { created, total: DEFAULT_CATEGORIES.length };
}

if (require.main === module) {
  seedCatalogue()
    .then(({ created, total }) => {
      console.log(`Catégories : ${created} créée(s), ${total - created} déjà présente(s).`);
    })
    .catch((error) => {
      console.error('Seed catalogue échoué :', error.message);
      process.exitCode = 1;
    })
    .finally(disconnectPrisma);
}

module.exports = { seedCatalogue, DEFAULT_CATEGORIES };
