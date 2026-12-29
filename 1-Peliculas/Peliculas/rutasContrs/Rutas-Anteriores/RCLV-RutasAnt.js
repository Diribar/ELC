"use strict";

// Variables
const router = express.Router();
import vistaMS from "../9-Miscelaneas/MS-ControlVista.js";

// Middlewares - Específicos del registro
const entValidaAnt = await importCjs(carpRaiz, "middlewares/porRegistro/entValidaAnt.js");
const idValidoAnt = await importCjs(carpRaiz, "middlewares/porRegistro/idValidoAnt.js");

// Vistas - Relación con la vida
router.get("/detalle", entValidaAnt, idValidoAnt, vistaMS.redirecciona.rutasAntiguas);

// Fin
export default router;
