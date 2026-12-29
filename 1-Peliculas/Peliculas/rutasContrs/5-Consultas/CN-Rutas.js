"use strict";

// Variables
const router = express.Router();
import API from "./CN-ControlAPI.js";
import vista from "./CN-ControlVista.js";

// Middlewares - Específico de consultas
const consultas = await importCjs(carpRaiz, "middlewares/varios/consultas.js");

// API - Obtiene
router.get("/api/cn-obtiene-las-cabeceras-posibles-para-el-usuario", API.obtiene.cabecerasPosibles);
router.get("/api/cn-datos-iniciales", API.obtiene.datosIniciales);
router.get("/api/cn-obtiene-la-cabecera", API.obtiene.cabecera);
router.get("/api/cn-obtiene-las-preferencias", API.obtiene.preferencias);

// API - Cambios en BD
router.get("/api/cn-actualiza-en-usuario-configCons_id", API.cambiosEnBD.actualizaEnUsuarioConfigCons_id);
router.get("/api/cn-crea-una-configuracion", API.cambiosEnBD.creaConfig);
router.get("/api/cn-guarda-una-configuracion", API.cambiosEnBD.guardaConfig);
router.get("/api/cn-elimina-configuracion-de-consulta", API.cambiosEnBD.eliminaConfig);
router.get("/api/cn-guarda-el-layout-en-movims-bd", API.cambiosEnBD.guardaLayoutMovsBD);

// API - Session y Cookie
router.get("/api/cn-guarda-la-configuracion-en-session", API.session.guardaConfig);
router.get("/api/cn-elimina-la-configuracion-en-session", API.session.eliminaConfig);

// API - Resultados
router.get("/api/cn-obtiene-los-resultados", API.resultados);

// Vistas
router.get("/", consultas, vista.consultas);
router.get("/consultas", consultas, vista.redirecciona); // debe estar el middleware
router.get("/inicio", vista.redirecciona);

// Fin
export default router;
