process.env.NODE_ENV = 'test';
process.env.EMAIL_ENABLED = 'false';

const test = require('node:test');
const assert = require('node:assert/strict');
const express = require('express');

const { prisma, disconnectPrisma } = require('../config/prisma');
const { errorHandler } = require('../middleware');
const checkout = require('../controllers/prisma/checkout.controller');
const commerce = require('../controllers/prisma/commerce.controller');
const catalogue = require('../controllers/prisma/catalogue.controller');
const products = require('../controllers/prisma/product.controller');

/**
 * Tests d'integration du tunnel de commande unifie et du catalogue etendu,
 * sur une vraie base PostgreSQL. Les routes sont montees sans protection :
 * la securite des routes est couverte par les tests d'authentification.
 */
const app = express();
app.use(express.json());
app.post('/api/orders/checkout', checkout.createCheckout);
app.get('/api/orders/track/:token', checkout.trackOrder);
app.post('/api/orders/lookup', checkout.lookupOrder);
app.post('/api/promos/validate', commerce.validatePromoCode);
app.post('/api/categories', catalogue.createCategory);
app.get('/api/categories', catalogue.listCategories);
app.post('/api/collections', catalogue.createCollection);
app.get('/api/collections/:slug', catalogue.getCollectionBySlug);
app.get('/api/products', products.getAllProducts);
app.get('/api/products/facets', products.getFacets);
app.get('/api/products/:slug/related', products.getRelatedProducts);
app.post('/api/products', products.createProduct);
app.post('/api/reviews', commerce.submitReview);
app.get('/api/reviews', commerce.listPublicReviews);
app.use(errorHandler);

let server;
let baseUrl;

