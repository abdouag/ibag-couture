const { prisma } = require('../../config/prisma');
const { AppError } = require('../../middleware');
const { serializeProduct, serializeMany, toNumber } = require('../../utils/serialize');
const { slugify } = require('../../utils/slug');

/**
 * Champs modifiables par l'API. Tout autre champ present dans le corps de la
 * requete est ignore.
 */
const WRITABLE_FIELDS = [
  'name',
  'category',
  'categoryId',
  'productType',
  'availability',
  'basePrice',
  'promoPrice',
  'mainImage',
  'images',
  'videoUrl',
  'availableSizes',
  'sizes',
  'colors',
  'variants',
  'isCustomAvailable',
  'customPriceImpact',
  'options',
  'shortDescription',
  'description',
  'materials',
  'careInstructions',
  'details',
  'tags',
  'productionTime',
  'hasStock',
  'stockQuantity',
  'isFeatured',
  'seoTitle',
  'seoDescription',
  'isActive',
];

// Tris explicites acceptes par l'API publique et l'admin
const SORTS = {
  price: { basePrice: 'asc' },
  '-price': { basePrice: 'desc' },
  new: { createdAt: 'desc' },
  '-createdAt': { createdAt: 'desc' },
  createdAt: { createdAt: 'asc' },
  popular: [{ salesCount: 'desc' }, { createdAt: 'desc' }],
  name: { name: 'asc' },
  '-name': { name: 'desc' },
  '-updatedAt': { updatedAt: 'desc' },
};

const CATEGORY_SUMMARY = { select: { id: true, slug: true, name: true, type: true } };
const COLLECTION_SUMMARY = { select: { id: true, slug: true, name: true } };

const pickWritable = (body) => {
  const data = {};
  for (const field of WRITABLE_FIELDS) {
    if (body[field] !== undefined) data[field] = body[field];
  }
  // Une chaine vide envoyee par un formulaire vaut "aucune categorie"
  if (data.categoryId === '') data.categoryId = null;
  return data;
};

/**
 * Relation many-to-many vers les collections : `collectionIds` dans le corps
 * remplace l'ensemble des collections du produit.
 */
const collectionsInput = (body) => {
  if (!Array.isArray(body.collectionIds)) return undefined;
  return { set: body.collectionIds.filter(Boolean).map((id) => ({ id })) };
};

const DETAIL_INCLUDE = {
  productCategory: CATEGORY_SUMMARY,
  collections: COLLECTION_SUMMARY,
};

/**
 * @desc    Creer un nouveau produit
 * @route   POST /api/products
 */
const createProduct = async (req, res, next) => {
  try {
    const data = pickWritable(req.body);
    data.slug = slugify(data.name);
    const collections = collectionsInput(req.body);
    if (collections) data.collections = { connect: collections.set };

    const product = await prisma.product.create({ data, include: DETAIL_INCLUDE });

    res.status(201).json({
      success: true,
      message: 'Produit créé avec succès',
      data: serializeProduct(product),
    });
  } catch (error) {
    if (error.code === 'P2002') {
      return next(new AppError('Un produit avec ce nom existe déjà', 400));
    }
    if (error.code === 'P2003' || error.code === 'P2025') {
      return next(new AppError('Catégorie ou collection introuvable', 400));
    }
    next(error);
  }
};

/**
 * Score un produit pour le tri intelligent de la page d'accueil et du
 * catalogue : ventes reelles, promotions, nouveautes, presence d'image, et une
 * rotation quotidienne pour que l'ordre change chaque jour sans etre aleatoire
 * a chaque rechargement.
 */
const buildScorer = (daySeed, maxSales) => {
  const now = Date.now();
  const thirtyDays = 30 * 24 * 60 * 60 * 1000;

  const seededRandom = (id) => {
    let hash = daySeed;
    for (let i = 0; i < id.length; i += 1) {
      hash = ((hash << 5) - hash + id.charCodeAt(i)) | 0;
    }
    return ((hash & 0x7fffffff) % 1000) / 1000;
  };

  return (product) => {
    const sellerScore = ((product.salesCount || 0) / Math.max(1, maxSales)) * 30;
    const promoScore =
      product.promoPrice != null && product.promoPrice < product.basePrice ? 20 : 0;
    const age = now - new Date(product.createdAt).getTime();
    const recencyScore = Math.max(0, 1 - age / thirtyDays) * 15;
    const hasImage = product.mainImage || (product.images && product.images.length > 0);
    const imageScore = hasImage ? 10 : 0;
    const featuredScore = product.isFeatured ? 15 : 0;
    const rotationScore = seededRandom(product._id) * 25;

    return sellerScore + promoScore + recencyScore + imageScore + featuredScore + rotationScore;
  };
};

