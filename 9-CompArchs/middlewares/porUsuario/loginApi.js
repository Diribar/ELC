"use strict";

export default async (req, res, next) => {
	// Se asegura de que exista el usuario
	if (!req.session.usuario) {
		// Problema 4: Usuario no logueado
		if (!req.cookies || !req.cookies.email) return res.json({mensaje: "Usuario no logueado"});

		// Obtiene el usuario
		const {email} = req.cookies;
		req.session.usuario = await comp.obtieneUsuarioPorMail(email);
	}

	// Fin
	return next();
};

