# Fleurs de saison

- `server.js` : back-end Express + Sequelize/SQLite (port 5000)
- `client/` : front-end React + Bootstrap (Vite, port 5173)

## Lancer le projet

```bash
npm install            # à la racine (back-end)
npm run server         # back-end sur http://localhost:5000

cd client
npm install
npm run dev            # front React sur http://localhost:5173
```

Comptes de test : `admin / admin123` (employé), `lynda / lynda123` et `karim / karim123` (clients).

Secret JWT : variable d’environnement `JWT_SECRET` (une valeur de développement est utilisée sinon).

---

## Série 2 – Exercice 2

### Q1 – Like sur un bouquet
- `client/src/data/myBouquets.js` : chaque bouquet a un champ `liked: false`.
- `client/src/components/Bouquet.jsx` : bouton Like / Unlike sur la carte.
- `client/src/App.jsx` (`basculerLike`) : modifie le tableau quand l'utilisateur met ou enlève un like
  (on crée un nouveau tableau avec `map`, pour que React redessine les cartes).

### Q2 – Chargement depuis le back-end
`client/src/components/ChargementBouquets.jsx` est appelé par `App` lors de sa création
(`useEffect` exécuté une fois au montage). Il fait `fetch("/api/bouquets")`, enregistre le tableau
dans `localStorage` (clé `mesBouquets`) et le transmet à `App`.
`App` démarre avec le contenu de `localStorage` ; le tableau statique ne sert que si
`localStorage` est vide.

### Q3 – Envoi du like au back-end
Quand l'utilisateur met un like, `App` envoie `fetch("/like?id=" + id)`.

### Q4 – Comment récupérer l'id du bouquet liké côté back-end ?
L'id est passé dans la **chaîne de requête** (query string) de l'URL : `/like?id=3`.
Express la décode automatiquement dans l'objet `req.query` :

```js
server.get("/like", (req, res) => {
  const id = req.query.id;      // "3" (toujours une chaîne)
  const idNum = Number(id);     // à convertir et valider
  ...
});
```

Autres façons possibles : un paramètre de route (`/like/:id` → `req.params.id`) ou le corps d'une
requête POST (`req.body.id`, avec `express.json()`). Pour une action qui modifie des données,
`POST /api/bouquets/:id/like` est d'ailleurs plus correct qu'un `GET`.

### Q5 – Problème rencontré pour connecter le front au back-end, et solutions
**Problème : CORS (Cross-Origin Resource Sharing).** Le front React tourne sur
`http://localhost:5173` et Express sur `http://localhost:5000`. Le port étant différent, ce sont
deux **origines différentes**. Le navigateur bloque alors la lecture de la réponse :

```
Access to fetch at 'http://localhost:5000/api/bouquets' from origin 'http://localhost:5173'
has been blocked by CORS policy: No 'Access-Control-Allow-Origin' header is present...
```

De plus, en cross-origin le cookie de session n'est pas envoyé par défaut.

**Solutions possibles :**
1. **Proxy du serveur de développement** (solution retenue, `client/vite.config.js`) : le front
   appelle `/api/...` sur sa propre origine et Vite transmet la requête à Express. Le navigateur ne
   voit qu'une seule origine : plus de CORS, et le cookie de session passe.
   (Avec Create React App : `"proxy": "http://localhost:5000"` dans `package.json`.)
2. **Activer CORS côté Express** avec le middleware `cors` :
   ```js
   const cors = require("cors");
   server.use(cors({ origin: "http://localhost:5173", credentials: true }));
   ```
   et côté front `fetch(url, { credentials: "include" })` pour envoyer le cookie.
3. **Servir le build React par Express** en production (`npm run build`, puis
   `server.use(express.static("client/dist"))`) : front et back ont alors la même origine.

---

## Série 3 – Exercice 1 : où trouver chaque question

| Q | Back-end | Front React (`client/src`) |
|---|---|---|
| 1–6 | `models/index.js` (Fleur, Bouquet, User, BouquetFleur, Like, Achat, LigneAchat) | composition affichée sur la carte (`components/Bouquet.jsx`) |
| 7 | `seed.js`, appelé au démarrage dans `server.js` | – |
| 8 | `routes/api.js` (`/api/bouquets`, `/api/bouquets/:id/like`, `/like?id=`, `/api/achats`) | `pages/Accueil.jsx` : like enregistré en base, bouton Commander |
| 9 | `routes/backoffice.js` (brouillon dans `req.session.brouillon`) | `pages/Backoffice.jsx` (`#/backoffice`, réservé aux employés) |
| 10 | `routes/backoffice.js` + `routes/auth.js` (table `BrouillonBouquet`) | voir ci-dessous |

Connexion : `pages/Connexion.jsx` (`#/connexion`).

