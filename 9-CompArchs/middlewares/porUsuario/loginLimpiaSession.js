"use strict";

export default async (req, res, next) => {
	// Elimina sessions obsoletas
	delete req.session.altaMail;
	delete req.session.olvidoContr;

	// Garantiza que exista la session de login
	if (!req.session.login || !req.session.login.dataEntry) req.session.login = {dataEntry: {}};

	// Fin
	return next();
};
