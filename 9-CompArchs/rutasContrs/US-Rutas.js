"use strict";

// Imports
import API from "./US-ControlAPI.js";
import vista from "./US-ControlVista.js";

// Variables
const router = express.Router();

// Middlewares - amOc
import limpiaQuery from "../middlewares/porUsuario/amOcLimpiaQuery.js";
import filtrosAM from "../middlewares/porUsuario/amOcFiltrosAM.js";
import filtrosOC from "../middlewares/porUsuario/amOcFiltrosOC.js";

// Middlewares - login
import limpiaSession from "../middlewares/porUsuario/loginLimpiaSession.js";
import filtrosLogin from "../middlewares/porUsuario/loginFitros.js";
import logout from "../middlewares/porUsuario/logout.js";
import validaLogin from "../middlewares/porUsuario/loginValida.js";

// Middlewares - Particulares
import statusCorrecto from "../middlewares/porUsuario/usStatusCorrecto.js";
import usAltaTerm from "../middlewares/porUsuario/usAltaTerm.js";
import usPenalizaciones from "../middlewares/porUsuario/usPenalizaciones.js";
import multer from "../middlewares/varios/multer.js";

// Middlewares - Consolidados
const validarIdentidad = [statusCorrecto, usAltaTerm, usPenalizaciones];

// APIs
router.post("/api/us-alta-mail/valida", API.altaMail.valida);
router.post("/api/us-valida-login", API.valida.login);
router.post("/api/us-valida-editables", API.valida.editables);
router.post("/api/us-valida-perennes", API.valida.perennes);
router.post("/api/us-olvido-contrasena/valida", API.olvidoContr.valida);
router.get("/api/us-alta-mail/envio-de-mail", API.altaMail.enviaMail);
router.get("/api/us-olvido-contrasena/envio-de-mail", API.olvidoContr.enviaMail);

// Vistas - Sólo visitas
router.get("/alta-mail", limpiaQuery, filtrosLogin, filtrosAM, logout, vista.amOC);
router.get("/olvido-contrasena", limpiaQuery, filtrosLogin, filtrosOC, logout, vista.amOC);
router.get("/envio-exitoso-de-mail", logout, vista.miscelaneas.envioExitoso);
router.get("/envio-fallido-de-mail", logout, vista.miscelaneas.envioFallido);

// Vistas - Editables
router.get("/editables", statusCorrecto, vista.editables.form);
router.post("/editables", statusCorrecto, multer.single("avatar"), vista.editables.guardar);
router.get("/bienvenido-editables", statusCorrecto, vista.editables.bienvenido);

// Vistas - Perennes
router.get("/perennes", validarIdentidad, vista.perennes.form);
router.post("/perennes", validarIdentidad, multer.single("avatar"), vista.perennes.guardar);
router.get("/bienvenido-perennes", validarIdentidad, vista.perennes.bienvenido);

// Vistas - Login
router.get("/garantiza-login-y-completo", vista.loginCompleto);
router.get("/login", limpiaSession, filtrosLogin, logout, vista.login.form);
router.post("/login", filtrosLogin, validaLogin, logout, vista.login.guardar);
router.get("/logout", statusCorrecto, logout, vista.login.logout);

// Fin
export default router;

// Vistas - Rutas RUD
//router.get("/edicion", usAltaTerm, vista.edicion.form);
//router.put("/edicion", usAltaTerm, multer.single("avatar"), vista.edicion.guardar);
