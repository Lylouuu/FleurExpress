// Série 3 - Exercice 2 : Router de l'entité Bouquet -> actions du contrôleur
// Exercices 3 & 4 : lecture publique (sans prix ni likes si anonyme), likes réservés aux
// utilisateurs authentifiés, création / modification / suppression protégées par requireRole("employe").
const express = require("express");
const ctrl = require("../controllers/bouquetController");
const { requireAuth, requireRole } = require("../middlewares/auth");

const router = express.Router();

router.get("/", ctrl.lister);                                           // lister les bouquets disponibles
router.post("/", requireRole("employe"), ctrl.creer);                   // ajouter un bouquet avec ses fleurs
router.get("/:id", ctrl.obtenir);                                       // un bouquet
router.put("/:id", requireRole("employe"), ctrl.modifier);              // modifier un bouquet
router.delete("/:id", requireRole("employe"), ctrl.supprimer);          // supprimer un bouquet
router.get("/:id/likes", requireAuth, ctrl.nombreLikes);                // nombre de likes
router.get("/:id/likeurs", requireAuth, ctrl.likeurs);                  // utilisateurs qui ont liké
router.post("/:id/like", requireAuth, ctrl.basculerLike);               // like / unlike

module.exports = router;
