// Série 3 - Exercices 3 & 4 : Router du contrôleur user
const express = require("express");
const ctrl = require("../controllers/userController");

const router = express.Router();

router.post("/", ctrl.login);        // POST /api/user : authentification
router.post("/login", ctrl.login);   // alias
router.get("/", ctrl.moi);           // utilisateur courant (null si anonyme)
router.get("/me", ctrl.me);          // GET /api/user/me : nomComplet + role depuis le cookie
router.post("/logout", ctrl.logout); // logout

module.exports = router;
