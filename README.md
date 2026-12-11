# Orderly Web (`foguem-test-frontend`)

Interface Next.js (App Router) + TypeScript strict pour l'application Orderly : catalogue public paginé, panier, validation de commande, suivi/annulation des commandes et espace d'administration.

## Choix techniques principaux

- **Session sécurisée par cookie `httpOnly`** : les routes `/api/session/login`, `/api/session/register`, `/api/session/logout` et `/api/session/me` stockent le JWT dans un cookie `httpOnly` (`SameSite=Lax`). Le proxy `/api/proxy/[...path]` ajoute l'en-tête `Authorization: Bearer` côté serveur ; le jeton n'est jamais exposé au JavaScript navigateur (`localStorage`).
- **Expiration de session** : `middleware.ts` protège `/checkout`, `/orders` et `/admin/*` et redirige vers `/login?expired=1` si le jeton est expiré. Toute réponse `401` de l'API efface le cookie et redirige vers `/login`.
- **Panier local** : géré via Zustand (`localStorage`), librement accessible aux visiteurs avant connexion puis conservé au retour sur `/checkout`.
- **Statuts numériques** : table de correspondance centralisée (`src/lib/order-status.ts`) et composant `<OrderStatusBadge />` (`200` Pending, `300` Paid, `400` Cancelled).

## Variables d'environnement

Copier `.env.example` vers `.env.local` :

- `API_BASE_URL` : URL du backend Spring Boot (défaut `http://localhost:8080`, utilisée uniquement côté serveur par les routes API Next.js)

## Lancement

```bash
npm install
npm run dev
```

Application accessible sur `http://localhost:3000`.

## Scripts utiles

- `npm run dev` : serveur de développement
- `npm run build` : build de production Next.js
- `npm run lint` : vérification ESLint
- `npm test` : tests unitaires Vitest (`OrderStatusBadge`, `CancelOrderDialog`)

## Pages disponibles

- `/products` et `/products/[id]` : catalogue public paginé, recherche par nom, filtres prix min/max, tri
- `/login`, `/register` : connexion et inscription client (avec sélection de région)
- `/cart` et `/checkout` : gestion du panier et confirmation de commande (connexion requise)
- `/orders` : « My Orders » avec détail et modale d'annulation (`PENDING` uniquement)
- `/admin/products` : CRUD produits + export Excel / PDF
- `/admin/orders` : liste filtrable (statut, région, dates, montant, recherche), menu 3 points (Validate / Cancel / View details), export Excel / PDF
- `/admin/users` : liste et recherche des utilisateurs, suppression douce, export Excel / PDF
