"use strict";

export default async (req, res, next) => {
	// Variables
	const {usuario} = req.session;
	const {cliente_id} = req.session.cliente;
	const ruta = "stop";
	const reqHeaders = req.headers["user-agent"];

	// Si no hay usuario, guarda el registro stop y redirecciona
	if (!usuario) {
		await comp.guardaRegistroNavegac({cliente_id, ruta, reqHeaders});
		return res.redirect("/usuarios/garantiza-login-y-completo");
	}

	// Obtiene el statusEsperado
	const {tarea} = comp.partesDelUrl(req);
	const statusEsperado =
		(tarea == "/editables" && usuario.statusRegistro_id == mailValidado_id) ||
		(["/bienvenido-editables", "/perennes"].includes(tarea) && usuario.statusRegistro_id == editable_id) ||
		(tarea == "/bienvenido-perennes" && usuario.statusRegistro_id == perenne_id) ||
		tarea == "/logout";

	// Si el status no es el esperado, guarda el registro stop y redirecciona
	if (!statusEsperado) {
		await comp.guardaRegistroNavegac({cliente_id, ruta, reqHeaders});
		return res.redirect("/usuarios/garantiza-login-y-completo");
	}

	// Fin
	return next();
};

