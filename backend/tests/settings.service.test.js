process.env.NODE_ENV = 'test';

const test = require('node:test');
const assert = require('node:assert/strict');

const { prisma, disconnectPrisma } = require('../config/prisma');
const { getSetting, getSettings, updateSetting, deepMerge, KNOWN_KEYS } = require('../services/settings.service');
const { DEFAULT_SETTINGS } = require('../config/defaultSettings');
const { getPaymentOptions, initiatePayment } = require('../services/payments');

test.before(async () => {
  await prisma.setting.deleteMany();
});

test.after(async () => {
  await prisma.setting.deleteMany();
  await disconnectPrisma();
});

test('deepMerge fusionne les objets et remplace les tableaux', () => {
  const merged = deepMerge({ a: { b: 1, c: 2 }, list: [1, 2, 3] }, { a: { c: 3 }, list: [9] });
  assert.deepEqual(merged, { a: { b: 1, c: 3 }, list: [9] });
});

test('un reglage jamais touche renvoie ses valeurs par defaut', async () => {
  const announcement = await getSetting('announcement');
  assert.deepEqual(announcement, DEFAULT_SETTINGS.announcement);
  assert.equal(await getSetting('inconnu'), null);
});

test('updateSetting accepte un patch partiel et conserve le reste', async () => {
  const saved = await updateSetting('announcement', { text: 'Soldes jusqu’à dimanche' });
  assert.equal(saved.text, 'Soldes jusqu’à dimanche');
  assert.equal(saved.enabled, true, 'le champ non envoye garde sa valeur');

  const again = await updateSetting('announcement', { enabled: false });
  assert.equal(again.text, 'Soldes jusqu’à dimanche', 'le texte precedent est conserve');
  assert.equal(again.enabled, false);

  const all = await getSettings();
  assert.deepEqual(Object.keys(all).sort(), [...KNOWN_KEYS].sort());
  assert.equal(all.announcement.enabled, false);
});

test('un reglage inconnu est refuse en ecriture', async () => {
  await assert.rejects(() => updateSetting('pirate', { x: 1 }), /inconnu/);
});

test('sans prestataire configure, les paiements mobiles sont des instructions, jamais un succes', async () => {
  const payments = await getSetting('payments');
  const options = getPaymentOptions(payments);
  const wave = options.find((o) => o.method === 'wave');
  assert.ok(wave);
  assert.equal(wave.online, false);
  assert.equal(wave.provider, 'manual');
  assert.equal(options.find((o) => o.method === 'carte'), undefined, 'la carte est desactivee par defaut');

  const result = await initiatePayment({
    order: { orderNumber: 'IC-2026-0042', depositAmount: 25000, trackingToken: 't' },
    method: 'wave',
    paymentsSetting: payments,
    storeSetting: { whatsapp: '221770000000' },
  });
  assert.equal(result.kind, 'instructions');
  assert.equal(result.reference, 'IC-2026-0042');
  assert.match(result.instructions, /Wave/);

  const deferred = await initiatePayment({ order: { depositAmount: 0 }, method: 'especes', paymentsSetting: payments });
  assert.equal(deferred.kind, 'deferred');

  await assert.rejects(() => initiatePayment({ order: {}, method: 'bitcoin', paymentsSetting: payments }), /inconnu/);
});
