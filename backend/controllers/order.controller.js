import mongoose from 'mongoose';
import Order from '../models/Order.js';
import Cart from '../models/Cart.js';
import Product from '../models/Product.js';
import { createPaymentIntent, stripe } from '../services/stripe.service.js';
import { getEnv } from '../config/env.js';

const MAX_QUANTITY_PER_PRODUCT = 25;
const CHECKOUT_KEY_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function sameCheckoutItems(orderItems, requested) {
  const quantities = new Map(requested.map(({ productId, quantity }) => [productId, quantity]));
  return orderItems.length === quantities.size && orderItems.every((item) => quantities.get(String(item.product)) === item.quantity);
}

async function releaseReservedStock(items) {
  if (items.length) {
    await Promise.all(items.map((item) => Product.updateOne({ _id: item.product }, { $inc: { stock: item.quantity } })));
  }
}

function normalizeItems(items) {
  if (!Array.isArray(items) || items.length === 0 || items.length > 50) {
    const error = new Error('Le panier est vide ou invalide.');
    error.status = 400;
    throw error;
  }
  const quantities = new Map();
  for (const row of items) {
    const productId = String(row?.productId || row?.product || '');
    const quantity = Number(row?.quantity);
    if (!mongoose.isValidObjectId(productId) || !Number.isSafeInteger(quantity) || quantity < 1) {
      const error = new Error('Un article ou une quantité est invalide.');
      error.status = 400;
      throw error;
    }
    const combined = (quantities.get(productId) || 0) + quantity;
    if (combined > MAX_QUANTITY_PER_PRODUCT) {
      const error = new Error('La quantité maximale par produit est dépassée.');
      error.status = 400;
      throw error;
    }
    quantities.set(productId, combined);
  }
  return [...quantities].map(([productId, quantity]) => ({ productId, quantity }));
}

async function finalizeSuccessfulIntent(intent) {
  const order = await Order.findOne({ stripePaymentIntentId: intent.id });
  if (!order) return { status: 'missing' };
  if (order.status === 'paid') return { status: 'paid' };
  if (order.status !== 'pending') return { status: order.status };
  if (intent.currency !== 'eur' || intent.amount_received !== Math.round(order.totalAmount * 100)) {
    return { status: 'invalid' };
  }

  const transitioned = await Order.findOneAndUpdate(
    { _id: order._id, status: 'pending' },
    { $set: { status: 'paid' } },
    { new: false },
  );
  if (transitioned?.user) {
    await Cart.deleteOne({ user: transitioned.user });
    return { status: 'paid' };
  }
  const latest = await Order.findById(order._id).select('status');
  return { status: latest?.status || 'missing' };
}

export const confirmOrderPayment = async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.orderId)) {
      return res.status(404).json({ message: 'Commande introuvable.' });
    }
    const order = await Order.findOne({ _id: req.params.orderId, user: req.user.id })
      .select('status stripePaymentIntentId');
    if (!order) return res.status(404).json({ message: 'Commande introuvable.' });
    if (order.status === 'paid') return res.json({ status: 'paid' });
    if (order.status !== 'pending') {
      return res.status(409).json({ status: order.status, message: 'Cette commande ne peut plus être confirmée.' });
    }

    const intent = await stripe.paymentIntents.retrieve(order.stripePaymentIntentId);
    if (intent.status !== 'succeeded') {
      return res.status(409).json({ status: 'pending', message: 'Le paiement est encore en cours de confirmation.' });
    }
    const result = await finalizeSuccessfulIntent(intent);
    if (result.status === 'invalid') {
      return res.status(400).json({ message: 'Le montant du paiement ne correspond pas à la commande.' });
    }
    if (result.status === 'paid') return res.json({ status: 'paid' });
    return res.status(409).json({ status: result.status, message: 'La confirmation de la commande est en attente.' });
  } catch (error) {
    return next(error);
  }
};

