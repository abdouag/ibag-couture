/**
 * Tunnel de commande unifie : un panier, plusieurs articles (pret-a-porter,
 * chaussures, accessoires, sur-mesure), une commande.
 *
 * Tout ce qui touche a l'argent est calcule ici, a partir de la base :
 * prix des articles, options, supplement sur-mesure, remise, livraison,
 * acompte. La requete ne fournit que des identifiants et des quantites.
 */
const crypto = require('crypto');
const jwt = require('jsonwebtoken');

const { prisma } = require('../../config/prisma');
const { AppError } = require('../../middleware');
const config = require('../../config');
const { serializeOrder, toNumber } = require('../../utils/serialize');
const { evaluatePromoCode } = require('../../services/promo.service');
const { getSettings } = require('../../services/settings.service');
const payments = require('../../services/payments');
const { sendCheckoutConfirmationEmail } = require('../../services/emailService');

const MAX_ITEMS = 30;
const MAX_QTY = 20;

const resolveUserId = async (req) => {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer')) return null;
  try {
    const decoded = jwt.verify(header.split(' ')[1], config.jwtSecret);
    const user = await prisma.user.findUnique({ where: { id: decoded.id }, select: { id: true } });
    return user ? user.id : null;
  } catch {
    return null;
  }
};

const buildOrderNumber = async (attempt) => {
  const year = new Date().getFullYear();
  const startOfYear = new Date(Date.UTC(year, 0, 1));
  const count = await prisma.order.count({ where: { createdAt: { gte: startOfYear } } });
  return `IC-${year}-${String(count + 1 + attempt).padStart(4, '0')}`;
};

const isOutOfStock = (product) =>
  product.hasStock && (product.stockQuantity == null || product.stockQuantity <= 0);

/**
 * Verifie qu'une taille/couleur demandee existe bien sur le produit.
 * Un produit sans tailles declarees accepte une commande sans taille.
 */
const validateVariant = (product, { size, color }) => {
  const sizes = [...(product.availableSizes || []), ...(product.sizes || [])];
  const needsSize = sizes.length > 0 || product.isCustomAvailable;

  if (needsSize) {
    if (!size) return 'La taille est requise';
    if (size === 'sur-mesure') {
      if (!product.isCustomAvailable) return "Ce modèle n'est pas disponible sur mesure";
    } else if (!sizes.includes(size)) {
      return `Taille indisponible pour ${product.name}`;
    }
  }

  const colors = Array.isArray(product.colors) ? product.colors.map((c) => c?.name).filter(Boolean) : [];
  if (colors.length > 0 && color && !colors.includes(color)) {
    return `Couleur indisponible pour ${product.name}`;
  }
  if (colors.length > 0 && !color) return `La couleur est requise pour ${product.name}`;

  return null;
};

/**
 * Prix d'une ligne. Les options sont resolues contre celles du produit ;
 * une option inconnue est ignoree plutot que facturee au prix annonce.
 */
const priceLine = (product, { size, selectedOptions, quantity }) => {
  const base = toNumber(product.basePrice);
  const promo = toNumber(product.promoPrice);
  const unitPrice = promo != null && promo > 0 && promo < base ? promo : base;

  const productOptions = Array.isArray(product.options) ? product.options : [];
  const resolvedOptions = (Array.isArray(selectedOptions) ? selectedOptions : [])
    .map((selected) => productOptions.find((option) => option.name === (selected?.name ?? selected)))
    .filter(Boolean)
    .map((option) => ({ name: option.name, price: Number(option.price) || 0 }));

  const optionsPrice = resolvedOptions.reduce((sum, option) => sum + option.price, 0);
  const customSurcharge = size === 'sur-mesure' ? toNumber(product.customPriceImpact) || 0 : 0;
  const lineTotal = (unitPrice + optionsPrice + customSurcharge) * quantity;

  return { unitPrice, optionsPrice, customSurcharge, resolvedOptions, lineTotal };
};

const cleanMeasurements = (measurements) => {
  if (!measurements || typeof measurements !== 'object') return null;
  const num = (v) => (v === undefined || v === null || v === '' ? undefined : Number(v) || undefined);
  return {
    shoulders: num(measurements.shoulders),
    chest: num(measurements.chest),
    waist: num(measurements.waist),
    hips: num(measurements.hips),
    garmentLength: num(measurements.garmentLength),
    sleeveLength: num(measurements.sleeveLength),
    pantsLength: num(measurements.pantsLength),
    notes: measurements.notes ? String(measurements.notes).slice(0, 500) : undefined,
  };
};

/**
 * @desc    Creer une commande multi-articles (invite ou connecte)
 * @route   POST /api/orders/checkout
 */
