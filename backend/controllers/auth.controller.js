import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { getEnv } from '../config/env.js';

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const publicUser = (user) => ({ id: String(user._id), name: user.name, email: user.email, role: user.role || 'customer' });

function sign(user) {
  const secret = getEnv('JWT_SECRET');
  if (!secret) throw new Error('JWT_SECRET doit contenir une valeur configurée.');
  return jwt.sign({ id: String(user._id) }, secret, { expiresIn: '7d' });
}

export async function register(req, res, next) {
  const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
  const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
  const password = typeof req.body?.password === 'string' ? req.body.password : '';
  if (name.length < 2 || name.length > 80 || !emailPattern.test(email) || email.length > 254 || password.length < 8 || password.length > 128) {
    return res.status(400).json({ message: 'Vérifiez le nom, l’adresse e-mail et le mot de passe (8 caractères minimum).' });
  }
  try {
    const user = await User.create({ name, email, password: await bcrypt.hash(password, 12) });
    return res.status(201).json({ token: sign(user), user: publicUser(user) });
  } catch (error) {
    if (error?.code === 11000) return res.status(409).json({ message: 'Un compte existe déjà avec cet email.' });
    return next(error);
  }
}

export async function getCurrentUser(req, res, next) {
  try {
    const user = await User.findById(req.user.id).select('name email role');
    if (!user) return res.status(401).json({ message: 'Session invalide ou expirée.' });
    return res.json({ user: publicUser(user) });
  } catch (error) {
    return next(error);
  }
}

export async function login(req, res, next) {
  const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
  const password = typeof req.body?.password === 'string' ? req.body.password : '';
  if (!emailPattern.test(email) || !password || password.length > 128) {
    return res.status(400).json({ message: 'Email ou mot de passe incorrect.' });
  }
  try {
    const user = await User.findOne({ email }).select('+password');
    if (!user || !(await bcrypt.compare(password, user.password))) {
      return res.status(401).json({ message: 'Email ou mot de passe incorrect.' });
    }
    return res.json({ token: sign(user), user: publicUser(user) });
  } catch (error) {
    return next(error);
  }
}
