# TechShop — boutique complète

Projet de boutique e-commerce en français, livré avec le frontend Next.js et l’API Express/MongoDB. Le paiement utilise Stripe Payment Element et un webhook serveur.

## Contenu du ZIP

- `frontend/` — application Next.js App Router, interfaces boutique/connexion/panier/paiement/commandes, proxy API avec cookie HttpOnly, styles, visuel du hero et variables d’exemple.
- `backend/` — API Express, modèles MongoDB, validation, authentification JWT, panier, stock, commandes, Stripe, webhook et catalogue de démonstration.
- `README.md` — installation, configuration, démarrage et intégration Stripe.

## Prérequis

- Node.js 20 ou ultérieur
- pnpm pour le frontend
- MongoDB accessible depuis l’API
- Compte Stripe avec clés de test ou de production et endpoint webhook

## 1. Configurer le frontend

Depuis `frontend/`, copiez `.env.example` vers `.env.local` et définissez :

```dotenv
NEXT_PUBLIC_API_URL=http://localhost:5000/api
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_test_...
```

`NEXT_PUBLIC_API_URL` est l’URL de base de l’API et doit inclure le préfixe `/api`. En production, indiquez l’URL HTTPS de votre API Express, par exemple `https://api.votre-domaine.fr/api`.

Installer et démarrer :

```bash
pnpm install
pnpm dev
```

Le frontend démarre par défaut sur `http://localhost:3000`.

## 2. Configurer le backend

Depuis `backend/`, copiez `.env.example` vers `.env` puis renseignez les valeurs réelles :

```dotenv
PORT=5000
MONGODB_URI=mongodb+srv://...
JWT_SECRET=<secret aléatoire long et unique>
STRIPE_SECRET_KEY=sk_test_...
STRIPE_WEBHOOK_SECRET=whsec_...
FRONTEND_URL=http://localhost:3000
```

Ne mettez jamais `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `JWT_SECRET` ou l’URI MongoDB dans le frontend, dans une variable `NEXT_PUBLIC_*`, ni dans Git.

Installer et démarrer l’API :

```bash
npm install
npm run dev
```

L’API écoute sur le port `5000` par défaut. L’endpoint de vérification est `GET /api/health`.

## 3. Charger le catalogue exemple

Avec `MONGODB_URI` configurée dans `backend/.env` :

```bash
npm run seed
```

Le seed utilise des upserts et n’efface pas les produits déjà présents. Il n’ajoute pas d’URL d’image : le frontend affiche une vignette de catégorie tant que vous n’avez pas renseigné `imageUrl` pour vos produits.

## 4. Configurer Stripe

1. Utilisez les clés Stripe de test pendant le développement.
2. Créez un endpoint webhook qui pointe vers `https://<API_HOST>/api/orders/webhook`.
3. Abonnez-le au minimum à `payment_intent.succeeded` et `payment_intent.canceled`.
4. Renseignez le secret de signature du webhook dans `STRIPE_WEBHOOK_SECRET`.
5. En local, configurez Stripe CLI pour transférer les webhooks vers `http://localhost:5000/api/orders/webhook`.

Le webhook doit recevoir le corps brut : `backend/app.js` enregistre la route Stripe avec `express.raw()` **avant** le middleware JSON. Ne changez pas cet ordre. L’API recalcule le montant avec les prix MongoDB et réserve le stock avant de créer le PaymentIntent. Le webhook finalise la commande de façon idempotente.

## Fonctionnalités incluses

- Catalogue dynamique, filtre de catégorie et recherche
- Création de compte et connexion avec mots de passe hachés (bcrypt)
- JWT conservé dans un cookie HttpOnly côté frontend; le navigateur ne reçoit pas le jeton
- Panier persistant côté MongoDB, associé à l’utilisateur connecté
- Validation des identifiants, quantités et stock côté serveur
- Paiement Stripe par Payment Element, avec prix calculé côté serveur
- Commandes par utilisateur et suivi de statut
- Dashboard administrateur : indicateurs de ventes, traitement des commandes et suivi d’expédition
- Gestion sécurisée des produits : création, modification, stock, prix, catégorie, image et disponibilité du catalogue
- Limitation de débit sur les routes de connexion et d’inscription
- En-têtes HTTP de sécurité sur le frontend et Helmet sur l’API

## Routes API

| Méthode | Route | Accès |
|---|---|---|
| GET | `/api/health` | Public |
| GET | `/api/products` | Public |
| POST | `/api/auth/register` | Public, limité en débit |
| POST | `/api/auth/login` | Public, limité en débit |
| GET | `/api/cart` | JWT requis |
| POST | `/api/cart` | JWT requis |
| PUT | `/api/cart/:productId` | JWT requis |
| DELETE | `/api/cart/:productId` | JWT requis |
| POST | `/api/orders/checkout` | JWT requis |
| GET | `/api/orders` | JWT requis |
| GET | `/api/admin/orders` | Admin requis |
| PATCH | `/api/admin/orders/:orderId/status` | Admin requis |
| GET | `/api/admin/products` | Admin requis |
| POST | `/api/admin/products` | Admin requis |
| PUT | `/api/admin/products/:productId` | Admin requis |
| PATCH | `/api/admin/products/:productId/availability` | Admin requis |
| POST | `/api/orders/webhook` | Signature Stripe requise |

## Modèles de données

`User` stocke un nom, un email normalisé et un hash bcrypt. `Product` contient prix, catégorie, stock, URL d’image facultative et état de disponibilité administrable. `Cart` est unique par utilisateur. `Order` conserve les quantités et les prix au moment de la création ainsi que le PaymentIntent Stripe associé.

## Déploiement

Déployez `frontend/` comme application Next.js et `backend/` comme service Node séparé. Configurez les variables d’environnement dans les paramètres de chaque déploiement, autorisez le domaine du frontend via `FRONTEND_URL`, puis définissez `NEXT_PUBLIC_API_URL` sur l’URL publique de l’API avec `/api`. Configurez le webhook Stripe sur le domaine public du backend.

## Remarques

- L’interface affiche des montants en euros et le backend crée les paiements en EUR.
- Le navigateur n’envoie que les identifiants de produits et quantités au checkout; le prix fourni par le client n’est jamais considéré comme fiable.
- Avant la mise en production, configurez les sauvegardes MongoDB, les règles réseau, les domaines HTTPS et le webhook Stripe de production.
