// Série 3 - Exercices 3 & 4 : authentification par JWT (cookie httpOnly ou en-tête Authorization)
// Le middleware « identifier » est appliqué à toutes les routes : il lit l'en-tête
// Authorization: Bearer <jwt> ou le cookie httpOnly « jwt », vérifie le jeton et remplit req.user.
const jwt = require("jsonwebtoken");
const { Op } = require("sequelize");
const { JetonRevoque } = require("../models");

const JWT_SECRET = process.env.JWT_SECRET || "fleurs-de-saison-jwt-dev";
const DUREE = "1h";
const NOM_COOKIE = "jwt";
const DUREE_COOKIE_MS = 60 * 60 * 1000; // 1 heure

const optionsCookie = () => ({
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
});

function creerJeton(user) {
    const jti = `${user.id}-${Date.now()}-${Math.random().toString(36).slice(2)}`;
    return jwt.sign(
        { id: user.id, login: user.login, nomComplet: user.nomComplet, role: user.role },
        JWT_SECRET,
        { expiresIn: DUREE, jwtid: jti },
    );
}

function lireCookie(req, nom) {
    const brut = req.headers.cookie;
    if (!brut) return null;
    for (const paire of brut.split(";")) {
        const idx = paire.indexOf("=");
        if (idx === -1) continue;
        if (paire.slice(0, idx).trim() === nom) {
            return decodeURIComponent(paire.slice(idx + 1).trim());
        }
    }
    return null;
}

function jetonDeLaRequete(req) {
    const entete = req.get("Authorization") ?? "";
    if (entete.startsWith("Bearer ")) {
        return { jeton: entete.slice(7).trim(), depuisCookie: false };
    }
    const cookie = lireCookie(req, NOM_COOKIE);
    return cookie ? { jeton: cookie, depuisCookie: true } : { jeton: null, depuisCookie: false };
}

async function identifier(req, res, next) {
    const { jeton, depuisCookie } = jetonDeLaRequete(req);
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
        if (depuisCookie) res.clearCookie(NOM_COOKIE, optionsCookie());
        const chemin = req.originalUrl.split("?")[0].replace(/\/$/, "");
        // Connexion, logout ou vérification /api/user/me avec un vieux jeton : on passe en anonyme
        if (
            (req.method === "POST" && (chemin === "/api/user" || chemin === "/api/user/login" || chemin === "/api/user/logout")) ||
            (req.method === "GET" && (chemin === "/api/user" || chemin === "/api/user/me"))
        ) {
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

// Exercice 4 - Q2 : middleware générique de contrôle de rôle
function requireRole(role) {
    return (req, res, next) => {
        if (!req.user) return res.status(401).json({ erreur: "Connexion requise" });
        if (req.user.role !== role) {
            return res.status(403).json({ erreur: `Accès refusé : rôle « ${role} » requis` });
        }
        next();
    };
}

const requireEmploye = requireRole("employe");

module.exports = {
    identifier,
    requireAuth,
    requireRole,
    requireEmploye,
    creerJeton,
    revoquer,
    NOM_COOKIE,
    DUREE_COOKIE_MS,
    optionsCookie,
};
