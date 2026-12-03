import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import routes from './routes/index.js';
import { stripeWebhook } from './controllers/order.controller.js';
import { getEnv } from './config/env.js';

const app = express();
app.disable('x-powered-by');
app.use(helmet());
app.use(cors({ origin: getEnv('FRONTEND_URL', 'http://localhost:3000'), methods: ['GET', 'POST', 'PUT', 'DELETE'], allowedHeaders: ['Content-Type', 'Authorization'] }));

// Stripe must receive the exact raw bytes to validate the webhook signature.
app.post('/api/orders/webhook', express.raw({ type: 'application/json' }), stripeWebhook);
app.use(express.json({ limit: '32kb' }));
app.get('/api/health', (_req, res) => res.json({ status: 'ok' }));
app.use('/api', routes);
app.use((req, res) => res.status(404).json({ message: 'Route introuvable.' }));
app.use((error, req, res, _next) => {
  console.error(`API error ${req.method} ${req.originalUrl}:`, error?.stack || error?.message || 'Unknown error');
  const status = Number.isInteger(error?.status) ? error.status : 500;
  return res.status(status).json({ message: status < 500 ? error.message : 'Une erreur interne est survenue.' });
});

export default app;
