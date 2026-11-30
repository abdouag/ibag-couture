const nodemailer = require('nodemailer');

let transporter = null;

/**
 * Get or create the SMTP transporter
 */
function getTransporter() {
  if (transporter) return transporter;

  if (!process.env.SMTP_HOST || !process.env.SMTP_USER || !process.env.SMTP_PASS) {
    console.warn('[EMAIL] SMTP non configure — emails desactives');
    return null;
  }

  transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: parseInt(process.env.SMTP_PORT, 10) || 465,
    secure: parseInt(process.env.SMTP_PORT, 10) === 465,
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });

  console.log(`[EMAIL] Transporter SMTP configure: ${process.env.SMTP_HOST}:${process.env.SMTP_PORT}`);
  return transporter;
}

/**
 * Send an email
 * @param {Object} options
 * @param {string} options.to - Recipient email
 * @param {string} options.subject - Email subject
 * @param {string} options.html - HTML body
 * @param {string} [options.text] - Plain text fallback
 * @returns {Promise<Object>} nodemailer info
 */
async function sendEmail({ to, subject, html, text }) {
  if (process.env.EMAIL_ENABLED !== 'true') {
    console.log(`[EMAIL] Desactive (EMAIL_ENABLED=${process.env.EMAIL_ENABLED}) — email non envoye a ${to}`);
    return null;
  }

  const t = getTransporter();
  if (!t) {
    console.error(`[EMAIL] ERREUR: Transporter SMTP non disponible. Variables manquantes: SMTP_HOST=${process.env.SMTP_HOST ? 'OK' : 'ABSENT'}, SMTP_USER=${process.env.SMTP_USER ? 'OK' : 'ABSENT'}, SMTP_PASS=${process.env.SMTP_PASS ? 'OK' : 'ABSENT'}`);
    return null;
  }

  const from = process.env.EMAIL_FROM || process.env.SMTP_USER;

  try {
    const info = await t.sendMail({ from, to, subject, html, text });
    console.log(`[EMAIL] Envoye a ${to} — messageId: ${info.messageId}`);
    return info;
  } catch (err) {
    console.error(`[EMAIL] ERREUR envoi a ${to}: ${err.message}`);
    // Reset transporter in case of auth/connection failure so it reconnects next time
    transporter = null;
    throw err;
  }
}

/**
 * Send order status update email
 * @param {Object} params
 * @param {string} params.to - Customer email
 * @param {string} params.customerName - Customer name
 * @param {string} params.orderNumber - Order ID or number
 * @param {string} params.productName - Product name
 * @param {string} params.status - New status
 * @param {string} params.subject - Email subject
 * @param {string} params.message - Status message
 */
