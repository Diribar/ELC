"use strict";

const usRolRevPERL = await importCjs(carpRaiz, "middlewares/porUsuario/usRolRevPERL.js");
const entValida = await importCjs(carpRaiz, "middlewares/porRegistro/entidadValida.js");
const capturaInactivar = await importCjs(carpRaiz, "middlewares/varios/capturaInactivar.js");

// Variables
const router = express.Router();
import API from "./MS-ControlAPI.js";
import vista from "./MS-ControlVista.js";

// Middlewares
const m = {
	// Específicos de usuarios
	usAltaTerm: (await importCjs(carpCompUs.mdw, "usAltaTerm.js")),
	usAptoInput: (await importCjs(carpCompUs.mdw, "usAptoInput.js")),
	usPenalizaciones: (await importCjs(carpCompUs.mdw, "usPenalizaciones.js")),
	usRolRevPERL,

	// Middlewares - Varios
	entValida,
	capturaInactivar,
};

// Middlewares - Consolidado
const aptoUsuario = [m.usAltaTerm, m.usAptoInput, m.usPenalizaciones];

// APIs
router.get("/api/cmp-horario-inicial", API.horarioInicial);
router.get("/api/cmp-busqueda-rapida", API.busquedaRapida);
router.get("/api/cmp-guarda-url-br", API.guardaUrlBusqRap);
router.get("/api/cmp-bienvenido-aceptado", API.bienvenidoAceptado);
router.get("/api/obtiene-cookies", API.obtieneCookies);

// Vista
router.get("/mantenimiento", aptoUsuario, vista.mantenim);
router.get("/movimientos-del-dia", aptoUsuario, m.usRolRevPERL, vista.navegsDia);

// Redireciona
router.get("/:entidad/inactivar-captura", m.entValida, m.capturaInactivar, vista.redirecciona.urlDeDestino); // inactivar captura

// Información para mostrar en el explorador
router.get("/session", vista.listados.session);
router.get("/cookies", vista.listados.cookies);
router.get("/listados/links", vista.listados.links);
router.get("/listados/personajes", vista.listados.personajes);
router.get("/listados/temas", vista.listados.temas);

// Fin
export default router;
