import mongoose from 'mongoose';
import Cart from '../models/Cart.js';
import Order from '../models/Order.js';
import Product from '../models/Product.js';

const nextStatusByCurrent = { paid: 'shipped', shipped: 'delivered' };
const productCategories = new Set(['PC', 'Tablette', 'Fourniture']);
const orderDetails = () => [
  { path: 'user', select: 'name email' },
  { path: 'items.product', select: 'name category imageUrl' },
];

function badRequest(message) {
  return Object.assign(new Error(message), { status: 400 });
}

function parseProduct(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) throw badRequest('Données produit invalides.');

  const name = typeof input.name === 'string' ? input.name.trim() : '';
  const description = typeof input.description === 'string' ? input.description.trim() : '';
  const category = input.category;
  const price = Number(input.price);
  const stock = Number(input.stock);
  const imageUrl = typeof input.imageUrl === 'string' ? input.imageUrl.trim() : '';

  if (!name || name.length > 160) throw badRequest('Le nom est obligatoire et limité à 160 caractères.');
  if (description.length > 2000) throw badRequest('La description est limitée à 2 000 caractères.');
  if (!Number.isFinite(price) || price <= 0 || price > 1000000) throw badRequest('Le prix doit être supérieur à zéro et inférieur à 1 000 000 €.');
  if (!productCategories.has(category)) throw badRequest('La catégorie sélectionnée est invalide.');
  if (!Number.isSafeInteger(stock) || stock < 0 || stock > 1000000) throw badRequest('Le stock doit être un nombre entier positif.');
  if (imageUrl.length > 2048) throw badRequest('L’URL de l’image est trop longue.');
  if (imageUrl) {
    try {
      const parsed = new URL(imageUrl);
      if (!['http:', 'https:'].includes(parsed.protocol)) throw new Error();
    } catch {
      throw badRequest('L’image doit utiliser une URL HTTP ou HTTPS valide.');
    }
  }

  return { name, description, price, category, stock, imageUrl };
}

export async function listOrders(_req, res, next) {
  try {
    const orders = await Order.find()
      .populate(orderDetails())
      .sort({ createdAt: -1 })
      .limit(200);
    return res.json(orders);
  } catch (error) {
    return next(error);
  }
}

export async function updateOrderStatus(req, res, next) {
  const { orderId } = req.params;
  const requestedStatus = req.body?.status;
  if (!mongoose.isValidObjectId(orderId) || !['shipped', 'delivered'].includes(requestedStatus)) {
    return res.status(400).json({ message: 'Commande ou statut invalide.' });
  }

  try {
    const order = await Order.findById(orderId).select('status');
    if (!order) return res.status(404).json({ message: 'Commande introuvable.' });
    if (nextStatusByCurrent[order.status] !== requestedStatus) {
      return res.status(409).json({ message: 'Cette étape ne peut pas être appliquée à la commande.' });
    }

    const updated = await Order.findOneAndUpdate(
      { _id: orderId, status: order.status },
      { $set: { status: requestedStatus } },
      { new: true, runValidators: true },
    ).populate(orderDetails());

    if (!updated) return res.status(409).json({ message: 'La commande a changé. Actualisez la page et réessayez.' });
    return res.json(updated);
  } catch (error) {
    return next(error);
  }
}

export async function listAdminProducts(_req, res, next) {
  try {
    const products = await Product.find().sort({ isActive: -1, updatedAt: -1, name: 1 }).lean();
    return res.json(products);
  } catch (error) {
    return next(error);
  }
}

export async function createProduct(req, res, next) {
  try {
    const product = await Product.create(parseProduct(req.body));
    return res.status(201).json(product);
  } catch (error) {
    if (error.status) return res.status(error.status).json({ message: error.message });
    if (error.name === 'ValidationError') return res.status(400).json({ message: 'Les informations produit sont invalides.' });
    return next(error);
  }
}

export async function updateAdminProduct(req, res, next) {
  const { productId } = req.params;
  if (!mongoose.isValidObjectId(productId)) return res.status(400).json({ message: 'Identifiant produit invalide.' });

  try {
    const product = await Product.findByIdAndUpdate(
      productId,
      { $set: parseProduct(req.body) },
      { new: true, runValidators: true },
    );
    if (!product) return res.status(404).json({ message: 'Produit introuvable.' });
    return res.json(product);
  } catch (error) {
    if (error.status) return res.status(error.status).json({ message: error.message });
    if (error.name === 'ValidationError') return res.status(400).json({ message: 'Les informations produit sont invalides.' });
    return next(error);
  }
}

export async function setProductAvailability(req, res, next) {
  const { productId } = req.params;
  const { isActive } = req.body || {};
  if (!mongoose.isValidObjectId(productId) || typeof isActive !== 'boolean') {
    return res.status(400).json({ message: 'Produit ou disponibilité invalide.' });
  }

  try {
    const product = await Product.findByIdAndUpdate(
      productId,
      { $set: { isActive } },
      { new: true, runValidators: true },
    );
    if (!product) return res.status(404).json({ message: 'Produit introuvable.' });
    return res.json(product);
  } catch (error) {
    return next(error);
  }
}
