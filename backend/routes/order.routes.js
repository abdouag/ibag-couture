const express = require('express');
const router = express.Router();

const {
  createOrder,
  getMyOrders,
  getAllOrders,
  getOrderById,
  updateOrderStatus,
  updateAdminNotes,
  updateWorkshopInfo,
  getWorkshopOrders,
} = require('../controllers/prisma/order.controller');
const { createCheckout, trackOrder, lookupOrder } = require('../controllers/prisma/checkout.controller');
const { protect, adminOnly } = require('../middleware/auth');

// POST /api/orders - Commande mono-produit (parcours historique /commander)
router.post('/', createOrder);

// POST /api/orders/checkout - Commande multi-articles depuis le panier (public)
router.post('/checkout', createCheckout);

// GET /api/orders/track/:token - Suivi public par jeton
router.get('/track/:token', trackOrder);

// POST /api/orders/lookup - Retrouver son jeton par numero + telephone
router.post('/lookup', lookupOrder);

// GET /api/orders/my-orders - Commandes du client connecté (AVANT /:id)
router.get('/my-orders', protect, getMyOrders);

// GET /api/orders/workshop - Vue atelier (admin) — AVANT /:id
router.get('/workshop', protect, adminOnly, getWorkshopOrders);

// GET /api/orders - Liste des commandes (admin)
router.get('/', protect, adminOnly, getAllOrders);

// GET /api/orders/:id - Détail d'une commande (admin)
router.get('/:id', protect, adminOnly, getOrderById);

// PATCH /api/orders/:id/status - Mettre à jour le statut (admin)
router.patch('/:id/status', protect, adminOnly, updateOrderStatus);

// PATCH /api/orders/:id/notes - Notes internes (admin)
router.patch('/:id/notes', protect, adminOnly, updateAdminNotes);

// PATCH /api/orders/:id/workshop - Infos atelier (admin)
router.patch('/:id/workshop', protect, adminOnly, updateWorkshopInfo);

module.exports = router;
