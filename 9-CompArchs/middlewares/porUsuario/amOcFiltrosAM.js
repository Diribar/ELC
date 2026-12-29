"use strict";
import valida from "../../rutasContrs/US-FN-Validar.js";

export default async (req, res, next) => {
	// Si se supera el maximo de intentos en el dispositivo, lo avisa y no permite avanzar
	if (req.cookies && req.cookies.intentosAltaMail >= maxIntentosCookies) {
		const informacion = {
			titulo: "Alta de Mail suspendida por 24hs",
			mensajes: valida.accesoSuspendido("dar de alta tu mail"),
			iconos: [variables.vistaAnterior("/usuarios/login"), variables.vistaConsultas],
		};
		delete req.session.altaMail;
		return res.render("CMP-0Estructura", {informacion});
	}

	// Fin
	return next();
};
