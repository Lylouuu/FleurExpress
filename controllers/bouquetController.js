// Série 3 - Exercice 2 : contrôleur complet de l'entité Bouquet.
// Les routes qui l'appellent sont déclarées dans routes/bouquets.js (objet Router).
const { sequelize, Bouquet, Fleur, BouquetFleur, Like, User, LigneAchat } = require("../models");

const includeFleurs = {
    model: Fleur, as: "fleurs",
    attributes: ["id", "nom", "prixUnitaire"],
    through: { attributes: ["quantite"] },
};

const erreur = (status, message) => Object.assign(new Error(message), { status });

// Utilisateur courant (rempli par le middleware d'authentification)
const utilisateur = (req) => req.user ?? null;

async function idsLikesDe(userId) {
    if (!userId) return new Set();
    const likes = await Like.findAll({ where: { UserId: userId }, attributes: ["BouquetId"] });
    return new Set(likes.map((l) => l.BouquetId));
}

// Mise en forme d'un bouquet pour le front.
// Exercice 3 - Q2 : sans authentification, ni le prix ni le nombre de likes
// (ni le prix des fleurs qui le composent) ne sont envoyés.
function enJson(bouquet, likes, authentifie) {
    const b = bouquet.toJSON();
    if (!authentifie) {
        delete b.prix;
        delete b.nbLikes;
        b.fleurs = (b.fleurs ?? []).map(({ prixUnitaire, ...f }) => f);
        return b;
    }
    return { ...b, likeParMoi: likes.has(bouquet.id) };
}

// Vérifie et normalise la composition : [{ fleurId, quantite }]
async function validerFleurs(fleurs) {
    if (!Array.isArray(fleurs) || fleurs.length === 0) throw erreur(400, "Au moins une fleur est requise");
    const lignes = new Map();
    for (const f of fleurs) {
        const fleurId = parseInt(f?.fleurId, 10);
        const quantite = parseInt(f?.quantite, 10);
        if (!(fleurId > 0) || !(quantite >= 1)) throw erreur(400, "Fleur ou quantité invalide");
        lignes.set(fleurId, (lignes.get(fleurId) ?? 0) + quantite); // même fleur deux fois : on additionne
    }
    const existantes = await Fleur.count({ where: { id: [...lignes.keys()] } });
    if (existantes !== lignes.size) throw erreur(404, "Fleur introuvable");
    return [...lignes].map(([fleurId, quantite]) => ({ fleurId, quantite }));
}

function champsBouquet(body, partiel) {
    const champs = {};
    for (const cle of ["nom", "categorie", "description", "image"]) {
        if (body[cle] !== undefined) champs[cle] = String(body[cle]).trim();
    }
    if (body.prix !== undefined) {
        const prix = Number(body.prix);
        if (!(prix >= 0)) throw erreur(400, "Prix invalide");
        champs.prix = prix;
    }
    if (!partiel) {
        if (!champs.nom) throw erreur(400, "Le nom est requis");
        if (champs.prix === undefined) throw erreur(400, "Le prix est requis");
    }
    return champs;
}

// Crée un bouquet et sa composition (utilisé aussi par la finalisation du back-office)
async function creerBouquetAvecFleurs(champs, fleurs) {
    const compo = await validerFleurs(fleurs);
    return sequelize.transaction(async (t) => {
        const bouquet = await Bouquet.create(champs, { transaction: t });
        await BouquetFleur.bulkCreate(
            compo.map((l) => ({ BouquetId: bouquet.id, FleurId: l.fleurId, quantite: l.quantite })),
            { transaction: t },
        );
        return bouquet;
    });
}

async function trouver(id, options = {}) {
    const bouquet = await Bouquet.findOne({ where: { id, disponible: true }, ...options });
    if (!bouquet) throw erreur(404, "Bouquet introuvable");
    return bouquet;
}

// Met le like de l'utilisateur dans l'état voulu (veutLiker = null : bascule)
// et tient à jour le nombre total de likes du bouquet.
async function definirLike(userId, bouquetId, veutLiker = null) {
    return sequelize.transaction(async (t) => {
        const bouquet = await Bouquet.findOne({ where: { id: bouquetId, disponible: true }, transaction: t });
        if (!bouquet) throw erreur(404, "Bouquet introuvable");
        const where = { UserId: userId, BouquetId: bouquet.id };
        const existant = await Like.findOne({ where, transaction: t });
        const liker = veutLiker ?? !existant;
        if (existant && !liker) {
            await existant.destroy({ transaction: t });
            await bouquet.decrement("nbLikes", { transaction: t });
        } else if (!existant && liker) {
            await Like.create(where, { transaction: t });
            await bouquet.increment("nbLikes", { transaction: t });
        }
        await bouquet.reload({ transaction: t });
        return { likeParMoi: liker, nbLikes: bouquet.nbLikes };
    });
}

