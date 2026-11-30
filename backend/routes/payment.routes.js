const express = require('express');
const { body, param } = require('express-validator');
const router = express.Router();

const {
  createPayment,
  getAllPayments,
  getPaymentById,
  deletePayment,
} = require('../controllers/prisma/payment.controller');
const { paymentWebhook } = require('../controllers/prisma/checkout.controller');
const { protect, adminOnly } = require('../middleware/auth');
const { validate } = require('../middleware');

const PAYMENT_METHODS = ['especes', 'wave', 'orange_money', 'carte', 'atelier', 'autre'];

const paymentValidation = [
  body('order')
    .notEmpty().withMessage('La commande est requise')
    .isString().trim().notEmpty().withMessage('ID de commande invalide'),
  body('client')
    .optional()
    .isString().trim().notEmpty().withMessage('ID de client invalide'),
  body('amount')
    .notEmpty().withMessage('Le montant est requis')
    .isFloat({ min: 1 }).withMessage('Le montant doit être supérieur à 0'),
  body('paymentMethod')
    .notEmpty().withMessage('La méthode de paiement est requise')
    .isIn(PAYMENT_METHODS).withMessage('Méthode de paiement invalide'),
  body('paymentDate')
    .optional()
    .isISO8601().withMessage('Date de paiement invalide'),
  body('reference')
    .optional({ nullable: true })
    .trim()
    .isLength({ max: 120 }).withMessage('La référence ne peut pas dépasser 120 caractères'),
  body('notes')
    .optional()
    .trim()
    .isLength({ max: 500 }).withMessage('Les notes ne peuvent pas dépasser 500 caractères'),
];

const idValidation = [param('id').trim().notEmpty().withMessage('ID invalide')];

// Webhook prestataire : public (authentifie par signature), AVANT la garde admin
router.post('/webhook/:provider', paymentWebhook);

// Toutes les autres routes sont protégées (admin only)
router.use(protect, adminOnly);

router
  .route('/')
  .post(validate(paymentValidation), createPayment)
  .get(getAllPayments);

router
  .route('/:id')
  .get(validate(idValidation), getPaymentById)
  .delete(validate(idValidation), deletePayment);

module.exports = router;
