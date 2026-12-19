const express = require("express")
const path = require('path')
const session = require("express-session")
const { sequelize, initialiserBase } = require("./models")
const { identifier } = require("./middlewares/auth")
const seed = require("./seed")
const SequelizeStore = require("./sessionStore")

const server = express();

// Exercice 4 - Q5 : autoriser le front React en cross-origin avec les cookies (credentials)
const ORIGINES_AUTORISEES = new Set([
  process.env.CLIENT_ORIGIN || "http://localhost:5173",
  "http://127.0.0.1:5173",
]);
server.use((req, res, next) => {
  const origin = req.headers.origin;
  if (origin && ORIGINES_AUTORISEES.has(origin)) {
    res.setHeader("Access-Control-Allow-Origin", origin);
    res.setHeader("Access-Control-Allow-Credentials", "true");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");
    res.setHeader("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS");
    res.setHeader("Vary", "Origin");
  }
  if (req.method === "OPTIONS") return res.sendStatus(204);
  next();
});

server.use(express.json())
server.use(express.urlencoded({ extended: true }))

// Données de session (utilisateur connecté, brouillon de bouquet - Q9)
server.use(session({
  secret: process.env.SESSION_SECRET || "fleurs-de-saison-secret-dev",
  store: new SequelizeStore(sequelize), // sessions en base : elles survivent aux redémarrages
  resave: false,
  saveUninitialized: false,
  cookie: { httpOnly: true, sameSite: "lax", maxAge: 1000 * 60 * 60 * 8 },
}))

server.use('/css', express.static(path.join(__dirname, 'node_modules/bootstrap/dist/css')))
server.use('/js', express.static(path.join(__dirname, 'node_modules/bootstrap/dist/js')))
server.use('/js', express.static(path.join(__dirname, 'node_modules/jquery/dist')))

server.use(express.static(path.join(__dirname, 'public')))

// API
server.use(identifier) // req.user = utilisateur courant (ou null)
server.use("/api/user", require("./routes/user"))         // contrôleur user (JWT)
server.use("/api/bouquets", require("./routes/bouquets")) // Router + contrôleur Bouquet
server.use("/api/auth", require("./routes/auth")) // ancienne connexion par session (pages HTML de views/)
server.use("/api/backoffice", require("./routes/backoffice"))
const api = require("./routes/api")
server.use("/api", api)
server.get("/like", ...api.routeLikeSerie2) // route de la Série 2, désormais sur la base

// Pages
server.get("/", (req, res) => res.sendFile(path.join(__dirname, 'views/index.html')))
server.get("/connexion", (req, res) => res.sendFile(path.join(__dirname, 'views/connexion.html')))
server.get("/backoffice", (req, res) => {
  if (req.session.user?.role !== "employe") return res.redirect("/connexion")
  res.sendFile(path.join(__dirname, 'views/backoffice.html'))
})

// Erreurs non prévues des routes async (Express 5 les transmet ici)
server.use((err, req, res, next) => {
  if (err.status) return res.status(err.status).json({ erreur: err.message })
  if (err.name === "SequelizeUniqueConstraintError") return res.status(409).json({ erreur: "Ce nom est déjà utilisé" })
  if (err.name === "SequelizeValidationError") return res.status(400).json({ erreur: err.errors.map((e) => e.message).join(", ") })
  console.error(err)
  res.status(500).json({ erreur: "Erreur serveur" })
})

// Q7 : au démarrage, création des tables puis insertion des données de test (sans écrasement)
async function demarrer() {
  await initialiserBase()
  await seed()
  // Express 5 passe l'erreur éventuelle (ex. port déjà utilisé) au callback
  server.listen(5000, (err) => {
    if (err) {
      console.error(err.code === "EADDRINUSE"
        ? "Le port 5000 est déjà utilisé : un autre serveur tourne déjà (fermez-le ou son terminal)."
        : err)
      process.exit(1)
    }
    console.log('Listening on port ' + 5000);
  });
}

demarrer().catch((e) => {
  console.error("Échec du démarrage :", e)
  process.exit(1)
})
