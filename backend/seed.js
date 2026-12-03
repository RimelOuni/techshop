import 'dotenv/config';
import mongoose from 'mongoose';
import Product from './models/Product.js';
import { getEnv } from './config/env.js';

const products = [
  { name: 'PC Gamer Ryzen 7 – RTX 4060', description: 'Tour gaming 32 Go RAM, SSD 1 To NVMe, refroidissement liquide.', price: 1500, category: 'PC', stock: 5 },
  { name: 'Ultrabook 14” Core Ultra 7', description: 'Léger, écran OLED, 16 Go RAM et autonomie prolongée.', price: 1199, category: 'PC', stock: 8 },
  { name: 'PC portable 15” Core i5', description: 'Le portable polyvalent pour le travail et les études, 16 Go RAM, SSD 512 Go.', price: 799, category: 'PC', stock: 12 },
  { name: 'Tablette 11” 128 Go', description: 'Écran lumineux 120 Hz, quatre haut-parleurs, parfaite pour le quotidien.', price: 349, category: 'Tablette', stock: 20 },
  { name: 'Tablette Pro 12,9” 256 Go', description: 'Écran Mini-LED, stylet compatible, puce haute performance.', price: 899, category: 'Tablette', stock: 2 },
  { name: 'Tablette dessin 10” avec stylet', description: 'Idéale pour les croquis et la prise de notes, stylet inclus.', price: 279, category: 'Tablette', stock: 9 },
  { name: 'Clavier mécanique sans fil', description: 'Switchs silencieux, rétroéclairage blanc, Bluetooth et USB.', price: 89, category: 'Fourniture', stock: 30 },
  { name: 'Souris ergonomique sans fil', description: 'Forme verticale anti-fatigue, 4 000 DPI, autonomie 3 mois.', price: 59, category: 'Fourniture', stock: 40 },
  { name: 'Écran 27” QHD 75 Hz', description: 'Dalle IPS 2560×1440, HDMI et DisplayPort, pied réglable.', price: 279, category: 'Fourniture', stock: 14 },
  { name: 'Casque audio USB avec micro', description: 'Réduction de bruit du micro, coussinets mémoire de forme.', price: 79, category: 'Fourniture', stock: 25 },
];

try {
  await mongoose.connect(getEnv('MONGODB_URI'));
  for (const product of products) {
    await Product.updateOne({ name: product.name }, { $setOnInsert: product }, { upsert: true });
  }
  console.log(`${products.length} produits vérifiés/ajoutés sans supprimer le catalogue existant.`);
} finally {
  await mongoose.disconnect();
}
