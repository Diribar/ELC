"use strict";

// Variables
const router = express.Router();
import vistaMS from "../9-Miscelaneas/MS-ControlVista.js";

// Middlewares - Específicos del registro
const entValidaAnt = await importCjs(carpRaiz, "middlewares/porRegistro/entValidaAnt.js");
const idValidoAnt = await importCjs(carpRaiz, "middlewares/porRegistro/idValidoAnt.js");

// Middlewares - Consolidados
const entId = [entValidaAnt, idValidoAnt];

// Vistas
router.get("/detalle", entId,  vistaMS.redirecciona.rutasAntiguas);
router.get("/edicion", entId, vistaMS.redirecciona.rutasAntiguas);
router.get("/calificar", entId, vistaMS.redirecciona.rutasAntiguas);

// Fin
export default router;