async function sendOrderStatusEmail({ to, customerName, orderNumber, productName, status, subject, message }) {
  const statusColors = {
    in_production: '#f59e0b',
    ready: '#22c55e',
    delivered: '#3b82f6',
    cancelled: '#ef4444',
  };

  const statusLabels = {
    in_production: 'En confection',
    ready: 'Prete',
    delivered: 'Livree',
    cancelled: 'Annulee',
  };

  const color = statusColors[status] || '#78716c';
  const label = statusLabels[status] || status;

  const html = `
<!DOCTYPE html>
<html>
<head><meta charset="utf-8"></head>
<body style="margin:0;padding:0;background:#f5f5f4;font-family:Arial,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;margin:0 auto;background:#ffffff;">
    <tr>
      <td style="padding:32px 24px;background:linear-gradient(135deg,#292524,#44403c);text-align:center;">
        <h1 style="margin:0;color:#ffffff;font-size:24px;font-weight:700;letter-spacing:1px;">IBAG COUTURE</h1>
        <p style="margin:4px 0 0;color:#d6d3d1;font-size:12px;letter-spacing:2px;">MAISON DE COUTURE</p>
      </td>
    </tr>
    <tr>
      <td style="padding:32px 24px;">
        <p style="margin:0 0 16px;color:#44403c;font-size:16px;">Bonjour <strong>${customerName}</strong>,</p>
        <p style="margin:0 0 24px;color:#57534e;font-size:15px;line-height:1.6;">${message}</p>
        <table width="100%" cellpadding="0" cellspacing="0" style="background:#fafaf9;border-radius:8px;border:1px solid #e7e5e4;">
          <tr>
            <td style="padding:20px 24px;">
              <table width="100%" cellpadding="0" cellspacing="0">
                <tr>
                  <td style="padding:4px 0;color:#78716c;font-size:13px;">Commande</td>
                  <td style="padding:4px 0;color:#292524;font-size:13px;text-align:right;font-weight:600;">#${orderNumber}</td>
                </tr>
                ${productName ? `<tr>
                  <td style="padding:4px 0;color:#78716c;font-size:13px;">Produit</td>
                  <td style="padding:4px 0;color:#292524;font-size:13px;text-align:right;font-weight:600;">${productName}</td>
                </tr>` : ''}
                <tr>
                  <td style="padding:4px 0;color:#78716c;font-size:13px;">Statut</td>
                  <td style="padding:4px 0;text-align:right;">
                    <span style="display:inline-block;padding:4px 12px;background:${color};color:#ffffff;font-size:12px;font-weight:600;border-radius:12px;">${label}</span>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
        </table>
      </td>
    </tr>
    <tr>
      <td style="padding:24px;background:#fafaf9;border-top:1px solid #e7e5e4;text-align:center;">
        <p style="margin:0;color:#a8a29e;font-size:12px;">Ibag Couture — Maison de couture africaine haut de gamme</p>
        <p style="margin:4px 0 0;color:#a8a29e;font-size:11px;">Cet email a ete envoye automatiquement, merci de ne pas y repondre.</p>
      </td>
    </tr>
  </table>
</body>
</html>`;

  const text = `Bonjour ${customerName},\n\n${message}\n\nCommande: #${orderNumber}\n${productName ? `Produit: ${productName}\n` : ''}Statut: ${label}\n\n— Ibag Couture`;

  return sendEmail({ to, subject, html, text });
}

/**
 * Send order confirmation email when a customer places an order
 */
