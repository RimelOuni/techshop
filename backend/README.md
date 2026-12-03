# API TechShop

API Express 5, MongoDB/Mongoose, authentification JWT et paiements Stripe. Le guide complet d’installation et la configuration frontend/backend sont dans le `README.md` à la racine du ZIP.

## Démarrage local

```bash
cp .env.example .env
npm install
npm run dev
```

Renseignez `MONGODB_URI`, `JWT_SECRET`, `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET` et `FRONTEND_URL` dans `.env`. Le service démarre sur `PORT` (5000 par défaut). `npm run seed` insère le catalogue de démonstration sans supprimer les produits existants.

## Points importants

- Webhook Stripe : `POST /api/orders/webhook`. Il doit rester avant `express.json()` et utiliser les octets bruts pour vérifier `stripe-signature`.
- Checkout : le serveur relit les prix et le stock depuis MongoDB. N’acceptez jamais un total envoyé par le navigateur.
- Auth : les mots de passe sont hashés avec bcrypt; les routes privées exigent `Authorization: Bearer <JWT>`.
- Séparez les secrets backend du frontend. Ne préfixez jamais un secret par `NEXT_PUBLIC_`.
