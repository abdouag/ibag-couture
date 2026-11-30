const express = require('express');
const { body, param } = require('express-validator');

const commerce = require('../controllers/prisma/commerce.controller');
const settings = require('../controllers/prisma/setting.controller');
const { protect, adminOnly, optionalAuth } = require('../middleware/auth');
const { validate } = require('../middleware');

const idValidation = [param('id').trim().notEmpty().withMessage('ID invalide')];

// --- Codes promo — /api/promos ----------------------------------------------
const promos = express.Router();
promos.post('/validate', validate([body('code').trim().notEmpty(), body('subtotal').isFloat({ min: 0 })]), commerce.validatePromoCode);
promos.use(protect, adminOnly);
promos.get('/', commerce.listPromoCodes);
promos.post(
  '/',
  validate([
    body('code').trim().isLength({ min: 2, max: 40 }).withMessage('Code invalide'),
    body('type').isIn(['percent', 'fixed']).withMessage('Type invalide'),
    body('value').isFloat({ min: 0 }).withMessage('Valeur invalide'),
  ]),
  commerce.createPromoCode
);
promos.put('/:id', validate(idValidation), commerce.updatePromoCode);
promos.delete('/:id', validate(idValidation), commerce.deletePromoCode);

// --- Zones de livraison — /api/shipping-zones --------------------------------
const shippingZones = express.Router();
shippingZones.get('/', optionalAuth, commerce.listShippingZones);
shippingZones.post(
  '/',
  protect,
  adminOnly,
  validate([body('name').trim().notEmpty(), body('fee').isFloat({ min: 0 })]),
  commerce.createShippingZone
);
shippingZones.put('/:id', protect, adminOnly, validate(idValidation), commerce.updateShippingZone);
shippingZones.delete('/:id', protect, adminOnly, validate(idValidation), commerce.deleteShippingZone);

// --- Avis — /api/reviews -----------------------------------------------------
const reviews = express.Router();
reviews.get('/', commerce.listPublicReviews);
reviews.post(
  '/',
  validate([
    body('authorName').trim().isLength({ min: 2, max: 100 }),
    body('content').trim().isLength({ min: 10, max: 2000 }).withMessage("L'avis doit faire au moins 10 caractères"),
    body('rating').isInt({ min: 1, max: 5 }),
    body('orderNumber').trim().notEmpty(),
    body('email').isEmail().withMessage('Email invalide'),
  ]),
  commerce.submitReview
);
reviews.get('/admin', protect, adminOnly, commerce.listAllReviews);
reviews.post('/admin', protect, adminOnly, commerce.createReviewAdmin);
reviews.put('/:id', protect, adminOnly, validate(idValidation), commerce.updateReview);
reviews.delete('/:id', protect, adminOnly, validate(idValidation), commerce.deleteReview);

// --- Demandes sur mesure — /api/custom-requests ------------------------------
const customRequests = express.Router();
customRequests.post(
  '/',
  validate([
    body('fullName').trim().isLength({ min: 2, max: 100 }),
    body('phone').trim().isLength({ min: 6, max: 30 }),
    body('email').optional({ values: 'falsy' }).isEmail().withMessage('Email invalide'),
    body('description').trim().isLength({ min: 10, max: 3000 }).withMessage('Décrivez votre projet en quelques phrases'),
  ]),
  commerce.submitCustomRequest
);
customRequests.get('/', protect, adminOnly, commerce.listCustomRequests);
customRequests.patch('/:id', protect, adminOnly, validate(idValidation), commerce.updateCustomRequest);
customRequests.delete('/:id', protect, adminOnly, validate(idValidation), commerce.deleteCustomRequest);

// --- Paniers abandonnes — /api/carts -----------------------------------------
const carts = express.Router();
carts.post('/abandoned', validate([body('email').isEmail(), body('items').isArray({ min: 1 })]), commerce.saveAbandonedCart);
carts.get('/abandoned', protect, adminOnly, commerce.listAbandonedCarts);
carts.patch('/abandoned/:id/reminded', protect, adminOnly, commerce.markAbandonedCartReminded);

// --- Reglages — /api/settings ------------------------------------------------
const settingsRouter = express.Router();
settingsRouter.get('/public', settings.getPublicSettings);
settingsRouter.get('/', protect, adminOnly, settings.getAllSettings);
settingsRouter.put('/:key', protect, adminOnly, settings.putSetting);

module.exports = { promos, shippingZones, reviews, customRequests, carts, settings: settingsRouter };
