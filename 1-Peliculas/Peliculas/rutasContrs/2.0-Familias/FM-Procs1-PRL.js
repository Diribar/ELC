"use strict";

import procsFM_PR from "./FM-Procs2-PR.js";
import validacs from "./FM-FN-Validar.js";
import procsFM_Gral from "./FM-Procs9-Gral.js";

export default {
	// Prods: Agregar, Detalle, Edición, Califica, OrdenaCaps
	// Rclvs: Alta, Detalle, Edición
	// Links: ABM, MirarLink
	// Revisión: Edición, Links
	obtieneOriginalEdicion: async ({entidad, entId, usuario_id, excluirInclude, omitirPulirEdic}) => {
		// Variables
		const camposOrig = ["creadoPor", "altaRevisadaPor", "statusSugeridoPor", "statusRegistro"];
		const camposIncludeComunes = procsFM_Gral.obtieneTodosLosCamposInclude(entidad);

		// Obtiene el original
		const includesOrig = !excluirInclude ? [...camposIncludeComunes, ...camposOrig] : [];
		let original = baseDatos.obtienePorId(entidad, entId, includesOrig);

		// Obtiene la edición
		let edicion;
		if (usuario_id) {
			// Variables
			const entEdic = comp.obtieneDesdeEntidad.entEdic(entidad);
			const campo_id = comp.obtieneDesdeEntidad.campo_id(entidad);
			const condEdic = {[campo_id]: entId, editadoPor_id: usuario_id};
			const includesEdic = !excluirInclude ? camposIncludeComunes : [];
			edicion = baseDatos.obtienePorCondicion(entEdic, condEdic, includesEdic);
		}

		// Espera las lecturas
		[original, edicion] = await Promise.all([original, edicion]);

		// Le quita al original los campos sin contenido
		for (const prop in original) if (original[prop] === null) delete original[prop];

		// Pule la edición
		edicion = edicion
			? omitirPulirEdic
				? edicion
				: await procsFM_PR.puleEdicion(entidad, original, edicion) // El output puede ser 'null'
			: {}; // Debe ser un objeto, porque más adelante se lo trata como tal

		// Fin
		return [original, edicion];
	},

	// Prods: Agregar, Edición
	// Rclvs: Alta, Edición
	// Links: ABM
	guardaActEdic: async ({entidad, original, edicion, usuario_id}) => {
		// Quita la info que no agrega valor
		edicion = await procsFM_PR.puleEdicion(entidad, original, edicion);
		if (!edicion) return null;

		// Obtiene la entidad de la edición - prodEdics, rclvEdics
		const entEdic = comp.obtieneDesdeEntidad.entEdic(entidad);

		// Guarda o actualiza el registro
		if (!edicion.id) edicion = await FN.agregaLaEdicion({entidad, entEdic, original, edicion, usuario_id});
		else await baseDatos.actualizaPorId(entEdic, edicion.id, edicion);

		// Fin
		return edicion;
	},

	// Prods: Edición, Inactivar, Recuperar
	// Rclvs: Inactivar, Recuperar
	// Links: ABM
	// RE y Rutinas
	accsEnDependsPorCambioDeStatus: async function (entidad, registro, salteaCantLinksSem) {
		// Variables
		const familias = comp.obtieneDesdeEntidad.familias(entidad);

		// Impactos a partir de productos
		if (familias == "productos") {
			// Impacto en sus rclvs - sólo aplica para statusRegistro_id != 'creado_id'
			if (registro.statusRegistro_id != creado_id)
				for (const rclvEnt of entRclvs) {
					const rclvCampo_id = comp.obtieneDesdeEntidad.campo_id(rclvEnt);
					const prodAprob = aprobados_ids.includes(registro.statusRegistro_id);
					if (registro[rclvCampo_id] && registro[rclvCampo_id] != ninguno_id)
						prodAprob
							? baseDatos.actualizaPorId(rclvEnt, registro[rclvCampo_id], {prodsAprob: true})
							: this.actualizaProdsEnRclv({entidad: rclvEnt, id: registro[rclvCampo_id]});
				}

			// Impacto en sus links - aplica para todos los status
			if (registro.links && registro.links.length) {
				const campo_id = entidad == "colecciones" ? "grupoCol_id" : comp.obtieneDesdeEntidad.campo_id(entidad);
				const prodAprob = activos_ids.includes(registro.statusRegistro_id); // antes sólo se incluían los 'aprobados_ids'
				await baseDatos.actualizaPorCondicion("links", {[campo_id]: registro.id}, {prodAprob});
			}

			// Impacto en sus paises - sólo aplica para statusRegistro_id != 'creado_id'
			if (registro.paises_id && registro.statusRegistro_id != creado_id) {
				// Si el producto está aprobado, aumenta en 1 la cantidad de productos de c/u de sus países
				const prodAprob = aprobados_ids.includes(registro.statusRegistro_id);
				if (prodAprob) {
					const paises_idArray = registro.paises_id.split(" ");
					for (const pais_id of paises_idArray) baseDatos.variaElValorDeUnCampo("paises", pais_id, "cantProds", 1);
				}
			}
		}

		if (familias == "rclvs") {
			// Impacto en sus paises - sólo aplica para statusRegistro_id != 'creado_id'
			if (registro.pais_id && registro.statusRegistro_id != creado_id) {
				// Si el producto está aprobado, aumenta en 1 la cantidad de productos de c/u de sus países
				const prodAprob = registro.statusRegistro_id == aprobado_id;
				if (prodAprob) baseDatos.variaElValorDeUnCampo("paises", registro.pais_id, "cantProds", 1);
			}
		}

		// linksEnProds
		if (familias == "links") {
			// Actualiza la calidad del link en el producto
			const prodEnt = comp.obtieneDesdeCampo_id.prodEnt(registro);
			const campo_id = comp.obtieneDesdeCampo_id.prodCampo_id(registro);
			const prodId = registro[campo_id];
			await this.linksEnProd({entidad: prodEnt, id: prodId});

			// Actualiza la calidad del link en la colección
			if (prodEnt == "capitulos") {
				const coleccion_id = await baseDatos.obtienePorId("capitulos", prodId).then((n) => n.coleccion_id);
				this.actualizaCalidadDeLinkEnCol(coleccion_id);
			}
		}

		// Actualiza la variable de links vencidos
		if (familias != "rclvs" && !salteaCantLinksSem) await this.actualizaCantLinksPorSem();

		// Fin
		return;
	},
	// accsEnDependsPorCambioDeStatus, Rutinas
	actualizaProdsEnRclv: async ({entidad, id}) => {
		// Variables
		const statusAprobado = {statusRegistro_id: aprobado_id};
		const statusValido = {statusRegistro_id: {[Op.ne]: inactivo_id}};
		let prodsAprob;

		// Si el ID es trivial, termina la función
		if (id && [ninguno_id, varios_id, sinApMar_id].includes(id)) return;

		// Establece la condición perenne
		const rclvCampo_id = comp.obtieneDesdeEntidad.campo_id(entidad);
		const condicion = {[rclvCampo_id]: id};

		// 1. Averigua si existe algún producto aprobado, con ese rclvCampo_id
		for (const prodEnt of entProds) {
			prodsAprob = await baseDatos.obtienePorCondicion(prodEnt, {...condicion, ...statusAprobado});
			if (prodsAprob) {
				prodsAprob = conLinks;
				break;
			}
		}

		// 2. Averigua si existe algún producto en status provisorio, con ese rclvCampo_id
		if (!prodsAprob)
			for (const prodEnt of entProds) {
				prodsAprob = await baseDatos.obtienePorCondicion(prodEnt, {...condicion, ...statusValido});
				if (prodsAprob) {
					prodsAprob = linksTalVez;
					break;
				}
			}

		// 3. Averigua si existe alguna edición con ese rclvCampo_id
		if (!prodsAprob && (await baseDatos.obtienePorCondicion("prodEdics", condicion))) prodsAprob = linksTalVez;

		// 4. No encontró ningún caso
		if (!prodsAprob) prodsAprob = sinLinks;

		// Actualiza el campo en el rclv
		baseDatos.actualizaPorId(entidad, id, {prodsAprob});

		// Fin
		return;
	},
	// accsEnDependsPorCambioDeStatus, links, Rutinas
	linksEnProd: async ({entidad, id}) => {
		// Variables
		const campo_id = comp.obtieneDesdeEntidad.campo_id(entidad); // entidad del producto
		const lectura = await baseDatos.obtieneTodosPorCondicion("links", {[campo_id]: id});

		// Obtiene las películas y trailers
		const linksTrailers = lectura.filter((n) => n.tipo_id == linkTrailer_id);
		const linksPelis = lectura.filter((n) => n.tipo_id == linkPelicula_id);
		const linksHD = linksPelis.filter((n) => n.calidad >= 720);

		// Averigua qué links tiene
		const tiposDeLink = {
			// Trailer
			linksTrailer: FN_links.averiguaTipoDeLink(linksTrailers),

			// Películas
			linksGral: FN_links.averiguaTipoDeLink(linksPelis),
			linksGratis: FN_links.averiguaTipoDeLink(linksPelis, "gratuito"),
			linksCast: FN_links.averiguaTipoDeLink(linksPelis, "castellano"),
			linksSubt: FN_links.averiguaTipoDeLink(linksPelis, "subtitulos"),

			// Películas HD
			HD_Gral: FN_links.averiguaTipoDeLink(linksHD),
			HD_Gratis: FN_links.averiguaTipoDeLink(linksHD, "gratuito"),
			HD_Cast: FN_links.averiguaTipoDeLink(linksHD, "castellano"),
			HD_Subt: FN_links.averiguaTipoDeLink(linksHD, "subtitulos"),
		};

		// Links sin Castellano
		const linksSinCast =
			!tiposDeLink.linksCast && !tiposDeLink.linksSubt ? linksPelis.filter((n) => !n.castellano && !n.subitulos) : [];
		const resultado = {
			SI: linksSinCast.filter((n) => aprobados_ids.includes(n.statusRegistro_id)).length, // en status creadoAprob o aprobado
			linksTalVez: linksSinCast.filter((n) => n.statusRegistro_id != inactivo_id).length, // en un status distinto a inactivo
		};
		tiposDeLink.linksSinCast = resultado.SI ? conLinks : resultado.linksTalVez ? linksTalVez : sinLinks;

		// Actualiza el registro
		await baseDatos.actualizaPorId(entidad, id, tiposDeLink); // con 'await', para que dé bien el cálculo para la colección

		// Fin
		return;
	},
	// accsEnDependsPorCambioDeStatus, Inactivar, Recuperar, RE, Rutinas
	actualizaCalidadDeLinkEnCol: async (colID) => {
		// Obtiene los capítulos de la colección
		const condicion = {coleccion_id: colID, statusRegistro_id: activos_ids};
		const capitulos = await baseDatos.obtieneTodosPorCondicion("capitulos", condicion);
		if (!capitulos.length) return;

		// Actualiza cada campo de la colección
		const tiposDeLink = [
			...["linksTrailer", "linksGral", "linksGratis", "linksCast", "linksSubt"],
			...["HD_Gral", "HD_Gratis", "HD_Cast", "HD_Subt"],
		];
		for (const tipoDeLink of tiposDeLink) {
			// Variables
			const capSinLink = capitulos.find((n) => n[tipoDeLink] == sinLinks); // busca un capítulo que no tenga link
			const capTalVez = capitulos.find((n) => n[tipoDeLink] == linksTalVez);
			const capConLinks = capitulos.find((n) => n[tipoDeLink] == conLinks);

			// Obtiene los resultados
			const tieneLink = capSinLink ? sinLinks : capTalVez ? linksTalVez : capConLinks ? conLinks : null; // opción pesimista
			const cap_id = capSinLink ? capSinLink.id : null; // capítulo sin link

			// Actualiza cada 'tipoDeLink' en la colección
			baseDatos.actualizaPorId("colecciones", colID, {[tipoDeLink]: tieneLink});
			baseDatos.actualizaPorCondicion("capsSinLink", {coleccion_id: colID}, {[tipoDeLink]: cap_id});
		}

		// Fin
		return;
	},
	// accsEnDependsPorCambioDeStatus, Links, RE, Rutinas
	actualizaCantLinksPorSem: async () => {
		// Obtiene los links
		const condicion = {
			statusRegistro_id: {[Op.ne]: inactivo_id}, // status distinto a 'inactivo'
			prodAprob: true, //  con producto 'aprobado'
			[Op.or]: [{statusRegistro_id: {[Op.ne]: aprobado_id}}, {prov_id: {[Op.notIn]: provsValidacAutom_ids}}], // descarta los links procesados por proveedores automatizados
		};
		let links = baseDatos.obtieneTodosPorCondicion("links", condicion);
		let edics = baseDatos.obtieneTodos("linkEdics");
		[links, edics] = await Promise.all([links, edics]);

		// Funciones
		FN_links.obtieneCantPorSem(links);
		FN_links.obtienePromedios(links);
		FN_links.obtienePendsSemActual(links, edics);

		// Fin
		return;
	},

	// Prods: Alta, Edición,
	// CRUD Elimina
	// Revisión
	elimina: {
		demasEdiciones: async ({entidad, original, id}) => {
			// Revisa cada registro de edición y decide si corresponde:
			// - Eliminar el registro
			// - Elimina el valor del campo

			// Variables
			const nombreEdic = comp.obtieneDesdeEntidad.entEdic(entidad);
			const campo_id = comp.obtieneDesdeEntidad.campo_id(entidad);
			const condicion = {[campo_id]: id};
			const ediciones = await baseDatos.obtieneTodosPorCondicion(nombreEdic, condicion);

			// Acciones si existen ediciones
			if (ediciones.length) {
				const espera = [];
				for (const edic of ediciones) espera.push(procsFM_PR.puleEdicion(entidad, original, edic));
				await Promise.all(espera);
			}

			// Fin
			return;
		},
		dependientes: async function (entidad, id) {
			// Variables
			const familias = comp.obtieneDesdeEntidad.familias(entidad);
			const entEdic = comp.obtieneDesdeEntidad.entEdic(entidad);
			const campo_id = entidad == "colecciones" ? "grupoCol_id" : comp.obtieneDesdeEntidad.campo_id(entidad);
			const condicion = {[campo_id]: id};
			const espera = [];

			// Elimina las ediciones
			espera.push(baseDatos.eliminaPorCondicion(entEdic, condicion));

			// Productos
			if (familias == "productos") {
				// Elimina las ediciones de link - debe ser 'await', por los links originales
				await baseDatos.eliminaPorCondicion("linkEdics", condicion);

				// Elimina los registros de las entidades dependientes, comunes a todos los productos
				espera.push(baseDatos.eliminaPorCondicion("links", condicion));

				// Elimina los registros de las entidades dependientes, específicos de las colecciones
				if (entidad == "colecciones") {
					await Promise.all(espera); // por ediciones, links - con impacto en 'capítulos'
					for (const entDepen of ["capitulos", "capsSinLink"])
						espera.push(baseDatos.eliminaPorCondicion(entDepen, {coleccion_id: id}));
				}
			}

			// Rclv
			if (familias == "rclvs") {
				// Borra el vínculo en las ediciones de producto y las elimina si quedan vacías
				espera.push(this.vinculoEdicsProds({rclvEnt: entidad, rclv_id: id}));

				// Borra el vínculo en los productos y les cambia el status si corresponde
				espera.push(this.vinculoProds({rclvEnt: entidad, rclv_id: id}));

				// Borra el vínculo en 'fechasDelAno'
				if (entidad == "epocasDelAno") {
					await baseDatos.actualizaPorCondicion("fechasDelAno", {[campo_id]: id}, {[campo_id]: 1}); // Quita la relación en la fecha del año
					espera.push(procsFM_Gral.actualizaSolapam()); // Actualiza solapamiento y la variable 'fechasDelAno'
				}
			}

			// Espera a que se completen las rutinas
			await Promise.all(espera);

			// Fin
			return;
		},
		vinculoEdicsProds: async ({rclvEnt, rclv_id}) => {
			// Variables
			const rclvCampo_id = comp.obtieneDesdeEntidad.campo_id(rclvEnt);

			// Averigua si existen ediciones
			const ediciones = await baseDatos.obtieneTodosPorCondicion("prodEdics", {[rclvCampo_id]: rclv_id});
			if (ediciones.length) {
				// Les borra el vínculo
				await baseDatos.actualizaPorCondicion("prodEdics", {[rclvCampo_id]: rclv_id}, {[rclvCampo_id]: null});

				// Revisa si tiene que eliminar alguna edición - la rutina no necesita este resultado
				FN.eliminaEdicionesVacias(ediciones, rclvCampo_id);
			}

			// Fin
			return;
		},
		vinculoProds: async function ({rclvEnt, rclv_id}) {
			// Variables
			const rclvCampo_id = comp.obtieneDesdeEntidad.campo_id(rclvEnt);
			const espera = [];
			let prods = [];

			// Obtiene los productos vinculados al rclv, en cada entidad
			for (const entidad of entProds)
				prods.push(
					baseDatos
						.obtieneTodosPorCondicion(entidad, {[rclvCampo_id]: rclv_id})
						.then((n) => n.map((m) => ({...m, [campo_id]: 1}))),
				);
			prods = await Promise.all(prods).then((n) => n.flat());

			// Averigua si existían productos vinculados al rclv
			if (prods.length) {
				// Les actualiza el rclvCampo_id al valor 'Ninguno'
				for (const entidad of entProds)
					espera.push(baseDatos.actualizaPorCondicion(entidad, {[campo_id]: rclv_id}, {[campo_id]: 1}));

				//Revisa si se le debe cambiar el status a algún producto - la rutina no necesita este resultado
				this.siHayErroresBajaElStatus(prodsPorEnts);
			}

			// Espera a que concluyan las rutinas
			await Promise.all(espera);

			// Fin
			return;
		},
		siHayErroresBajaElStatus: function (prodsPorEnts) {
			// Acciones por cada ENTIDAD
			entProds.forEach(async (entidad, i) => {
				// Averigua si existen registros por cada entidad
				if (prodsPorEnts[i].length)
					// Acciones por cada PRODUCTO
					for (const original of prodsPorEnts[i]) {
						// Si hay errores, le cambia el status
						const errores = await validacs.consolidado({datos: {...original, entidad}});
						if (errores.impideAprobado)
							baseDatos.actualizaPorId(entidad, original.id, {statusRegistro_id: creadoAprob_id});
					}
			});

			// Fin
			return;
		},
	},
};

