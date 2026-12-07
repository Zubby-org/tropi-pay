import 'dotenv/config';
import express from 'express';
import { TropiPay, createWebhookHandler } from '@tropipay/sdk';

const apiKey = process.env.TROPIPAY_API_KEY;
if (!apiKey?.startsWith('fp_test_')) {
  throw new Error('Set TROPIPAY_API_KEY to an fp_test_ key in examples/express/.env.');
}

const webhookSecret = process.env.TROPIPAY_WEBHOOK_SECRET;
if (!webhookSecret) {
  throw new Error('Set TROPIPAY_WEBHOOK_SECRET in examples/express/.env.');
}

const tropipay = new TropiPay({
  apiKey,
  baseUrl: process.env.TROPIPAY_BASE_URL ?? 'http://localhost:4000',
});
const app = express();

/**
 * POST /webhooks/tropipay
 *
 * createWebhookHandler.express reads the raw Buffer body delivered by
 * express.raw(), verifies the HMAC signature, and dispatches to the matching
 * handler. Register this route before express.json() so the middleware order
 * never accidentally parses the body before signature verification.
 */
app.post(
  '/webhooks/tropipay',
  express.raw({ type: 'application/json' }),
  createWebhookHandler.express({
    secret: webhookSecret,
    on: {
      'payment.completed': async (event) => {
        // event.data is typed as Payment — no cast needed.
        console.log('Payment completed:', event.data.id, event.data.amount, event.data.currency);
      },
      'refund.issued': async (event) => {
        console.log('Refund issued:', event.data.id, 'for payment', event.data.paymentId);
      },
    },
  }),
);

app.get('/', async (_req, res) => {
  try {
    const payment = await tropipay.payments.create({
      amount: 19.99,
      currency: 'USD',
      description: 'Express QR checkout example',
    });
    const qr = await tropipay.payments.getQrCode(payment.id, { format: 'png' });
    const image =
      typeof qr === 'string' ? qr : `data:image/png;base64,${Buffer.from(qr).toString('base64')}`;

    res.type('html').send(`<!doctype html>
<html lang="en">
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>TropiPay Express Checkout</title>
  <body style="font: 16px system-ui; max-width: 32rem; margin: 4rem auto; text-align: center;">
    <h1>Scan to pay $19.99</h1>
    <img src="${image}" alt="Payment QR code" width="280" height="280">
    <p>Payment ${payment.id} · ${payment.status}</p>
    <p>Refresh this page to create another test payment.</p>
  </body>
</html>`);
  } catch (error) {
    console.error('Could not create checkout:', error);
    res
      .status(500)
      .send('Unable to create a payment. Check the server logs and API configuration.');
  }
});

app.use(express.json());

const port = Number(process.env.PORT ?? 3001);
app.listen(port, () => console.log(`Express example listening at http://localhost:${port}`));