const createCheckout = async (req, res, next) => {
  try {
    const {
      items,
      customer,
      deliveryMethod = 'livraison',
      shippingZoneId,
      shippingAddress,
      promoCode,
      paymentMethod,
      notes,
    } = req.body;

    if (!Array.isArray(items) || items.length === 0) return next(new AppError('Le panier est vide', 400));
    if (items.length > MAX_ITEMS) return next(new AppError('Trop d’articles dans le panier', 400));
    if (!customer?.fullName || !customer?.phone || !customer?.email) {
      return next(new AppError('Nom, téléphone et email sont requis', 400));
    }
    if (!['livraison', 'retrait'].includes(deliveryMethod)) return next(new AppError('Mode de livraison invalide', 400));

    const settings = await getSettings(['payments', 'shipping', 'store']);
    if (!paymentMethod || !payments.ALL_METHODS.includes(paymentMethod)) {
      return next(new AppError('Mode de paiement invalide', 400));
    }
    if (!payments.isMethodEnabled(settings.payments, paymentMethod)) {
      return next(new AppError("Ce mode de paiement n'est pas proposé", 400));
    }

    // --- Articles -----------------------------------------------------------
    const productIds = [...new Set(items.map((i) => i.productId).filter(Boolean))];
    const products = await prisma.product.findMany({ where: { id: { in: productIds } } });
    const byId = Object.fromEntries(products.map((p) => [p.id, p]));

    const lines = [];
    const stockDecrements = {};
    for (const item of items) {
      const product = byId[item.productId];
      if (!product) return next(new AppError('Un article du panier est introuvable', 404));
      if (!product.isActive) return next(new AppError(`${product.name} n'est plus disponible`, 400));

      const quantity = Math.min(MAX_QTY, Math.max(1, parseInt(item.quantity, 10) || 1));
      const size = item.size ? String(item.size) : null;
      const color = item.color ? String(item.color) : null;

      const variantError = validateVariant(product, { size, color });
      if (variantError) return next(new AppError(variantError, 400));

      if (size === 'sur-mesure') {
        const m = item.measurements || {};
        if (!m.shoulders || !m.chest || !m.waist || !m.hips) {
          return next(new AppError(`Les mesures sont requises pour ${product.name} (sur mesure)`, 400));
        }
      }

      if (product.hasStock && size !== 'sur-mesure') {
        if (isOutOfStock(product)) return next(new AppError(`${product.name} est épuisé`, 400));
        const wanted = (stockDecrements[product.id] || 0) + quantity;
        if (wanted > product.stockQuantity) {
          return next(new AppError(`Stock insuffisant pour ${product.name} (${product.stockQuantity} disponible)`, 400));
        }
        stockDecrements[product.id] = wanted;
      }

      const pricing = priceLine(product, { size, selectedOptions: item.selectedOptions, quantity });
      lines.push({
        productId: product.id,
        productSnapshot: {
          name: product.name,
          slug: product.slug,
          category: product.category,
          productType: product.productType,
          mainImage: product.mainImage || product.images?.[0] || null,
          basePrice: toNumber(product.basePrice),
        },
        name: product.name,
        size,
        color,
        quantity,
        unitPrice: pricing.unitPrice,
        optionsPrice: pricing.optionsPrice,
        customSurcharge: pricing.customSurcharge,
        lineTotal: pricing.lineTotal,
        selectedOptions: pricing.resolvedOptions,
        measurements: size === 'sur-mesure' ? cleanMeasurements(item.measurements) : null,
      });
    }

    const subtotal = lines.reduce((sum, line) => sum + line.lineTotal, 0);
    const basePrice = lines.reduce((sum, line) => sum + line.unitPrice * line.quantity, 0);
    const optionsPrice = lines.reduce((sum, line) => sum + line.optionsPrice * line.quantity, 0);
    const customSurcharge = lines.reduce((sum, line) => sum + line.customSurcharge * line.quantity, 0);

    // --- Remise --------------------------------------------------------------
    let promo = null;
    let discountAmount = 0;
    if (promoCode) {
      try {
        const evaluated = await evaluatePromoCode(promoCode, subtotal);
        promo = evaluated.promo;
        discountAmount = evaluated.discount;
      } catch (error) {
        return next(new AppError(error.message, error.statusCode || 400));
      }
    }

    // --- Livraison -----------------------------------------------------------
    let zone = null;
    let shippingFee = 0;
    let address = null;
    if (deliveryMethod === 'livraison') {
      if (!settings.shipping.enabled) return next(new AppError('La livraison est indisponible pour le moment', 400));
      if (!shippingZoneId) return next(new AppError('La zone de livraison est requise', 400));
      zone = await prisma.shippingZone.findUnique({ where: { id: shippingZoneId } });
      if (!zone || !zone.isActive) return next(new AppError('Zone de livraison invalide', 400));
      if (!shippingAddress?.line1 || !shippingAddress?.city) {
        return next(new AppError("L'adresse de livraison est requise", 400));
      }
      const freeAbove = toNumber(zone.freeAbove);
      const afterDiscount = subtotal - discountAmount;
      shippingFee = freeAbove != null && afterDiscount >= freeAbove ? 0 : toNumber(zone.fee);
      address = {
        line1: String(shippingAddress.line1).slice(0, 200),
        line2: shippingAddress.line2 ? String(shippingAddress.line2).slice(0, 200) : undefined,
        city: String(shippingAddress.city).slice(0, 100),
        country: shippingAddress.country ? String(shippingAddress.country).slice(0, 60) : 'Sénégal',
        notes: shippingAddress.notes ? String(shippingAddress.notes).slice(0, 300) : undefined,
      };
    } else if (!settings.shipping.pickupEnabled) {
      return next(new AppError("Le retrait n'est pas disponible", 400));
    }

    const totalPrice = Math.max(0, subtotal - discountAmount + shippingFee);
    const depositPercent = Math.min(100, Math.max(0, Number(settings.payments.depositPercent) || 0));
    // Paiement differe : rien a regler en ligne. Sinon : acompte en %.
    const depositAmount = payments.DEFERRED_METHODS.includes(paymentMethod)
      ? 0
      : Math.round((totalPrice * depositPercent) / 100);

    const userId = await resolveUserId(req);
    const first = lines[0];

    const data = {
      trackingToken: crypto.randomUUID(),
      source: 'web',
      // Compatibilite avec l'affichage historique (premiere ligne)
      productId: first.productId,
      productSnapshot: first.productSnapshot,
      selectedOptions: first.selectedOptions,
      size: lines.length === 1 ? first.size : null,
      measurements: lines.length === 1 ? first.measurements : null,
      items: { create: lines },
      customer: {
        fullName: String(customer.fullName).trim().slice(0, 100),
        phone: String(customer.phone).trim().slice(0, 30),
        email: String(customer.email).toLowerCase().trim().slice(0, 255),
      },
      shippingAddress: address,
      deliveryMethod,
      shippingZoneId: zone ? zone.id : null,
      basePrice,
      optionsPrice,
      customSurcharge,
      subtotal,
      shippingFee,
      discountAmount,
      totalPrice,
      depositAmount,
      promoCodeId: promo ? promo.id : null,
      discountCode: promo ? promo.code : null,
      paymentMethod,
      notes: notes ? String(notes).slice(0, 1000) : null,
      userId,
    };

    // --- Ecriture atomique : commande + stock + compteurs -------------------
    let order = null;
    for (let attempt = 0; attempt < 5 && !order; attempt += 1) {
      try {
        // eslint-disable-next-line no-await-in-loop
        order = await prisma.$transaction(async (tx) => {
          const created = await tx.order.create({
            data: { ...data, orderNumber: await buildOrderNumber(attempt) },
            include: { items: true, shippingZone: true },
          });
          for (const [productId, qty] of Object.entries(stockDecrements)) {
            await tx.product.update({ where: { id: productId }, data: { stockQuantity: { decrement: qty } } });
          }
          for (const line of lines) {
            await tx.product.update({ where: { id: line.productId }, data: { salesCount: { increment: line.quantity } } });
          }
          if (promo) {
            await tx.promoCode.update({ where: { id: promo.id }, data: { usedCount: { increment: 1 } } });
          }
          await tx.abandonedCart.updateMany({
            where: { email: data.customer.email, recoveredAt: null },
            data: { recoveredAt: new Date() },
          });
          return created;
        });
      } catch (error) {
        const isDuplicateNumber = error.code === 'P2002' && error.meta?.target?.includes?.('orderNumber');
        if (!isDuplicateNumber) throw error;
      }
    }
    if (!order) return next(new AppError('Impossible de générer un numéro de commande', 500));

    // --- Paiement -----------------------------------------------------------
    let payment;
    try {
      payment = await payments.initiatePayment({
        order: { ...order, depositAmount: toNumber(order.depositAmount) },
        method: paymentMethod,
        paymentsSetting: settings.payments,
        storeSetting: settings.store,
      });
    } catch (error) {
      // La commande existe : on renvoie des instructions de repli plutot qu'une erreur.
      console.error(`[PAYMENT] ${error.message}`);
      payment = { kind: 'deferred', method: paymentMethod, instructions: 'Nous vous contactons pour finaliser le paiement.' };
    }

    const frontendUrl = process.env.FRONTEND_URL || 'https://www.ibagcouture.com';
    const trackingUrl = `${frontendUrl}/commande/${order.trackingToken}`;

    try {
      await sendCheckoutConfirmationEmail({
        to: order.customer.email,
        customerName: order.customer.fullName,
        orderNumber: order.orderNumber,
        items: order.items.map((i) => ({ name: i.name, size: i.size, color: i.color, quantity: i.quantity, lineTotal: toNumber(i.lineTotal) })),
        subtotal,
        shippingFee,
        discountAmount,
        totalPrice,
        depositAmount,
        paymentInstructions: payment.instructions || '',
        trackingUrl,
      });
    } catch (err) {
      console.error(`[EMAIL] Erreur envoi confirmation pour commande ${order.id}: ${err.message}`);
    }

    res.status(201).json({
      success: true,
      message: 'Commande enregistrée',
      data: { order: serializeOrder(order), payment, trackingUrl },
    });
  } catch (error) {
    if (error.code === 'P2003') return next(new AppError('Produit introuvable', 404));
    next(error);
  }
};

