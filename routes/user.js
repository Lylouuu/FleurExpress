// Série 3 - Exercice 3 : Router du contrôleur user
const express = require("express");
const ctrl = require("../controllers/userController");

const router = express.Router();

router.post("/", ctrl.login);        // POST /api/user : authentification
router.post("/login", ctrl.login);   // alias
router.get("/", ctrl.moi);           // utilisateur courant
router.post("/logout", ctrl.logout); // logout

module.exports = router;
