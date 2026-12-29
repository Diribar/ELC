"use strict";

export default async (req, res, next) => {
	// Si no está logueado, interrumpe la función
	const usuario_id = req.session.usuario ? req.session.usuario.id : null;
	if (!usuario_id) return next();

	// Si no existe la entidad, interrumpe la función
	const entidad = comp.obtieneEntidadDesdeUrl(req);
	if (!entProds.includes(entidad)) return next();

	// Agrega el registro
	const {id: entidad_id} = req.query;
	const condicion = {usuario_id, entidad, entidad_id};
	baseDatos
		.obtienePorId(entidad, entidad_id) // Averigua si el registro existe
		.then((n) => {
			if (n)
				baseDatos
					.eliminaPorCondicion("misConsultas", condicion) // Elimina el registro que tenga el usuario para el producto
					.then(() => baseDatos.agregaRegistro("misConsultas", condicion)); // Agrega un registro del usuario para el producto
		});

	// Fin
	return next();
};
