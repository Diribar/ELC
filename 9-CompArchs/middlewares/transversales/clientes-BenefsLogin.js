"use strict"; // Muestra carteles que se activan con el acceso al sitio (no se usa con apis)

export default async (req, res, next) => {
	// Si corresponde, interrumpe la función
	if (req.method != "GET") return next();
	if (req.originalUrl.includes("/inactivar-captura/")) return next();
	if (comp.omitirMiddlewsTransv(req)) return next();

	// Variables
	const {usuario, cliente} = req.session;
	const {cliente_id} = cliente;
	const esUsuario = cliente_id.startsWith("U");
	const tabla = esUsuario ? "usuarios" : "visitas";
	let informacion;

	// Cartel de beneficios para clientes sin login
	if (!informacion && cliente.diasSinCartelBenefs >= 5 && !usuario) {
		// Opciones si es un usuario
		if (esUsuario)
			informacion = {
				iconos: [
					{...variables.vistaEntendido(req.session.urlActual), autofocus: true},
					{clase: iconos.login + " amarillo", link: "/usuarios/login", titulo: "Ir a login"},
				],
				titulo: "Beneficios de loguearte",
			};
		// Opciones si es una visita
		else
			informacion = {
				iconos: [
					{...variables.vistaEntendido(req.session.urlActual), autofocus: true},
					{clase: iconos.altaUser + " amarillo", link: "/usuarios/alta-mail", titulo: "Crear un usuario"},
				],
				titulo: "Beneficios de crearte un usuario",
			};
		informacion.mensajes = beneficiosLogin;
		informacion.trabajando = true;

		// Actualiza la tabla usuario/visita y la variable cliente
		baseDatos.actualizaPorCondicion(tabla, {cliente_id}, {diasSinCartelBenefs: 0});
		cliente.diasSinCartelBenefs = 0;
	}

	// Fin
	if (informacion) return res.render("CMP-0Estructura", {informacion});
	return next();
};
