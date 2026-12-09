// Série 3 - Exercice 3 : authentification par JWT.
// Le middleware « identifier » est appliqué à toutes les routes : il lit l'en-tête
// Authorization: Bearer <jwt>, vérifie le jeton et remplit req.user. Les autres
// routes savent ainsi si l'utilisateur est déjà authentifié (req.user non nul).
const jwt = require("jsonwebtoken");
const { Op } = require("sequelize");
const { JetonRevoque } = require("../models");

const JWT_SECRET = process.env.JWT_SECRET || "fleurs-de-saison-jwt-dev";
const DUREE = "8h";

function creerJeton(user) {
    const jti = `${user.id}-${Date.now()}-${Math.random().toString(36).slice(2)}`;
    return jwt.sign(
        { id: user.id, login: user.login, nomComplet: user.nomComplet, role: user.role },
        JWT_SECRET,
        { expiresIn: DUREE, jwtid: jti },
    );
}

function jetonDeLaRequete(req) {
    const entete = req.get("Authorization") ?? "";
    return entete.startsWith("Bearer ") ? entete.slice(7).trim() : null;
}

async function identifier(req, res, next) {
    const jeton = jetonDeLaRequete(req);
    if (!jeton) {
        // Pas de JWT : anonyme (ou session des anciennes pages HTML de views/)
        req.user = req.session?.user ?? null;
        return next();
    }
    try {
        const p = jwt.verify(jeton, JWT_SECRET);
        if (await JetonRevoque.findOne({ where: { jti: p.jti } })) throw new Error("révoqué");
        req.user = { id: p.id, login: p.login, nomComplet: p.nomComplet, role: p.role };
        req.jeton = p;
        next();
    } catch {
        // Connexion (POST /api/user) avec un vieux jeton : on la laisse passer en anonyme
        const chemin = req.originalUrl.split("?")[0].replace(/\/$/, "");
        if (req.method === "POST" && (chemin === "/api/user" || chemin === "/api/user/login")) {
            req.user = null;
            return next();
        }
        // Jeton expiré, invalide ou déconnecté : le front doit se déconnecter
        res.status(401).json({ erreur: "Session expirée, veuillez vous reconnecter" });
    }
}

async function revoquer(payload) {
    await JetonRevoque.findOrCreate({
        where: { jti: payload.jti },
        defaults: { expires: new Date(payload.exp * 1000) },
    });
    await JetonRevoque.destroy({ where: { expires: { [Op.lt]: new Date() } } }); // ménage
}

function requireAuth(req, res, next) {
    if (!req.user) return res.status(401).json({ erreur: "Connexion requise" });
    next();
}

function requireEmploye(req, res, next) {
    if (!req.user) return res.status(401).json({ erreur: "Connexion requise" });
    if (req.user.role !== "employe") return res.status(403).json({ erreur: "Réservé aux employés" });
    next();
}

module.exports = { identifier, requireAuth, requireEmploye, creerJeton, revoquer };
