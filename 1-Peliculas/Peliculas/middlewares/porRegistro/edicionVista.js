"use strict";

const procsRE = await importCjs(carpRaiz, "rutasContrs/3-Revision/RE-Procesos.js");

export default async (req, res, next) => {
	// Variables
	const {baseUrl, tarea, siglaFam, entidad} = comp.partesDelUrl(req);
	const {id, edicId} = req.query;
	const entEdic = comp.obtieneDesdeEntidad.entEdic(entidad);
	const revision = baseUrl == "/revision";
	let {origen} = req.query;
	let informacion;

	// Acciones en caso de que no exista el 'edicId' en el url
	if (!edicId) {
		// Variables
		const campo_id = comp.obtieneDesdeEntidad.campo_id(entidad);
		const cola = "/?id=" + id + "&origen=" + (origen || "TE");
		const vistaAnterior = variables.vistaAnterior("/" + entidad + "/inactivar-captura" + cola);
		let edicion;

		// Mensaje si es revisión y no existe una edición
		if (revision) {
			edicion = await baseDatos.obtienePorCondicion(entEdic, {[campo_id]: id});
			if (!edicion)
				informacion = {
					mensajes: ["No encontramos ninguna edición para revisar"],
					iconos: [
						vistaAnterior,
						{
							clase: iconos.faSolid + " " + iconos.edicion,
							link: "/" + entidad + "/edicion/" + siglaFam + cola,
							titulo: "Edición",
						},
					],
				};
		}

		// Acciones si no es revisión
		if (!revision) {
			// Averigua si existe una edicion propia
			const condicion = {[campo_id]: id, editadoPor_id: req.session.usuario.id};
			edicion = await baseDatos.obtienePorCondicion(entEdic, condicion);
		}

		// En caso de que exista una edición, redirige incluyendo esa edicId en el url
		if (edicion) return res.redirect(req.originalUrl + "&edicId=" + edicion.id);
	}

	// Acciones en caso de que exista el 'edicId' en el url
	if (edicId) {
		// Averigua si existe la edicId en la base de datos
		const edicion = await baseDatos.obtienePorId(entEdic, edicId);

		// NO existe la edicId --> mensaje de error
		if (!edicion) {
			// Acciones si no tiene origen
			if (!origen) origen = baseUrl == "/revision" ? "TE" : "DT";

			// Información
			const link = "/" + entidad + "/inactivar-captura/?id=" + id + "&origen=" + origen;
			const vistaAnterior = variables.vistaAnterior(link);
			informacion = {mensajes: ["No encontramos esa edición."], iconos: [vistaAnterior]};
		}
		// SI existe la edicId y es revisión --> evalúa si se debe redireccionar
		if (edicion && revision) {
			// Tarea "edición" y la edición tiene avatar --> reenvía a avatar
			if (tarea == "/edicion" && edicion.avatar) return res.redirect(req.originalUrl.replace("edicion", "avatar"));
			// Tarea "avatar" y la edición no tiene avatar --> reenvía a donde corresponda
			if (tarea == "/avatar" && !edicion.avatar)
				return res.redirect(await procsRE.destinos.avatar({entidad, id, edicion, origen}));
		}
	}

	// Si corresponde, muestra el mensaje
	if (informacion) return res.render("CMP-0Estructura", {informacion});

	// Fin
	return next();
};
