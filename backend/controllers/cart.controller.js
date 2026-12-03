import mongoose from 'mongoose';
import Cart from '../models/Cart.js';
import Product from '../models/Product.js';

const MAX_QUANTITY = 25;
const validId = (id) => mongoose.isValidObjectId(id);
const invalid = (res) => res.status(400).json({ message: 'Produit invalide.' });

async function getOrCreateCart(userId) {
  const existing = await Cart.findOne({ user: userId });
  if (existing) return existing;

  try {
    return await Cart.findOneAndUpdate(
      { user: userId },
      { $setOnInsert: { user: userId, items: [] } },
      { upsert: true, new: true, runValidators: true, setDefaultsOnInsert: true },
    );
  } catch (error) {
    if (error?.code !== 11000) throw error;
    const createdByConcurrentRequest = await Cart.findOne({ user: userId });
    if (createdByConcurrentRequest) return createdByConcurrentRequest;
    throw error;
  }
}

export async function getCart(req, res) {
  const cart = await Cart.findOne({ user: req.user.id }).populate('items.product');
  return res.json(cart || { items: [] });
}

export async function addToCart(req, res) {
  const { productId } = req.body || {};
  const quantity = Number(req.body?.quantity ?? 1);
  if (!validId(productId) || !Number.isSafeInteger(quantity) || quantity < 1 || quantity > MAX_QUANTITY) return invalid(res);
  const product = await Product.findById(productId).select('stock isActive');
  if (!product || product.isActive === false) return res.status(404).json({ message: 'Produit introuvable ou retiré du catalogue.' });
  const cart = await getOrCreateCart(req.user.id);
  const item = cart.items.find((entry) => String(entry.product) === String(productId));
  const nextQuantity = (item?.quantity || 0) + quantity;
  if (nextQuantity > MAX_QUANTITY || nextQuantity > product.stock) {
    return res.status(409).json({ message: 'La quantité demandée dépasse le stock disponible.' });
  }
  if (item) item.quantity = nextQuantity;
  else cart.items.push({ product: product._id, quantity });
  await cart.save();
  return res.json(await cart.populate('items.product'));
}

export async function updateCartItem(req, res) {
  const { productId } = req.params;
  const quantity = Number(req.body?.quantity);
  if (!validId(productId) || !Number.isSafeInteger(quantity) || quantity < 1 || quantity > MAX_QUANTITY) return invalid(res);
  const [cart, product] = await Promise.all([
    Cart.findOne({ user: req.user.id }),
    Product.findById(productId).select('stock isActive'),
  ]);
  if (!cart) return res.status(404).json({ message: 'Panier introuvable.' });
  const item = cart.items.find((entry) => String(entry.product) === String(productId));
  if (!item) return res.status(404).json({ message: 'Article introuvable dans le panier.' });
  if (!product || product.isActive === false || quantity > product.stock) return res.status(409).json({ message: 'Ce produit n’est plus disponible ou le stock est insuffisant.' });
  item.quantity = quantity;
  await cart.save();
  return res.json(await cart.populate('items.product'));
}

export async function removeFromCart(req, res) {
  const { productId } = req.params;
  if (!validId(productId)) return invalid(res);
  const cart = await Cart.findOne({ user: req.user.id });
  if (!cart) return res.status(404).json({ message: 'Panier introuvable.' });
  cart.items = cart.items.filter((item) => String(item.product) !== String(productId));
  await cart.save();
  return res.json(await cart.populate('items.product'));
}
