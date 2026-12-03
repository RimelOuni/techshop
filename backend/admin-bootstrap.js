import 'dotenv/config';
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import User from './models/User.js';
import { getEnv } from './config/env.js';

const email = (getEnv('ADMIN_EMAIL', 'admin@gmail.com')).trim().toLowerCase();
const password = getEnv('ADMIN_PASSWORD', '');
const name = (getEnv('ADMIN_NAME', 'Administrateur TechShop')).trim();

if (!getEnv('MONGODB_URI')) {
  console.error('MONGODB_URI doit être configurée dans l’environnement du backend.');
  process.exit(1);
}
if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || password.length < 12 || password.length > 128) {
  console.error('Définissez ADMIN_EMAIL et un ADMIN_PASSWORD unique de 12 à 128 caractères.');
  process.exit(1);
}

try {
  await mongoose.connect(getEnv('MONGODB_URI'), { serverSelectionTimeoutMS: 10000 });
  const existingUser = await User.findOne({ email }).select('+password');
  if (existingUser) {
    existingUser.role = 'admin';
    await existingUser.save();
    console.log(`Le compte existant ${email} a reçu le rôle administrateur; son mot de passe reste inchangé.`);
  } else {
    await User.create({ name, email, password: await bcrypt.hash(password, 12), role: 'admin' });
    console.log(`Compte administrateur créé pour ${email}.`);
  }
} catch (error) {
  console.error('Impossible de créer le compte administrateur:', error.message);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
