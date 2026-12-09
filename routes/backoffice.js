// Exercice 1 - Q9 : confection d'un bouquet, brouillon stocké en SESSION
// Exercice 1 - Q10 : le brouillon est aussi sauvegardé en base, rattaché à
// l'employé, pour survivre à la déconnexion (voir routes/auth.js).
const express = require("express");
const path = require("path");
const fs = require("fs");
const multer = require("multer");
const { Bouquet, Fleur, BrouillonBouquet } = require("../models");
const { creerBouquetAvecFleurs } = require("../controllers/bouquetController");
const { requireEmploye } = require("../middlewares/auth");

const router = express.Router();
router.use(requireEmploye);
router.use(async (req, res, next) => { await charger(req); next(); });

const dossierUploads = path.join(__dirname, "..", "public", "uploads");
fs.mkdirSync(dossierUploads, { recursive: true });
const upload = multer({
    storage: multer.diskStorage({
        destination: dossierUploads,
        filename: (req, file, cb) => cb(null, `${Date.now()}-${Math.round(Math.random() * 1e6)}${path.extname(file.originalname).toLowerCase()}`),
    }),
    limits: { fileSize: 5 * 1024 * 1024 },
    fileFilter: (req, file, cb) => cb(null, /^image\/(jpeg|png|webp|gif)$/.test(file.mimetype)),
});

const brouillonVide = () => ({ nom: "", categorie: "", description: "", prix: null, image: null, fleurs: [] });

// Le brouillon en session appartient à un employé : s'il n'y en a pas (ou s'il est
// à un autre employé), on recharge celui sauvegardé en base (Q10).
async function charger(req) {
    if (req.session.brouillonUserId === req.user.id && req.session.brouillon) return;
    const enBase = await BrouillonBouquet.findOne({ where: { UserId: req.user.id } });
    req.session.brouillon = enBase?.donnees ?? brouillonVide();
    req.session.brouillonUserId = req.user.id;
}

function lire(req) {
    return req.session.brouillon;
}

// Écrit le brouillon en session ET en base (Q10)
async function sauvegarder(req, brouillon) {
    req.session.brouillon = brouillon;
    const UserId = req.user.id;
    const existant = await BrouillonBouquet.findOne({ where: { UserId } });
    if (existant) await existant.update({ donnees: brouillon });
    else await BrouillonBouquet.create({ UserId, donnees: brouillon });
}

async function effacer(req) {
    req.session.brouillon = brouillonVide();
    await BrouillonBouquet.destroy({ where: { UserId: req.user.id } });
}

// Brouillon enrichi (prix des fleurs, coût total) pour l'affichage
async function vue(brouillon) {
    const fleurs = await Fleur.findAll({ where: { id: brouillon.fleurs.map((f) => f.fleurId) } });
    const parId = new Map(fleurs.map((f) => [f.id, f]));
    const lignes = brouillon.fleurs
        .filter((l) => parId.has(l.fleurId))
        .map((l) => ({ ...l, nom: parId.get(l.fleurId).nom, prixUnitaire: parId.get(l.fleurId).prixUnitaire }));
    const coutFleurs = lignes.reduce((s, l) => s + l.prixUnitaire * l.quantite, 0);
    return { ...brouillon, fleurs: lignes, coutFleurs };
}

router.get("/brouillon", async (req, res) => {
    res.json(await vue(lire(req)));
});

router.put("/brouillon/infos", async (req, res) => {
    const { nom = "", categorie = "", description = "", prix } = req.body ?? {};
    const p = prix === "" || prix == null ? null : Number(prix);
    if (p !== null && !(p >= 0)) return res.status(400).json({ erreur: "Prix invalide" });
    const b = { ...lire(req), nom: String(nom).trim(), categorie: String(categorie).trim(), description: String(description).trim(), prix: p };
    await sauvegarder(req, b);
    res.json(await vue(b));
});

// Ajoute un genre de fleur (ou augmente sa quantité)
router.post("/brouillon/fleurs", async (req, res) => {
    const fleurId = parseInt(req.body?.fleurId, 10);
    const quantite = parseInt(req.body?.quantite, 10);
    if (!(quantite >= 1)) return res.status(400).json({ erreur: "Quantité invalide" });
    if (!(await Fleur.findByPk(fleurId))) return res.status(404).json({ erreur: "Fleur introuvable" });

    const b = lire(req);
    const fleurs = b.fleurs.map((l) => (l.fleurId === fleurId ? { ...l, quantite: l.quantite + quantite } : l));
    if (!fleurs.some((l) => l.fleurId === fleurId)) fleurs.push({ fleurId, quantite });
    const nouveau = { ...b, fleurs };
    await sauvegarder(req, nouveau);
    res.json(await vue(nouveau));
});

router.delete("/brouillon/fleurs/:fleurId", async (req, res) => {
    const fleurId = parseInt(req.params.fleurId, 10);
    const b = lire(req);
    const nouveau = { ...b, fleurs: b.fleurs.filter((l) => l.fleurId !== fleurId) };
    await sauvegarder(req, nouveau);
    res.json(await vue(nouveau));
});

router.post("/brouillon/image", upload.single("image"), async (req, res) => {
    if (!req.file) return res.status(400).json({ erreur: "Image manquante ou format non accepté (jpeg, png, webp, gif)" });
    const nouveau = { ...lire(req), image: `/uploads/${req.file.filename}` };
    await sauvegarder(req, nouveau);
    res.json(await vue(nouveau));
});

router.delete("/brouillon", async (req, res) => {
    await effacer(req);
    res.json(await vue(brouillonVide()));
});

// Finalisation : création du bouquet en base puis suppression du brouillon
router.post("/brouillon/finaliser", async (req, res) => {
    const b = await vue(lire(req));
    const erreurs = [];
    if (!b.nom) erreurs.push("le nom");
    if (!b.image) erreurs.push("l'image");
    if (b.fleurs.length === 0) erreurs.push("au moins une fleur");
    if (erreurs.length) return res.status(400).json({ erreur: `Il manque : ${erreurs.join(", ")}` });
    if (await Bouquet.findOne({ where: { nom: b.nom } })) {
        return res.status(409).json({ erreur: "Un bouquet porte déjà ce nom" });
    }

    const bouquet = await creerBouquetAvecFleurs({
        nom: b.nom, categorie: b.categorie, description: b.description, image: b.image,
        prix: b.prix ?? b.coutFleurs, // à défaut, prix = coût des fleurs
    }, b.fleurs.map((l) => ({ fleurId: l.fleurId, quantite: l.quantite })));
    await effacer(req);
    res.status(201).json(bouquet);
});

module.exports = router;
