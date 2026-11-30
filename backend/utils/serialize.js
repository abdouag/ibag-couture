/**
 * Serialisation des enregistrements Prisma vers le format attendu par l'API.
 *
 * Le frontend lit `_id` et manipule les montants comme des nombres. Prisma,
 * lui, expose `id` et renvoie les colonnes Decimal sous forme d'objets Decimal.
 * Sans conversion, un prix serialise en JSON deviendrait une chaine et
 * `toLocaleString()` casserait cote client.
 *
 * Ces fonctions sont le seul endroit ou le contrat de sortie de l'API est
 * defini. Les colonnes Json (options, mesures, snapshot produit, infos client,
 * couleurs, variantes) traversent telles quelles.
 */

const toNumber = (value) => {
  if (value === null || value === undefined) return value;
  if (typeof value === 'number') return value;
  if (typeof value.toNumber === 'function') return value.toNumber();
  return Number(value);
};

const serializeMany = (serializer, rows) =>
  Array.isArray(rows) ? rows.map(serializer) : serializer(rows);

const withId = (row) => {
  const { id, ...rest } = row;
  return { _id: id, ...rest };
};

const serializeUser = (user) => {
  if (!user) return user;
  const { id, password, ...rest } = user;
  return { _id: id, ...rest };
};

const serializeCategory = (category) => {
  if (!category) return category;
  const { id, products, children, parent, _count, ...rest } = category;
  const serialized = { _id: id, ...rest };
  if (parent !== undefined) serialized.parent = serializeCategory(parent);
  if (children !== undefined) serialized.children = serializeMany(serializeCategory, children);
  if (_count !== undefined) serialized.productCount = _count.products ?? 0;
  if (products !== undefined) serialized.products = serializeMany(serializeProduct, products);
  return serialized;
};

const serializeCollection = (collection) => {
  if (!collection) return collection;
  const { id, products, _count, ...rest } = collection;
  const serialized = { _id: id, ...rest };
  if (_count !== undefined) serialized.productCount = _count.products ?? 0;
  if (products !== undefined) serialized.products = serializeMany(serializeProduct, products);
  return serialized;
};

const serializeProduct = (product) => {
  if (!product) return product;
  const {
    id,
    basePrice,
    promoPrice,
    customPriceImpact,
    productCategory,
    collections,
    reviews,
    _count,
    ...rest
  } = product;
  const serialized = {
    _id: id,
    ...rest,
    basePrice: toNumber(basePrice),
    promoPrice: toNumber(promoPrice),
    customPriceImpact: toNumber(customPriceImpact),
  };
  if (productCategory !== undefined) serialized.productCategory = serializeCategory(productCategory);
  if (collections !== undefined) serialized.collections = serializeMany(serializeCollection, collections);
  if (reviews !== undefined) serialized.reviews = serializeMany(serializeReview, reviews);
  if (_count !== undefined) serialized.reviewCount = _count.reviews ?? 0;
  return serialized;
};

const serializeClient = (client) => {
  if (!client) return client;
  const { id, orders, payments, ...rest } = client;
  const serialized = { _id: id, ...rest };

  if (orders !== undefined) serialized.orders = serializeMany(serializeOrder, orders);
  if (payments !== undefined) serialized.payments = serializeMany(serializePayment, payments);

  return serialized;
};

const serializeOrderItem = (item) => {
  if (!item) return item;
  const { id, unitPrice, optionsPrice, customSurcharge, lineTotal, product, order, ...rest } = item;
  const serialized = {
    _id: id,
    ...rest,
    unitPrice: toNumber(unitPrice),
    optionsPrice: toNumber(optionsPrice),
    customSurcharge: toNumber(customSurcharge),
    lineTotal: toNumber(lineTotal),
  };
  if (product !== undefined) serialized.product = serializeProduct(product);
  return serialized;
};

const serializeShippingZone = (zone) => {
  if (!zone) return zone;
  const { id, fee, freeAbove, orders, ...rest } = zone;
  return { _id: id, ...rest, fee: toNumber(fee), freeAbove: toNumber(freeAbove) };
};

const serializePromoCode = (promo) => {
  if (!promo) return promo;
  const { id, value, minOrderAmount, orders, ...rest } = promo;
  return { _id: id, ...rest, value: toNumber(value), minOrderAmount: toNumber(minOrderAmount) };
};

const serializeOrder = (order) => {
  if (!order) return order;
  const {
    id,
    basePrice,
    optionsPrice,
    customSurcharge,
    subtotal,
    shippingFee,
    discountAmount,
    totalPrice,
    depositAmount,
    product,
    user,
    client,
    payments,
    items,
    shippingZone,
    promoCode,
    ...rest
  } = order;

  const serialized = {
    _id: id,
    ...rest,
    basePrice: toNumber(basePrice),
    optionsPrice: toNumber(optionsPrice),
    customSurcharge: toNumber(customSurcharge),
    subtotal: toNumber(subtotal),
    shippingFee: toNumber(shippingFee),
    discountAmount: toNumber(discountAmount),
    totalPrice: toNumber(totalPrice),
    depositAmount: toNumber(depositAmount),
  };

  // Les relations ne sont serialisees que si elles ont ete chargees.
  // `product: null` est significatif (produit supprime) et doit etre conserve.
  if (product !== undefined) serialized.product = serializeProduct(product);
  if (user !== undefined) serialized.user = serializeUser(user);
  if (client !== undefined) serialized.client = serializeClient(client);
  if (payments !== undefined) serialized.payments = serializeMany(serializePayment, payments);
  if (items !== undefined) serialized.items = serializeMany(serializeOrderItem, items);
  if (shippingZone !== undefined) serialized.shippingZone = serializeShippingZone(shippingZone);
  if (promoCode !== undefined) serialized.promoCode = serializePromoCode(promoCode);

  return serialized;
};

const serializePayment = (payment) => {
  if (!payment) return payment;
  const { id, amount, order, client, ...rest } = payment;
  const serialized = { _id: id, ...rest, amount: toNumber(amount) };

  if (order !== undefined) serialized.order = serializeOrder(order);
  if (client !== undefined) serialized.client = serializeClient(client);

  return serialized;
};

const serializeReview = (review) => {
  if (!review) return review;
  const { id, product, user, ...rest } = review;
  const serialized = { _id: id, ...rest };
  if (product !== undefined) serialized.product = serializeProduct(product);
  if (user !== undefined) serialized.user = serializeUser(user);
  return serialized;
};

const serializeCustomRequest = (request) => (request ? withId(request) : request);

const serializeAbandonedCart = (cart) => {
  if (!cart) return cart;
  const { id, total, ...rest } = cart;
  return { _id: id, ...rest, total: toNumber(total) };
};

module.exports = {
  toNumber,
  serializeMany,
  serializeUser,
  serializeCategory,
  serializeCollection,
  serializeProduct,
  serializeClient,
  serializeOrder,
  serializeOrderItem,
  serializePayment,
  serializeShippingZone,
  serializePromoCode,
  serializeReview,
  serializeCustomRequest,
  serializeAbandonedCart,
};
