const { prisma } = require('../config/prisma');
const { DEFAULT_SETTINGS } = require('../config/defaultSettings');

const isPlainObject = (value) =>
  value !== null && typeof value === 'object' && !Array.isArray(value);

/**
 * Fusion profonde : les objets sont fusionnes cle par cle, tout le reste
 * (tableaux, scalaires) est remplace. Un tableau de sections stocke par
 * l'admin ne doit pas etre melange avec le tableau par defaut.
 */
const deepMerge = (base, override) => {
  if (!isPlainObject(base) || !isPlainObject(override)) {
    return override === undefined ? base : override;
  }
  const result = { ...base };
  for (const [key, value] of Object.entries(override)) {
    result[key] = deepMerge(base[key], value);
  }
  return result;
};

const KNOWN_KEYS = Object.keys(DEFAULT_SETTINGS);

/**
 * Lit un reglage, fusionne avec sa valeur par defaut.
 */
const getSetting = async (key) => {
  if (!KNOWN_KEYS.includes(key)) return null;
  const row = await prisma.setting.findUnique({ where: { key } });
  return deepMerge(DEFAULT_SETTINGS[key], row ? row.value : undefined);
};

/**
 * Lit tous les reglages (ou une liste de cles) en une requete.
 */
const getSettings = async (keys = KNOWN_KEYS) => {
  const wanted = keys.filter((key) => KNOWN_KEYS.includes(key));
  const rows = await prisma.setting.findMany({ where: { key: { in: wanted } } });
  const byKey = Object.fromEntries(rows.map((row) => [row.key, row.value]));
  const result = {};
  for (const key of wanted) {
    result[key] = deepMerge(DEFAULT_SETTINGS[key], byKey[key]);
  }
  return result;
};

/**
 * Ecrit un reglage. La valeur stockee est la fusion de l'existant et du
 * patch : l'admin peut envoyer un seul champ sans perdre les autres.
 */
const updateSetting = async (key, patch) => {
  if (!KNOWN_KEYS.includes(key)) {
    throw Object.assign(new Error(`Réglage inconnu : ${key}`), { statusCode: 400 });
  }
  const current = await getSetting(key);
  const value = deepMerge(current, patch);
  await prisma.setting.upsert({
    where: { key },
    create: { key, value },
    update: { value },
  });
  return value;
};

module.exports = { getSetting, getSettings, updateSetting, deepMerge, KNOWN_KEYS };
