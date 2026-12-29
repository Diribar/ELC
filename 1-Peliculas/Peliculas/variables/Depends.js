"use strict";

// Variables - Entidades
const obtienePublicos = () => {
	// Variables
	let resultado = [];

	// Obtiene los públicos procesados
	for (const publico of publicos) {
		// Variables
		const {id, nombre} = publico;
		const condic = {publico_id: id};

		// Agrega el público
		resultado.push({id, nombre, condic, indiv: true});
	}

	// Fin
	return resultado;
};

export default {
	// Todos
	entidades: {
		// Productos y Rclvs
		prodsRclvs: [...entProds, ...entRclvs],
		prodsRclvs_id: [...entProdsCampos_id, ...entRclvsCampos_id],
		prodsRclvsAsoc: [...entProdsAsocs, ...entRclvsAsocs],
		femenino: ["peliculas", "colecciones", "epocasDelAno"],

		// Todos
		todos: [...entProds, ...entRclvs, "links"],
		todosNombre: [...entProdsNombre, ...entRclvsNombre, "Link"],
		todosAsocs: [...entProdsAsocs, ...entRclvsAsocs, "link"],
		todos_id: [...entProdsCampos_id, ...entRclvsCampos_id, "link_id"],

		// Otros
		usuarios: ["usuarios"], // Hace falta para la eliminación de avatars
	},

	// Consulta de Productos
	filtrosCons: {
		// PRIORITARIOS: Con una opción elegida siempre
		tiposLink: {
			default: "conLinks",
			opciones: [
				{id: "conLinks", nombre: "Con links", condic: {linksGral: conLinks}},
				{id: "conLinksHD", nombre: "Con links HD", condic: {HD_Gral: conLinks}},
				{id: "todos", nombre: "Con y sin links"},
			],
		},
		idiomas: {
			default: "enCast",
			opciones: [
				{
					id: "hablCast",
					nombre: "Hablada en castellano",
					condic: {conLinks: {linksCast: conLinks}, conLinksHD: {HD_Cast: conLinks}},
				},
				{
					id: "subtitulos",
					nombre: "Subtitulos en castellano",
					condic: {conLinks: {linksSubt: conLinks}, conLinksHD: {HD_Subt: conLinks}},
				},
				{
					id: "enCast",
					nombre: "En castellano (habl./subt.)",
					condic: {
						conLinks: {[Op.or]: [{linksCast: conLinks}, {linksSubt: conLinks}]},
						conLinksHD: {[Op.or]: [{HD_Cast: conLinks}, {HD_Subt: conLinks}]},
					},
				},
				{
					id: "sinCast",
					nombre: "Sin castellano",
					condic: {
						conLinks: {linksSinCast: conLinks},
						conLinksHD: {[Op.and]: [{linksSinCast: conLinks}, {HD_Gral: conLinks}]},
					},
				},
				{id: "todos", nombre: "En cualquier idioma"},
			],
		},
		publicos: {
			default: "MFSC",
			opciones: [
				// Agrupados
				{id: "todos", nombre: "Todos los públicos"},
				{
					id: "MFSC",
					nombre: "Mayores, Familia y Sin clasif.",
					condic: {publico_id: {[Op.or]: [{[Op.is]: null}, {[Op.in]: mayores_ids}]}},
				},
				{id: "FM", nombre: "Familia y Menores (apto fam.)", condic: {publico_id: familia_ids}},
				{id: "MN", nombre: "Menores (ambas)", condic: {publico_id: menores_ids}},

				// Individuales
				...obtienePublicos(),
				{id: "SC", nombre: "Sin clasificar aún", condic: {publico_id: null}, indiv: true},
			],
		},
		pppOpciones: {
			default: "6",
			opciones: [
				{id: "2", nombre: "Películas marcadas para ver"},
				{id: "3", nombre: "Películas sin marcar"},
				{id: "6", nombre: "Películas que me interesan"},
				{id: "1", nombre: "Películas que ya vi"},
				{id: "4", nombre: "Películas que no me interesan"},
				{id: "todos", nombre: "Todas las preferencias"},
			],
		},

		// RELACIONADO CON LA IGLESIA CATÓLICA:
		canons: {
			titulo: "Proceso de Canonización",
			opciones: [
				{id: "SB", nombre: "Santos y Beatos"},
				{id: "VS", nombre: "Vener. y Siervos de Dios"},
				{id: "TD", nombre: "Santos a Siervos de Dios"},
				{id: "NN", nombre: "Sin proceso de canonizac."},
			],
		},
		rolesIgl: {
			titulo: "Rol en la Iglesia",
			opciones: [
				{id: "L", nombre: "Laicos/as"},
				{id: "LC", nombre: "Laicos/as casados/as"},
				{id: "RS", nombre: "Religiosos/as y Sacerdotes"},
				{id: "PP", nombre: "Papas"},
				{id: "AP", nombre: "Apóstoles"},
				{id: "SF", nombre: "Sagrada Familia"},
			],
		},
		apMar: {
			titulo: "Aparición Mariana",
			opciones: [
				{id: "SI", nombre: "Con Aparición Mariana", condic: {pers: {[Op.ne]: sinApMar_id}, hec: true}},
				{id: "NO", nombre: "Sin Aparición Mariana", condic: {pers: sinApMar_id, hec: false}}, // revisado
			], // se usa cuando la entidad es 'rclvs'
		},

		// HECHOS REALES
		bhr: {
			titulo: "Basado en Hechos Reales",
			campoFiltro: "bhr",
			opciones: [
				{id: "1", nombre: "Hechos Reales"},
				{id: "0", nombre: "Ficción"},
			],
		},
		epocasOcurrencia: {titulo: "Época de Ocurrencia", campoFiltro: "epocaOcurrencia_id"},
		paisesRclv: {titulo: "País del Personaje/Hecho"},

		// ATRIBUTOS DE LA PELÍCULA
		temas: {titulo: "Tema", campoFiltro: "tema_id"},
		epocasEstreno: {titulo: "Época de Estreno", campoFiltro: "epocaEstreno_id"},
		tiposActuacion: {titulo: "Tipo de Actuación", campoFiltro: "tipoActuacion_id"},
		miscelaneas: {
			titulo: "Miscelaneas",
			opciones: [
				{id: "CL", nombre: "Es a color", condic: {color: 1}},
				{id: "BN", nombre: "Es en blanco y negro", condic: {color: 0}},
				{id: "MS", nombre: "Es un musical", condic: {musical: 1}},
				{id: "DP", nombre: "Tiene deporte", condic: {deporte: 1}},
				{id: "VS", nombre: "Sin crueldad sensible", condic: {crueldad: 0}},
			],
		},

		// Se muestran ocasionalmente
	},

	// Productos
	camposDaConVals: async (usuario_id) => {
		// Variables
		const regsRclv = await obtieneRegsRclv(usuario_id);
		const mensajes = mensajesProds;
		const resultado = [...camposProdsDA];

		// Le agrega los valores
		const campos = [
			{nombre: "religion_id", valores: religiones},
			{nombre: "tipoActuacion_id", valores: tiposActuacion},
			{nombre: "publico_id", valores: publicos, mensajes: mensajes.publico},
			{nombre: "epocaOcurrencia_id", valores: epocasOcurrencia, mensajes: mensajes.epocaOcurrencia},
			{nombre: "personaje_id", valores: regsRclv.personajes, mensajes: mensajes.personaje, link: "personajes"},
			{nombre: "hecho_id", valores: regsRclv.hechos, mensajes: mensajes.hecho, link: "hechos"},
			{nombre: "tema_id", valores: regsRclv.temas, mensajes: mensajes.tema, link: "temas"},
			{nombre: "evento_id", valores: regsRclv.eventos, mensajes: mensajes.evento, link: "eventos"},
			{nombre: "epocaDelAno_id", valores: regsRclv.epocasDelAno, mensajes: mensajes.epocaDelAno, link: "epocasDelAno"},
		];
		for (const campo of campos) {
			const indice = resultado.findIndex((n) => n.nombre == campo.nombre);
			resultado[indice].valores = campo.valores;
		}

		// Fin
		return resultado;
	},
	camposTransfCaps: {
		// se transfieren siempre
		siempre: [
			...["tipoActuacion_id", "religion_id", "bhr", "publico_id"],
			...["color", "musical", "deporte", "crueldad", "capEnCons"],
		],
		// se transfieren según el caso
		depende: [
			...["paises_id", "idiomaOriginal_id", "direccion", "guion", "musica", "produccion", "epocaOcurrencia_id"],
			...entRclvsCampos_id,
		],
		actores: "actores",
	},

	// Entorno Revisiones
	camposRevisar: {
		productos: [...camposProdsDD, ...camposProdsDA.map((n) => ({...n, productos: true}))],
		rclvs: camposRclvs,
		links: camposLinks,
	},
	camposSiNo: [...camposProdsDA, ...camposRclvs, ...camposLinks]
		.filter((n) => n.radioBtn || n.chkBox || n.siNo)
		.map((n) => n.nombre),
	avatarsExternosPelis: (nombre) => [
		{codigo: "IMDB", href: "//imdb.com/find?q=" + nombre},
		{codigo: "FA", href: "//filmaffinity.com/es/search.php?stext=" + nombre},
		{codigo: "Wiki", href: "//es.wikipedia.org/wiki/" + nombre},
		{codigo: "Google", href: buscaImgsGoogle.pre + nombre + buscaImgsGoogle.post},
		{codigo: "TMDB", href: "//themoviedb.org/search?query=" + nombre},
	],

	// Links a vistas
	vistaTablero: {
		titulo: "Ir al 'Tablero de Control' de Entidades",
		...{clase: "fa-spell-check", link: "/revision/tablero", autofocus: true},
	},
	vistaInactivar: {
		revision: (entidad, id) => ({
			clase: "fa-spell-check",
			link: "/" + entidad + "/inactivar-captura/?id=" + id + "&origen=TE",
			titulo: "Ir al 'Tablero de Control' de Entidades",
			autofocus: true,
		}),
		prodRclv: (entidad, id, siglaFam) => ({
			clase: iconos.detalle,
			link: "/" + entidad + "/detalle/" + siglaFam + "/?id=" + id,
			titulo: "Ir a la vista Detalle",
			autofocus: true,
		}),
	},
};

// Funciones
const obtieneRegsRclv = async (usuario_id) => {
	const condicion = {
		[Op.or]: {statusRegistro_id: aprobado_id, [Op.and]: {statusRegistro_id: creado_id, creadoPor_id: usuario_id}},
	};
	const regsRclv = {};
	let valores = [];

	// Obtiene los regsRclv
	for (const rclvEnt of entRclvs) valores.push(baseDatos.obtieneTodosPorCondicion(rclvEnt, condicion, "statusRegistro"));
	valores = await Promise.all(valores);
	for (const valor of valores) valor.sort((a, b) => a.nombre.localeCompare(b.nombre, "es", {sensitivity: "base"})); // ordena entendiendo las vocales con tilde
	entRclvs.forEach((campo, i) => (regsRclv[campo] = valores[i]));

	// Fin
	return regsRclv;
};
