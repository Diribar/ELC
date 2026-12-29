"use strict";

// Imports
import {pathToFileURL} from "url";

// Middlewares
const usRolRevPERL = await importCjs(carpRaiz, "middlewares/porUsuario/usRolRevPERL.js");
const entValida = await importCjs(carpRaiz, "middlewares/porRegistro/entidadValida.js");
const idValido = await importCjs(carpRaiz, "middlewares/porRegistro/idValido.js");
const statusCorrecto = await importCjs(carpRaiz, "middlewares/porRegistro/statusCorrecto.js");
const creadoPorUsuario = await importCjs(carpRaiz, "middlewares/porRegistro/creadoPorUsuario.js");
const motivoNecesario = await importCjs(carpRaiz, "middlewares/porRegistro/motivoNecesario.js");
const comentNecesario = await importCjs(carpRaiz, "middlewares/porRegistro/comentNecesario.js");
const rutaOrigen = await importCjs(carpRaiz, "middlewares/varios/rutaOrigen.js");
const statusCompara = await importCjs(carpRaiz, "middlewares/porRegistro/statusCompara.js");
const permUserReg = await importCjs(carpRaiz, "middlewares/porRegistro/permUserReg.js");
const capturaActivar = await importCjs(carpRaiz, "middlewares/varios/capturaActivar.js");
const capturaInactivar = await importCjs(carpRaiz, "middlewares/varios/capturaInactivar.js");

// Variables
const router = express.Router();
import vista from "./FM-ControlVista.js";
import API from "./FM-ControlAPI.js";

// Middlewares
const m = {
	// Específicos de usuarios
	usAltaTerm: (await import(pathToFileURL(path.join(carpCompUs.mdw, "usAltaTerm.js")).href)).default,
	usAptoInput: (await import(pathToFileURL(path.join(carpCompUs.mdw, "usAptoInput.js")).href)).default,
	usPenalizaciones: (await import(pathToFileURL(path.join(carpCompUs.mdw, "usPenalizaciones.js")).href)).default,
	usRolRevPERL,

	// Específicos del registro
	entValida,
	idValido,
	statusCorrecto,
	creadoPorUsuario,
	motivoNecesario,
	comentNecesario,
	rutaOrigen,
	statusCompara,

	// Temas de captura
	permUserReg,
	capturaActivar,
	capturaInactivar,
};

// Middlewares Consolidados
const get = [m.rutaOrigen];
const entIdValidos = [m.entValida, m.idValido];
const aptoUsuario = [m.usAltaTerm, m.usPenalizaciones, m.usAptoInput];
const aptoCombo = [...aptoUsuario, ...entIdValidos, m.statusCorrecto];
const aptoCRUD = [...aptoCombo, m.statusCompara, m.permUserReg];
const aptoEliminarCreador = [...aptoCombo, m.creadoPorUsuario];
const aptoEliminarTodos = [...aptoCombo, m.statusCompara, m.usRolRevPERL];
const post = [m.capturaInactivar];

// APIs
router.get("/api/fm-obtiene-info-del-be", API.obtieneInfo);
router.get("/api/fm-obtiene-registro", API.obtieneRegistro);

// Vistas - sólo GET
router.get("/eliminado-por-creador/:siglaFam", aptoEliminarCreador, get, vista.form.elimina);
router.get("/eliminado/:siglaFam", aptoEliminarTodos, get, vista.form.elimina);
router.get("/historial/:siglaFam", entIdValidos, get, m.statusCompara, vista.form.historial);

// Vistas - GET + POST
router.get("/inactivar/:siglaFam", aptoCRUD, get, m.capturaActivar, vista.form.motivos);
router.get("/recuperar/:siglaFam", aptoCRUD, get, m.capturaActivar, vista.form.historial);
router.post("/inactivar/:siglaFam", aptoCRUD, m.motivoNecesario, post, vista.inacRecupGuardar);
router.post("/recuperar/:siglaFam", aptoCRUD, m.comentNecesario, post, vista.inacRecupGuardar);

// Fin
export default router;
