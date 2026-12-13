# Orderly Web (`foguem-test-frontend`)

Interface Next.js (App Router) + TypeScript strict pour l'application Orderly : catalogue public paginé, panier, validation de commande, suivi/annulation des commandes et espace d'administration.

## Choix techniques principaux

- **Session sécurisée par cookie `httpOnly`** : les routes `/api/session/login`, `/api/session/register`, `/api/session/logout` et `/api/session/me` stockent le JWT dans un cookie `httpOnly` (`SameSite=Lax`). Le proxy `/api/proxy/[...path]` ajoute l'en-tête `Authorization: Bearer` côté serveur ; le jeton n'est jamais exposé au JavaScript navigateur (`localStorage`).
- **Expiration de session** : `middleware.ts` protège `/checkout`, `/orders` et `/admin/*` et redirige vers `/login?expired=1` si le jeton est expiré. Toute réponse `401` de l'API efface le cookie et redirige vers `/login`.
- **Panier local** : géré via Zustand (`localStorage`), librement accessible aux visiteurs avant connexion puis conservé au retour sur `/checkout`.
- **Statuts numériques** : table de correspondance centralisée (`src/lib/order-status.ts`) et composant `<OrderStatusBadge />` (`200` Pending, `300` Paid, `400` Cancelled).
- **Architecture `models/` + `services/` + Toasts** :
  - `src/models/` : modèles TypeScript fidèles aux entités et DTOs backend (`auth`, `product`, `order`, `user`, `common`).
  - `src/services/` : couche d'appels API (`authService`, `productService`, `orderService`, `userService`) et notifications globales (`toastService` + `<Toaster />`).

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

- `/products` et `/products/[id]` : catalogue public paginé avec images Cloudinary, recherche par nom, filtres prix min/max + presets, disponibilité (`In stock only`), tri
- `/login`, `/register` : connexion et inscription client (avec sélection de région)
- `/cart` et `/checkout` : gestion du panier et confirmation de commande (connexion requise)
- `/orders` : « My Orders » avec détail et modale d'annulation (`PENDING` uniquement)
- `/admin/products` : CRUD produits avec upload d'image Cloudinary + export Excel / PDF
- `/admin/orders` : liste filtrable (statut, région, dates, montant, recherche), menu 3 points (Validate / Cancel / View details), export Excel / PDF
- `/admin/users` et `/admin/users/[id]` : liste, recherche, détail/édition et gestion des autorisations par utilisateur, suppression douce, export Excel / PDF

## Comptes de démonstration

| Rôle | Email | Mot de passe |
|---|---|---|
| `ADMIN` | `admin@orderly.local` | Valeur de `ADMIN_PASSWORD` dans le `.env` backend (modifiable via `scripts/seed-admin.ps1`) |
| `CLIENT` | `alice@orderly.local` | `Client123!` (créé via `scripts/seed-mock-data.ps1` backend) |
| `CLIENT` | `bob@orderly.local` | `Client123!` (créé via `scripts/seed-mock-data.ps1` backend) |

## CI (GitHub Actions)

[`.github/workflows/ci.yml`](.github/workflows/ci.yml) exécute `npm ci`, `npm test`, `npm run lint` et `npm run build` à chaque `push` / `pull_request` sur `main`.

## Documentation associée

Le dépôt est autonome, mais la documentation de **projet** (non versionnée, elle
vit à la racine du dossier parent) est à lire en complément :

- `../docs/architecture.md` — vue d'ensemble + schémas Mermaid des deux dépôts
- `../docs/dashboard.md` — fonctionnement et requêtes du tableau de bord
- `../docs/notifications.md` — toasts, bannières, alertes
- `../docs/pitch-15min.md` — script de présentation

---

## Ce qui n'est pas terminé (volontaire ou en attente)

| Élément | État | Impact |
|---|---|---|
| Notifications temps réel (SSE/WebSocket) | non implémenté | l'utilisateur doit recharger pour voir une nouvelle alerte |
| Boîte de notifications persistante | non implémenté | pas d'historique « marqué comme lu » |
| Rate limiting sur `/login` et `/register` | non implémenté | brute-force possible (dette côté back aussi) |
| Pages `error.tsx` / `loading.tsx` / `not-found.tsx` | absentes | une erreur non rattrapée affiche l'écran d'erreur par défaut de Next, sans lien de retour |
| Optimisation des images (`next/image`) | non faite | `<img>` brut + `eslint-disable` : pas de lazy-load ni de redimensionnement |
| Workflow CI racine du projet | obsolète | pointe vers `backend/` et `frontend/` qui n'existent plus (voir analyse ci-dessous) |