## Série 3 – Exercice 1, Q10 : reprendre un bouquet après déconnexion
La session est détruite à la déconnexion : un brouillon gardé seulement en session serait perdu.
On enregistre donc **aussi** le brouillon en base, rattaché à l'employé (table `BrouillonBouquet`) :
1. à chaque modification, le brouillon est écrit en session **et** en base (`routes/backoffice.js`) ;
2. à la connexion, le brouillon de l'employé est rechargé dans `req.session.brouillon` (`routes/auth.js`) ;
3. à la finalisation ou à l'abandon, il est supprimé de la session et de la base.

Stocker les sessions en base (`connect-session-sequelize`) ne suffirait pas : une session est liée à
un cookie, pas à l'utilisateur, donc le brouillon ne serait pas retrouvé depuis un autre navigateur.

---

## Série 3 – Exercice 2 : Front-end + contrôleur Bouquet

### Front (`client/src`)
- `auth.js` : `isAuthentificated()` (rend `true` pour le moment) et `whoIsAuthentificated()`
  (rend « Mon Compte »). Mettre `return false` dans `isAuthentificated` pour voir le like grisé.
- `components/Menu.jsx` : l'élément « Mon Compte » a pour intitulé
  `isAuthentificated() ? whoIsAuthentificated() : "Mon Compte"`.
- `components/Bouquet.jsx` : bouton like désactivé (grisé) si l'utilisateur n'est pas authentifié,
  sinon il like / enlève son like ; à côté, le nombre de likes est cliquable.
- `components/Likeurs.jsx` : fenêtre listant les utilisateurs qui ont liké le bouquet.
- Plus de tableau statique : toutes les données viennent du back-end (mises en cache dans localStorage).

### Back : Router + contrôleur (`routes/bouquets.js` → `controllers/bouquetController.js`)

| Méthode | URL | Action |
|---|---|---|
| GET | `/api/bouquets` | lister les bouquets disponibles (`?categorie=` en option) |
| GET | `/api/bouquets/:id` | un bouquet avec sa composition |
| POST | `/api/bouquets` | ajouter un bouquet avec ses fleurs `{ nom, prix, …, fleurs: [{ fleurId, quantite }] }` |
| PUT | `/api/bouquets/:id` | modifier (champs partiels ; `fleurs` remplace la composition) |
| DELETE | `/api/bouquets/:id` | supprimer (un bouquet déjà acheté est seulement retiré de la vente) |
| GET | `/api/bouquets/:id/likes` | nombre de likes |
| GET | `/api/bouquets/:id/likeurs` | utilisateurs qui ont liké |
| POST | `/api/bouquets/:id/like` | like / unlike de l'utilisateur connecté |

---

## Série 3 – Exercice 3 : Authentification, JWT

### Q1 – Authentifier un utilisateur
- Front : `pages/Connexion.jsx` (formulaire login / password). Le submit appelle `POST /api/user`.
  La réponse positive `{ token, user: { nomComplet, … }, likes: { idBouquet: nbLikes }, mesLikes }`
  est stockée dans l'état global Redux (`store.js`, slice `auth`).
- `auth.js` : `isAuthentificated(state)` et `whoIsAuthentificated(state)` consultent maintenant
  l'état Redux ; elles servent de sélecteurs : `useSelector(isAuthentificated)`.
- Back : `routes/user.js` → `controllers/userController.js` (`login`) ; le JWT est signé avec
  `jsonwebtoken` (`middlewares/auth.js`, `creerJeton`), valable 8 h.

### Q2 – Savoir côté back-end que l'utilisateur est authentifié
Le middleware `identifier` (`middlewares/auth.js`) est appliqué à toutes les routes : il lit
`Authorization: Bearer <jwt>`, vérifie la signature, l'expiration et que le jeton n'a pas été
révoqué, puis remplit `req.user`. Les autres routes l'utilisent :
- `GET /api/bouquets` : sans authentification, ni `prix` ni `nbLikes` (ni prix des fleurs) ;
- `GET /api/fleurs` : sans authentification, pas de `prixUnitaire` ;
- likes, likeurs, achats : authentification requise ; ajout / modification / suppression de
  bouquet : employé requis.

### Q3 – fetchData / postData
`client/src/api.js` : l'en-tête `Authorization: Bearer <jwt>` est ajouté seulement si un jeton est
présent dans l'état Redux. Si le serveur répond 401 alors qu'un jeton était envoyé (expiré ou
révoqué), le front se déconnecte et renvoie vers la connexion.

### Q4 – Panier
`pages/Panier.jsx` (slice Redux `panier`, conservé dans localStorage) : « Acheter » envoie
`POST /api/achats` avec la liste des bouquets `{ lignes: [{ bouquetId, quantite }] }` et le JWT.

### Q5 – Logout
Le nom de l'utilisateur dans le menu ouvre un sous-menu avec « Logout » (`components/Menu.jsx`).
- Front : `POST /api/user/logout` puis action Redux `deconnecte` (le jeton est oublié).
- Back : `userController.logout` révoque le JWT (table `JetonRevoques`) : il est refusé ensuite
  même s'il n'a pas encore expiré.

---

## Série 3 – Exercice 4 : Rôles, historique des achats et persistance de la connexion

