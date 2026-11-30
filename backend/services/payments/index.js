/**
 * Architecture de paiement.
 *
 * Deux familles de modes :
 *
 *  - Les modes "differes" (especes a la livraison, paiement en atelier) : la
 *    commande est enregistree, l'encaissement est saisi par l'admin dans la
 *    fiche commande (modele Payment). Aucun appel externe.
 *
 *  - Les modes "mobile money / carte" (Wave, Orange Money, carte) : ils
 *    passent par un prestataire. Tant qu'aucun prestataire n'est configure
 *    (variables d'environnement absentes), ces modes fonctionnent en
 *    **instructions de paiement** : le client recoit le numero marchand et la
 *    reference de commande, regle depuis son application, et l'admin confirme
 *    la reception avant de marquer l'acompte. Rien n'est jamais marque "paye"
 *    automatiquement sans verification du prestataire.
 *
 * Pour brancher un prestataire (PawaPay, Wave Business, Paydunya…), ajouter un
 * module dans ./providers exposant :
 *   { id, supports: ['wave', ...], isConfigured(), createCheckout(order, method),
 *     verifyWebhook(req) }
 * et l'enregistrer dans PROVIDERS.
 */

const manual = require('./providers/manual');
const pawapay = require('./providers/pawapay');

const PROVIDERS = [pawapay, manual];

const ONLINE_METHODS = ['wave', 'orange_money', 'carte'];
const DEFERRED_METHODS = ['especes', 'atelier'];
const ALL_METHODS = [...ONLINE_METHODS, ...DEFERRED_METHODS];

/**
 * Prestataire capable de traiter un mode donne, le premier configure gagne.
 * `manual` accepte tout et n'est jamais "configure" au sens externe : il
 * sert de repli pour produire des instructions.
 */
const providerFor = (method) =>
  PROVIDERS.find((provider) => provider.supports.includes(method) && provider.isConfigured()) || manual;

/**
 * Modes proposes au client, calcules a partir des reglages admin et des
 * prestataires reellement configures.
 */
const getPaymentOptions = (paymentsSetting) => {
  const methods = paymentsSetting?.methods || {};
  return ALL_METHODS.filter((method) => methods[method]?.enabled).map((method) => {
    const provider = providerFor(method);
    const online = ONLINE_METHODS.includes(method) && provider.id !== 'manual';
    return {
      method,
      label: methods[method].label || method,
      instructions: methods[method].instructions || '',
      // true : redirection vers une page de paiement ; false : instructions
      online,
      provider: provider.id,
      deferred: DEFERRED_METHODS.includes(method),
    };
  });
};

const isMethodEnabled = (paymentsSetting, method) =>
  Boolean(paymentsSetting?.methods?.[method]?.enabled);

/**
 * Prepare le paiement d'une commande : renvoie soit une URL de paiement
 * (prestataire configure), soit des instructions manuelles.
 */
const initiatePayment = async ({ order, method, paymentsSetting, storeSetting }) => {
  if (!ALL_METHODS.includes(method)) {
    throw Object.assign(new Error('Mode de paiement inconnu'), { statusCode: 400 });
  }
  if (DEFERRED_METHODS.includes(method)) {
    return {
      kind: 'deferred',
      method,
      instructions: paymentsSetting?.methods?.[method]?.instructions || '',
    };
  }
  const provider = providerFor(method);
  return provider.createCheckout({ order, method, paymentsSetting, storeSetting });
};

module.exports = {
  PROVIDERS,
  ONLINE_METHODS,
  DEFERRED_METHODS,
  ALL_METHODS,
  providerFor,
  getPaymentOptions,
  isMethodEnabled,
  initiatePayment,
};
