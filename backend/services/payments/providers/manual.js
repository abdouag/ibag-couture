/**
 * Prestataire "manuel" : instructions de paiement, confirmation par l'admin.
 *
 * Utilise quand aucun prestataire externe n'est configure. Le client regle
 * l'acompte depuis son application (Wave, Orange Money) vers le numero
 * marchand, en indiquant son numero de commande ; l'admin verifie la
 * reception et enregistre le paiement. Aucun statut "paye" n'est produit ici.
 */

const METHOD_LABELS = {
  wave: 'Wave',
  orange_money: 'Orange Money',
  carte: 'Carte bancaire',
};

const manual = {
  id: 'manual',
  supports: ['wave', 'orange_money', 'carte'],

  // Jamais "configure" : ce prestataire est le repli.
  isConfigured: () => false,

  async createCheckout({ order, method, paymentsSetting, storeSetting }) {
    const number = storeSetting?.whatsapp || storeSetting?.phone || '';
    const custom = paymentsSetting?.methods?.[method]?.instructions || '';
    const label = METHOD_LABELS[method] || method;

    return {
      kind: 'instructions',
      method,
      provider: 'manual',
      amount: order.depositAmount,
      reference: order.orderNumber,
      merchantNumber: number,
      instructions:
        custom ||
        `Réglez l’acompte de ${order.depositAmount} FCFA par ${label} au ${number} en indiquant la référence ${order.orderNumber}. Nous confirmons la réception sous quelques heures.`,
    };
  },

  async verifyWebhook() {
    const error = new Error('Aucun prestataire de paiement configuré');
    error.statusCode = 501;
    throw error;
  },
};

module.exports = manual;
