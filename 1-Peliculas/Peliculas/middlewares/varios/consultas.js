"use strict";

// Variables
const procesos = await importCjs(carpRaiz, "rutasContrs/5-Consultas/CN-Procesos.js");

export default async (req, res, next) => {
	// Si la configuración está en la url, toma el valor y redirige para eliminarla
	if (Object.keys(req.query).length) {
		// Acciones varias
		const feedback = await procesos.varios.configCons_url(req, res);
		if (feedback == "loginNeces") return res.redirect("/usuarios/login");

		const ruta = req.protocol + "://" + req.headers.host + req.baseUrl;
		return res.redirect(ruta);
	}

	// Fin
	return next();
};
