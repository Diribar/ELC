"use strict";

// Variables
const router = express.Router();

// Vistas - Relación con la vida
router.get("/", (req, res) => res.redirect(req.url));

// Fin
export default router;