---

## Analyse du projet — ce qui manque

> Bilan honnête, classé par axe. Chaque ligne est vérifiable dans le code.

### 🟢 Ce qui est déjà solide

- **Clarté** : README complet, `src/models` miroir exact des DTO backend,
  services découplés des composants, table de statuts centralisée
  (`lib/order-status.ts`) — aucun `300` en dur dans les composants.
- **Robustesse** : le token n'est jamais exposé au JS (cookie `httpOnly` +
  proxy serveur), double garde middleware + `RouteGuard`, erreurs API
  normalisées (`ApiClientError`) avec `ErrorBanner` + retry, états
  `loading/empty/error` gérés sur les listes.
- **Maintenance** : ESLint + Prettier, tests Vitest sur les pièces à risque
  (badge de statut, dialogue d'annulation, service de toasts), CI sur `main`.

### 🔴 À corriger en priorité

| # | Problème | Axe | Pourquoi c'est grave | Correction |
|---|---|---|---|---|
| 1 | **Racine du projet obsolète** : `README.md`, `docker-compose.yml`, `.env.example` et `.github/workflows/ci.yml` décrivent encore **MongoDB** et des dossiers `backend/` / `frontend/` inexistants | **Clarté / Maintenance** | un nouveau développeur (ou un jury) suit une doc qui ne marche pas | supprimer ou réécrire les 4 fichiers racine |
| 2 | **La documentation n'est versionnée nulle part** : la racine n'est **pas** un dépôt git → `docs/` (architecture, dashboard, notifications, pitch) n'est suivi par aucun repository | **Maintenance** | tout peut être perdu, aucune trace de qui a changé quoi | mettre `docs/` dans un dépôt (racine en git, ou copier dans un des deux dépôts) |
| 3 | **`apiFetch` n'a aucun timeout** : pas d'`AbortController` | **Robustesse** | si le backend se bloque, le `Skeleton` s'affiche **indéfiniment**, aucune erreur n'apparaît | `AbortSignal.timeout(15000)` + message « le serveur ne répond pas » |
| 4 | **Aucun `error.tsx` / `not-found.tsx`** dans `src/app` | **Robustesse / UX** | page blanche ou stack trace Next en production sur une erreur inattendue | ajouter `app/error.tsx`, `app/not-found.tsx` |
| 5 | **CI qui ne vérifie pas tout** : `format:check` existe dans `package.json` mais **n'est pas lancé** dans le workflow | **Maintenance** | le formatage peut dériver sans que la CI échoue | ajouter une étape `npm run format:check` |

### 🟡 Dette à planifier

| # | Problème | Axe | Correction |
|---|---|---|---|
| 6 | **Couverture de tests faible** : 3 fichiers de tests (badge, dialogue, toasts) ; aucun test de `services/*`, `api-client`, `middleware`, ni de page | **Robustesse** | tester `api-client` (401 → redirection) et `middleware` (redirections) en priorité |
| 7 | **Pas de security headers** : `next.config.ts` ne définit aucune en-tête (CSP, `X-Frame-Options`, `Referrer-Policy`) | **Robustesse** | ajouter un bloc `headers()` dans `next.config.ts` |
| 8 | **Pas de cache HTTP** : `cache: 'no-store'` sur tous les appels, y compris le catalogue public | **Performance** | `revalidate` sur `GET /products` côté proxy, ou `SWR`-like côté client |
| 9 | **Images non optimisées** : `<img>` au lieu de `next/image` (Cloudinary supporte les transformations d'URL) | **Performance** | basculer sur `next/image` + `remotePatterns` déjà configuré |
| 10 | **Noms de dépôt** `foguem-test-*` alors que le produit s'appelle **Orderly** | **Clarté** | renommer ou documenter la correspondance en tête de README |
| 11 | **Types dupliqués à la main** entre `src/models` et les DTO Java | **Maintenance** | générer les types depuis le schéma OpenAPI (`/api/v1/api-docs`) |

