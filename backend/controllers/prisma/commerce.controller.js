/**
 * Codes promo, zones de livraison, avis clients, demandes sur mesure,
 * paniers abandonnes : lecture publique restreinte, edition admin.
 */
const { prisma } = require('../../config/prisma');
const { AppError } = require('../../middleware');
const {
  serializeMany,
  serializePromoCode,
  serializeShippingZone,
  serializeReview,
  serializeCustomRequest,
  serializeAbandonedCart,
  toNumber,
} = require('../../utils/serialize');
const { parsePagination, paginated } = require('../../utils/query');
const { evaluatePromoCode } = require('../../services/promo.service');

const pick = (body, fields) => {
  const data = {};
  for (const field of fields) {
    if (body[field] !== undefined) data[field] = body[field];
  }
  return data;
};

const notFoundOr = (error, next, label) => {
  if (error.code === 'P2025') return next(new AppError(`${label} introuvable`, 404));
  if (error.code === 'P2002') return next(new AppError(`${label} existe déjà`, 400));
  if (error.code === 'P2003') return next(new AppError('Référence invalide', 400));
  return next(error);
};

// ---------------------------------------------------------------------------
// Codes promo
// ---------------------------------------------------------------------------

const PROMO_FIELDS = ['code', 'description', 'type', 'value', 'minOrderAmount', 'maxUses', 'startsAt', 'endsAt', 'isActive'];

const normalizePromo = (data) => {
  if (data.code !== undefined) data.code = String(data.code).trim().toUpperCase();
  if (data.startsAt !== undefined) data.startsAt = data.startsAt ? new Date(data.startsAt) : null;
  if (data.endsAt !== undefined) data.endsAt = data.endsAt ? new Date(data.endsAt) : null;
  if (data.minOrderAmount === '' || data.minOrderAmount === undefined) delete data.minOrderAmount;
  if (data.maxUses === '' ) data.maxUses = null;
  return data;
};

const listPromoCodes = async (req, res, next) => {
  try {
    const rows = await prisma.promoCode.findMany({ orderBy: { createdAt: 'desc' } });
    res.status(200).json({ success: true, count: rows.length, data: serializeMany(serializePromoCode, rows) });
  } catch (error) {
    next(error);
  }
};

const createPromoCode = async (req, res, next) => {
  try {
    const data = normalizePromo(pick(req.body, PROMO_FIELDS));
    if (!data.code || !data.type || data.value === undefined) {
      return next(new AppError('Code, type et valeur sont requis', 400));
    }
    if (data.type === 'percent' && (Number(data.value) <= 0 || Number(data.value) > 100)) {
      return next(new AppError('Un pourcentage doit être compris entre 1 et 100', 400));
    }
    const row = await prisma.promoCode.create({ data });
    res.status(201).json({ success: true, message: 'Code promo créé', data: serializePromoCode(row) });
  } catch (error) {
    notFoundOr(error, next, 'Ce code promo');
  }
};

const updatePromoCode = async (req, res, next) => {
  try {
    const data = normalizePromo(pick(req.body, PROMO_FIELDS));
    const row = await prisma.promoCode.update({ where: { id: req.params.id }, data });
    res.status(200).json({ success: true, message: 'Code promo mis à jour', data: serializePromoCode(row) });
  } catch (error) {
    notFoundOr(error, next, 'Code promo');
  }
};

const deletePromoCode = async (req, res, next) => {
  try {
    await prisma.promoCode.delete({ where: { id: req.params.id } });
    res.status(200).json({ success: true, message: 'Code promo supprimé', data: null });
  } catch (error) {
    notFoundOr(error, next, 'Code promo');
  }
};

/**
 * @desc    Valider un code pour un sous-total (public, depuis le panier)
 * @route   POST /api/promos/validate  { code, subtotal }
 */
const validatePromoCode = async (req, res, next) => {
  try {
    const subtotal = Number(req.body.subtotal) || 0;
    const { promo, discount } = await evaluatePromoCode(req.body.code, subtotal);
    res.status(200).json({
      success: true,
      data: { code: promo.code, type: promo.type, value: toNumber(promo.value), discount, description: promo.description },
    });
  } catch (error) {
    if (error.statusCode) return next(new AppError(error.message, error.statusCode));
    next(error);
  }
};

// ---------------------------------------------------------------------------
// Zones de livraison
// ---------------------------------------------------------------------------

