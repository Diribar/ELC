"use strict";

export default async (req, res, next) => {
	// Variables
	const {usuario} = req.session;

	// Redirecciona si el usuario está sin login o sin completar
	if (!usuario || !usuario.completadoEn) {
		// Guarda el registro stop
		const {cliente_id} = req.session.cliente;
		const ruta = "stop";
		const reqHeaders = req.headers["user-agent"];
		await comp.guardaRegistroNavegac({cliente_id, ruta, reqHeaders});

		// Redirecciona
		return res.redirect("/usuarios/garantiza-login-y-completo");
	}

	// Fin
	return next();
};
