"use strict";

// Variables
const router = express.Router();
import API from "./IN-ControlAPI.js";
import vista from "./IN-ControlVista.js";

// Middlewares
const contactanos = await importCjs(carpRaiz, "middlewares/varios/contactanos.js");
const revisaVistasInst = await importCjs(carpRaiz, "middlewares/varios/revisaVistasInst.js");

// API
router.get("/api/in-contactanos-valida", API.contactanos.valida);
router.get("/api/in-contactanos-envia-mail", API.contactanos.enviaMail);

// Vistas - se quitó el 'aptoUsuario', para probar la experiencia
// router.get("/contactanos", aptoUsuario, vista.contactanos.form);
router.get("/contactanos", contactanos, vista.contactanos.form);
router.get("/contactanos/envio-exitoso", vista.contactanos.envioExitoso);
router.get("/contactanos/envio-fallido", vista.contactanos.envioFallido);
router.get("/:codigo", revisaVistasInst, vista.institucional); // institucional

// Fin
export default router;