const ZONE_FIELDS = ['name', 'description', 'fee', 'freeAbove', 'delayText', 'isActive', 'sortOrder'];

const listShippingZones = async (req, res, next) => {
  try {
    const all = req.query.all === 'true' && req.user?.role === 'admin';
    const rows = await prisma.shippingZone.findMany({
      where: all ? {} : { isActive: true },
      orderBy: [{ sortOrder: 'asc' }, { fee: 'asc' }],
    });
    res.status(200).json({ success: true, count: rows.length, data: serializeMany(serializeShippingZone, rows) });
  } catch (error) {
    next(error);
  }
};

const createShippingZone = async (req, res, next) => {
  try {
    const data = pick(req.body, ZONE_FIELDS);
    if (!data.name || data.fee === undefined) return next(new AppError('Nom et tarif sont requis', 400));
    if (data.freeAbove === '' || data.freeAbove === null) data.freeAbove = null;
    const row = await prisma.shippingZone.create({ data });
    res.status(201).json({ success: true, message: 'Zone créée', data: serializeShippingZone(row) });
  } catch (error) {
    notFoundOr(error, next, 'Zone');
  }
};

const updateShippingZone = async (req, res, next) => {
  try {
    const data = pick(req.body, ZONE_FIELDS);
    if (data.freeAbove === '') data.freeAbove = null;
    const row = await prisma.shippingZone.update({ where: { id: req.params.id }, data });
    res.status(200).json({ success: true, message: 'Zone mise à jour', data: serializeShippingZone(row) });
  } catch (error) {
    notFoundOr(error, next, 'Zone');
  }
};

const deleteShippingZone = async (req, res, next) => {
  try {
    await prisma.shippingZone.delete({ where: { id: req.params.id } });
    res.status(200).json({ success: true, message: 'Zone supprimée', data: null });
  } catch (error) {
    notFoundOr(error, next, 'Zone');
  }
};

// ---------------------------------------------------------------------------
// Avis clients
// ---------------------------------------------------------------------------

const REVIEW_FIELDS = ['authorName', 'authorCity', 'rating', 'title', 'content', 'source', 'orderNumber', 'productId', 'isApproved', 'isFeatured'];

/**
 * @desc    Avis approuves (public). ?featured=true pour l'accueil, ?productId=
 * @route   GET /api/reviews
 */