// Champs exposes au public via le jeton de suivi : pas de notes internes.
const PUBLIC_ORDER_SELECT = {
  id: true,
  orderNumber: true,
  trackingToken: true,
  status: true,
  paymentStatus: true,
  paymentMethod: true,
  deliveryMethod: true,
  shippingAddress: true,
  customer: true,
  subtotal: true,
  shippingFee: true,
  discountAmount: true,
  discountCode: true,
  totalPrice: true,
  depositAmount: true,
  expectedDeliveryDate: true,
  createdAt: true,
  updatedAt: true,
  items: true,
  shippingZone: { select: { id: true, name: true, delayText: true, fee: true } },
  payments: { select: { id: true, amount: true, paymentMethod: true, paymentDate: true } },
  product: { select: { id: true, name: true, slug: true, mainImage: true } },
  productSnapshot: true,
  size: true,
};

/**
 * @desc    Suivi public d'une commande par jeton
 * @route   GET /api/orders/track/:token
 */
const trackOrder = async (req, res, next) => {
  try {
    const order = await prisma.order.findUnique({
      where: { trackingToken: req.params.token },
      select: PUBLIC_ORDER_SELECT,
    });
    if (!order) return next(new AppError('Commande introuvable', 404));
    const paid = order.payments.reduce((sum, p) => sum + toNumber(p.amount), 0);
    res.status(200).json({ success: true, data: { ...serializeOrder(order), amountPaid: paid } });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Retrouver une commande par numero + telephone (sans jeton)
 * @route   POST /api/orders/lookup  { orderNumber, phone }
 */
const lookupOrder = async (req, res, next) => {
  try {
    const { orderNumber, phone } = req.body;
    if (!orderNumber || !phone) return next(new AppError('Numéro de commande et téléphone requis', 400));
    const order = await prisma.order.findUnique({
      where: { orderNumber: String(orderNumber).trim().toUpperCase() },
      select: { trackingToken: true, customer: true },
    });
    const digits = (v) => String(v || '').replace(/\D/g, '').slice(-9);
    if (!order || digits(order.customer?.phone) !== digits(phone)) {
      return next(new AppError('Aucune commande ne correspond', 404));
    }
    res.status(200).json({ success: true, data: { trackingToken: order.trackingToken } });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Webhook prestataire de paiement. Verifie la signature, enregistre
 *          un paiement une seule fois par reference, et seulement si COMPLETED.
 * @route   POST /api/payments/webhook/:provider
 */
const paymentWebhook = async (req, res, next) => {
  try {
    const provider = payments.PROVIDERS.find((p) => p.id === req.params.provider);
    if (!provider || provider.id === 'manual') return next(new AppError('Prestataire inconnu', 404));

    const event = await provider.verifyWebhook(req);
    if (event.status !== 'COMPLETED') {
      return res.status(200).json({ success: true, ignored: true });
    }

    const already = await prisma.payment.findFirst({ where: { reference: event.reference } });
    if (already) return res.status(200).json({ success: true, duplicate: true });

    // La reference du prestataire a ete attachee a la commande au moment du
    // checkout (champ notes du paiement initie). On la retrouve par orderNumber
    // dans la description, sinon par le jeton stocke cote prestataire.
    const order = await prisma.order.findFirst({ where: { orderNumber: event.orderNumber || '' } });
    if (!order) return res.status(202).json({ success: true, unmatched: true });

    await prisma.payment.create({
      data: {
        orderId: order.id,
        clientId: order.clientId,
        amount: event.amount,
        paymentMethod: event.method,
        reference: event.reference,
        notes: `Webhook ${provider.id}`,
      },
    });
    const { recalcPaymentStatus } = require('./payment.controller');
    await recalcPaymentStatus(order.id);

    res.status(200).json({ success: true });
  } catch (error) {
    if (error.statusCode) return next(new AppError(error.message, error.statusCode));
    next(error);
  }
};

module.exports = { createCheckout, trackOrder, lookupOrder, paymentWebhook, priceLine, validateVariant };
