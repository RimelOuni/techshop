import Stripe from 'stripe';
import { getEnv } from '../config/env.js';

const options = getEnv('STRIPE_API_HOST')
  ? { host: getEnv('STRIPE_API_HOST'), port: Number(getEnv('STRIPE_API_PORT')), protocol: 'http' }
  : {};
const secretKey = getEnv('STRIPE_SECRET_KEY');

export const stripe = secretKey ? new Stripe(secretKey, options) : null;

export async function createPaymentIntent(amountInEuros, currency = 'eur', metadata = {}, idempotencyKey) {
  const amount = Math.round(amountInEuros * 100);
  if (!Number.isSafeInteger(amount) || amount < 1) throw new Error('Montant Stripe invalide.');
  if (!stripe) throw new Error('STRIPE_SECRET_KEY doit contenir une clé Stripe valide.');
  return stripe.paymentIntents.create({
    amount,
    currency,
    metadata,
    automatic_payment_methods: { enabled: true },
  }, idempotencyKey ? { idempotencyKey } : undefined);
}
