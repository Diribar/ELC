"use strict"; // Muestra carteles que se activan con el acceso al sitio (no se usa con apis)

export default async (req, res, next) => {
	// Si corresponde, interrumpe la función
	if (req.method != "GET") return next();
	if (req.originalUrl.includes("/inactivar-captura/")) return next();
	if (comp.omitirMiddlewsTransv(req)) return next();

	// Variables
	const {cliente} = req.session;
	const {cliente_id} = cliente;
	const esUsuario = cliente_id.startsWith("U");
	const tabla = esUsuario ? "usuarios" : "visitas";
	let informacion;

	// Cartel de novedades
	if (cliente.versPeliculas != version) {
		// Si hubieron novedades, genera la información
		const novs = novsPeliculas.filter((n) => n.version > cliente.versPeliculas); // obtiene las novedades
		if (novs.length)
			informacion = {
				mensajes: novs.map((n) => n.comentario + "."),
				iconos: [variables.vistaEntendido(req.originalUrl)],
				titulo: "Novedad" + (novs.length > 1 ? "es" : "") + " del sitio",
				check: true,
			};

		// Actualiza la versión en la tabla usuario y en la variable usuario
		baseDatos.actualizaPorCondicion(tabla, {cliente_id}, {versPeliculas: version});
		cliente.versPeliculas = version;
	}

	// Fin
	if (informacion) return res.render("CMP-0Estructura", {informacion});
	return next();
};