async function sendOrderConfirmationEmail({ to, customerName, orderNumber, productName, totalPrice, size }) {
  const html = `
<!DOCTYPE html>
<html>
<head><meta charset="utf-8"></head>
<body style="margin:0;padding:0;background:#f5f5f4;font-family:Arial,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;margin:0 auto;background:#ffffff;">
    <tr>
      <td style="padding:32px 24px;background:linear-gradient(135deg,#292524,#44403c);text-align:center;">
        <h1 style="margin:0;color:#ffffff;font-size:24px;font-weight:700;letter-spacing:1px;">IBAG COUTURE</h1>
        <p style="margin:4px 0 0;color:#d6d3d1;font-size:12px;letter-spacing:2px;">MAISON DE COUTURE</p>
      </td>
    </tr>
    <tr>
      <td style="padding:32px 24px;">
        <p style="margin:0 0 16px;color:#44403c;font-size:16px;">Bonjour <strong>${customerName}</strong>,</p>
        <p style="margin:0 0 8px;color:#57534e;font-size:15px;line-height:1.6;">Merci pour votre commande ! Nous l'avons bien recue et elle sera traitee dans les plus brefs delais.</p>
        <p style="margin:0 0 24px;color:#57534e;font-size:15px;line-height:1.6;">Vous recevrez un email des que votre commande sera prise en charge par nos artisans.</p>
        <table width="100%" cellpadding="0" cellspacing="0" style="background:#fafaf9;border-radius:8px;border:1px solid #e7e5e4;">
          <tr>
            <td style="padding:20px 24px;">
              <table width="100%" cellpadding="0" cellspacing="0">
                <tr>
                  <td style="padding:4px 0;color:#78716c;font-size:13px;">Commande</td>
                  <td style="padding:4px 0;color:#292524;font-size:13px;text-align:right;font-weight:600;">#${orderNumber}</td>
                </tr>
                ${productName ? `<tr>
                  <td style="padding:4px 0;color:#78716c;font-size:13px;">Produit</td>
                  <td style="padding:4px 0;color:#292524;font-size:13px;text-align:right;font-weight:600;">${productName}</td>
                </tr>` : ''}
                ${size ? `<tr>
                  <td style="padding:4px 0;color:#78716c;font-size:13px;">Taille</td>
                  <td style="padding:4px 0;color:#292524;font-size:13px;text-align:right;font-weight:600;">${size}</td>
                </tr>` : ''}
                ${totalPrice ? `<tr>
                  <td style="padding:4px 0;color:#78716c;font-size:13px;">Total</td>
                  <td style="padding:4px 0;color:#292524;font-size:15px;text-align:right;font-weight:700;">${totalPrice.toLocaleString('fr-FR')} FCFA</td>
                </tr>` : ''}
                <tr>
                  <td style="padding:4px 0;color:#78716c;font-size:13px;">Statut</td>
                  <td style="padding:4px 0;text-align:right;">
                    <span style="display:inline-block;padding:4px 12px;background:#78716c;color:#ffffff;font-size:12px;font-weight:600;border-radius:12px;">En attente</span>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
        </table>
      </td>
    </tr>
    <tr>
      <td style="padding:24px;background:#fafaf9;border-top:1px solid #e7e5e4;text-align:center;">
        <p style="margin:0;color:#a8a29e;font-size:12px;">Ibag Couture — Maison de couture africaine haut de gamme</p>
        <p style="margin:4px 0 0;color:#a8a29e;font-size:11px;">Cet email a ete envoye automatiquement, merci de ne pas y repondre.</p>
      </td>
    </tr>
  </table>
</body>
</html>`;

  const text = `Bonjour ${customerName},\n\nMerci pour votre commande !\n\nCommande: #${orderNumber}\n${productName ? `Produit: ${productName}\n` : ''}${size ? `Taille: ${size}\n` : ''}${totalPrice ? `Total: ${totalPrice.toLocaleString('fr-FR')} FCFA\n` : ''}Statut: En attente\n\nVous recevrez un email des que votre commande sera prise en charge.\n\n— Ibag Couture`;

  return sendEmail({ to, subject: 'Confirmation de votre commande — Ibag Couture', html, text });
}

