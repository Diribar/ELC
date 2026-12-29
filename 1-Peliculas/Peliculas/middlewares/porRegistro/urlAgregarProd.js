"use strict";

export default async (req, res, next) => {
	// Variables
	const {cliente_id} = req.session.cliente;
	const {originalUrl: ruta} = req;
	const reqHeaders = req.headers["user-agent"];

	// Guarda el registro de navegación
	await comp.guardaRegistroNavegac({cliente_id, ruta, reqHeaders});

	// Fin
	return next();
};
