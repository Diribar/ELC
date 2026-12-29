"use strict";

import procsFM_P from "./FM-Procs4-P.js";

export default {
	// Prods CRUD: Detalle, Edición, OrdenaCaps, Califica, Historial
	// Prods Revisión: Edición, Links
	// Links: ABM
	obtieneColCaps: {
		consolidado: async function (registro, entidad, usuario_id) {
			// Si no es una colección o capítulo, interrumpe la función
			if (!["colecciones", "capitulos"].includes(entidad)) return registro;

			// Variables
			const coleccion_id = registro.coleccion_id || registro.id;
			registro.colCap = true;

			// Obtiene el status del registro
			let {statusRegistro_id} = registro;
			if (aprobados_ids.includes(statusRegistro_id)) statusRegistro_id = aprobados_ids; // no debería ser necesario, pero se encontraron algunos casos en los que no coincidían

			// Datos compartidos
			const capitulos = await baseDatos
				.obtieneTodosPorCondicion("capitulos", {coleccion_id, statusRegistro_id})
				.then((n) => procsFM_P.ordenaCaps(n));
			const numsTemp = [...new Set(capitulos.map((n) => n.numTemp))];
			registro.cantTemps = numsTemp.length;

			// Colecciones
			if (entidad == "colecciones") {
				const resultado = {...registro, cantCaps: capitulos.length};
				if (capitulos.length) resultado.primCap_id = capitulos[0].id;
				return resultado;
			}

			// Capítulos
			const coleccion = await this.capCol(coleccion_id, usuario_id);
			const capComplem = await this.capComplem(capitulos, registro, numsTemp); // tiene en cuenta el statusRegistro de la colección
			return {...registro, numsTemp, ...capComplem, coleccion};
		},
		capCol: async (coleccion_id, usuario_id) => {
			// Obtiene la colección
			const coleccion = await baseDatos.obtienePorId("colecciones", coleccion_id);

			// Si el nombre fue editado, se lo cambia
			if (usuario_id) {
				// Variables
				const condColec = {coleccion_id, editadoPor_id: usuario_id};
				const edicColec = await baseDatos.obtienePorCondicion("prodEdics", condColec);

				// Si el 'nombreCastellano' de la colección está editado, lo actualiza en la variable 'original'
				if (edicColec && edicColec.nombreCastellano) coleccion.nombreCastellano = edicColec.nombreCastellano;
			}

			// Fin
			return coleccion;
		},
		capComplem: async (capitulos, capitulo, numsTemp) => {
			// Obtiene los capítulos de la temporada actual
			const capsTempAct = capitulos.filter((n) => n.numTemp == capitulo.numTemp);

			// Obtiene los id del primer capítulo de cada temporada
			const idsPrimerCapTemp = [];
			for (const numTemp of numsTemp) idsPrimerCapTemp.push(capitulos.find((n) => n.numTemp == numTemp).id);

			// Obtiene los capítulos anterior y posterior
			const indice = capitulos.findIndex((n) => n.id == capitulo.id);
			const capAnt = indice > 0 && capitulos[indice - 1];
			const capPost = indice < capitulos.length - 1 && capitulos[indice + 1];

			// Obtiene los ID
			const capAnt_id = capAnt && capAnt.id;
			const capPost_id = capPost && capPost.id;

			// Fin
			return {capsTempAct, idsPrimerCapTemp, capAnt_id, capPost_id};
		},
	},

	// Prods CRDU:Inactivar, Recuperar
	// Rutinas
	actualizaProdAprobEnLinks: (links) => {
		// Rutina por link
		for (const link of links) {
			// Averigua el status de su producto
			const statusProd =
				(link.pelicula && link.pelicula.statusRegistro_id) ||
				(link.coleccion && link.coleccion.statusRegistro_id) ||
				(link.capitulo && link.capitulo.statusRegistro_id);
			if (!statusProd) continue;

			// Actualiza el campo prodAprob a 'true' o 'false'
			const prodAprob = activos_ids.includes(statusProd); // antes sólo se incluían los 'aprobados_ids'
			baseDatos.actualizaPorId("links", link.id, {prodAprob});
		}

		// Fin
		return;
	},

	eliminaRepetidos: (prods) => {
		// Variables
		let resultado = [];

		// Agrega los nuevos
		for (const prod of prods) if (!resultado.find((n) => n.id == prod.id && n.entidad == prod.entidad)) resultado.push(prod);

		// Fin
		return resultado;
	},
};
