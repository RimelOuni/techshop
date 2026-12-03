import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { getEnv } from '../config/env.js';

export default function auth(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return res.status(401).json({ message: 'Authentification requise.' });
  const secret = getEnv('JWT_SECRET');
  if (!secret) return res.status(500).json({ message: 'Service d’authentification indisponible.' });
  try {
    const payload = jwt.verify(token, secret, { algorithms: ['HS256'] });
    if (!payload.id) return res.status(401).json({ message: 'Session invalide ou expirée.' });
    req.user = { id: payload.id };
    return next();
  } catch {
    return res.status(401).json({ message: 'Session invalide ou expirée.' });
  }
}

export async function requireAdmin(req, res, next) {
  try {
    const user = await User.findById(req.user.id).select('role');
    if (!user) return res.status(401).json({ message: 'Session invalide ou expirée.' });
    if (user.role !== 'admin') return res.status(403).json({ message: 'Accès réservé à l’administration.' });
    return next();
  } catch (error) {
    return next(error);
  }
}
