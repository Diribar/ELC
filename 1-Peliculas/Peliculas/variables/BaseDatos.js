"use strict";

export default {
	lecturasDeBd: async () => {
		// Obtiene las lecturas de BD
		const lecturas = {
			// Variables de productos
			idiomas: baseDatos.obtieneTodosConOrden("idiomas", "nombre"),
			paises: baseDatos
				.obtieneTodos("paises")
				.then((n) => n.sort((a, b) => a.nombre.localeCompare(b.nombre, "es", {sensitivity: "base"}))), // ordena entendiendo las vocales con tilde
			publicos: baseDatos.obtieneTodosConOrden("publicos", "orden"),
			religiones: baseDatos.obtieneTodosConOrden("religiones", "orden"),
			tiposActuacion: baseDatos.obtieneTodosConOrden("tiposActuacion", "orden"),
			epocasEstreno: baseDatos.obtieneTodosConOrden("epocasEstreno", "hasta", "DESC"),

			// Calificación de productos
			calCriterios: baseDatos.obtieneTodos("calCriterios"),
			feValores: baseDatos.obtieneTodosConOrden("feValores", "orden"),
			entretiene: baseDatos.obtieneTodosConOrden("entretiene", "orden"),
			calidadTecnica: baseDatos.obtieneTodosConOrden("calidadTecnica", "orden"),

			// Variables de rclvs
			epocasOcurrencia: baseDatos.obtieneTodosConOrden("epocasOcurrencia", "orden"),
			rolesIglesia: baseDatos.obtieneTodosConOrden("rolesIglesia", "orden"),
			canons: baseDatos.obtieneTodosConOrden("canons", "orden"),

			// Variables de links
			linksProvs: baseDatos.obtieneTodos("linksProvs").then((n) => n.sort((a, b) => b.cantLinks - a.cantLinks)),
			linksTipos: baseDatos.obtieneTodos("linksTipos"),

			// Consultas
			cnLayouts: baseDatos
				.obtieneTodos("cnLayouts")
				.then((n) => n.filter((m) => m.activo))
				.then((n) => n.sort((a, b) => a.orden - b.orden)),
			cnRegsCabecera: baseDatos.obtieneTodos("consRegsCabecera"),
			pppOpcsArray: baseDatos.obtieneTodos("pppOpciones"),

			// Menús
			menuCapacitac: baseDatos.obtieneTodosConOrden("menuCapacitac", "orden").then((n) => n.filter((m) => m.actualizado)),

			// Otros
			novsPeliculas: baseDatos.obtieneTodosConOrden("novsPeliculas", "fecha"),
		};

		// Await
		const valores = await Promise.all(Object.values(lecturas));
		Object.keys(lecturas).forEach((campo, i) => (lecturas[campo] = valores[i]));

		// Fin
		return lecturas;
	},
	datosPartics: () => {
		// Variables
		const respuesta = {
			// Tipos de actuación
			anime_id: tiposActuacion.find((n) => n.codigo == "anime").id,
			documental_id: tiposActuacion.find((n) => n.codigo == "documental").id,
			actuada_id: tiposActuacion.find((n) => n.codigo == "actuada").id,

			// Públicos
			mayores_ids: publicos.filter((n) => n.mayores).map((n) => n.id),
			familia_ids: publicos.filter((n) => n.familia).map((n) => n.id),
			menores_ids: publicos.filter((n) => n.menores).map((n) => n.id),

			// Otros - Productos
			atributosCalific: {feValores, entretiene, calidadTecnica},
			pppOpcsSimples: pppOpcsArray.filter((n) => !n.combo),
			hablaHispana: paises.filter((n) => n.idioma_id == "ES"),
			hablaNoHispana: paises.filter((n) => n.idioma_id != "ES"),
			cnLayouts_ids: cnLayouts.map((n) => n.id),

			// Links
			linkPelicula_id: linksTipos.find((n) => n.pelicula).id,
			linkTrailer_id: linksTipos.find((n) => n.trailer).id,
			provsEmbeded: linksProvs.filter((n) => n.embededAgregar),
			provsValidacAutom_ids: linksProvs.filter((n) => n.validacAutom).map((n) => n.id),

			// Otros
			cnCabeceraDefault: cnRegsCabecera.find((n) => n.id == cnCabeceraDefault_id),
			epocaVarias: epocasOcurrencia.find((n) => n.id == "var"),
			epocasSinVarias: epocasOcurrencia.filter((n) => n.id != "var"),
			motivoInfoErronea: edicsMotivos.find((n) => n.codigo == "infoErronea"),
			motivoVersionActual: edicsMotivos.find((n) => n.codigo == "versionActual"),
			motivoDupl_id: statusMotivos.find((n) => n.codigo == "duplicado").id,
		};

		// Obtiene las preferencias por producto como un objeto
		respuesta.pppOpcsObj = {};
		for (const pppOcion of pppOpcsArray)
			respuesta.pppOpcsObj[pppOcion.codigo] = pppOpcsArray.find((n) => n.codigo == pppOcion.codigo);

		// Fin
		return respuesta;
	},
};