// ---------- Actions du contrôleur ----------

// GET /api/bouquets?categorie=...  : bouquets disponibles
async function lister(req, res) {
    const where = { disponible: true };
    if (req.query.categorie) where.categorie = req.query.categorie;
    const [bouquets, likes] = await Promise.all([
        Bouquet.findAll({ where, include: includeFleurs, order: [["id", "ASC"]] }),
        idsLikesDe(utilisateur(req)?.id),
    ]);
    res.json(bouquets.map((b) => enJson(b, likes, Boolean(req.user))));
}

// GET /api/bouquets/:id
async function obtenir(req, res) {
    const bouquet = await trouver(req.params.id, { include: includeFleurs });
    res.json(enJson(bouquet, await idsLikesDe(utilisateur(req)?.id), Boolean(req.user)));
}

// POST /api/bouquets  { nom, categorie, description, image, prix, fleurs: [{ fleurId, quantite }] }
async function creer(req, res) {
    const bouquet = await creerBouquetAvecFleurs(champsBouquet(req.body ?? {}, false), req.body?.fleurs);
    await bouquet.reload({ include: includeFleurs });
    res.status(201).json(bouquet);
}

// PUT /api/bouquets/:id  (champs partiels ; si "fleurs" est fourni, la composition est remplacée)
async function modifier(req, res) {
    const body = req.body ?? {};
    const champs = champsBouquet(body, true);
    const compo = body.fleurs !== undefined ? await validerFleurs(body.fleurs) : null;
    const bouquet = await trouver(req.params.id);
    if (champs.nom === "") throw erreur(400, "Le nom ne peut pas être vide");

    await sequelize.transaction(async (t) => {
        await bouquet.update(champs, { transaction: t });
        if (compo) {
            await BouquetFleur.destroy({ where: { BouquetId: bouquet.id }, transaction: t });
            await BouquetFleur.bulkCreate(
                compo.map((l) => ({ BouquetId: bouquet.id, FleurId: l.fleurId, quantite: l.quantite })),
                { transaction: t },
            );
        }
    });
    await bouquet.reload({ include: includeFleurs });
    res.json(bouquet);
}

// DELETE /api/bouquets/:id
// Un bouquet déjà acheté est seulement retiré de la vente (l'historique des achats le référence).
async function supprimer(req, res) {
    const bouquet = await trouver(req.params.id);
    const dejaAchete = await LigneAchat.count({ where: { BouquetId: bouquet.id } });
    await sequelize.transaction(async (t) => {
        await Like.destroy({ where: { BouquetId: bouquet.id }, transaction: t });
        if (dejaAchete) {
            await bouquet.update({ disponible: false, nbLikes: 0 }, { transaction: t });
        } else {
            await BouquetFleur.destroy({ where: { BouquetId: bouquet.id }, transaction: t });
            await bouquet.destroy({ transaction: t });
        }
    });
    res.json({ ok: true, id: bouquet.id, retireDeLaVente: Boolean(dejaAchete) });
}

// GET /api/bouquets/:id/likes : nombre de likes
async function nombreLikes(req, res) {
    const bouquet = await trouver(req.params.id);
    res.json({ id: bouquet.id, nbLikes: bouquet.nbLikes });
}

// GET /api/bouquets/:id/likeurs : utilisateurs qui ont liké le bouquet
async function likeurs(req, res) {
    const bouquet = await trouver(req.params.id, {
        include: { model: User, as: "likeurs", attributes: ["id", "nomComplet"], through: { attributes: [] } },
    });
    res.json(bouquet.likeurs.map((u) => ({ id: u.id, nomComplet: u.nomComplet })));
}

// POST /api/bouquets/:id/like : like / unlike (bascule) par l'utilisateur courant
async function basculerLike(req, res) {
    res.json(await definirLike(utilisateur(req).id, req.params.id));
}

module.exports = {
    lister, obtenir, creer, modifier, supprimer, nombreLikes, likeurs, basculerLike,
    definirLike, creerBouquetAvecFleurs, includeFleurs,
};
