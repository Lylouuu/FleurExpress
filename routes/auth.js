const express = require("express");
const bcrypt = require("bcryptjs");
const { User, BrouillonBouquet } = require("../models");

const router = express.Router();

router.post("/login", async (req, res) => {
    const { login, motDePasse } = req.body ?? {};
    const user = login && (await User.findOne({ where: { login } }));
    if (!user || !(await bcrypt.compare(motDePasse ?? "", user.motDePasse))) {
        return res.status(401).json({ erreur: "Login ou mot de passe incorrect" });
    }

    // Nouvel identifiant de session à la connexion (protection contre la fixation de session)
    req.session.regenerate(async (err) => {
        if (err) return res.status(500).json({ erreur: "Erreur de session" });
        req.session.user = { id: user.id, login: user.login, nomComplet: user.nomComplet, role: user.role };

        // Q10 : on recharge dans la session le brouillon sauvegardé en base
        if (user.role === "employe") {
            const brouillon = await BrouillonBouquet.findOne({ where: { UserId: user.id } });
            if (brouillon) req.session.brouillon = brouillon.donnees;
        }
        res.json(req.session.user);
    });
});

router.post("/logout", (req, res) => {
    // Le brouillon est déjà en base (sauvegardé à chaque modification) : on peut détruire la session
    req.session.destroy(() => {
        res.clearCookie("connect.sid");
        res.json({ ok: true });
    });
});

router.get("/me", (req, res) => {
    res.json(req.session.user ?? null);
});

module.exports = router;
