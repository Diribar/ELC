"use strict";

export default (req, res, next) => {
	// Desloguea al usuario
	res.clearCookie("email", {...globalThis.dominio});
	delete req.session.usuario;
	if (res.locals && res.locals.usuario) delete res.locals.usuario

	// Fin
	return next();
};

