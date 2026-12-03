import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import auth, { requireAdmin } from '../middleware/auth.js';
import { getCurrentUser, login, register } from '../controllers/auth.controller.js';
import {
  createProduct,
  listAdminProducts,
  listOrders,
  setProductAvailability,
  updateAdminProduct,
  updateOrderStatus,
} from '../controllers/admin.controller.js';
import { getProducts } from '../controllers/product.controller.js';
import { addToCart, getCart, removeFromCart, updateCartItem } from '../controllers/cart.controller.js';
import { checkout, confirmOrderPayment, getMyOrders } from '../controllers/order.controller.js';

const router = Router();
const authLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 10, standardHeaders: 'draft-8', legacyHeaders: false, message: { message: 'Trop de tentatives. Réessayez dans quelques minutes.' } });

router.post('/auth/register', authLimiter, register);
router.post('/auth/login', authLimiter, login);
router.get('/auth/me', auth, getCurrentUser);
router.get('/products', getProducts);
router.get('/cart', auth, getCart);
router.post('/cart', auth, addToCart);
router.put('/cart/:productId', auth, updateCartItem);
router.delete('/cart/:productId', auth, removeFromCart);
router.post('/orders/checkout', auth, checkout);
router.post('/orders/:orderId/confirm', auth, confirmOrderPayment);
router.get('/orders', auth, getMyOrders);
router.get('/admin/orders', auth, requireAdmin, listOrders);
router.patch('/admin/orders/:orderId/status', auth, requireAdmin, updateOrderStatus);
router.get('/admin/products', auth, requireAdmin, listAdminProducts);
router.post('/admin/products', auth, requireAdmin, createProduct);
router.put('/admin/products/:productId', auth, requireAdmin, updateAdminProduct);
router.patch('/admin/products/:productId/availability', auth, requireAdmin, setProductAvailability);

export default router;
