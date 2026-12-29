"use strict";

// Variables
const router = express.Router();
import vistaMS from "../9-Miscelaneas/MS-ControlVista.js";

// Middlewares - Específicos del registro
const entValidaAnt = await importCjs(carpRaiz, "middlewares/porRegistro/entValidaAnt.js");
const idValidoAnt = await importCjs(carpRaiz, "middlewares/porRegistro/idValidoAnt.js");
const linkIdValidoAnt = await importCjs(carpRaiz, "middlewares/porRegistro/linkIdValidoAnt.js");
const entId = [entValidaAnt, idValidoAnt];

// Vistas
router.get("/abm", entValidaAnt, idValidoAnt, vistaMS.redirecciona.rutasAntiguas);
router.get("/visualizacion", linkIdValidoAnt, vistaMS.redirecciona.rutasAntiguas);

// Fin
export default router;
