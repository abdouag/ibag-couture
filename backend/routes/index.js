const express = require('express');
const router = express.Router();

// Import route modules
const authRoutes = require('./auth.routes');
const productRoutes = require('./product.routes');
const orderRoutes = require('./order.routes');
const uploadRoutes = require('./upload.routes');
const clientRoutes = require('./client.routes');
const paymentRoutes = require('./payment.routes');
const financeRoutes = require('./finance.routes');
const exportRoutes = require('./export.routes');
const aiRoutes = require('./ai.routes');
const { categories, collections } = require('./catalogue.routes');
const commerce = require('./commerce.routes');

// API Info
router.get('/', (req, res) => {
  res.json({
    success: true,
    message: 'Bienvenue sur l\'API Ibag Couture',
    version: '2.0.0',
    endpoints: {
      health: 'GET /health',
      api: 'GET /api',
      auth: 'POST /api/auth/login, POST /api/auth/register',
      products: 'GET /api/products, GET /api/products/facets, GET /api/products/:slug/related',
      categories: 'GET /api/categories, GET /api/categories/:slug',
      collections: 'GET /api/collections, GET /api/collections/:slug',
      checkout: 'POST /api/orders/checkout, GET /api/orders/track/:token',
      settings: 'GET /api/settings/public',
      reviews: 'GET /api/reviews',
      shipping: 'GET /api/shipping-zones',
      promos: 'POST /api/promos/validate',
      customRequests: 'POST /api/custom-requests',
      uploads: 'POST /api/uploads/product (admin)',
    },
  });
});

// Use route modules
router.use('/auth', authRoutes);
router.use('/products', productRoutes);
router.use('/orders', orderRoutes);
router.use('/uploads', uploadRoutes);
router.use('/clients', clientRoutes);
router.use('/payments', paymentRoutes);
router.use('/finances', financeRoutes);
router.use('/exports', exportRoutes);
router.use('/admin/ai', aiRoutes);
router.use('/categories', categories);
router.use('/collections', collections);
router.use('/promos', commerce.promos);
router.use('/shipping-zones', commerce.shippingZones);
router.use('/reviews', commerce.reviews);
router.use('/custom-requests', commerce.customRequests);
router.use('/carts', commerce.carts);
router.use('/settings', commerce.settings);

module.exports = router;
