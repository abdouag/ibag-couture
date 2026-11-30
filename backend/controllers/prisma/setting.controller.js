const { AppError } = require('../../middleware');
const { getSettings, getSetting, updateSetting, KNOWN_KEYS } = require('../../services/settings.service');
const { getPaymentOptions } = require('../../services/payments');

// Cles lisibles sans authentification : tout ce dont la vitrine a besoin.
// `marketing` expose des identifiants publics (GA4, Pixel) : pas de secret.
const PUBLIC_KEYS = ['announcement', 'hero', 'homepage', 'social', 'store', 'shipping', 'seo', 'marketing'];

/**
 * @desc    Reglages publics (vitrine)
 * @route   GET /api/settings/public
 */
const getPublicSettings = async (req, res, next) => {
  try {
    const settings = await getSettings(PUBLIC_KEYS);
    const payments = await getSetting('payments');
    settings.payments = {
      depositPercent: payments.depositPercent,
      methods: getPaymentOptions(payments),
    };
    res.status(200).json({ success: true, data: settings });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Tous les reglages (admin)
 * @route   GET /api/settings
 */
const getAllSettings = async (req, res, next) => {
  try {
    const settings = await getSettings();
    res.status(200).json({ success: true, data: settings, keys: KNOWN_KEYS });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Mettre a jour un reglage (admin)
 * @route   PUT /api/settings/:key
 */
const putSetting = async (req, res, next) => {
  try {
    const { key } = req.params;
    if (!KNOWN_KEYS.includes(key)) {
      return next(new AppError(`Réglage inconnu : ${key}`, 404));
    }
    if (req.body === null || typeof req.body !== 'object' || Array.isArray(req.body)) {
      return next(new AppError('Le corps doit être un objet', 400));
    }
    const value = await updateSetting(key, req.body);
    res.status(200).json({ success: true, message: 'Réglage enregistré', data: value });
  } catch (error) {
    next(error);
  }
};

module.exports = { getPublicSettings, getAllSettings, putSetting, PUBLIC_KEYS };
