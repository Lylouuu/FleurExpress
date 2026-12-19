// Routes de l'API (hors bouquets, voir routes/bouquets.js) utilisant la base de données
const express = require("express");
const { sequelize, Bouquet, Fleur, Achat, LigneAchat } = require("../models");
const { requireAuth } = require("../middlewares/auth");
const { definirLike } = require("../controllers/bouquetController");

const router = express.Router();

// Exercice 3 - Q2 : pas de prix si l'utilisateur n'est pas authentifié
router.get("/fleurs", async (req, res) => {
    const attributes = req.user ? undefined : { exclude: ["prixUnitaire"] };
    res.json(await Fleur.findAll({ attributes, order: [["nom", "ASC"]] }));
});

// Achat : body { lignes: [{ bouquetId, quantite }] }
router.post("/achats", requireAuth, async (req, res) => {
    const lignes = req.body?.lignes;
    if (!Array.isArray(lignes) || lignes.length === 0) {
        return res.status(400).json({ erreur: "Au moins un bouquet est requis" });
    }
    try {
        const achat = await sequelize.transaction(async (t) => {
            const achat = await Achat.create({ UserId: req.user.id, date: new Date() }, { transaction: t });
            let total = 0;
            for (const { bouquetId, quantite = 1 } of lignes) {
                const q = parseInt(quantite, 10);
                const bouquet = await Bouquet.findOne({ where: { id: bouquetId, disponible: true }, transaction: t });
                if (!bouquet || !(q >= 1)) throw new Error(`Ligne invalide (bouquet ${bouquetId})`);
                await LigneAchat.create({ AchatId: achat.id, BouquetId: bouquet.id, quantite: q, prixUnitaire: bouquet.prix }, { transaction: t });
                total += bouquet.prix * q;
            }
            return achat.update({ montantTotal: total }, { transaction: t });
        });
        res.status(201).json(achat);
    } catch (e) {
        res.status(400).json({ erreur: e.message });
    }
});

// Exercice 4 - Q4 : historique des achats de l'utilisateur authentifié.
// Le total de chaque achat est calculé côté back-end à partir des lignes d'achat.
router.get("/achats", requireAuth, async (req, res) => {
    const achats = await Achat.findAll({
        where: { UserId: req.user.id },
        include: {
            model: Bouquet,
            as: "bouquets",
            attributes: ["id", "nom", "image"],
            through: { attributes: ["quantite", "prixUnitaire"] },
        },
        order: [["date", "DESC"]],
    });

    const historique = achats.map((achat) => {
        const bouquets = achat.bouquets.map((b) => {
            const quantite = b.LigneAchat.quantite;
            const prixUnitaire = b.LigneAchat.prixUnitaire;
            const sousTotal = quantite * prixUnitaire;
            return {
                id: b.id,
                nom: b.nom,
                image: b.image,
                quantite,
                prixUnitaire,
                sousTotal,
                LigneAchat: { quantite, prixUnitaire },
            };
        });
        const total = bouquets.reduce((somme, l) => somme + l.sousTotal, 0);
        return {
            id: achat.id,
            date: achat.date,
            bouquets,
            total,
            montantTotal: total,
        };
    });

    res.json(historique);
});

// Ancienne route de la Série 2 (GET /like?id=...), reprogrammée sur la base :
// elle enregistre le like (sans le retirer s'il existe déjà).
const routeLikeSerie2 = [requireAuth, async (req, res) => {
    res.json(await definirLike(req.user.id, req.query.id, true));
}];

module.exports = router;
module.exports.routeLikeSerie2 = routeLikeSerie2;
