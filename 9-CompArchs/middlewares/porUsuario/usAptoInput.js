"use strict";

// Imports
import procesos from "../../rutasContrs/US-FN-Procesos.js";

export default async (req, res, next) => {
	// Variables
	const usuario = req.session.usuario;
	const vistaEntendido = variables.vistaEntendido(req.session.urlSinLogin);
	let informacion;

	// VERIFICACIÓN 1: Revisa si el usuario tiene el status perenne
	if (usuario.statusRegistro_id != perenne_id) informacion = procesos.infoNoPerenne(req);

	// VERIFICACIÓN 2: Revisa si tiene el rol "Permiso input"
	if (!informacion && !usuario.rol.permInputs)
		informacion = {
			mensajes: [
				"Se te quitó el permiso para ingresar información pública.",
				"Se te debe haber comunicado el motivo vía mail.",
			],
			iconos: [vistaEntendido],
			titulo: "Aviso",
		};

	// Si corresponde, muestra el mensaje
	if (informacion) return res.render("CMP-0Estructura", {informacion});

	// Fin
	return next();
};
