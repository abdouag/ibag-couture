/**
 * Prestataire PawaPay (agregateur mobile money : Wave, Orange Money…).
 *
 * Squelette pret a brancher : il devient actif des que `PAWAPAY_API_TOKEN` est
 * defini. Sans jeton, `isConfigured()` renvoie false et le mode "instructions"
 * prend le relais.
 *
 * Regles :
 *  - les montants viennent de la commande en base, jamais de la requete ;
 *  - le webhook est verifie (signature) et idempotent : un depositId deja
 *    enregistre comme paiement n'est pas encaisse une seconde fois ;
 *  - aucun paiement n'est enregistre sur un statut autre que COMPLETED.
 */
const crypto = require('crypto');

const API_BASE = process.env.PAWAPAY_API_BASE || 'https://api.sandbox.pawapay.io';
const TOKEN = process.env.PAWAPAY_API_TOKEN || '';
const WEBHOOK_SECRET = process.env.PAWAPAY_WEBHOOK_SECRET || '';

// Correspondants PawaPay pour le Senegal
const CORRESPONDENTS = {
  wave: 'WAVE_SEN',
  orange_money: 'ORANGE_SEN',
};

const pawapay = {
  id: 'pawapay',
  supports: ['wave', 'orange_money'],

  isConfigured: () => Boolean(TOKEN),

  /**
   * Cree une page de paiement hebergee et renvoie son URL.
   * Documentation : https://docs.pawapay.io/
   */
  async createCheckout({ order, method }) {
    if (!TOKEN) {
      throw Object.assign(new Error('PawaPay non configuré'), { statusCode: 501 });
    }
    const depositId = crypto.randomUUID();
    const body = {
      depositId,
      amount: String(Math.round(order.depositAmount)),
      currency: 'XOF',
      country: 'SEN',
      correspondent: CORRESPONDENTS[method],
      statementDescription: `Ibag ${order.orderNumber}`.slice(0, 22),
      returnUrl: `${process.env.FRONTEND_URL || 'https://www.ibagcouture.com'}/commande/${order.trackingToken}`,
      reason: `Acompte commande ${order.orderNumber}`,
    };

    const response = await fetch(`${API_BASE}/v1/widget/sessions`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${TOKEN}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    if (!response.ok) {
      const text = await response.text();
      throw Object.assign(new Error(`PawaPay: ${response.status} ${text}`), { statusCode: 502 });
    }
    const data = await response.json();
    return {
      kind: 'redirect',
      method,
      provider: 'pawapay',
      amount: order.depositAmount,
      reference: depositId,
      redirectUrl: data.redirectUrl,
    };
  },

  /**
   * Verifie la signature du webhook et renvoie un evenement normalise :
   * { reference, status: 'COMPLETED' | 'FAILED' | ..., amount, method }
   */
  async verifyWebhook(req) {
    if (!TOKEN) {
      throw Object.assign(new Error('PawaPay non configuré'), { statusCode: 501 });
    }
    if (WEBHOOK_SECRET) {
      const signature = req.headers['x-pawapay-signature'] || '';
      const expected = crypto
        .createHmac('sha256', WEBHOOK_SECRET)
        .update(JSON.stringify(req.body))
        .digest('hex');
      const valid =
        signature.length === expected.length &&
        crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(expected));
      if (!valid) {
        throw Object.assign(new Error('Signature webhook invalide'), { statusCode: 401 });
      }
    }
    const { depositId, status, requestedAmount, correspondent } = req.body || {};
    if (!depositId || !status) {
      throw Object.assign(new Error('Webhook incomplet'), { statusCode: 400 });
    }
    const method =
      Object.entries(CORRESPONDENTS).find(([, value]) => value === correspondent)?.[0] || 'autre';
    return { reference: depositId, status, amount: Number(requestedAmount) || 0, method };
  },
};

module.exports = pawapay;
