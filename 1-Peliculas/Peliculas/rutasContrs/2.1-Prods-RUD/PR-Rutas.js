"use strict";

import {pathToFileURL} from "url";
const entValida = await importCjs(carpRaiz, "middlewares/porRegistro/entidadValida.js");
const idValido = await importCjs(carpRaiz, "middlewares/porRegistro/idValido.js");
const rutaOrigen = await importCjs(carpRaiz, "middlewares/varios/rutaOrigen.js");
const misDetalleProd = await importCjs(carpRaiz, "middlewares/varios/misDetalleProd.js");
const ordenaCaps = await importCjs(carpRaiz, "middlewares/porRegistro/ordenaCaps.js");
const edicion = await importCjs(carpRaiz, "middlewares/porRegistro/edicionVista.js");
const statusCorrecto = await importCjs(carpRaiz, "middlewares/porRegistro/statusCorrecto.js");
const permUserReg = await importCjs(carpRaiz, "middlewares/porRegistro/permUserReg.js");
const capturaActivar = await importCjs(carpRaiz, "middlewares/varios/capturaActivar.js");
const capturaInactivar = await importCjs(carpRaiz, "middlewares/varios/capturaInactivar.js");

// Variables
const router = express.Router();
import API from "./PR-ControlAPI.js";
import vista from "./PR-ControlVista.js";

// Middlewares
const m = {
	// Específicos de usuarios
	usAltaTerm: (await importCjs(carpCompUs.mdw, "usAltaTerm.js")),
	usAptoInput: (await importCjs(carpCompUs.mdw, "usAptoInput.js")),
	usPenalizaciones: (await importCjs(carpCompUs.mdw, "usPenalizaciones.js")),
	loginApi: (await importCjs(carpCompUs.mdw, "loginApi.js")),

	// Middlewares - Específicos del registro
	entValida,
	idValido,
	rutaOrigen,
	misDetalleProd,
	ordenaCaps,
	edicion,
	statusCorrecto,

	// Middlewares - Temas de captura
	permUserReg,
	capturaActivar,
	capturaInactivar,

	// Middlewares - Otros
	multer: (await import(pathToFileURL(rutaNombreMulter).href)).default,
};

// Middlewares - Consolidados
const get = [m.rutaOrigen];
const entIdValidos = [m.entValida, m.idValido];
const aptoUsuario = [m.usAltaTerm, m.usPenalizaciones, m.usAptoInput];
const aptoCalificar = [...entIdValidos, m.statusCorrecto, ...aptoUsuario];
const aptoOrdenaCaps = [...aptoCalificar, m.permUserReg, m.ordenaCaps];
const aptoEdicion = [...aptoCalificar, m.permUserReg, m.edicion];

// API - Calificaciones
router.get("/api/pr-obtiene-las-calificaciones", API.califics.delProducto);
router.get("/api/pr-calificacion-del-usuario", m.loginApi, API.califics.delUsuarioProducto);
router.get("/api/pr-elimina-la-calificacion", API.califics.elimina);

// API - Preferencias por producto
router.get("/api/pr-obtiene-opciones-de-preferencia", API.prefsDeCampo.obtieneOpciones);
router.get("/api/pr-guarda-la-preferencia-del-usuario", API.prefsDeCampo.guardaLaPreferencia);

// API - Edición
router.get("/api/pr-obtiene-datos-iniciales", API.edicion.datosIniciales);
router.get("/api/pr-valida-edicion-prod", m.loginApi, API.edicion.valida);
router.get("/api/pr-obtiene-original-y-edicion", m.loginApi, API.edicion.obtieneVersionesProd);
router.get("/api/pr-obtiene-variables-rclv", API.edicion.variablesRclv);
router.get("/api/pr-envia-a-req-session", API.edicion.envioParaSession);
router.get("/api/pr-elimina-nueva", API.edicion.eliminaNueva);
router.get("/api/pr-elimina-guardada", m.loginApi, API.edicion.eliminaGuardada);
router.get("/api/pr-obtiene-rclv", API.edicion.obtieneRclv);

// Vistas - GET
router.get("/detalle/p", entIdValidos, get, m.misDetalleProd, m.capturaInactivar, vista.detalle);
router.get("/edicion/p", aptoEdicion, get, m.capturaActivar, vista.edicion.form);
router.get("/ordena-capitulos/p", aptoOrdenaCaps, get, m.capturaActivar, vista.ordenaCaps.enConstruccion);
router.get("/ordena-capitulos/p", aptoOrdenaCaps, get, m.capturaActivar, vista.ordenaCaps.form);
router.get("/califica/p", aptoCalificar, get, vista.califica.form);

// Vistas - POST
router.post("/edicion/p", aptoEdicion, m.multer.single("avatar"), m.capturaInactivar, vista.edicion.guardar);
router.post("/califica/p", aptoCalificar, vista.califica.guardar);

// Fin
export default router;
