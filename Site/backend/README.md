# JoYu Science — Backend API (Render.com)

API Next.js dédiée au paiement **Stripe** intégré, au mailing **Resend** et aux rappels automatiques.

## Endpoints

- `GET /api/health` : Health check Render.com (vérifie la présence des variables Stripe, Resend et Firebase Admin).
- `POST /api/create-payment-intent` : Crée un `PaymentIntent` Stripe pour le paiement par carte intégré sans quitter la page.
- `POST /api/send-email` : Envoie un e-mail transactionnel via Resend.
- `GET /api/cron/reminders` : Envoie les rappels J-7, 48 h et 24 h (protégé par `Authorization: Bearer <CRON_SECRET>`).

## Développement local

```bash
npm install
npm run dev
```

Copiez `.env.example` vers `.env` et renseignez vos clés.

## Déploiement sur Render.com

Le fichier `render.yaml` à la racine du dépôt configure automatiquement le Web Service :
- **Root Directory** : `Site/backend`
- **Build Command** : `npm ci && npm run build`
- **Start Command** : `npm run start`
- **Health Check Path** : `/api/health`

Variables d'environnement à définir dans le tableau de bord Render :
- `RESEND_API_KEY`
- `RESEND_FROM_EMAIL`
- `STRIPE_SECRET_KEY`
- `ALLOWED_ORIGIN` (ex. `https://votre-site.com,http://localhost:5173`)
- `CRON_SECRET`
- `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, `FIREBASE_PRIVATE_KEY` (pour les rappels automatiques)
