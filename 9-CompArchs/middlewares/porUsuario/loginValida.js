"use strict";

// Imports
import valida from "../../rutasContrs/US-FN-Validar.js";

export default async (req, res, next) => {
	// Variables
	const datos = req.body;
	const submit = true;

	// Averigua si hay errores
	const errores = await valida.login({req, res, datos, submit});

	// Acciones si hay errores de credenciales
	if (errores.hay) {
		// session - guarda la info
		req.session.login = {dataEntry: datos, errores};

		// Redirecciona
		return res.redirect("/usuarios/login");
	}

	// Fin
	return next();
};
