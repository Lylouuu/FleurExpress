// Série 3 - Exercice 2 : Router de l'entité Bouquet -> actions du contrôleur
const express = require("express");
const ctrl = require("../controllers/bouquetController");
const { requireAuth } = require("../middlewares/auth");

const router = express.Router();

router.get("/", ctrl.lister);                       // lister les bouquets disponibles
router.post("/", ctrl.creer);                       // ajouter un bouquet avec ses fleurs
router.get("/:id", ctrl.obtenir);                   // un bouquet
router.put("/:id", ctrl.modifier);                  // modifier un bouquet
router.delete("/:id", ctrl.supprimer);              // supprimer un bouquet
router.get("/:id/likes", ctrl.nombreLikes);         // nombre de likes
router.get("/:id/likeurs", ctrl.likeurs);           // utilisateurs qui ont liké
router.post("/:id/like", requireAuth, ctrl.basculerLike); // like / unlike

module.exports = router;
