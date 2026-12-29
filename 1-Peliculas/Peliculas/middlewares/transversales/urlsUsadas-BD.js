"use strict";

export default async (req, res, next) => {
	// Si corresponde, interrumpe la función
	if (req.method != "GET") return next();
	if (req.originalUrl.includes("/inactivar-captura/")) return next();
	if (comp.omitirMiddlewsTransv(req)) return next();

	// Motivos para discontinuar la función
	let {originalUrl: ruta} = req;
	if (ruta.includes("/agregar-")) return next(); // saltea, porque se guarda desde la controladora para pasos específicos
	if (ruta == "/consultas") return next(); // saltea, porque redirecciona a "/"
	if (ruta == "/") return next(); // saltea, porque se guarda desde una API dedicada
	if (ruta == "/usuarios/garantiza-login-y-completo") return next(); // saltea, porque es irrelevante

	// Quita el sobrante del 'query' de la ruta
	if (ruta.includes("&")) ruta = ruta.split("&")[0];

	// Obtiene el comentario
	let comentario;
	if (ruta.startsWith("/institucional")) {
		const vista = Object.keys(vistasInstitucs).find((n) => ruta.includes("/" + n));
		if (vista) comentario = vistasInstitucs[vista].titulo;
	}

	// Guarda el registro de navegación
	const {cliente_id} = req.session.cliente;
	const reqHeaders = req.headers["user-agent"];
	await comp.guardaRegistroNavegac({cliente_id, ruta, comentario, reqHeaders});

	// Fin
	return next();
};
