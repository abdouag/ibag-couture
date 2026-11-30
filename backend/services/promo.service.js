const { prisma } = require('../config/prisma');
const { toNumber } = require('../utils/serialize');

/**
 * Evalue un code promo pour un sous-total donne.
 *
 * Renvoie { promo, discount } ou leve une erreur metier avec `statusCode`.
 * Les regles sont centralisees ici : la validation au panier et le calcul au
 * checkout doivent toujours donner le meme resultat.
 */
const evaluatePromoCode = async (rawCode, subtotal) => {
  const code = String(rawCode || '').trim().toUpperCase();
  const fail = (message) => Object.assign(new Error(message), { statusCode: 400 });

  if (!code) throw fail('Code promo requis');

  const promo = await prisma.promoCode.findUnique({ where: { code } });
  if (!promo || !promo.isActive) throw fail('Ce code promo est invalide');

  const now = new Date();
  if (promo.startsAt && promo.startsAt > now) throw fail("Ce code promo n'est pas encore actif");
  if (promo.endsAt && promo.endsAt < now) throw fail('Ce code promo a expiré');
  if (promo.maxUses != null && promo.usedCount >= promo.maxUses) throw fail("Ce code promo a atteint sa limite d'utilisation");

  const minOrder = toNumber(promo.minOrderAmount);
  if (minOrder != null && subtotal < minOrder) {
    throw fail(`Ce code s'applique à partir de ${minOrder.toLocaleString('fr-FR')} FCFA d'achat`);
  }

  const value = toNumber(promo.value);
  const raw = promo.type === 'percent' ? (subtotal * value) / 100 : value;
  const discount = Math.max(0, Math.min(subtotal, Math.round(raw)));

  return { promo, discount };
};

module.exports = { evaluatePromoCode };