const fcfa = (value) => `${Number(value || 0).toLocaleString('fr-FR')} FCFA`;
const escapeHtml = (value) =>
  String(value ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/**
 * Confirmation d'une commande multi-articles (tunnel de commande).
 */
async function sendCheckoutConfirmationEmail({
  to, customerName, orderNumber, items = [], subtotal, shippingFee, discountAmount, totalPrice, depositAmount, paymentInstructions, trackingUrl,
}) {
  const rows = items
    .map(
      (item) => `<tr>
        <td style="padding:6px 0;color:#292524;font-size:13px;">${escapeHtml(item.name)}${item.size ? ` · ${escapeHtml(item.size)}` : ''}${item.color ? ` · ${escapeHtml(item.color)}` : ''} × ${item.quantity}</td>
        <td style="padding:6px 0;color:#292524;font-size:13px;text-align:right;">${fcfa(item.lineTotal)}</td>
      </tr>`
    )
    .join('');
  const line = (label, value, strong = false) => `<tr>
    <td style="padding:4px 0;color:#78716c;font-size:13px;">${label}</td>
    <td style="padding:4px 0;color:#292524;font-size:${strong ? 15 : 13}px;text-align:right;font-weight:${strong ? 700 : 600};">${value}</td>
  </tr>`;

  const html = `<!DOCTYPE html><html><head><meta charset="utf-8"></head>
<body style="margin:0;padding:0;background:#F8F5EF;font-family:Arial,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;margin:0 auto;background:#ffffff;">
    <tr><td style="padding:32px 24px;background:#111111;text-align:center;">
      <h1 style="margin:0;color:#ffffff;font-size:22px;font-weight:400;letter-spacing:3px;">IBAG COUTURE</h1>
      <p style="margin:6px 0 0;color:#D8C9B5;font-size:11px;letter-spacing:2px;">MAISON DE COUTURE · DAKAR</p>
    </td></tr>
    <tr><td style="padding:32px 24px;">
      <p style="margin:0 0 16px;color:#111111;font-size:16px;">Bonjour <strong>${escapeHtml(customerName)}</strong>,</p>
      <p style="margin:0 0 24px;color:#382B23;font-size:15px;line-height:1.6;">Merci pour votre commande <strong>${escapeHtml(orderNumber)}</strong>. Nous l’avons bien reçue et nous vous tiendrons informé(e) de chaque étape.</p>
      <table width="100%" cellpadding="0" cellspacing="0" style="background:#F8F5EF;border:1px solid #D8C9B5;">
        <tr><td style="padding:20px 24px;">
          <table width="100%" cellpadding="0" cellspacing="0">
            ${rows}
            <tr><td colspan="2" style="border-top:1px solid #D8C9B5;padding-top:8px;"></td></tr>
            ${line('Sous-total', fcfa(subtotal))}
            ${discountAmount ? line('Remise', `− ${fcfa(discountAmount)}`) : ''}
            ${line('Livraison', shippingFee ? fcfa(shippingFee) : 'Offerte / retrait')}
            ${line('Total', fcfa(totalPrice), true)}
            ${depositAmount ? line('Acompte à régler', fcfa(depositAmount), true) : ''}
          </table>
        </td></tr>
      </table>
      ${paymentInstructions ? `<p style="margin:24px 0 0;padding:16px;background:#fff;border-left:3px solid #B49A68;color:#382B23;font-size:14px;line-height:1.6;">${escapeHtml(paymentInstructions)}</p>` : ''}
      ${trackingUrl ? `<p style="margin:28px 0 0;text-align:center;"><a href="${trackingUrl}" style="display:inline-block;padding:14px 28px;background:#111111;color:#ffffff;text-decoration:none;font-size:12px;letter-spacing:2px;">SUIVRE MA COMMANDE</a></p>` : ''}
    </td></tr>
    <tr><td style="padding:24px;background:#F8F5EF;border-top:1px solid #D8C9B5;text-align:center;">
      <p style="margin:0;color:#8A6E58;font-size:12px;">Ibag Couture — Pikine Rue 10, Dakar · WhatsApp +221 77 047 09 28</p>
    </td></tr>
  </table>
</body></html>`;

  const text = [
    `Bonjour ${customerName},`,
    '',
    `Merci pour votre commande ${orderNumber}.`,
    ...items.map((i) => `- ${i.name}${i.size ? ` (${i.size})` : ''} x${i.quantity} : ${fcfa(i.lineTotal)}`),
    `Sous-total : ${fcfa(subtotal)}`,
    discountAmount ? `Remise : -${fcfa(discountAmount)}` : null,
    `Livraison : ${shippingFee ? fcfa(shippingFee) : 'offerte / retrait'}`,
    `Total : ${fcfa(totalPrice)}`,
    depositAmount ? `Acompte à régler : ${fcfa(depositAmount)}` : null,
    paymentInstructions ? `\n${paymentInstructions}` : null,
    trackingUrl ? `\nSuivre ma commande : ${trackingUrl}` : null,
    '',
    '— Ibag Couture',
  ]
    .filter((l) => l !== null)
    .join('\n');

  return sendEmail({ to, subject: `Votre commande ${orderNumber} — Ibag Couture`, html, text });
}

module.exports = {
  sendEmail,
  sendOrderStatusEmail,
  sendOrderConfirmationEmail,
  sendCheckoutConfirmationEmail,
};