// Funciones
const FN_links = {
	obtieneCantPorSem: function (links) {
		// Elimina los datos anteriores
		cantLinksVencPorSem = {};

		// Se asegura tener un valor por semana y entidad
		for (let i = 0; i <= linksSems; i++) cantLinksVencPorSem[i] = {capitulos: 0, pelisColes: 0};

		// Obtiene el valor por semana
		const linksAprob = links.filter((link) => link.statusRegistro_id == aprobado_id && link.fechaVencim);
		for (const link of linksAprob) {
			// Obtiene la semana de vencimiento
			const fechaVencim = new Date(link.fechaVencim).getTime();
			const semVencim = parseInt((fechaVencim - lunesDeEstaSemana) / unaSemana); // es la semana relativa a la semana actual

			// Si la semana de vencimiento es errónea, actualiza el registro y saltea el resto de la rutina
			if (semVencim < 1 || semVencim > linksSems) {
				baseDatos.actualizaPorId("links", link.id, {statusRegistro_id: creadoAprob_id}); // le cambia el status a los links con semana errónea
				continue;
			}

			// Agrega al conteo
			const entidad = link.capitulo_id ? "capitulos" : "pelisColes";
			cantLinksVencPorSem[semVencim][entidad]++;
		}

		// Fin
		return;
	},
	obtienePromedios: (links) => {
		// Promedio semanal para links de plazo estándar
		const capitulos = Math.ceil(links.filter((n) => n.capitulo_id).length / linksSems);
		const pelisColes = Math.ceil(links.filter((n) => !n.capitulo_id).length / linksSems);

		// Actualiza la variable 'cantLinksVencPorSem'
		cantLinksVencPorSem.promSem = {capitulos, pelisColes, prods: capitulos + pelisColes};

		// Fin
		return;
	},
	obtienePendsSemActual: (links, edics) => {
		// Variables
		const linksRevisar = links.filter((n) => n.statusRegistro_id != aprobado_id);
		const edicsCaps = edics.filter((n) => n.capitulo_id).length;
		const edicsPelisColes = edics.filter((n) => !n.capitulo_id).length;
		const ediciones = edics.length;

		// Links con límite
		const capitulos = linksRevisar.filter((n) => n.capitulo_id).length + edicsCaps;
		const pelisColes = linksRevisar.filter((n) => !n.capitulo_id).length + edicsPelisColes;
		const prods = capitulos + pelisColes;

		// Asigna las cantidades a la semana actual
		cantLinksVencPorSem["0"] = {capitulos, pelisColes, prods, ediciones};

		// Fin
		return;
	},
	averiguaTipoDeLink: (links, condicion) => {
		// Filtro inicial
		if (condicion) links = links.filter((n) => n[condicion]);

		// Resultados
		const resultado = {
			SI: links.filter((n) => aprobados_ids.includes(n.statusRegistro_id)).length, // en status creadoAprob o aprobado
			linksTalVez: links.filter((n) => n.statusRegistro_id != inactivo_id).length, // en un status distinto a inactivo
		};

		// Respuesta
		const respuesta = resultado.SI ? conLinks : resultado.linksTalVez ? linksTalVez : sinLinks;

		// Fin
		return respuesta;
	},
};
const FN = {
	eliminaEdicionesVacias: async function (ediciones, rclvCampo_id) {
		// Revisa si tiene que eliminar alguna edición
		for (const edicion of ediciones) {
			// Variables
			const prodCampo_id = comp.obtieneDesdeCampo_id.prodCampo_id(edicion);
			const prodEnt = comp.obtieneDesdeCampo_id.prodEnt(edicion);
			const prodId = edicion[prodCampo_id];

			// Obtiene el producto original
			const original = await baseDatos.obtienePorId(prodEnt, prodId);

			// Elimina la edición si está vacía
			delete edicion[rclvCampo_id];
			await procsFM_PR.puleEdicion(prodEnt, original, edicion);
		}
		// Fin
		return;
	},
	agregaLaEdicion: async ({entidad, entEdic, original, edicion, usuario_id}) => {
		// campo_id, editadoPor_id
		const campo_id = comp.obtieneDesdeEntidad.campo_id(entidad);
		edicion[campo_id] = original.id;
		edicion.editadoPor_id = usuario_id;

		// producto_id
		if (entidad == "links") {
			const prodCampo_id = comp.obtieneDesdeCampo_id.prodCampo_id(original);
			edicion[prodCampo_id] = original[prodCampo_id];
			if (prodCampo_id != "pelicula_id") edicion.grupoCol_id = original.grupoCol_id; // para ediciones de links
		}

		// grupoCol_id
		if (entidad == "colecciones") edicion.grupoCol_id = original.id; // para ediciones de colección
		if (entidad == "capitulos") edicion.grupoCol_id = original.coleccion_id; // para ediciones de capítulos
		if (entidad == "links") edicion.grupoCol_id = original.grupoCol_id; // para ediciones de links

		// Se agrega el registro
		await baseDatos.agregaRegistro(entEdic, edicion);

		// Fin
		return edicion;
	},
};
