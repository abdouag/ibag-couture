const express = require('express');
const { body, param } = require('express-validator');
const router = express.Router();

const {
  createProduct,
  getAllProducts,
  getFacets,
  getProductBySlug,
  getRelatedProducts,
  updateProduct,
  deleteProduct,
} = require('../controllers/prisma/product.controller');
const { protect, adminOnly } = require('../middleware/auth');
const { validate } = require('../middleware');

const UNIVERSES = ['homme', 'femme', 'traditionnel', 'moderne'];
const PRODUCT_TYPES = ['vetement', 'chaussure', 'accessoire'];
const AVAILABILITIES = ['immediate', 'on_order', 'custom'];
const STANDARD_SIZES = ['S', 'M', 'L', 'XL', 'XXL'];

/**
 * Regles communes a la creation et a la mise a jour. `required` ne rend
 * obligatoires que les champs sans lesquels un produit n'a pas de sens.
 */
const productRules = (required) => {
  const req = (chain) => (required ? chain : chain.optional());
  return [
    req(body('name').trim().notEmpty().withMessage('Le nom est requis'))
      .isLength({ max: 200 }).withMessage('Le nom ne peut pas dépasser 200 caractères'),
    req(body('category').notEmpty().withMessage('L’univers est requis'))
      .isIn(UNIVERSES).withMessage('Univers invalide'),
    req(body('basePrice').notEmpty().withMessage('Le prix de base est requis'))
      .isFloat({ min: 0 }).withMessage('Le prix doit être un nombre positif'),
    body('categoryId').optional({ nullable: true }).isString(),
    body('productType').optional().isIn(PRODUCT_TYPES).withMessage('Type de produit invalide'),
    body('availability').optional().isIn(AVAILABILITIES).withMessage('Disponibilité invalide'),
    body('mainImage').optional({ nullable: true }).isString(),
    body('images').optional().isArray(),
    body('images.*').optional().isString(),
    body('videoUrl').optional({ nullable: true }).isString(),
    body('availableSizes').optional().isArray(),
    body('availableSizes.*').optional().isIn(STANDARD_SIZES).withMessage('Taille invalide'),
    body('sizes').optional().isArray(),
    body('sizes.*').optional().isString().isLength({ max: 30 }),
    body('colors').optional().isArray(),
    body('colors.*.name').optional().isString().isLength({ min: 1, max: 60 }),
    body('colors.*.hex').optional({ nullable: true }).isString().isLength({ max: 9 }),
    body('variants').optional().isArray(),
    body('isCustomAvailable').optional().isBoolean(),
    body('customPriceImpact').optional().isFloat({ min: 0 }),
    body('options').optional().isArray(),
    body('options.*.name').optional().notEmpty(),
    body('options.*.price').optional().isFloat({ min: 0 }),
    body('shortDescription').optional({ nullable: true }).trim().isLength({ max: 300 }),
    body('description').optional({ nullable: true }).trim().isLength({ max: 4000 }),
    body('materials').optional().isArray(),
    body('materials.*').optional().isString().isLength({ max: 60 }),
    body('careInstructions').optional({ nullable: true }).isLength({ max: 1000 }),
    body('details').optional().isArray(),
    body('tags').optional().isArray(),
    body('productionTime').optional().isInt({ min: 1 }),
    body('isActive').optional().isBoolean(),
    body('isFeatured').optional().isBoolean(),
    body('hasStock').optional().isBoolean(),
    body('stockQuantity').optional({ nullable: true }).isInt({ min: 0 }),
    body('promoPrice').optional({ nullable: true }).isFloat({ min: 0 }),
    body('seoTitle').optional({ nullable: true }).isLength({ max: 160 }),
    body('seoDescription').optional({ nullable: true }).isLength({ max: 320 }),
    body('collectionIds').optional().isArray(),
  ];
};

const idValidation = [param('id').trim().notEmpty().withMessage('ID invalide')];
const slugValidation = [param('slug').trim().notEmpty().withMessage('Le slug est requis')];

// Lecture publique (boutique), mutations reservees a l'admin.
router
  .route('/')
  .post(protect, adminOnly, validate(productRules(true)), createProduct)
  .get(getAllProducts);

router.get('/facets', getFacets);

router.get('/:slug/related', validate(slugValidation), getRelatedProducts);

router
  .route('/:slug')
  .get(validate(slugValidation), getProductBySlug);

router
  .route('/:id')
  .put(protect, adminOnly, validate([...idValidation, ...productRules(false)]), updateProduct)
  .delete(protect, adminOnly, validate(idValidation), deleteProduct);

module.exports = router;