const listPublicReviews = async (req, res, next) => {
  try {
    const where = { isApproved: true };
    if (req.query.featured === 'true') where.isFeatured = true;
    if (req.query.productId) where.productId = req.query.productId;
    const limit = Math.min(50, parseInt(req.query.limit, 10) || 12);
    const [rows, aggregate] = await Promise.all([
      prisma.review.findMany({
        where,
        orderBy: [{ isFeatured: 'desc' }, { createdAt: 'desc' }],
        take: limit,
        select: {
          id: true, authorName: true, authorCity: true, rating: true, title: true, content: true, source: true, createdAt: true,
          product: { select: { id: true, name: true, slug: true, mainImage: true } },
        },
      }),
      prisma.review.aggregate({ where: { isApproved: true, ...(req.query.productId ? { productId: req.query.productId } : {}) }, _avg: { rating: true }, _count: { _all: true } }),
    ]);
    res.status(200).json({
      success: true,
      count: rows.length,
      average: aggregate._avg.rating ? Math.round(aggregate._avg.rating * 10) / 10 : null,
      total: aggregate._count._all,
      data: serializeMany(serializeReview, rows),
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Deposer un avis (public). Doit correspondre a une commande reelle
 *          (numero + email) ; publie seulement apres approbation admin.
 * @route   POST /api/reviews
 */
const submitReview = async (req, res, next) => {
  try {
    const { authorName, authorCity, rating, title, content, orderNumber, email, productId } = req.body;
    const score = parseInt(rating, 10);
    if (!authorName || !content || !orderNumber || !email) {
      return next(new AppError('Nom, numéro de commande, email et avis sont requis', 400));
    }
    if (!(score >= 1 && score <= 5)) return next(new AppError('La note doit être comprise entre 1 et 5', 400));

    const order = await prisma.order.findUnique({ where: { orderNumber: String(orderNumber).trim() } });
    const matches = order && String(order.customer?.email || '').toLowerCase() === String(email).toLowerCase().trim();
    if (!matches) {
      return next(new AppError('Aucune commande ne correspond à ce numéro et cet email', 404));
    }
    if (!['delivered', 'ready'].includes(order.status)) {
      return next(new AppError('Vous pourrez laisser un avis une fois votre commande livrée', 400));
    }

    const row = await prisma.review.create({
      data: {
        authorName: String(authorName).trim().slice(0, 100),
        authorCity: authorCity ? String(authorCity).trim().slice(0, 100) : null,
        rating: score,
        title: title ? String(title).trim().slice(0, 150) : null,
        content: String(content).trim().slice(0, 2000),
        source: 'site',
        orderNumber: order.orderNumber,
        productId: productId || order.productId || null,
        userId: order.userId || null,
        isApproved: false,
      },
    });
    res.status(201).json({ success: true, message: 'Merci ! Votre avis sera publié après vérification.', data: serializeReview(row) });
  } catch (error) {
    next(error);
  }
};

const listAllReviews = async (req, res, next) => {
  try {
    const where = {};
    if (req.query.approved !== undefined) where.isApproved = req.query.approved === 'true';
    const { pageNum, limitNum, skip } = parsePagination({ ...req.query, limit: req.query.limit || 50 });
    const [rows, total] = await Promise.all([
      prisma.review.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip,
        take: limitNum,
        include: { product: { select: { id: true, name: true, slug: true } } },
      }),
      prisma.review.count({ where }),
    ]);
    paginated(res, { message: 'Avis récupérés', data: serializeMany(serializeReview, rows), total, pageNum, limitNum });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Saisir un avis recu hors site (admin) : WhatsApp, Instagram,
 *          atelier. La source est obligatoire pour garder la tracabilite.
 * @route   POST /api/reviews/admin
 */
const createReviewAdmin = async (req, res, next) => {
  try {
    const data = pick(req.body, REVIEW_FIELDS);
    if (!data.authorName || !data.content || !data.rating || !data.source) {
      return next(new AppError('Auteur, note, contenu et source sont requis', 400));
    }
    data.rating = parseInt(data.rating, 10);
    if (!(data.rating >= 1 && data.rating <= 5)) return next(new AppError('La note doit être comprise entre 1 et 5', 400));
    if (data.productId === '') data.productId = null;
    const row = await prisma.review.create({ data });
    res.status(201).json({ success: true, message: 'Avis enregistré', data: serializeReview(row) });
  } catch (error) {
    notFoundOr(error, next, 'Avis');
  }
};

const updateReview = async (req, res, next) => {
  try {
    const data = pick(req.body, REVIEW_FIELDS);
    if (data.rating !== undefined) data.rating = parseInt(data.rating, 10);
    if (data.productId === '') data.productId = null;
    const row = await prisma.review.update({ where: { id: req.params.id }, data });
    res.status(200).json({ success: true, message: 'Avis mis à jour', data: serializeReview(row) });
  } catch (error) {
    notFoundOr(error, next, 'Avis');
  }
};

const deleteReview = async (req, res, next) => {
  try {
    await prisma.review.delete({ where: { id: req.params.id } });
    res.status(200).json({ success: true, message: 'Avis supprimé', data: null });
  } catch (error) {
    notFoundOr(error, next, 'Avis');
  }
};

// ---------------------------------------------------------------------------
// Demandes sur mesure
// ---------------------------------------------------------------------------

const VALID_REQUEST_STATUSES = ['nouvelle', 'en_discussion', 'devis_envoye', 'acceptee', 'refusee', 'terminee'];

const submitCustomRequest = async (req, res, next) => {
  try {
    const { fullName, phone, email, garmentType, occasion, description, budget, deadline, images, measurements } = req.body;
    if (!fullName || !phone || !description) {
      return next(new AppError('Nom, téléphone et description sont requis', 400));
    }
    const row = await prisma.customRequest.create({
      data: {
        fullName: String(fullName).trim().slice(0, 100),
        phone: String(phone).trim().slice(0, 30),
        email: email ? String(email).trim().toLowerCase().slice(0, 255) : null,
        garmentType: garmentType ? String(garmentType).slice(0, 100) : null,
        occasion: occasion ? String(occasion).slice(0, 150) : null,
        description: String(description).trim().slice(0, 3000),
        budget: budget ? String(budget).slice(0, 60) : null,
        deadline: deadline ? new Date(deadline) : null,
        images: Array.isArray(images) ? images.filter((u) => typeof u === 'string').slice(0, 6) : [],
        measurements: measurements && typeof measurements === 'object' ? measurements : null,
      },
    });
    res.status(201).json({ success: true, message: 'Demande envoyée. Nous vous recontactons rapidement.', data: serializeCustomRequest(row) });
  } catch (error) {
    next(error);
  }
};

const listCustomRequests = async (req, res, next) => {
  try {
    const where = {};
    if (req.query.status) where.status = req.query.status;
    const { pageNum, limitNum, skip } = parsePagination({ ...req.query, limit: req.query.limit || 50 });
    const [rows, total] = await Promise.all([
      prisma.customRequest.findMany({ where, orderBy: { createdAt: 'desc' }, skip, take: limitNum }),
      prisma.customRequest.count({ where }),
    ]);
    paginated(res, { message: 'Demandes récupérées', data: serializeMany(serializeCustomRequest, rows), total, pageNum, limitNum });
  } catch (error) {
    next(error);
  }
};

const updateCustomRequest = async (req, res, next) => {
  try {
    const { status, adminNotes } = req.body;
    if (status && !VALID_REQUEST_STATUSES.includes(status)) return next(new AppError('Statut invalide', 400));
    const data = {};
    if (status) data.status = status;
    if (adminNotes !== undefined) data.adminNotes = adminNotes;
    const row = await prisma.customRequest.update({ where: { id: req.params.id }, data });
    res.status(200).json({ success: true, message: 'Demande mise à jour', data: serializeCustomRequest(row) });
  } catch (error) {
    notFoundOr(error, next, 'Demande');
  }
};

const deleteCustomRequest = async (req, res, next) => {
  try {
    await prisma.customRequest.delete({ where: { id: req.params.id } });
    res.status(200).json({ success: true, message: 'Demande supprimée', data: null });
  } catch (error) {
    notFoundOr(error, next, 'Demande');
  }
};

// ---------------------------------------------------------------------------
// Paniers abandonnes
// ---------------------------------------------------------------------------

/**
 * @desc    Enregistrer un panier au checkout, uniquement avec consentement.
 * @route   POST /api/carts/abandoned
 */
const saveAbandonedCart = async (req, res, next) => {
  try {
    const { email, phone, items, total, consent } = req.body;
    if (consent !== true) return next(new AppError('Consentement requis', 400));
    if (!email || !Array.isArray(items) || items.length === 0) {
      return next(new AppError('Email et articles sont requis', 400));
    }
    const normalizedEmail = String(email).trim().toLowerCase();
    // Un seul panier ouvert par email : on ecrase le precedent non recupere.
    const existing = await prisma.abandonedCart.findFirst({
      where: { email: normalizedEmail, recoveredAt: null },
      orderBy: { createdAt: 'desc' },
    });
    const data = {
      email: normalizedEmail,
      phone: phone ? String(phone).slice(0, 30) : null,
      items: items.slice(0, 30),
      total: Number(total) || 0,
      consent: true,
    };
    const row = existing
      ? await prisma.abandonedCart.update({ where: { id: existing.id }, data })
      : await prisma.abandonedCart.create({ data });
    res.status(200).json({ success: true, data: { _id: row.id } });
  } catch (error) {
    next(error);
  }
};

const listAbandonedCarts = async (req, res, next) => {
  try {
    const where = req.query.recovered === 'true' ? { recoveredAt: { not: null } } : { recoveredAt: null };
    const rows = await prisma.abandonedCart.findMany({ where, orderBy: { updatedAt: 'desc' }, take: 200 });
    res.status(200).json({ success: true, count: rows.length, data: serializeMany(serializeAbandonedCart, rows) });
  } catch (error) {
    next(error);
  }
};

const markAbandonedCartReminded = async (req, res, next) => {
  try {
    const row = await prisma.abandonedCart.update({ where: { id: req.params.id }, data: { remindedAt: new Date() } });
    res.status(200).json({ success: true, data: serializeAbandonedCart(row) });
  } catch (error) {
    notFoundOr(error, next, 'Panier');
  }
};

module.exports = {
  listPromoCodes,
  createPromoCode,
  updatePromoCode,
  deletePromoCode,
  validatePromoCode,
  listShippingZones,
  createShippingZone,
  updateShippingZone,
  deleteShippingZone,
  listPublicReviews,
  submitReview,
  listAllReviews,
  createReviewAdmin,
  updateReview,
  deleteReview,
  submitCustomRequest,
  listCustomRequests,
  updateCustomRequest,
  deleteCustomRequest,
  saveAbandonedCart,
  listAbandonedCarts,
  markAbandonedCartReminded,
};
