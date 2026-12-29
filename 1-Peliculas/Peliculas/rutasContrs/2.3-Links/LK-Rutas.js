"use strict";

const entValida = await importCjs(carpRaiz, "middlewares/porRegistro/entidadValida.js");
const idValido = await importCjs(carpRaiz, "middlewares/porRegistro/idValido.js");
const statusCorrecto = await importCjs(carpRaiz, "middlewares/porRegistro/statusCorrecto.js");
const permUserReg = await importCjs(carpRaiz, "middlewares/porRegistro/permUserReg.js");
const capturaActivar = await importCjs(carpRaiz, "middlewares/varios/capturaActivar.js");
const rutaOrigen = await importCjs(carpRaiz, "middlewares/varios/rutaOrigen.js");

// Variables
const router = express.Router();
import API from "./LK-ControlAPI.js";
import vista from "./LK-ControlVista.js";

// Middlewares
const m = {
	// Específicos de usuarios
	usAltaTerm: (await importCjs(carpCompUs.mdw, "usAltaTerm.js")),
	usAptoInput: (await importCjs(carpCompUs.mdw, "usAptoInput.js")),
	usPenalizaciones: (await importCjs(carpCompUs.mdw, "usPenalizaciones.js")),

	// Middlewares - Específicos del registro
	entValida,
	idValido,
	statusCorrecto,

	// Middlewares - Otros
	permUserReg,
	capturaActivar,
	rutaOrigen,
};

// Middlewares - Consolidados
const entIdValidos = [m.entValida, m.idValido, m.rutaOrigen];
const aptoUsuario = [m.usAltaTerm, m.usPenalizaciones, m.usAptoInput];
const aptoABM = [...entIdValidos, ...aptoUsuario, m.statusCorrecto, m.permUserReg];

// APIs - Links
router.get("/api/lk-valida", API.valida);
router.get("/api/lk-obtiene-provs", API.obtieneProvs);
router.get("/api/lk-obtiene-embeded", API.obtieneEmbededLink);

// APIs - ABM
router.get("/api/lk-guardar", API.guarda);
router.get("/api/lk-inactiva-o-elimina", API.inactivaElimina);
router.get("/api/lk-recuperar", API.recupera);
router.get("/api/lk-deshacer", API.deshace);

// Vistas
router.get("/abm-links/p", aptoABM, m.capturaActivar, vista.abm);
router.get("/mirar/l", entIdValidos, vista.mirarLink);

// Fin
export default router;
