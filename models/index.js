// Exercice 1 - Q6 : modèles Sequelize (SGBD SQLite3) et associations
const path = require("path");
const { Sequelize, DataTypes } = require("sequelize");

const sequelize = new Sequelize({
    dialect: "sqlite",
    storage: path.join(__dirname, "..", "database.sqlite"),
    logging: false,
});

// Q2 : une fleur a un nom, une description et un prix unitaire
const Fleur = sequelize.define("Fleur", {
    nom: { type: DataTypes.STRING, allowNull: false, unique: true },
    description: { type: DataTypes.TEXT },
    prixUnitaire: { type: DataTypes.FLOAT, allowNull: false, validate: { min: 0 } },
});

// Q1 + Q4 : un bouquet (infos de la Série 2) avec un nombre total de likes
const Bouquet = sequelize.define("Bouquet", {
    nom: { type: DataTypes.STRING, allowNull: false, unique: true },
    categorie: { type: DataTypes.STRING },
    description: { type: DataTypes.TEXT },
    image: { type: DataTypes.STRING },
    prix: { type: DataTypes.FLOAT, allowNull: false, validate: { min: 0 } },
    nbLikes: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
    // false = retiré de la vente (bouquet supprimé mais déjà acheté : on garde l'historique)
    disponible: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
});

// Q3 : un utilisateur a un login, un mot de passe et un nom complet
const User = sequelize.define("User", {
    login: { type: DataTypes.STRING, allowNull: false, unique: true },
    motDePasse: { type: DataTypes.STRING, allowNull: false }, // haché avec bcrypt
    nomComplet: { type: DataTypes.STRING, allowNull: false },
    role: { type: DataTypes.ENUM("client", "employe"), allowNull: false, defaultValue: "client" },
});

// Q1 : un bouquet assemble plusieurs genres de fleurs, chacun avec un certain nombre
const BouquetFleur = sequelize.define("BouquetFleur", {
    quantite: { type: DataTypes.INTEGER, allowNull: false, validate: { min: 1 } },
});
Bouquet.belongsToMany(Fleur, { through: BouquetFleur, as: "fleurs" });
Fleur.belongsToMany(Bouquet, { through: BouquetFleur, as: "bouquets" });

// Q4 : relation N-N « like » entre utilisateurs et bouquets
const Like = sequelize.define("Like", {});
User.belongsToMany(Bouquet, { through: Like, as: "bouquetsLikes" });
Bouquet.belongsToMany(User, { through: Like, as: "likeurs" });

// Q5 : un utilisateur achète, lors d'une transaction datée, un ou plusieurs bouquets
const Achat = sequelize.define("Achat", {
    date: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
    montantTotal: { type: DataTypes.FLOAT, allowNull: false, defaultValue: 0 },
});
const LigneAchat = sequelize.define("LigneAchat", {
    quantite: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 1, validate: { min: 1 } },
    prixUnitaire: { type: DataTypes.FLOAT, allowNull: false },
});
User.hasMany(Achat, { as: "achats" });
Achat.belongsTo(User);
Achat.belongsToMany(Bouquet, { through: LigneAchat, as: "bouquets" });
Bouquet.belongsToMany(Achat, { through: LigneAchat, as: "achats" });

// Q10 : brouillon de bouquet persistant, rattaché à l'employé
const BrouillonBouquet = sequelize.define("BrouillonBouquet", {
    donnees: { type: DataTypes.JSON, allowNull: false },
});
User.hasOne(BrouillonBouquet, { as: "brouillon", foreignKey: { name: "UserId", unique: true } });
BrouillonBouquet.belongsTo(User);

// Exercice 3 - Q5 : jetons JWT invalidés par un logout (jusqu'à leur expiration)
const JetonRevoque = sequelize.define("JetonRevoque", {
    jti: { type: DataTypes.STRING, allowNull: false, unique: true },
    expires: { type: DataTypes.DATE, allowNull: false },
});

// Création des tables + ajout des colonnes apparues après la création de la base
async function initialiserBase() {
    await sequelize.sync();
    const qi = sequelize.getQueryInterface();
    const colonnes = await qi.describeTable("Bouquets");
    if (!colonnes.disponible) {
        await qi.addColumn("Bouquets", "disponible", { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true });
    }
}

module.exports = { sequelize, initialiserBase, JetonRevoque, Fleur, Bouquet, User, BouquetFleur, Like, Achat, LigneAchat, BrouillonBouquet };
