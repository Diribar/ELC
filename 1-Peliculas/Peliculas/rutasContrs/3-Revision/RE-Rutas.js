"use strict";

// Imports
import {pathToFileURL} from "url";

// Variables
import API from "./RE-ControlAPI.js";
import cambioStatus from "./RE-ControlStatus.js";
import vista from "./RE-ControlVista.js";
import vistaRclv from "../2.2-RCLVs/RCLV-ControlVista.js";
import vistaFM from "../2.0-Familias/FM-ControlVista.js";
const router = express.Router();

// Middlewares particulares
const m = {
	// Específicos de usuarios
	usAltaTerm: (await import(pathToFileURL(path.join(carpCompUs.mdw, "usAltaTerm.js")).href)).default,
	usAptoInput: (await import(pathToFileURL(path.join(carpCompUs.mdw, "usAptoInput.js")).href)).default,
	usPenalizaciones: (await import(pathToFileURL(path.join(carpCompUs.mdw, "usPenalizaciones.js")).href)).default,
	usRolAutTablEnts: (await import(pathToFileURL(path.join(carpCompUs.mdw, "usRolAutTablEnts.js")).href)).default,
	loginApi: (await import(pathToFileURL(path.join(carpCompUs.mdw, "loginApi.js")).href)).default,
	usRolRevPERL: (await import("../../middlewares/porUsuario/usRolRevPERL.js")).default,
	usRolRevLinks: (await import("../../middlewares/porUsuario/usRolRevLinks.js")).default,

	// Específicos del registro
	entValida: (await import("../../middlewares/porRegistro/entidadValida.js")).default,
	idValido: (await import("../../middlewares/porRegistro/idValido.js")).default,
	rutaOrigen: (await import("../../middlewares/varios/rutaOrigen.js")).default,
	statusCorrecto: (await import("../../middlewares/porRegistro/statusCorrecto.js")).default,
	statusCompara: (await import("../../middlewares/porRegistro/statusCompara.js")).default,
	edicionAPI: (await import("../../middlewares/porRegistro/edicionAPI.js")).default,
	edicionVista: (await import("../../middlewares/porRegistro/edicionVista.js")).default,
	prodSinRclvAprob: (await import("../../middlewares/porRegistro/prodSinRclvAprob.js")).default,
	linksEnSemana: (await import("../../middlewares/porRegistro/linksEnSemana.js")).default,
	linkAltaBaja: (await import("../../middlewares/porRegistro/linkAltaBaja.js")).default,
	motivoNecesario: (await import("../../middlewares/porRegistro/motivoNecesario.js")).default,
	motivoOpcional: (await import("../../middlewares/porRegistro/motivoOpcional.js")).default,

	// Temas de captura
	permUserReg: (await import("../../middlewares/porRegistro/permUserReg.js")).default,
	capturaActivar: (await import("../../middlewares/varios/capturaActivar.js")).default,
	capturaInactivar: (await import("../../middlewares/varios/capturaInactivar.js")).default,

	// Middlewares - Otros
	multer: (await import(pathToFileURL(rutaNombreMulter).href)).default,
};

// Middlewares - Consolidados GET
const get = [m.capturaActivar, m.rutaOrigen];
const entIdValidos = [m.entValida, m.idValido];
const aptoUsuario = [m.usAltaTerm, m.usPenalizaciones, m.usAptoInput];
const combo = [...entIdValidos, ...aptoUsuario, m.permUserReg, m.usRolRevPERL];
const aptoCrud = [...combo, m.statusCorrecto];
const correcs = [...combo, m.statusCompara];
const aptoEdicion = [...aptoCrud, m.edicionVista];
const abmLinks = [...aptoCrud, m.linksEnSemana, m.usRolRevLinks];
const post = [m.capturaInactivar];

// APIs - Tablero
router.get("/api/re-actualiza-visibles", API.actualizaVisibles);

// APIs - Producto y Rclv
router.get("/api/re-motivo-generico", API.obtieneMotivoGenerico);
router.get("/api/re-edicion-aprob-rech", m.loginApi, m.edicionAPI, API.edicAprobRech);

// APIs- Links
router.get("/api/re-edicion-link", m.loginApi, m.edicionAPI, API.edicAprobRech);
router.get("/api/lk-aprob-inactivo", m.loginApi, m.linkAltaBaja, API.aprobInactivo);

// Vistas - GET
router.get("/tablero", aptoUsuario, m.usRolAutTablEnts, vista.tableroControl);
router.get("/alta/p/:entidad", aptoCrud, get, m.prodSinRclvAprob, vista.form.altaProd);
router.get("/alta/r/:entidad", aptoCrud, get, vistaRclv.altaEdic.form);
router.get("/rechazar/:entidad", aptoCrud, get, vistaFM.form.motivos);
router.get("/inactivar/:entidad", aptoCrud, get, m.statusCompara, vistaFM.form.historial);
router.get("/recuperar/:entidad", aptoCrud, get, m.statusCompara, vistaFM.form.historial);
router.get("/solapamiento/r/:entidad", aptoCrud, get, vistaRclv.altaEdic.form);
router.get("/cambiar-el-motivo/:entidad", correcs, get, m.statusCorrecto, vista.form.cambiarMotivo);
router.get("/unificar-status/:entidad", correcs, get, vista.form.unificaStatus);
router.get("/avatar/:entidad", aptoEdicion, get, vista.form.avatar);
router.get("/edicion/:entidad", aptoEdicion, get, vista.form.edicion); // no es un form
router.get("/abm-links/p/:entidad", abmLinks, get, vista.form.links); // no es un form

// Vistas - POST
router.post("/alta/p/:entidad", aptoCrud, post, m.prodSinRclvAprob, cambioStatus);
router.post("/alta/r/:entidad", aptoCrud, post, m.multer.single("avatar"), cambioStatus);
router.post("/rechazar/:entidad", aptoCrud, post, m.motivoNecesario, cambioStatus);
router.post("/inactivar/:entidad", aptoCrud, post, cambioStatus);
router.post("/recuperar/:entidad", aptoCrud, post, cambioStatus);
router.post("/avatar/:entidad", aptoEdicion, post, m.motivoOpcional, vista.guardar.avatar);
router.post("/solapamiento/r/:entidad", aptoCrud, post, vista.guardar.solapam);
router.post("/cambiar-el-motivo/:entidad", correcs, post, m.statusCorrecto, m.motivoNecesario, vista.guardar.cambiarMotivo);
router.post("/unificar-status/:entidad/con-entidad", correcs, post, vista.guardar.unificaStatus.conEntidad);
router.post("/unificar-status/:entidad/con-historial", correcs, post, vista.guardar.unificaStatus.conHistorial);

// Fin
export default router;
