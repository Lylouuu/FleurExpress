// Identification de l'utilisateur courant : req.user (null si anonyme)
function identifier(req, res, next) {
    req.user = req.session?.user ?? null;
    next();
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

module.exports = { identifier, requireAuth, requireEmploye };
