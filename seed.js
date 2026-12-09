// Exercice 1 - Q7 : insertion de données de test SANS écrasement.
// Chaque insertion passe par findOrCreate : relancer le serveur ne duplique
// rien et ne modifie pas les données existantes.
const bcrypt = require("bcryptjs");
const { sequelize, Fleur, Bouquet, User, BouquetFleur, Like, Achat, LigneAchat } = require("./models");

const FLEURS = [
    { nom: "Rose rouge", description: "Symbole de l'amour passionné.", prixUnitaire: 200 },
    { nom: "Rose blanche", description: "Pureté et élégance.", prixUnitaire: 180 },
    { nom: "Tulipe", description: "Fraîcheur printanière.", prixUnitaire: 150 },
    { nom: "Marguerite", description: "Simplicité et joie.", prixUnitaire: 80 },
    { nom: "Lavande", description: "Parfum apaisant de Provence.", prixUnitaire: 60 },
    { nom: "Lys", description: "Raffinement et noblesse.", prixUnitaire: 250 },
    { nom: "Gypsophile", description: "Feuillage léger de finition.", prixUnitaire: 40 },
];

const USERS = [
    { login: "admin", motDePasse: "admin123", nomComplet: "Amina Employée", role: "employe" },
    { login: "lynda", motDePasse: "lynda123", nomComplet: "Lynda Cliente", role: "client" },
    { login: "karim", motDePasse: "karim123", nomComplet: "Karim Client", role: "client" },
];

const BOUQUETS = [
    {
        nom: "Roses romantiques", categorie: "Passion", prix: 2500,
        description: "Un bouquet raffiné pour célébrer l'amour et les moments précieux.",
        image: "https://images.unsplash.com/photo-1518895949257-7621c3c786d7?auto=format&fit=crop&w=700&q=85",
        fleurs: [["Rose rouge", 10], ["Gypsophile", 5]],
    },
    {
        nom: "Douceur florale", categorie: "Printemps", prix: 2000,
        description: "Une composition lumineuse pour apporter de la joie au quotidien.",
        image: "https://images.unsplash.com/photo-1494972308805-463bc619d34e?auto=format&fit=crop&w=700&q=85",
        fleurs: [["Tulipe", 8], ["Marguerite", 6]],
    },
    {
        nom: "Jardin coloré", categorie: "Célébration", prix: 3000,
        description: "Un mélange de couleurs pour un anniversaire ou une fête.",
        image: "https://images.unsplash.com/photo-1508610048659-a06b669e3321?auto=format&fit=crop&w=700&q=85",
        fleurs: [["Tulipe", 5], ["Marguerite", 5], ["Rose rouge", 4], ["Lavande", 6]],
    },
    {
        nom: "Éclat délicat", categorie: "Élégance", prix: 2800,
        description: "Une création florale élégante pour un cadeau plein de charme.",
        image: "https://images.unsplash.com/photo-1487530811176-3780de880c2d?auto=format&fit=crop&w=700&q=85",
        fleurs: [["Lys", 5], ["Rose blanche", 6], ["Gypsophile", 4]],
    },
];

const LIKES = [["lynda", "Roses romantiques"], ["lynda", "Jardin coloré"], ["karim", "Roses romantiques"]];

const ACHATS = [
    { login: "lynda", date: new Date("2026-02-14T10:00:00Z"), lignes: [["Roses romantiques", 1]] },
    { login: "karim", date: new Date("2026-03-08T15:30:00Z"), lignes: [["Douceur florale", 2], ["Éclat délicat", 1]] },
];

async function seed() {
    const fleurs = {};
    for (const f of FLEURS) {
        [fleurs[f.nom]] = await Fleur.findOrCreate({ where: { nom: f.nom }, defaults: f });
    }

    const users = {};
    for (const u of USERS) {
        const defaults = { ...u, motDePasse: await bcrypt.hash(u.motDePasse, 10) };
        [users[u.login]] = await User.findOrCreate({ where: { login: u.login }, defaults });
    }

    const bouquets = {};
    for (const { fleurs: compo, ...b } of BOUQUETS) {
        const [bouquet] = await Bouquet.findOrCreate({ where: { nom: b.nom }, defaults: b });
        bouquets[b.nom] = bouquet;
        for (const [nomFleur, quantite] of compo) {
            await BouquetFleur.findOrCreate({
                where: { BouquetId: bouquet.id, FleurId: fleurs[nomFleur].id },
                defaults: { quantite },
            });
        }
    }

    for (const [login, nomBouquet] of LIKES) {
        const bouquet = bouquets[nomBouquet];
        const [, cree] = await Like.findOrCreate({ where: { UserId: users[login].id, BouquetId: bouquet.id } });
        if (cree) await bouquet.increment("nbLikes");
    }

    for (const a of ACHATS) {
        await sequelize.transaction(async (t) => {
            const [achat, cree] = await Achat.findOrCreate({
                where: { UserId: users[a.login].id, date: a.date }, transaction: t,
            });
            if (!cree) return;
            let total = 0;
            for (const [nomBouquet, quantite] of a.lignes) {
                const b = bouquets[nomBouquet];
                await LigneAchat.create({ AchatId: achat.id, BouquetId: b.id, quantite, prixUnitaire: b.prix }, { transaction: t });
                total += b.prix * quantite;
            }
            await achat.update({ montantTotal: total }, { transaction: t });
        });
    }

    console.log("Données de test vérifiées / insérées.");
}

module.exports = seed;