export const checkout = async (req, res, next) => {
  const reserved = [];
  let paymentIntent;
  let requested = [];
  const checkoutKey = typeof req.body?.checkoutKey === 'string' ? req.body.checkoutKey : '';
  if (!CHECKOUT_KEY_PATTERN.test(checkoutKey)) {
    return res.status(400).json({ message: 'Identifiant de paiement invalide. Rechargez la page et réessayez.' });
  }

  try {
    requested = normalizeItems(req.body?.items);
    const existing = await Order.findOne({ user: req.user.id, checkoutKey });
    if (existing) {
      if (!sameCheckoutItems(existing.items, requested)) return res.status(409).json({ message: 'Le panier a changé. Rechargez la page avant de recommencer.' });
      if (existing.status === 'paid') return res.json({ status: 'paid', orderId: String(existing._id) });
      if (existing.status !== 'pending') return res.status(409).json({ message: 'Cette commande a déjà été traitée.' });
      const existingIntent = await stripe.paymentIntents.retrieve(existing.stripePaymentIntentId);
      if (existingIntent.status === 'succeeded') {
        const result = await finalizeSuccessfulIntent(existingIntent);
        if (result.status === 'paid') return res.json({ status: 'paid', orderId: String(existing._id) });
      }
      if (existingIntent.status === 'canceled' || !existingIntent.client_secret) {
        return res.status(409).json({ message: 'Cette tentative de paiement n’est plus disponible.' });
      }
      return res.json({ clientSecret: existingIntent.client_secret, orderId: String(existing._id) });
    }

    const products = await Product.find({
      _id: { $in: requested.map((item) => item.productId) },
      isActive: { $ne: false },
    }).lean();
    const byId = new Map(products.map((product) => [String(product._id), product]));
    if (products.length !== requested.length) return res.status(400).json({ message: 'Un produit de votre panier n’est plus disponible.' });

    const orderItems = requested.map(({ productId, quantity }) => {
      const product = byId.get(productId);
      if (!product || !Number.isFinite(product.price) || product.price <= 0) {
        const error = new Error('Un produit possède un prix invalide.');
        error.status = 400;
        throw error;
      }
      return { product: product._id, quantity, priceAtPurchase: product.price };
    });
    const totalAmount = orderItems.reduce((sum, item) => sum + item.priceAtPurchase * item.quantity, 0);
    if (!Number.isSafeInteger(Math.round(totalAmount * 100)) || totalAmount <= 0) {
      return res.status(400).json({ message: 'Le montant de la commande est invalide.' });
    }

    // Réserver le stock avant de créer le paiement évite les ventes concurrentes au-delà du stock.
    for (const item of orderItems) {
      const update = await Product.updateOne(
        { _id: item.product, isActive: { $ne: false }, stock: { $gte: item.quantity } },
        { $inc: { stock: -item.quantity } },
      );
      if (update.modifiedCount !== 1) {
        const error = new Error('Le stock a changé. Mettez votre panier à jour et réessayez.');
        error.status = 409;
        throw error;
      }
      reserved.push(item);
    }

    paymentIntent = await createPaymentIntent(totalAmount, 'eur', {
      userId: String(req.user.id),
    }, `techshop-${String(req.user.id)}-${checkoutKey}`);
    const order = await Order.create({
      user: req.user.id,
      items: orderItems,
      totalAmount,
      stripePaymentIntentId: paymentIntent.id,
      checkoutKey,
      status: 'pending',
    });
    return res.status(201).json({ clientSecret: paymentIntent.client_secret, orderId: String(order._id) });
  } catch (error) {
    if (paymentIntent?.id) {
      try { await stripe.paymentIntents.cancel(paymentIntent.id); } catch { /* Stripe may already have canceled it. */ }
    }
    if (reserved.length) {
      await Promise.all(reserved.map((item) => Product.updateOne({ _id: item.product }, { $inc: { stock: item.quantity } })));
    }
    if (error.status) return res.status(error.status).json({ message: error.message });
    return next(error);
  }
};

// Stripe webhooks are retried. Only the transition from pending can finalize an order.
export const stripeWebhook = async (req, res) => {
  const signature = req.headers['stripe-signature'];
  let event;
  try {
    event = stripe.webhooks.constructEvent(req.body, signature, getEnv('STRIPE_WEBHOOK_SECRET'));
  } catch (error) {
    return res.status(400).send(`Webhook Error: ${error.message}`);
  }

  if (event.type === 'payment_intent.succeeded') {
    const result = await finalizeSuccessfulIntent(event.data.object);
    if (result.status === 'invalid') {
      return res.status(400).json({ message: 'Le montant du paiement ne correspond pas à la commande.' });
    }
  }

  if (event.type === 'payment_intent.canceled') {
    const intent = event.data.object;
    const order = await Order.findOneAndUpdate(
      { stripePaymentIntentId: intent.id, status: 'pending' },
      { $set: { status: 'cancelled' } },
      { new: false },
    );
    if (order) {
      await Promise.all(order.items.map((item) => Product.updateOne({ _id: item.product }, { $inc: { stock: item.quantity } })));
    }
  }

  return res.json({ received: true });
};

export const getMyOrders = async (req, res) => {
  const orders = await Order.find({ user: req.user.id }).populate('items.product').sort({ createdAt: -1 });
  return res.json(orders);
};
