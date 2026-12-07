import 'dotenv/config';
import { TropiPay } from '@tropipay/sdk';

const apiKey = process.env.TROPIPAY_API_KEY;
if (!apiKey?.startsWith('fp_test_')) {
  throw new Error('Set TROPIPAY_API_KEY to an fp_test_ key in examples/node-script/.env.');
}

const tropipay = new TropiPay({
  apiKey,
  baseUrl: process.env.TROPIPAY_BASE_URL ?? 'http://localhost:4000',
});

for await (const payment of tropipay.payments.list({ limit: 25 })) {
  console.log(`${payment.id}\t${payment.status}\t${payment.amount} ${payment.currency}`);
}
