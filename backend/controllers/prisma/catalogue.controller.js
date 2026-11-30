/**
 * Categories commerciales et collections : lecture publique, edition admin.
 */
const { prisma } = require('../../config/prisma');
const { AppError } = require('../../middleware');
const { serializeCategory, serializeCollection, serializeProduct, serializeMany } = require('../../utils/serialize');
const { slugify } = require('../../utils/slug');

const CATEGORY_FIELDS = [
  'name', 'description', 'image', 'type', 'parentId', 'sortOrder', 'isActive', 'showInMenu', 'seoTitle', 'seoDescription',
];
const COLLECTION_FIELDS = [
  'name', 'subtitle', 'description', 'image', 'coverImage', 'isActive', 'isFeatured', 'sortOrder', 'seoTitle', 'seoDescription',
];

const pick = (body, fields) => {
  const data = {};
  for (const field of fields) {
    if (body[field] !== undefined) data[field] = body[field];
  }
  if (data.parentId === '') data.parentId = null;
  return data;
};

const handleError = (error, next, label) => {
  if (error.code === 'P2002') return next(new AppError(`${label} avec ce nom existe déjà`, 400));
  if (error.code === 'P2025') return next(new AppError(`${label} introuvable`, 404));
  if (error.code === 'P2003') return next(new AppError('Référence invalide', 400));
  return next(error);
};

const activeProductCount = { _count: { select: { products: { where: { isActive: true } } } } };

// ---------------------------------------------------------------------------
// Categories
// ---------------------------------------------------------------------------

/**
 * @desc    Categories (publique : actives ; admin : toutes avec ?all=true)
 * @route   GET /api/categories
 */