/**
 * Repartit les produits pour eviter d'afficher plusieurs articles de la meme
 * categorie a la suite.
 */
const diversifyByCategory = (scored) => {
  const diversified = [];
  const remaining = [...scored];
  const seen = {};
  const keyOf = (p) => p.productCategory?.slug || p.category || '';

  while (remaining.length > 0) {
    let bestIdx = 0;
    let bestCount = Infinity;

    for (let i = 0; i < Math.min(remaining.length, 8); i += 1) {
      const count = seen[keyOf(remaining[i])] || 0;
      if (count < bestCount) {
        bestCount = count;
        bestIdx = i;
      }
    }

    const picked = remaining.splice(bestIdx, 1)[0];
    seen[keyOf(picked)] = (seen[keyOf(picked)] || 0) + 1;
    diversified.push(picked);
  }

  return diversified;
};

/**
 * Construit la clause `where` a partir des filtres de l'URL. Partagee par la
 * liste et les facettes pour que les compteurs correspondent aux resultats.
 */
const buildWhere = (query) => {
  const {
    category,
    categoryId,
    categorySlug,
    collection,
    type,
    availability,
    isActive,
    featured,
    search,
    minPrice,
    maxPrice,
    size,
    color,
    material,
    inStock,
  } = query;

  const where = {};
  if (category) where.category = category;
  if (categoryId) where.categoryId = categoryId;
  if (categorySlug) {
    // Une categorie parente englobe ses sous-categories
    where.productCategory = {
      OR: [{ slug: categorySlug }, { parent: { slug: categorySlug } }],
    };
  }
  if (collection) where.collections = { some: { slug: collection } };
  if (type) where.productType = type;
  if (availability) where.availability = availability;
  if (isActive !== undefined) where.isActive = isActive === 'true';
  if (featured !== undefined) where.isFeatured = featured === 'true';

  if (search) {
    where.OR = [
      { name: { contains: search, mode: 'insensitive' } },
      { description: { contains: search, mode: 'insensitive' } },
      { tags: { has: String(search).toLowerCase() } },
    ];
  }

  const min = minPrice !== undefined ? Number(minPrice) : null;
  const max = maxPrice !== undefined ? Number(maxPrice) : null;
  if ((min !== null && !Number.isNaN(min)) || (max !== null && !Number.isNaN(max))) {
    where.basePrice = {};
    if (min !== null && !Number.isNaN(min)) where.basePrice.gte = min;
    if (max !== null && !Number.isNaN(max)) where.basePrice.lte = max;
  }

  if (size) {
    const sizes = String(size).split(',').filter(Boolean);
    const standard = sizes.filter((s) => ['S', 'M', 'L', 'XL', 'XXL'].includes(s));
    const clauses = [{ sizes: { hasSome: sizes } }];
    if (standard.length) clauses.push({ availableSizes: { hasSome: standard } });
    if (sizes.includes('sur-mesure')) clauses.push({ isCustomAvailable: true });
    where.AND = [...(where.AND || []), { OR: clauses }];
  }

  if (color) {
    const colors = String(color).split(',').filter(Boolean);
    where.AND = [
      ...(where.AND || []),
      { OR: colors.map((name) => ({ colors: { array_contains: [{ name }] } })) },
    ];
  }

  if (material) {
    where.materials = { hasSome: String(material).split(',').filter(Boolean) };
  }

  if (inStock === 'true') {
    where.OR = [
      ...(where.OR || []),
      { hasStock: false },
      { hasStock: true, stockQuantity: { gt: 0 } },
    ];
  }

  return where;
};

/**
 * @desc    Recuperer tous les produits
 * @route   GET /api/products
 */
