"use strict";
import valida from "../../rutasContrs/US-FN-Validar.js";

export default async (req, res, next) => {
	// Si se supera el maximo de intentos en el dispositivo, lo avisa y no permite avanzar
	if (req.cookies && req.cookies.intentosOlvidoContr >= maxIntentosCookies) {
		const informacion = {
			titulo: "Olvido de Contraseña suspendido por 24hs",
			mensajes: valida.accesoSuspendido("enviarte una contraseña nueva"),
			iconos: [variables.vistaAnterior("/usuarios/login"), variables.vistaConsultas],
		};
		delete req.session.olvidoContr;
		return res.render("CMP-0Estructura", {informacion});
	}

	// Fin
	return next();
};