const listCategories = async (req, res, next) => {
  try {
    const all = req.query.all === 'true' && req.user?.role === 'admin';
    const where = all ? {} : { isActive: true };
    const rows = await prisma.productCategory.findMany({
      where,
      orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
      include: { ...activeProductCount, parent: { select: { id: true, slug: true, name: true } } },
    });
    res.status(200).json({ success: true, count: rows.length, data: serializeMany(serializeCategory, rows) });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Une categorie par slug, avec ses sous-categories
 * @route   GET /api/categories/:slug
 */
const getCategoryBySlug = async (req, res, next) => {
  try {
    const row = await prisma.productCategory.findUnique({
      where: { slug: req.params.slug },
      include: {
        ...activeProductCount,
        parent: { select: { id: true, slug: true, name: true } },
        children: { where: { isActive: true }, orderBy: { sortOrder: 'asc' }, include: activeProductCount },
      },
    });
    if (!row || (!row.isActive && req.user?.role !== 'admin')) {
      return next(new AppError('Catégorie introuvable', 404));
    }
    res.status(200).json({ success: true, data: serializeCategory(row) });
  } catch (error) {
    next(error);
  }
};

const createCategory = async (req, res, next) => {
  try {
    const data = pick(req.body, CATEGORY_FIELDS);
    if (!data.name) return next(new AppError('Le nom est requis', 400));
    data.slug = slugify(req.body.slug || data.name);
    const row = await prisma.productCategory.create({ data, include: activeProductCount });
    res.status(201).json({ success: true, message: 'Catégorie créée', data: serializeCategory(row) });
  } catch (error) {
    handleError(error, next, 'Une catégorie');
  }
};

const updateCategory = async (req, res, next) => {
  try {
    const data = pick(req.body, CATEGORY_FIELDS);
    if (req.body.slug) data.slug = slugify(req.body.slug);
    if (data.parentId === req.params.id) return next(new AppError('Une catégorie ne peut pas être sa propre parente', 400));
    const row = await prisma.productCategory.update({ where: { id: req.params.id }, data, include: activeProductCount });
    res.status(200).json({ success: true, message: 'Catégorie mise à jour', data: serializeCategory(row) });
  } catch (error) {
    handleError(error, next, 'Catégorie');
  }
};

const deleteCategory = async (req, res, next) => {
  try {
    // Les produits ne sont pas supprimes : leur categorie passe a null (SetNull).
    await prisma.productCategory.delete({ where: { id: req.params.id } });
    res.status(200).json({ success: true, message: 'Catégorie supprimée', data: null });
  } catch (error) {
    handleError(error, next, 'Catégorie');
  }
};

/**
 * @desc    Reordonner (admin) — body: { ids: [...] } dans l'ordre voulu
 * @route   PATCH /api/categories/reorder
 */
const reorderCategories = async (req, res, next) => {
  try {
    const ids = Array.isArray(req.body.ids) ? req.body.ids : [];
    await prisma.$transaction(
      ids.map((id, index) => prisma.productCategory.update({ where: { id }, data: { sortOrder: index } }))
    );
    res.status(200).json({ success: true, message: 'Ordre enregistré' });
  } catch (error) {
    handleError(error, next, 'Catégorie');
  }
};

// ---------------------------------------------------------------------------
// Collections
// ---------------------------------------------------------------------------

const listCollections = async (req, res, next) => {
  try {
    const all = req.query.all === 'true' && req.user?.role === 'admin';
    const where = all ? {} : { isActive: true };
    if (req.query.featured === 'true') where.isFeatured = true;
    const rows = await prisma.collection.findMany({
      where,
      orderBy: [{ sortOrder: 'asc' }, { createdAt: 'desc' }],
      include: activeProductCount,
    });
    res.status(200).json({ success: true, count: rows.length, data: serializeMany(serializeCollection, rows) });
  } catch (error) {
    next(error);
  }
};

const getCollectionBySlug = async (req, res, next) => {
  try {
    const row = await prisma.collection.findUnique({
      where: { slug: req.params.slug },
      include: {
        ...activeProductCount,
        products: {
          where: { isActive: true },
          orderBy: [{ isFeatured: 'desc' }, { createdAt: 'desc' }],
          include: { productCategory: { select: { id: true, slug: true, name: true, type: true } } },
        },
      },
    });
    if (!row || (!row.isActive && req.user?.role !== 'admin')) {
      return next(new AppError('Collection introuvable', 404));
    }
    const { products, ...rest } = row;
    res.status(200).json({
      success: true,
      data: { ...serializeCollection(rest), products: serializeMany(serializeProduct, products) },
    });
  } catch (error) {
    next(error);
  }
};

const createCollection = async (req, res, next) => {
  try {
    const data = pick(req.body, COLLECTION_FIELDS);
    if (!data.name) return next(new AppError('Le nom est requis', 400));
    data.slug = slugify(req.body.slug || data.name);
    if (Array.isArray(req.body.productIds)) {
      data.products = { connect: req.body.productIds.map((id) => ({ id })) };
    }
    const row = await prisma.collection.create({ data, include: activeProductCount });
    res.status(201).json({ success: true, message: 'Collection créée', data: serializeCollection(row) });
  } catch (error) {
    handleError(error, next, 'Une collection');
  }
};

const updateCollection = async (req, res, next) => {
  try {
    const data = pick(req.body, COLLECTION_FIELDS);
    if (req.body.slug) data.slug = slugify(req.body.slug);
    if (Array.isArray(req.body.productIds)) {
      data.products = { set: req.body.productIds.map((id) => ({ id })) };
    }
    const row = await prisma.collection.update({ where: { id: req.params.id }, data, include: activeProductCount });
    res.status(200).json({ success: true, message: 'Collection mise à jour', data: serializeCollection(row) });
  } catch (error) {
    handleError(error, next, 'Collection');
  }
};

const deleteCollection = async (req, res, next) => {
  try {
    await prisma.collection.delete({ where: { id: req.params.id } });
    res.status(200).json({ success: true, message: 'Collection supprimée', data: null });
  } catch (error) {
    handleError(error, next, 'Collection');
  }
};

/**
 * @desc    Produits d'une collection (admin, actifs ou non)
 * @route   GET /api/collections/:id/products
 */
const getCollectionProducts = async (req, res, next) => {
  try {
    const row = await prisma.collection.findUnique({
      where: { id: req.params.id },
      include: { products: { select: { id: true, name: true, slug: true, mainImage: true, isActive: true } } },
    });
    if (!row) return next(new AppError('Collection introuvable', 404));
    res.status(200).json({ success: true, data: row.products.map((p) => ({ _id: p.id, ...p })) });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  listCategories,
  getCategoryBySlug,
  createCategory,
  updateCategory,
  deleteCategory,
  reorderCategories,
  listCollections,
  getCollectionBySlug,
  createCollection,
  updateCollection,
  deleteCollection,
  getCollectionProducts,
};
