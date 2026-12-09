// Série 3 - Exercice 3 : contrôleur user (connexion, utilisateur courant, logout)
const bcrypt = require("bcryptjs");
const { User, Bouquet, Like } = require("../models");
const { creerJeton, revoquer } = require("../middlewares/auth");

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
// Réponse positive : JWT + nom complet + nombre de likes de chaque bouquet
async function login(req, res) {
    const { login, motDePasse, password } = req.body ?? {};
    const user = login && (await User.findOne({ where: { login } }));
    if (!user || !(await bcrypt.compare(motDePasse ?? password ?? "", user.motDePasse))) {
        return res.status(401).json({ erreur: "Login ou mot de passe incorrect" });
    }
    res.json({ token: creerJeton(user), user: profil(user), ...(await infosLikes(user.id)) });
}

// GET /api/user : utilisateur authentifié par le JWT (null sinon)
async function moi(req, res) {
    res.json(req.user ? { user: req.user, ...(await infosLikes(req.user.id)) } : null);
}

// POST /api/user/logout : le JWT présenté n'est plus accepté
async function logout(req, res) {
    if (req.jeton) await revoquer(req.jeton);
    req.session?.destroy?.(() => {}); // brouillon de session (back-office) : déjà sauvegardé en base
    res.json({ ok: true });
}

module.exports = { login, moi, logout };
