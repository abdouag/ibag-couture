const express = require('express');
const { body, param } = require('express-validator');

const catalogue = require('../controllers/prisma/catalogue.controller');
const { protect, adminOnly, optionalAuth } = require('../middleware/auth');
const { validate } = require('../middleware');

const idValidation = [param('id').trim().notEmpty().withMessage('ID invalide')];

// ---------------------------------------------------------------------------
// Categories  — /api/categories
// ---------------------------------------------------------------------------
const categories = express.Router();

const categoryValidation = [
  body('name').optional().trim().isLength({ min: 1, max: 100 }).withMessage('Nom invalide'),
  body('type').optional().isIn(['vetement', 'chaussure', 'accessoire']).withMessage('Type invalide'),
  body('sortOrder').optional().isInt().withMessage('Ordre invalide'),
  body('isActive').optional().isBoolean(),
  body('showInMenu').optional().isBoolean(),
  body('description').optional({ nullable: true }).isLength({ max: 1000 }),
  body('seoTitle').optional({ nullable: true }).isLength({ max: 160 }),
  body('seoDescription').optional({ nullable: true }).isLength({ max: 320 }),
];

categories.get('/', optionalAuth, catalogue.listCategories);
categories.post('/', protect, adminOnly, validate(categoryValidation), catalogue.createCategory);
categories.patch('/reorder', protect, adminOnly, catalogue.reorderCategories);
categories.get('/:slug', optionalAuth, catalogue.getCategoryBySlug);
categories.put('/:id', protect, adminOnly, validate([...idValidation, ...categoryValidation]), catalogue.updateCategory);
categories.delete('/:id', protect, adminOnly, validate(idValidation), catalogue.deleteCategory);

// ---------------------------------------------------------------------------
// Collections — /api/collections
// ---------------------------------------------------------------------------
const collections = express.Router();

const collectionValidation = [
  body('name').optional().trim().isLength({ min: 1, max: 120 }).withMessage('Nom invalide'),
  body('subtitle').optional({ nullable: true }).isLength({ max: 200 }),
  body('description').optional({ nullable: true }).isLength({ max: 2000 }),
  body('isActive').optional().isBoolean(),
  body('isFeatured').optional().isBoolean(),
  body('sortOrder').optional().isInt(),
  body('productIds').optional().isArray(),
];

collections.get('/', optionalAuth, catalogue.listCollections);
collections.post('/', protect, adminOnly, validate(collectionValidation), catalogue.createCollection);
collections.get('/:slug', optionalAuth, catalogue.getCollectionBySlug);
collections.get('/:id/products', protect, adminOnly, catalogue.getCollectionProducts);
collections.put('/:id', protect, adminOnly, validate([...idValidation, ...collectionValidation]), catalogue.updateCollection);
collections.delete('/:id', protect, adminOnly, validate(idValidation), catalogue.deleteCollection);

module.exports = { categories, collections };
