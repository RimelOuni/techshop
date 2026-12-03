import Product from '../models/Product.js';

export async function getProducts(_req, res) {
  const products = await Product.find({ stock: { $gte: 0 }, isActive: { $ne: false } })
    .sort({ category: 1, name: 1 })
    .lean();
  return res.json(products);
}
