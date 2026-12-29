"use strict";

export default async (req, res, next) => {
	// Variables
	const {tarea} = comp.partesDelUrl(req);
	const codigo = tarea.includes("alta-mail") ? "altaMail" : "olvidoContr";
	const {email} = req.query;

	// Acciones si existe el mail en el query
	if (email) {
		req.session[codigo] && req.session[codigo].dataEntry
			? (req.session[codigo].dataEntry.email = email) // actualiza sólo el mail
			: (req.session[codigo] = {dataEntry: {email}}); // limpia todo

		req.session.login && req.session.login.dataEntry
			? (req.session.login.dataEntry.email = email) // actualiza sólo el mail
			: (req.session.login = {dataEntry: {email}}); // limpia todo

		// Redirecciona
		return res.redirect(req.originalUrl.split("/?")[0]);
	}
	// Acciones si no existe la session
	else if (!req.session[codigo]) req.session[codigo] = {dataEntry: {}};

	// Fin
	return next();
};