const getAllProducts = async (req, res, next) => {
  try {
    const { sort, page = 1, limit = 10 } = req.query;
    const where = buildWhere(req.query);

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(200, Math.max(1, parseInt(limit, 10) || 10));
    const skip = (pageNum - 1) * limitNum;

    const respond = (products, total) =>
      res.status(200).json({
        success: true,
        message: 'Produits récupérés avec succès',
        count: products.length,
        total,
        totalPages: Math.ceil(total / limitNum),
        currentPage: pageNum,
        data: products,
      });

    // Tri explicite demande : pagination directe en base. Les alias (price,
    // new, popular) sont acceptes, ainsi que tout champ scalaire connu
    // ("-basePrice", "name"), le reste retombe sur la date de creation.
    if (sort) {
      const field = String(sort).replace(/^-/, '');
      const direction = String(sort).startsWith('-') ? 'desc' : 'asc';
      const sortableField = [...WRITABLE_FIELDS, 'createdAt', 'updatedAt', 'salesCount'].includes(field);
      const orderBy = SORTS[sort] || (sortableField ? { [field]: direction } : { createdAt: 'desc' });
      const [rows, total] = await Promise.all([
        prisma.product.findMany({
          where,
          orderBy,
          skip,
          take: limitNum,
          include: { productCategory: CATEGORY_SUMMARY },
        }),
        prisma.product.count({ where }),
      ]);

      return respond(serializeMany(serializeProduct, rows), total);
    }

    // Tri intelligent : ventes reelles, promotions, nouveautes, diversite,
    // rotation. Les ventes sont comptees sur les commandes non annulees
    // (lignes du panier + commandes historiques mono-produit).
    const [rows, total, itemSales, legacySales] = await Promise.all([
      prisma.product.findMany({ where, include: { productCategory: CATEGORY_SUMMARY } }),
      prisma.product.count({ where }),
      prisma.orderItem.groupBy({
        by: ['productId'],
        where: { productId: { not: null }, order: { status: { not: 'cancelled' } } },
        _sum: { quantity: true },
      }),
      prisma.order.groupBy({
        by: ['productId'],
        where: { productId: { not: null }, status: { not: 'cancelled' }, items: { none: {} } },
        _count: { _all: true },
      }),
    ]);

    const salesByProduct = {};
    for (const row of itemSales) salesByProduct[row.productId] = (salesByProduct[row.productId] || 0) + (row._sum.quantity || 0);
    for (const row of legacySales) salesByProduct[row.productId] = (salesByProduct[row.productId] || 0) + row._count._all;

    const today = new Date();
    const daySeed =
      today.getFullYear() * 10000 + (today.getMonth() + 1) * 100 + today.getDate();
    const maxSales = Math.max(0, ...Object.values(salesByProduct));
    const score = buildScorer(daySeed, maxSales);

    const products = serializeMany(serializeProduct, rows)
      .map((product) => ({ ...product, salesCount: salesByProduct[product._id] || 0 }))
      .map((product) => ({ product, score: score(product) }))
      .sort((a, b) => b.score - a.score)
      .map(({ product }) => product);

    const paginated = diversifyByCategory(products).slice(skip, skip + limitNum);

    return respond(paginated, total);
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Facettes de filtrage (tailles, couleurs, matieres, prix) pour un
 *          perimetre donne (categorie, collection…). Produits actifs seulement.
 * @route   GET /api/products/facets
 */
const getFacets = async (req, res, next) => {
  try {
    const where = { ...buildWhere({ ...req.query, size: undefined, color: undefined, material: undefined }), isActive: true };
    const rows = await prisma.product.findMany({
      where,
      select: {
        basePrice: true,
        promoPrice: true,
        availableSizes: true,
        sizes: true,
        colors: true,
        materials: true,
        availability: true,
        isCustomAvailable: true,
        hasStock: true,
        stockQuantity: true,
      },
    });

    const count = (map, key) => {
      if (!key) return;
      map[key] = (map[key] || 0) + 1;
    };
    const sizes = {};
    const colors = {};
    const materials = {};
    const availability = {};
    let min = Infinity;
    let max = 0;

    for (const row of rows) {
      const price = toNumber(row.promoPrice) || toNumber(row.basePrice);
      min = Math.min(min, price);
      max = Math.max(max, price);
      for (const s of row.availableSizes || []) count(sizes, s);
      for (const s of row.sizes || []) count(sizes, s);
      if (row.isCustomAvailable) count(sizes, 'sur-mesure');
      for (const c of Array.isArray(row.colors) ? row.colors : []) {
        if (c?.name) {
          colors[c.name] = colors[c.name] || { count: 0, hex: c.hex || null };
          colors[c.name].count += 1;
        }
      }
      for (const m of row.materials || []) count(materials, m);
      const outOfStock = row.hasStock && (row.stockQuantity == null || row.stockQuantity <= 0);
      count(availability, outOfStock ? 'rupture' : row.availability);
    }

    res.status(200).json({
      success: true,
      data: {
        total: rows.length,
        price: { min: rows.length ? min : 0, max },
        sizes: Object.entries(sizes).map(([value, n]) => ({ value, count: n })),
        colors: Object.entries(colors).map(([name, v]) => ({ name, hex: v.hex, count: v.count })),
        materials: Object.entries(materials).map(([value, n]) => ({ value, count: n })),
        availability: Object.entries(availability).map(([value, n]) => ({ value, count: n })),
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Recuperer un produit par son slug
 * @route   GET /api/products/:slug
 */
const getProductBySlug = async (req, res, next) => {
  try {
    const product = await prisma.product.findUnique({
      where: { slug: req.params.slug },
      include: {
        ...DETAIL_INCLUDE,
        reviews: {
          where: { isApproved: true },
          orderBy: { createdAt: 'desc' },
          take: 10,
          select: { id: true, authorName: true, authorCity: true, rating: true, title: true, content: true, createdAt: true },
        },
      },
    });

    if (!product) {
      return next(new AppError('Produit non trouvé', 404));
    }

    res.status(200).json({
      success: true,
      message: 'Produit récupéré avec succès',
      data: serializeProduct(product),
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Produits complementaires d'une fiche : meme collection d'abord,
 *          puis autres categories (chaussures/accessoires pour un vetement…).
 * @route   GET /api/products/:slug/related
 */
const getRelatedProducts = async (req, res, next) => {
  try {
    const product = await prisma.product.findUnique({
      where: { slug: req.params.slug },
      include: { collections: { select: { id: true } } },
    });
    if (!product) return next(new AppError('Produit non trouvé', 404));

    const limit = Math.min(12, parseInt(req.query.limit, 10) || 8);
    const base = { isActive: true, id: { not: product.id } };
    const include = { productCategory: CATEGORY_SUMMARY };

    const collectionIds = product.collections.map((c) => c.id);
    const [sameCollection, complementary, sameCategory] = await Promise.all([
      collectionIds.length
        ? prisma.product.findMany({ where: { ...base, collections: { some: { id: { in: collectionIds } } } }, take: limit, include })
        : [],
      // Un vetement appelle chaussures et accessoires, et inversement
      prisma.product.findMany({
        where: { ...base, productType: { not: product.productType } },
        orderBy: [{ isFeatured: 'desc' }, { salesCount: 'desc' }],
        take: limit,
        include,
      }),
      prisma.product.findMany({
        where: { ...base, OR: [{ categoryId: product.categoryId || undefined }, { category: product.category }] },
        orderBy: [{ salesCount: 'desc' }, { createdAt: 'desc' }],
        take: limit,
        include,
      }),
    ]);

    const seen = new Set();
    const merged = [];
    for (const row of [...sameCollection, ...complementary, ...sameCategory]) {
      if (seen.has(row.id)) continue;
      seen.add(row.id);
      merged.push(row);
      if (merged.length >= limit) break;
    }

    res.status(200).json({ success: true, count: merged.length, data: serializeMany(serializeProduct, merged) });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Mettre a jour un produit
 * @route   PUT /api/products/:id
 */
const updateProduct = async (req, res, next) => {
  try {
    const data = pickWritable(req.body);

    // Renommer un produit regenere son slug.
    if (data.name !== undefined) {
      data.slug = slugify(data.name);
    }
    const collections = collectionsInput(req.body);
    if (collections) data.collections = collections;

    const product = await prisma.product.update({
      where: { id: req.params.id },
      data,
      include: DETAIL_INCLUDE,
    });

    res.status(200).json({
      success: true,
      message: 'Produit mis à jour avec succès',
      data: serializeProduct(product),
    });
  } catch (error) {
    if (error.code === 'P2002') {
      return next(new AppError('Un produit avec ce nom existe déjà', 400));
    }
    if (error.code === 'P2025') {
      return next(new AppError('Produit non trouvé', 404));
    }
    if (error.code === 'P2003') {
      return next(new AppError('Catégorie ou collection introuvable', 400));
    }
    next(error);
  }
};

/**
 * @desc    Supprimer un produit
 * @route   DELETE /api/products/:id
 */
const deleteProduct = async (req, res, next) => {
  try {
    await prisma.product.delete({ where: { id: req.params.id } });

    res.status(200).json({
      success: true,
      message: 'Produit supprimé avec succès',
      data: null,
    });
  } catch (error) {
    if (error.code === 'P2025') {
      return next(new AppError('Produit non trouvé', 404));
    }
    next(error);
  }
};

module.exports = {
  WRITABLE_FIELDS,
  buildWhere,
  createProduct,
  getAllProducts,
  getFacets,
  getProductBySlug,
  getRelatedProducts,
  updateProduct,
  deleteProduct,
};
