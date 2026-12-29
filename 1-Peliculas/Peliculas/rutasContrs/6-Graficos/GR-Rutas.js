"use strict";

import {pathToFileURL} from "url";

// Variables
const router = express.Router();
import API from "./GR-ControlAPI.js";
import vista from "./GR-ControlVista.js";

// Middlewares - Específicos de usuarios
const usAltaTerm = (await import(pathToFileURL(path.join(carpCompUs.mdw, "usAltaTerm.js")).href)).default;
const usRolAutTablEnts = (await import(pathToFileURL(path.join(carpCompUs.mdw, "usRolAutTablEnts.js")).href)).default;
const combinados = [usAltaTerm, usRolAutTablEnts];

// API y Vistas
for (const codigo in graficos) router.get("/api/gr-" + graficos[codigo].url, API[codigo]);
for (const codigo in graficos) router.get("/" + graficos[codigo].url, combinados, vista[codigo]);

// Fin
export default router;
