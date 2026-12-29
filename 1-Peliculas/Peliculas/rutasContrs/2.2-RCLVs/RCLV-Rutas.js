"use strict";

import {pathToFileURL} from "url";
const rutaOrigen = await importCjs(carpRaiz, "middlewares/varios/rutaOrigen.js");
const entValida = await importCjs(carpRaiz, "middlewares/porRegistro/entidadValida.js");
const idValido = await importCjs(carpRaiz, "middlewares/porRegistro/idValido.js");
const edicion = await importCjs(carpRaiz, "middlewares/porRegistro/edicionVista.js");
const statusCorrecto = await importCjs(carpRaiz, "middlewares/porRegistro/statusCorrecto.js");
const rclvNoEditable = await importCjs(carpRaiz, "middlewares/porRegistro/rclvNoEditable.js");
const permUserReg = await importCjs(carpRaiz, "middlewares/porRegistro/permUserReg.js");
const capturaActivar = await importCjs(carpRaiz, "middlewares/varios/capturaActivar.js");
const capturaInactivar = await importCjs(carpRaiz, "middlewares/varios/capturaInactivar.js");

// Variables
const router = express.Router();
import API from "./RCLV-ControlAPI.js";
import vista from "./RCLV-ControlVista.js";

// Middlewares
const m = {
	// Específicos de usuarios
	usAltaTerm: (await importCjs(carpCompUs.mdw, "usAltaTerm.js")),
	usAptoInput: (await importCjs(carpCompUs.mdw, "usAptoInput.js")),
	usPenalizaciones: (await importCjs(carpCompUs.mdw, "usPenalizaciones.js")),

	// Middlewares - Específicos del registro
	rutaOrigen,
	entValida,
	idValido,
	edicion,
	statusCorrecto,
	rclvNoEditable,

	// Middlewares - Temas de captura
	permUserReg,
	capturaActivar,
	capturaInactivar,

	// Middlewares - Otros
	multer: (await import(pathToFileURL(rutaNombreMulter).href)).default,
};

// Middlewares - Consolidados
const get = [m.rutaOrigen];
const aptoUsuario = [m.usAltaTerm, m.usPenalizaciones, m.usAptoInput];
const aptoAgregar = [m.entValida, ...aptoUsuario];
const aptoDetalle = [m.entValida, m.idValido, m.capturaInactivar];
const aptoCRUD = [m.entValida, m.idValido, m.statusCorrecto, ...aptoUsuario, m.permUserReg];
const aptoEdicion = [...aptoCRUD, m.edicion, m.rclvNoEditable];

// APIs - Detalle
router.get("/api/rc-datos-iniciales-detalle", API.datosIniciales.detalle);

// APIs - Agregar/Editar
router.get("/api/rc-datos-iniciales-edicion", API.datosIniciales.edicion);
router.get("/api/rc-valida-sector-edicion", API.validaSector);
router.get("/api/rc-registros-con-esa-fecha", API.registrosConEsaFecha);
router.get("/api/rc-prefijos", API.prefijos);
router.get("/api/rc-obtiene-leyenda-nombre", API.obtieneLeyNombre);

// Vistas - Form
router.get("/agregar/r", aptoAgregar, vista.altaEdic.form);
router.get("/detalle/r", get, aptoDetalle, vista.detalle);
router.get("/edicion/r", get, aptoEdicion, m.capturaActivar, vista.altaEdic.form);
router.get("/productos-por-registro/r", m.entValida, vista.prodsPorReg); // busca los rclvs con más cantidad de productos

// Vistas - Post
router.post("/agregar/r", aptoAgregar, m.multer.single("avatar"), vista.altaEdic.guardar);
router.post("/edicion/r", aptoEdicion, m.multer.single("avatar"), m.capturaInactivar, vista.altaEdic.guardar);

// Fin
export default router;