const request = async (method, path, body) => {
  const res = await fetch(baseUrl + path, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  return { status: res.status, body: await res.json() };
};

const cleanup = async () => {
  await prisma.review.deleteMany();
  await prisma.payment.deleteMany();
  await prisma.orderItem.deleteMany();
  await prisma.order.deleteMany();
  await prisma.abandonedCart.deleteMany();
  await prisma.promoCode.deleteMany();
  await prisma.shippingZone.deleteMany();
  await prisma.product.deleteMany();
  await prisma.collection.deleteMany();
  await prisma.productCategory.deleteMany();
  await prisma.setting.deleteMany();
};

test.before(async () => {
  await cleanup();
  await new Promise((resolve) => {
    server = app.listen(0, () => {
      baseUrl = `http://127.0.0.1:${server.address().port}`;
      resolve();
    });
  });
});

test.beforeEach(cleanup);

test.after(async () => {
  await cleanup();
  await disconnectPrisma();
  server.close();
});

const customer = { fullName: 'Awa Diop', phone: '+221 77 123 45 67', email: 'Awa@Example.com' };

/** Cree une zone, un code promo et deux produits (une chaussure en stock, un costume sur mesure). */
const fixtures = async () => {
  const zone = await prisma.shippingZone.create({ data: { name: 'Dakar', fee: 2000, freeAbove: 500000 } });
  await prisma.promoCode.create({ data: { code: 'DIX', type: 'percent', value: 10 } });
  const shoe = await prisma.product.create({
    data: {
      name: 'Mocassin', slug: 'mocassin', category: 'homme', productType: 'chaussure', availability: 'immediate',
      basePrice: 40000, sizes: ['41', '42'], colors: [{ name: 'Noir', hex: '#111' }], hasStock: true, stockQuantity: 3,
    },
  });
  const suit = await prisma.product.create({
    data: {
      name: 'Costume', slug: 'costume', category: 'homme', productType: 'vetement', availability: 'on_order',
      basePrice: 100000, availableSizes: ['M', 'L'], isCustomAvailable: true, customPriceImpact: 15000,
      options: [{ name: 'Doublure soie', price: 5000 }],
    },
  });
  return { zone, shoe, suit };
};

test('le checkout calcule tout cote serveur : lignes, remise, livraison, acompte', async () => {
  const { zone, shoe, suit } = await fixtures();

  const { status, body } = await request('POST', '/api/orders/checkout', {
    items: [
      { productId: shoe.id, quantity: 2, size: '42', color: 'Noir', unitPrice: 1 },
      {
        productId: suit.id, quantity: 1, size: 'sur-mesure',
        selectedOptions: [{ name: 'Doublure soie', price: 0 }, { name: 'Option pirate', price: -99999 }],
        measurements: { shoulders: 46, chest: 100, waist: 88, hips: 98 },
      },
    ],
    customer,
    deliveryMethod: 'livraison',
    shippingZoneId: zone.id,
    shippingAddress: { line1: 'Rue 10', city: 'Dakar' },
    promoCode: 'dix',
    paymentMethod: 'wave',
    totalPrice: 1,
  });

  assert.equal(status, 201, JSON.stringify(body));
  const order = body.data.order;
  assert.equal(order.items.length, 2);
  // 2 x 40000 + (100000 + 5000 option + 15000 sur-mesure)
  assert.equal(order.subtotal, 200000);
  assert.equal(order.discountAmount, 20000);
  assert.equal(order.shippingFee, 2000);
  assert.equal(order.totalPrice, 182000);
  assert.equal(order.depositAmount, 91000, 'acompte de 50 % par defaut');
  assert.equal(order.customer.email, 'awa@example.com');
  assert.equal(order.discountCode, 'DIX');
  assert.ok(order.trackingToken);
  assert.equal(body.data.payment.kind, 'instructions', 'sans prestataire : instructions, jamais "paye"');
  assert.equal(order.paymentStatus, 'non_paye');

  const suitLine = order.items.find((i) => i.name === 'Costume');
  assert.deepEqual(suitLine.selectedOptions, [{ name: 'Doublure soie', price: 5000 }]);
  assert.equal(suitLine.customSurcharge, 15000);

  // Effets de bord : stock decremente, ventes comptees, code promo utilise
  const shoeAfter = await prisma.product.findUnique({ where: { id: shoe.id } });
  assert.equal(shoeAfter.stockQuantity, 1);
  assert.equal(shoeAfter.salesCount, 2);
  const promo = await prisma.promoCode.findUnique({ where: { code: 'DIX' } });
  assert.equal(promo.usedCount, 1);
});

test('le checkout refuse un stock insuffisant, une taille absente et un paiement desactive', async () => {
  const { zone, shoe, suit } = await fixtures();
  const base = {
    customer, deliveryMethod: 'retrait', paymentMethod: 'especes',
  };

  const tropDeStock = await request('POST', '/api/orders/checkout', {
    ...base, items: [{ productId: shoe.id, quantity: 5, size: '42', color: 'Noir' }],
  });
  assert.equal(tropDeStock.status, 400);
  assert.match(tropDeStock.body.message, /Stock insuffisant/);

  const sansTaille = await request('POST', '/api/orders/checkout', {
    ...base, items: [{ productId: suit.id, quantity: 1 }],
  });
  assert.equal(sansTaille.status, 400);
  assert.match(sansTaille.body.message, /taille/i);

  const mauvaiseCouleur = await request('POST', '/api/orders/checkout', {
    ...base, items: [{ productId: shoe.id, quantity: 1, size: '42', color: 'Rose' }],
  });
  assert.equal(mauvaiseCouleur.status, 400);

  const carte = await request('POST', '/api/orders/checkout', {
    ...base, paymentMethod: 'carte', items: [{ productId: shoe.id, quantity: 1, size: '42', color: 'Noir' }],
  });
  assert.equal(carte.status, 400, 'la carte est desactivee par defaut');

  const livraisonSansZone = await request('POST', '/api/orders/checkout', {
    ...base, deliveryMethod: 'livraison', items: [{ productId: shoe.id, quantity: 1, size: '42', color: 'Noir' }],
  });
  assert.equal(livraisonSansZone.status, 400);
  assert.ok(zone.id);

  // Rien n'a ete ecrit
  assert.equal(await prisma.order.count(), 0);
  const shoeAfter = await prisma.product.findUnique({ where: { id: shoe.id } });
  assert.equal(shoeAfter.stockQuantity, 3);
});

test('le retrait en atelier ne facture ni livraison ni acompte', async () => {
  const { shoe } = await fixtures();
  const { status, body } = await request('POST', '/api/orders/checkout', {
    items: [{ productId: shoe.id, quantity: 1, size: '41', color: 'Noir' }],
    customer, deliveryMethod: 'retrait', paymentMethod: 'atelier',
  });
  assert.equal(status, 201, JSON.stringify(body));
  assert.equal(body.data.order.shippingFee, 0);
  assert.equal(body.data.order.depositAmount, 0);
  assert.equal(body.data.payment.kind, 'deferred');
});

test('le suivi public expose la commande sans les notes internes, et le lookup verifie le telephone', async () => {
  const { shoe } = await fixtures();
  const created = await request('POST', '/api/orders/checkout', {
    items: [{ productId: shoe.id, quantity: 1, size: '41', color: 'Noir' }],
    customer, deliveryMethod: 'retrait', paymentMethod: 'especes',
  });
  const order = created.body.data.order;
  await prisma.order.update({ where: { id: order._id }, data: { adminNotes: 'secret atelier' } });

  const tracked = await request('GET', `/api/orders/track/${order.trackingToken}`);
  assert.equal(tracked.status, 200);
  assert.equal(tracked.body.data.orderNumber, order.orderNumber);
  assert.equal(tracked.body.data.adminNotes, undefined);
  assert.equal(tracked.body.data.amountPaid, 0);

  const mauvaisTel = await request('POST', '/api/orders/lookup', { orderNumber: order.orderNumber, phone: '770000000' });
  assert.equal(mauvaisTel.status, 404);
  const bonTel = await request('POST', '/api/orders/lookup', { orderNumber: order.orderNumber.toLowerCase(), phone: '77 123 45 67' });
  assert.equal(bonTel.status, 200);
  assert.equal(bonTel.body.data.trackingToken, order.trackingToken);
});

test('un code promo expire, epuise ou sous le minimum est refuse', async () => {
  await prisma.promoCode.create({ data: { code: 'FINI', type: 'fixed', value: 5000, endsAt: new Date('2020-01-01') } });
  await prisma.promoCode.create({ data: { code: 'MIN', type: 'fixed', value: 5000, minOrderAmount: 50000 } });
  await prisma.promoCode.create({ data: { code: 'PLEIN', type: 'fixed', value: 5000, maxUses: 1, usedCount: 1 } });

  assert.equal((await request('POST', '/api/promos/validate', { code: 'FINI', subtotal: 100000 })).status, 400);
  assert.equal((await request('POST', '/api/promos/validate', { code: 'MIN', subtotal: 10000 })).status, 400);
  assert.equal((await request('POST', '/api/promos/validate', { code: 'PLEIN', subtotal: 100000 })).status, 400);
  assert.equal((await request('POST', '/api/promos/validate', { code: 'INCONNU', subtotal: 100000 })).status, 400);

  const ok = await request('POST', '/api/promos/validate', { code: 'min', subtotal: 60000 });
  assert.equal(ok.status, 200);
  assert.equal(ok.body.data.discount, 5000);
});

test('categories et collections : filtres par slug, facettes et produits lies', async () => {
  const cat = await request('POST', '/api/categories', { name: 'Chaussures', type: 'chaussure' });
  assert.equal(cat.status, 201);
  assert.equal(cat.body.data.slug, 'chaussures');

  const shoe = await request('POST', '/api/products', {
    name: 'Babouche', category: 'homme', basePrice: 25000, categoryId: cat.body.data._id, productType: 'chaussure',
    sizes: ['40', '41'], colors: [{ name: 'Or', hex: '#B49A68' }], materials: ['Cuir'],
  });
  assert.equal(shoe.status, 201, JSON.stringify(shoe.body));
  assert.equal(shoe.body.data.productCategory.slug, 'chaussures');

  const suit = await request('POST', '/api/products', {
    name: 'Costume', category: 'homme', basePrice: 150000, productType: 'vetement', availableSizes: ['M'],
    colors: [{ name: 'Noir', hex: '#111' }], materials: ['Laine'],
  });

  const col = await request('POST', '/api/collections', {
    name: 'Cérémonie', productIds: [shoe.body.data._id, suit.body.data._id],
  });
  assert.equal(col.status, 201);
  const page = await request('GET', `/api/collections/${col.body.data.slug}`);
  assert.equal(page.status, 200);
  assert.equal(page.body.data.products.length, 2);

  const byCategory = await request('GET', '/api/products?categorySlug=chaussures');
  assert.equal(byCategory.body.total, 1);
  assert.equal(byCategory.body.data[0].name, 'Babouche');

  const byCollection = await request('GET', '/api/products?collection=ceremonie&sort=price');
  assert.equal(byCollection.body.total, 2);
  assert.equal(byCollection.body.data[0].name, 'Babouche');

  const byColor = await request('GET', '/api/products?color=Noir');
  assert.equal(byColor.body.total, 1);
  const bySize = await request('GET', '/api/products?size=41,M');
  assert.equal(bySize.body.total, 2);
  const byPrice = await request('GET', '/api/products?minPrice=100000');
  assert.equal(byPrice.body.total, 1);

  const facets = await request('GET', '/api/products/facets');
  assert.equal(facets.body.data.total, 2);
  assert.deepEqual(facets.body.data.price, { min: 25000, max: 150000 });
  assert.ok(facets.body.data.colors.find((c) => c.name === 'Or' && c.hex === '#B49A68'));
  assert.ok(facets.body.data.materials.find((m) => m.value === 'Cuir'));

  const related = await request('GET', '/api/products/costume/related');
  assert.equal(related.status, 200);
  assert.equal(related.body.data[0].name, 'Babouche', 'meme collection en premier');

  const categories = await request('GET', '/api/categories');
  assert.equal(categories.body.data[0].productCount, 1);
});

test('un avis ne peut etre depose que pour une commande livree, et reste masque avant approbation', async () => {
  const { shoe } = await fixtures();
  const created = await request('POST', '/api/orders/checkout', {
    items: [{ productId: shoe.id, quantity: 1, size: '41', color: 'Noir' }],
    customer, deliveryMethod: 'retrait', paymentMethod: 'especes',
  });
  const order = created.body.data.order;
  const review = { authorName: 'Awa', rating: 5, content: 'Finitions impeccables, livré à temps.', orderNumber: order.orderNumber, email: customer.email };

  const tropTot = await request('POST', '/api/reviews', review);
  assert.equal(tropTot.status, 400);

  await prisma.order.update({ where: { id: order._id }, data: { status: 'delivered' } });
  const mauvaisEmail = await request('POST', '/api/reviews', { ...review, email: 'autre@example.com' });
  assert.equal(mauvaisEmail.status, 404);

  const ok = await request('POST', '/api/reviews', review);
  assert.equal(ok.status, 201);
  assert.equal(ok.body.data.isApproved, false);

  const publics = await request('GET', '/api/reviews');
  assert.equal(publics.body.count, 0, 'rien n’est publie sans approbation');
  await prisma.review.update({ where: { id: ok.body.data._id }, data: { isApproved: true } });
  const apres = await request('GET', '/api/reviews');
  assert.equal(apres.body.count, 1);
  assert.equal(apres.body.average, 5);
});
