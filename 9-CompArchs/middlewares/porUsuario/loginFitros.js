"use strict";
import valida from "../../rutasContrs/US-FN-Validar.js";

export default (req, res, next) => {
	// Si se supera el maximo de intentos en el dispositivo, lo avisa y no permite avanzar
	if (req.cookies && req.cookies.intentosLogin && req.cookies.intentosLogin >= maxIntentosCookies) {
		const informacion = {
			titulo: "Login suspendido por 24hs",
			mensajes: valida.accesoSuspendido("realizar el login"),
			iconos: [variables.vistaAnterior(req.session.urlAnterior), variables.vistaConsultas],
		};
		return res.render("CMP-0Estructura", {informacion});
	}

	// Fin
	return next();
};