### Q1 – Attribut `role` sur `User`, seed, JWT et Redux
- `models/index.js` : `User.role` de type `ENUM("client", "employe")`, `allowNull: false`, défaut `"client"`.
- `seed.js` : données de test sans écrasement (`findOrCreate`) avec `admin` (`employe`), `lynda` (`client`) et `karim` (`client`).
- `middlewares/auth.js` (`creerJeton`) : le JWT embarque `{ id, login, nomComplet, role }`.
- `controllers/userController.js` (`login`) : renvoie `{ token, user: { id, login, nomComplet, role }, role, likes, mesLikes }`, stocké dans l'état global Redux (`client/src/store.js`, slice `auth`).

### Q2 – Middleware `requireRole` et codes HTTP
- `middlewares/auth.js` : `requireRole(role)` retourne un middleware Express protégeant une route selon le rôle.
- `routes/bouquets.js` : `POST /api/bouquets`, `PUT /api/bouquets/:id` et `DELETE /api/bouquets/:id` sont protégés par `requireRole("employe")`.
- **Utilisateur non authentifié → `401 Unauthorized`** : l'identité de l'utilisateur n'est pas connue (absence de jeton ou jeton invalide/expiré/révoqué).
- **Utilisateur authentifié sans le rôle exigé → `403 Forbidden`** : le serveur connaît l'identité de l'utilisateur, mais lui refuse l'accès à cette ressource faute de droits suffisants.

### Q3 – Affichage conditionnel côté React
- `client/src/pages/Accueil.jsx` : bouton **« + Ajouter un bouquet »** affiché uniquement si `role === "employe"` (ouvre `components/FormulaireBouquet.jsx`).
- `client/src/components/Bouquet.jsx` : boutons **« Modifier »** et **« Supprimer »** affichés uniquement si `role === "employe"`.
- **Pourquoi React ne suffit pas ?** Le code front-end s'exécute chez le client : l'état Redux ou le DOM peuvent être modifiés dans les DevTools, et n'importe qui peut envoyer directement des requêtes HTTP (`POST`/`PUT`/`DELETE`) à l'API avec `curl`, Postman ou `fetch`. La vraie sécurité doit toujours être appliquée côté serveur (`requireRole`).
- **Comment tester ?** Appeler `POST`, `PUT` ou `DELETE /api/bouquets` directement avec `curl` ou Postman :
  - sans token/cookie → réponse `401` ;
  - avec un compte `client` (`lynda`) → réponse `403` ;
  - avec un compte `employe` (`admin`) → réponse `201` / `200`.

### Q4 – Historique des achats
- `routes/api.js` : `GET /api/achats` (protégée par `requireAuth`) renvoie les achats de `req.user.id` avec `date`, `bouquets` (`nom`, `quantite`, `prixUnitaire`, `sousTotal`) et `total` / `montantTotal` **calculé côté back-end** à partir des lignes d'achat (`quantite * prixUnitaire`).
- `client/src/components/Menu.jsx` : élément **« Mes achats »** dans le sous-menu du nom de l'utilisateur (`#/mes-achats`).
- `client/src/pages/MesAchats.jsx` : affiche l'historique détaillé des achats de l'utilisateur connecté.
- **Un utilisateur peut-il consulter les achats d'un autre ?** **Non.** La requête filtre strictement par `where: { UserId: req.user.id }`, où `req.user.id` provient du JWT vérifié par le serveur (signature cryptographique avec `JWT_SECRET`) et non d'un paramètre envoyé par le client (URL, query ou body).

### Q5 – Cookie `httpOnly` et `/api/user/me`
- `controllers/userController.js` :
  - `login` place le JWT dans un cookie `httpOnly` valable **1 heure** (`maxAge: 60 * 60 * 1000`, `httpOnly: true`, `sameSite: "lax"`, `secure: process.env.NODE_ENV === "production"`).
  - `logout` révoque le JWT et efface le cookie avec `res.clearCookie(...)`.
  - `GET /api/user/me` renvoie `{ nomComplet, role, user, likes, mesLikes }` à partir du cookie (ou `401` si non authentifié).
- `middlewares/auth.js` (`identifier`) : accepte le JWT **soit** dans `Authorization: Bearer <token>`, **soit** dans le cookie `httpOnly` `jwt`.
- `client/src/App.jsx` : appelle `GET /api/user/me` au chargement pour remplir Redux (le JWT n'est plus stocké dans `localStorage`).
- **Configuration `fetch` / CORS :**
  - Côté front : `fetch(url, { credentials: "include" })` (configuré dans `client/src/api.js`).
  - Côté back : en cross-origin, `Access-Control-Allow-Origin` avec l'origine exacte (jamais `*`) et `Access-Control-Allow-Credentials: true` (configuré dans `server.js`, en complément du proxy Vite dans `client/vite.config.js`).
- **Pourquoi `httpOnly` (non lisible par JavaScript) ?** Pour se protéger contre les attaques **XSS** (Cross-Site Scripting) : si un script malveillant est injecté dans la page, il ne peut pas lire le cookie via `document.cookie` ni voler le JWT.
