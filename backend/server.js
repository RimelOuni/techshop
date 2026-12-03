import 'dotenv/config';
import mongoose from 'mongoose';
import app from './app.js';
import { getEnv } from './config/env.js';

const port = Number(getEnv('PORT', '5000'));
const required = ['MONGODB_URI', 'JWT_SECRET', 'STRIPE_SECRET_KEY', 'STRIPE_WEBHOOK_SECRET'];
const missing = required.filter((name) => !getEnv(name));
if (missing.length) {
  console.error(`Configure ces variables avec leur valeur réelle (pas une référence process.env.* non résolue) : ${missing.join(', ')}.`);
  process.exit(1);
}
if (!Number.isInteger(port) || port < 1 || port > 65535) {
  console.error('PORT doit être un entier entre 1 et 65535.');
  process.exit(1);
}

try {
  await mongoose.connect(getEnv('MONGODB_URI'), { serverSelectionTimeoutMS: 10000 });
  app.listen(port, () => console.log(`API listening on port ${port}`));
} catch (error) {
  console.error('MongoDB connection failed:', error.message);
  process.exit(1);
}
