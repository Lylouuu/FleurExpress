// Série 3 - Exercices 3 & 4 : contrôleur user (connexion, utilisateur courant, logout)
const bcrypt = require("bcryptjs");
const { User, Bouquet, Like } = require("../models");
const { creerJeton, revoquer, NOM_COOKIE, DUREE_COOKIE_MS, optionsCookie } = require("../middlewares/auth");

const profil = (u) => ({ id: u.id, login: u.login, nomComplet: u.nomComplet, role: u.role });

// Nombre de likes de chaque bouquet + bouquets likés par l'utilisateur
async function infosLikes(userId) {
    const [bouquets, mesLikes] = await Promise.all([
        Bouquet.findAll({ where: { disponible: true }, attributes: ["id", "nbLikes"] }),
        Like.findAll({ where: { UserId: userId }, attributes: ["BouquetId"] }),
    ]);
    return {
        likes: Object.fromEntries(bouquets.map((b) => [b.id, b.nbLikes])),
        mesLikes: mesLikes.map((l) => l.BouquetId),
    };
}

// POST /api/user  { login, motDePasse }
// Exercice 4 - Q1 & Q5 : JWT contenant le rôle, placé dans un cookie httpOnly (1h),
// et rôle renvoyé dans la réponse JSON pour l'état global Redux.
async function login(req, res) {
    const { login, motDePasse, password } = req.body ?? {};
    const user = login && (await User.findOne({ where: { login } }));
    if (!user || !(await bcrypt.compare(motDePasse ?? password ?? "", user.motDePasse))) {
        return res.status(401).json({ erreur: "Login ou mot de passe incorrect" });
    }
    const token = creerJeton(user);
    res.cookie(NOM_COOKIE, token, { ...optionsCookie(), maxAge: DUREE_COOKIE_MS });
    res.json({ token, user: profil(user), role: user.role, ...(await infosLikes(user.id)) });
}

// GET /api/user : utilisateur authentifié par le JWT (null sinon)
async function moi(req, res) {
    res.json(req.user ? { user: req.user, ...(await infosLikes(req.user.id)) } : null);
}

// GET /api/user/me : à partir du cookie httpOnly (ou Authorization), renvoie
// le nom complet et le rôle de l'utilisateur (plus ses infos et les likes).
async function me(req, res) {
    if (!req.user) {
        return res.status(401).json({ erreur: "Non authentifié" });
    }
    res.json({
        nomComplet: req.user.nomComplet,
        role: req.user.role,
        user: req.user,
        ...(await infosLikes(req.user.id)),
    });
}

// POST /api/user/logout : le JWT présenté n'est plus accepté et le cookie est effacé
async function logout(req, res) {
    if (req.jeton) await revoquer(req.jeton);
    res.clearCookie(NOM_COOKIE, optionsCookie());
    req.session?.destroy?.(() => {}); // brouillon de session (back-office) : déjà sauvegardé en base
    res.json({ ok: true });
}

module.exports = { login, moi, me, logout };
