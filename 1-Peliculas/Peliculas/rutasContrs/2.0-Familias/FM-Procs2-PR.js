"use strict";

import procsFM_R from "./FM-Procs5-R.js";
import procsFM_Gral from "./FM-Procs9-Gral.js";

export default {
	busquedaRapida: {
		condicion: ({palabras, campos, usuario_id, original, omitirUserId, omitirStatus}) => {
			// Variables
			const todasLasPalabrasEnAlgunCampo = [];
			let condicStatusEdicion = null; // debe decir null porque se usa en la BD

			// Condiciones de "palabras"
			palabras = palabras.split(" ");
			for (const campo of campos) {
				// Variables
				let palabrasEnElCampo = [];

				// Dónde debe buscar cada palabra dentro del campo
				for (const palabra of palabras) {
					const palabraEnElCampo = {
						[Op.or]: [
							{[campo]: {[Op.like]: palabra + "%"}}, // En el comienzo del texto
							{[campo]: {[Op.like]: "% " + palabra + "%"}}, // En el comienzo de una palabra
						],
					};
					palabrasEnElCampo.push(palabraEnElCampo);
				}

				// Exige que cada palabra del conjunto esté presente
				const todasLasPalabrasEnElCampo = {[Op.and]: palabrasEnElCampo};

				// Consolida el resultado
				todasLasPalabrasEnAlgunCampo.push(todasLasPalabrasEnElCampo);
			}
			const condicPalabras = {[Op.or]: todasLasPalabrasEnAlgunCampo};

			// Condiciones de "status del registro"
			if (original && !omitirStatus)
				condicStatusEdicion = omitirUserId
					? {statusRegistro_id: activos_ids}
					: {
							[Op.or]: [
								{statusRegistro_id: aprobados_ids},
								{[Op.and]: [{statusRegistro_id: creado_id}, {creadoPor_id: [usuario_id, usAutom_id]}]}, // se le permite ver todos los creados por el usuario
							],
						};
			// Se fija que una edición sea del usuario
			else if (!omitirUserId) condicStatusEdicion = {editadoPor_id: usuario_id};

			// Consolida las condiciones
			const condicConsolidada = {[Op.and]: [condicPalabras, condicStatusEdicion]};

			// Fin
			return condicConsolidada;
		},
		registros: async (condicion, dato) => {
			// Obtiene los registros
			const registros = await baseDatos
				.obtieneTodosPorCondicionConLimite(dato.entidad, condicion, 10)
				.then((n) => n.map((m) => FN.busqRapida(m, dato)));

			// Quita los capítulos creados por el usuario automático y que estén status creado, cuya colección no fue creada por el usuario
			if (dato.entidad == "capitulos" && registros.length)
				for (let i = registros.length - 1; i >= 0; i--) {
					// Variables
					const {coleccion_id, statusRegistro_id, creadoPor_id} = registros[i];

					// Si el capítulo fue creado por el usuario automático y está en status creado, se fija si la colección fue creada por el usuario
					if (statusRegistro_id == creado_id && creadoPor_id == usAutom_id) {
						const coleccion = await baseDatos.obtienePorId("colecciones", coleccion_id);
						if (coleccion.creadoPor_id != usuario_id) registros.splice(i, 1);
					}
				}

			// Fin
			return registros;
		},
		ediciones: async (condicion, dato) => {
			// Obtiene los registros
			const registros = await baseDatos
				.obtieneTodosPorCondicionConLimite(dato.entidad, condicion, 10, dato.include)
				.then((n) =>
					n.map((m) => {
						const entidad = comp.obtieneDesdeCampo_id.entidad(m, dato.entidad);
						const asoc = comp.obtieneDesdeEntidad.asociacion(entidad);
						return {
							entidad,
							id: m[comp.obtieneDesdeEntidad.campo_id(entidad)],
							anoEstreno: m.anoEstreno ? m.anoEstreno : m[asoc].anoEstreno,
							nombre: m[dato.campos[0]] ? m[dato.campos[0]] : m[dato.campos[1]],
							familia: dato.familia,
						};
					}),
				);

			// Fin
			return registros;
		},
	},

	// Historial, Inactivar, Recuperar
	obtieneDatos: {
		form: async function (req) {
			// Variables
			const {baseUrl, tarea, siglaFam, entidad} = comp.partesDelUrl(req);
			const {originalUrl} = req;
			const tema = baseUrl == "/revision" ? "revisionEnts" : "fmCrud";
			const codigo = tarea.slice(1); // inactivar, recuperar
			const {id} = req.query;
			const familia = comp.obtieneDesdeEntidad.familia(entidad);
			const petitFams = comp.obtieneDesdeEntidad.petitFams(entidad);
			const entPetitFams = comp.obtieneEntPetitFams(petitFams);
			const origen = req.query.origen || "DT";
			let comentario;

			// Obtiene el registro
			const include = procsFM_Gral.obtieneTodosLosCamposInclude(entidad);
			include.push("statusRegistro", "creadoPor", "statusSugeridoPor", "altaRevisadaPor");
			const original = await baseDatos.obtienePorId(entidad, id, include);

			// Datos del rclv
			let canonNombre, rclvNombre;
			if (familia == "rclv") {
				canonNombre = procsFM_R.canonNombre(original);
				rclvNombre = original.nombre;
			}

			// Más variables
			const status_id = original.statusRegistro_id;
			const urlActual = req.originalUrl;
			const entsNombre = globalThis[entPetitFams + "Nombre"];
			const {titulo, entidadNombre} = FN.titulo({entidad, originalUrl});
			const bloqueDer = await this.bloques.consolidado({tema, familia, entidad, original});
			const imgDerPers = procsFM_Gral.obtieneAvatar(original).orig;
			const cartelGenerico = codigo != "historial";

			// Fin
			return {
				...{tema, codigo, titulo, origen},
				...{siglaFam, entidad, entidadNombre, familia, petitFams, id, registro: original, comentario},
				...{canonNombre, rclvNombre, imgDerPers, bloqueDer, status_id},
				...{entsNombre, urlActual, cartelGenerico},
			};
		},
		// Bloques a mostrar
		bloques: {
			consolidado: async function ({tema, familia, entidad, original}) {
				return tema == "revisionEnts"
					? {
							registro: await this.registro({...original, entidad}),
							usuario: await this.usuario(original.statusSugeridoPor_id, entidad),
						}
					: familia == "producto"
						? {producto: true, registro: await this.registro({...original, entidad})}
						: familia == "rclv"
							? {rclv: this.rclv({...original, entidad}), registro: await this.registro({...original, entidad})}
							: {};
			},
			registro: async (registro) => {
				// Variable
				let resultado = [];

				// Datos CRUD
				const titulo = registro.altaRevisadaEn ? "Revisado el" : "Creado el";
				const valor = comp.fechaHora.diaMesAnoUTC(registro.statusSugeridoEn);
				resultado.push({titulo, valor});

				// Status resumido
				resultado.push({titulo: "Status", ...FN.statusRegistro(registro)});

				// Si el registro está inactivo, le agrega el motivo
				if (registro.statusRegistro_id == inactivo_id) resultado.push(await FN.obtieneMotivoDetalle(registro));

				// Fin
				return resultado;
			},
			rclv: (registro) => {
				// Variables
				const {entidad} = registro;
				let bloque = [];

				// Nombre
				bloque.push({titulo: "Nombre", valor: registro.nombre, nombre: true});
				if (registro.nombreAltern) {
					const articulo =
						entidad == "personajes"
							? (registro.genero_id.includes("M") ? "o" : "a") + (registro.genero_id.includes("P") ? "s" : "")
							: comp.obtieneDesdeEntidad.oa(entidad);
					bloque.push({titulo: "También conocid" + articulo + " como", valor: registro.nombreAltern});
				}

				// Status de Canonización, Rol en la Iglesia y Aparición Mariana
				if (registro.canon && registro.canon_id != "NN" && registro.canon[registro.genero_id])
					bloque.push({titulo: "Status Canoniz.", valor: registro.canon[registro.genero_id]});
				if (registro.rolIglesia && registro.rolIglesia_id != "NN")
					bloque.push({titulo: "Rol en la Iglesia", valor: registro.rolIglesia[registro.genero_id]});
				if (registro.apMar && registro.apMar_id != sinApMar_id)
					bloque.push({titulo: "Aparición Mariana", valor: registro.apMar.nombre});

				// País de referencia, Efemérides y Año de Nacimiento
				if (registro.pais_id) bloque.push({titulo: "País de referencia", valor: registro.pais.nombre});
				if (registro.fechaDelAno && registro.fechaDelAno.id < sinFecha_id) {
					const articulo = comp.letras.laLo(registro);
					const titulo =
						"Se " + articulo + (entidad == "epocasDelAno" ? " comienza a recordar a partir del" : " recuerda el");
					bloque.push({titulo, valor: registro.fechaDelAno.nombre});
				}
				if (registro.anoNacim) bloque.push({titulo: "Año de nacimiento", valor: registro.anoNacim});

				// Particularidades para hechos
				if (entidad == "hechos") {
					if (registro.anoComienzo) bloque.push({titulo: "Año", valor: registro.anoComienzo});
					if (registro.ama) bloque.push({valor: "Es una aparición mariana"});
				}

				// Fin
				return bloque;
			},
			usuario: async (usuario_id, entidad) => {
				// Variables
				const petitFams = entidad ? comp.obtieneDesdeEntidad.petitFams(entidad) : "edics";
				const ahora = comp.fechaHora.ahora();
				const usuario = await baseDatos.obtienePorId("usuarios", usuario_id);
				let bloque = [];

				// Nombre
				bloque.push({titulo: "Nombre", valor: usuario.nombre + " " + usuario.apellido});

				// Edad
				if (usuario.fechaNacim) {
					let edad = parseInt((ahora - new Date(usuario.fechaNacim).getTime()) / unAno);
					bloque.push({titulo: "Edad", valor: edad + " años"});
				}

				// Tiempo en ELC
				const antiguedad = ((ahora - new Date(usuario.creadoEn).getTime()) / unAno).toFixed(1).replace(".", ",");
				bloque.push({titulo: "Tiempo en ELC", valor: antiguedad + " años"});

				// Calidad de las altas
				bloque.push(...FN.usuarioCalidad(usuario, petitFams));

				// Fin
				return bloque;
			},
		},

		guardar: async function (req) {
			// Variables
			const {entidad, tarea} = comp.partesDelUrl(req);
			const codigo = tarea.slice(1);
			const {id} = req.query;
			const {motivo_id, entDupl, idDupl} = req.body;

			// Más variables
			const familia = comp.obtieneDesdeEntidad.familia(entidad);
			const siglaFam = familia[0];
			const usuario_id = req.session.usuario.id;
			const ahora = comp.fechaHora.ahora();
			const campo_id = comp.obtieneDesdeEntidad.campo_id(entidad);
			const include = procsFM_Gral.obtieneTodosLosCamposInclude(entidad);
			const original = await baseDatos.obtienePorId(entidad, id, include);
			const statusFinal_id = codigo == "inactivar" ? inactivar_id : recuperar_id;

			// Comentario
			let {comentario} = req.body;
			comentario = await procsFM_Gral.comentario({
				...{entidad, id, codigo, motivo_id},
				...{entDupl, idDupl, comentario, statusFinal_id},
			});

			// Fin
			return {
				...{familia, siglaFam, entidad, id},
				...{motivo_id, codigo, usuario_id, ahora, campo_id, original, statusFinal_id, comentario},
			};
		},
	},

	// Elimina
	elimImgsSinRegEnBd: {
		consolidado: async function (familias) {
			// Variables
			const infoPorCarpeta = this.infoPorCarpeta(familias);

			// Elimina las imágenes de las carpetas "Revisar" y "Final"
			for (const elemento of infoPorCarpeta) {
				// Variables
				const {carpeta, entEdic, status_id} = elemento;

				// Obtiene datos de los avatars en BD
				const {nombresArchsEnBd, avatarsEnBd} = await this.obtieneDatosDeAvatarsEnBd({familias, entEdic, status_id});

				// Elimina los archivos cuyo nombre no está en BD
				comp.elimImgsSinRegEnBd.eliminaLasImagenes({carpeta, nombresArchsEnBd, avatarsEnBd});
			}

			// Fin
			return;
		},
		infoPorCarpeta: (familias) => {
			// Variables
			const statusDistintoCreado_id = statusRegistros.filter((n) => n.id != creado_id).map((n) => n.id);
			const infoPorCarpeta =
				familias == "productos"
					? [
							{carpeta: carpProds.revisar, status_id: creado_id, entEdic: "prodEdics"}, // Carpetas REVISAR - ediciones y status creado
							{carpeta: carpProds.final, status_id: statusDistintoCreado_id}, // Carpetas FINAL
						]
					: [
							{carpeta: carpRclvs.revisar, status_id: creado_id, entEdic: "rclvEdics"},
							{carpeta: carpRclvs.final, status_id: statusDistintoCreado_id},
						];

			// Fin
			return infoPorCarpeta;
		},
		obtieneDatosDeAvatarsEnBd: async ({familias, entEdic, status_id}) => {
			// Variables
			const petitFams = comp.obtieneDesdeFamilias.petitFams(familias);
			const entPetitFams = comp.obtieneEntPetitFams(petitFams);
			let avatarsEnBd = [];

			// Obtiene los avatars que están en las ediciones
			if (entEdic) avatarsEnBd.push(comp.elimImgsSinRegEnBd.obtieneLosAvatarPorEntEnBd({entidad: entEdic}));

			// Obtiene los avatars que están en los originales
			if (status_id)
				for (const entidad of globalThis[entPetitFams])
					avatarsEnBd.push(comp.elimImgsSinRegEnBd.obtieneLosAvatarPorEntEnBd({entidad, status_id}));

			// Consolida los resultados
			avatarsEnBd = await Promise.all(avatarsEnBd).then((n) => n.flat());
			const nombresArchsEnBd = avatarsEnBd.map((n) => n.nombreArchivo);

			// Fin
			return {nombresArchsEnBd, avatarsEnBd};
		},
	},
	eliminaRegsSinEntidadId: async (entEliminar) => {
		// Variables
		const entidades = !entEliminar ? [...variables.entidades.todos, "usuarios"] : [entEliminar];
		if (entEliminar && entProds.includes(entEliminar)) entidades.push("links");
		let idsPorEntidad = {};
		let aux = [];

		// Obtiene los registros por entidad
		for (const entidad of entidades) aux.push(baseDatos.obtieneTodos(entidad).then((n) => n.map((m) => m.id)));
		aux = await Promise.all(aux);
		entidades.forEach((entidad, i) => (idsPorEntidad[entidad] = aux[i])); // obtiene un objeto de ids por entidad

		// Elimina historial
		for (const tabla of eliminarCuandoSinEntidadId) {
			// Obtiene los registros, para analizar si corresponde eliminar alguno
			const regsHistorial = await baseDatos
				.obtieneTodos(tabla)
				.then((n) => (entEliminar ? n.filter((m) => m.entidad == entEliminar) : n));

			// Si no encuentra la combinación "entidad-id", elimina el registro
			for (const regHistorial of regsHistorial)
				if (
					!regHistorial.entidad_id || // no existe la entidad_id
					!idsPorEntidad[regHistorial.entidad].includes(regHistorial.entidad_id) || // no existe la combinacion de entidad + entidad_id
					(!entEliminar && !regHistorial.entidad) || // no existe la entidad
					(!entEliminar && !entidades.includes(regHistorial.entidad)) // entidad desconocida
				)
					baseDatos.eliminaPorId(tabla, regHistorial.id);
		}

		// Fin
		return;
	},

	// Prods: Detalle, Califica
	// Rclv: Detalle
	statusAlineado: async function ({entidad, id, prodRclv}) {
		// Obtiene el 'prodRclv'
		if (!prodRclv) {
			let include = ["statusRegistro"]; // se necesita para la vista de 'cambiarStatus'
			if (entidad == "capitulos") include.push("coleccion");
			prodRclv = await baseDatos.obtienePorId(entidad, id, include);
		} else id = prodRclv.id;
		const {statusRegistro_id} = prodRclv;

		// Obtiene el 'ultHist'
		const ultHist = await procsFM_Gral.historialDeStatus.ultimoRegistro(entidad, id);
		const statusFinal_id = ultHist ? ultHist.statusFinal_id : null;

		// Compara los status
		const statusAlineado =
			(statusRegistro_id == creado_id && !ultHist) || // creado
			(aprobados_ids.includes(statusRegistro_id) && (!ultHist || aprobados_ids.includes(statusFinal_id))) || // creadoAprob, aprobado
			([...inacRecup_ids, inactivo_id].includes(statusRegistro_id) && statusRegistro_id == statusFinal_id); // inactivar, recuperar, inactivo

		// Fin
		return {statusAlineado, prodRclv, ultHist};
	},

	// CRUD, Revisión y Rutinas
	actualizaStatusErrores: {
		consolidado: async function () {
			// Variables
			const ultsHist = await this.ultsRegsHistStatus();

			// Comparaciones
			let histRegEnt = this.historialVsProdRclv(ultsHist); // Historial vs registro de la entidad
			let regEntHist = this.prodRclvVsHistorial(ultsHist); // Registro de la entidad vs historial

			// Consolida
			statusErrores = await Promise.all([histRegEnt, regEntHist]).then((n) => n.flat());

			// Fin
			return;
		},
		ultsRegsHistStatus: async () => {
			// Variables
			const condicion = {[Op.or]: [{statusOriginal_id: {[Op.gt]: aprobado_id}}, {statusFinal_id: {[Op.gt]: aprobado_id}}]};

			// Obtiene el último registro de status de cada producto
			let ultsHist = [];
			await baseDatos
				.obtieneTodosPorCondicion("statusHistorial", condicion)
				.then((n) => n.sort((a, b) => b.statusFinalEn - a.statusFinalEn))
				.then((n) =>
					n.map((m) => {
						if (!ultsHist.find((o) => o.entidad == m.entidad && o.entidad_id == m.entidad_id)) ultsHist.push(m);
					}),
				); // retiene sólo el último de cada producto

			// Fin
			return ultsHist;
		},
		historialVsProdRclv: async (ultsHist) => {
			// Variables
			let regsAgregar = [];
			if (!ultsHist.length) return regsAgregar;

			// Rutina historial vs prodRclv
			for (const ultHist of ultsHist) {
				// Obtiene los datos del historial
				const {entidad, entidad_id, statusFinalEn, statusFinal_id} = ultHist;
				if (entidad == "links") continue;

				// Obtiene el prodRclv y si no existe, saltea el ciclo porque solito va a desaparecer el historial
				const prodRclv = await baseDatos.obtienePorId(entidad, entidad_id);
				if (!prodRclv) continue;

				// Obtiene los datos a guardar
				const nombre = procsFM_Gral.nombresPosibles(prodRclv);
				const datos = {entidad, entidad_id, nombre, fechaRef: statusFinalEn};

				// Valida el status
				const {statusRegistro_id} = prodRclv;
				if (
					statusFinal_id != statusRegistro_id && // status distinto
					(statusFinal_id != creadoAprob_id || statusRegistro_id != aprobado_id) // descarta que la diferencia se deba a que se completó la revisión de la edición
				)
					regsAgregar.push({...datos, ST: true});
				// Detecta los inactivar y recuperar
				else if (statusFinal_id == inactivar_id) regsAgregar.push({...datos, IN: true});
				else if (statusFinal_id == recuperar_id) regsAgregar.push({...datos, RC: true});
			}

			// Fin
			return regsAgregar;
		},
		prodRclvVsHistorial: async (ultsHist) => {
			// Variables
			const entidades = [...variables.entidades.prodsRclvs];
			let regsAgregar = [];

			// Obtiene los Inactivar, Inactivos y Recuperar
			const prodsRclvs = await procsFM_Gral.obtieneRegsSinProblsDeCaptura({entidades, status_id: inactivos_ids});
			prodsRclvs.sort((a, b) => b.statusSugeridoEn - a.statusSugeridoEn);

			// Revisa en cada registro
			for (const prodRclv of prodsRclvs) {
				// Variables
				const {entidad, id, coleccion_id} = prodRclv;

				// Averigua si se encuentra en el historial
				let regHist = ultsHist.find((n) => n.entidad == entidad && n.entidad_id == id);

				// Específico para capítulos: averigua si se encuentra su colección
				if (!regHist && entidad == "capitulos" && coleccion_id)
					regHist = ultsHist.find((n) => n.entidad == "colecciones" && n.entidad_id == coleccion_id);

				// Si no lo encuentra en el historial, lo agrega como 'sin historial'
				if (!regHist) {
					const nombre = procsFM_Gral.nombresPosibles(prodRclv);
					const fechaRef = prodRclv.statusSugeridoEn;
					const datos = {entidad, entidad_id: id, nombre, fechaRef};
					regsAgregar.push({...datos, SH: true});
				}
			}

			// Fin
			return regsAgregar;
		},
	},

	// FM-PRL, RE-Ents
	puleEdicion: async (entidad, original, edicion) => {
		// Variables
		const familias = comp.obtieneDesdeEntidad.familias(entidad);
		const entEdic = comp.obtieneDesdeEntidad.entEdic(entidad);
		const edicId = edicion.id;
		let camposNull = {};
		let camposRevisar = [];

		// Obtiene los campos a revisar
		for (const campo of variables.camposRevisar[familias]) {
			// Saltea los campos que corresponda
			if (campo.exclusivo && !campo.exclusivo.includes(entidad)) continue;

			// Agrega el campo simple
			camposRevisar.push(campo.nombre);

			// Agrega el campo include
			if (campo.relacInclude) camposRevisar.push(campo.relacInclude);
		}

		// Quita de edición los campos que correspondan
		for (const prop in edicion) {
			// Quita de edición los campos que no se comparan o que sean 'null'
			if (!camposRevisar.includes(prop) || edicion[prop] === null) {
				delete edicion[prop];
				continue;
			}

			// Corrige errores de data-entry
			if (typeof edicion[prop] == "string") edicion[prop] = edicion[prop].trim();

			// CONDICION 1: Los valores de original y edición son significativos e idénticos
			const condic1 =
				edicion[prop] === original[prop] || // son estrictamente iguales
				(typeof original[prop] == "number" && edicion[prop] == original[prop]) || // coincide el número
				(edicion[prop] === "1" && original[prop] === true) || // coincide el boolean
				(edicion[prop] === "0" && original[prop] === false); // coincide el boolean
			if (condic1) camposNull[prop] = null;

			// CONDICION 2: El objeto vinculado tiene el mismo ID
			const condic2 = edicion[prop] && edicion[prop].id && original[prop] && edicion[prop].id === original[prop].id;

			// Si se cumple alguna de las condiciones, se elimina ese método
			if (condic1 || condic2) delete edicion[prop];
		}

		// 3. Acciones en función de si quedan campos
		let quedanCampos = !!Object.keys(edicion).length;
		if (quedanCampos) {
			// Devuelve el id a la variable de edicion
			if (edicId) edicion.id = edicId;

			// Si la edición existe en BD y hubieron campos iguales entre la edición y el original, actualiza la edición
			if (edicId && Object.keys(camposNull).length) await baseDatos.actualizaPorId(entEdic, edicId, camposNull);
		} else {
			// Convierte en 'null' la variable de 'edicion'
			edicion = null;

			// Si había una edición guardada en la BD, la elimina
			if (edicId) await baseDatos.eliminaPorId(entEdic, edicId);
		}

		// Fin
		return edicion;
	},
};

// Funciones
const FN = {
	busqRapida: (m, dato) => {
		const respuesta = {
			id: m.id,
			nombre: m[dato.campos[0]],
			entidad: dato.entidad,
			familia: dato.familia,
			avatar: m.avatar, // específicos para PA-Desambiguar
		};
		if (m.anoEstreno) respuesta.anoEstreno = m.anoEstreno;
		if (m.nombreOriginal) respuesta.nombreOriginal = m.nombreOriginal; // específicos para PA-Desambiguar

		return respuesta;
	},
	titulo: ({entidad, originalUrl}) => {
		// Variables
		const entidadNombre = comp.obtieneDesdeEntidad.entidadNombre(entidad);
		const titulos = [
			// Revisión
			{url: "revision/edicion", titulo: "Revisión de Edicion de"},
			{url: "revision/rechazar", titulo: "Rechazar"},
			{url: "revision/inactivar", titulo: "Revisión de Inactivar"},
			{url: "revision/recuperar", titulo: "Revisión de Recuperar"},

			// Crud
			{url: "historial", titulo: "Historial de"},
			{url: "inactivar", titulo: "Inactivar"},
			{url: "recuperar", titulo: "Recuperar"},
		];

		// Título
		let titulo = titulos.find((n) => originalUrl.includes("/" + n.url + "/")).titulo;
		titulo += comp.obtieneDesdeEntidad.unaUn(entidad);
		titulo += entidadNombre;

		// Fin
		return {titulo, entidadNombre};
	},
	statusRegistro: (registro) => {
		// Variables
		const {entidad, id} = registro;
		const familia = comp.obtieneDesdeEntidad.familia(entidad);
		const {codigo, nombre} = registro.statusRegistro;
		const origen = familia == "producto" ? "P" : "R";
		const cola = "/?entidad=" + entidad + "&id=" + id + "&origen=DT" + origen;

		// Fin
		return {codigo, valor: nombre};
	},
	usuarioCalidad: (usuario, petitFams) => {
		// Contar los casos aprobados y rechazados
		const cantAprob = usuario[petitFams + "Aprob"];
		const cantRech = usuario[petitFams + "Rech"];

		// Mediciones
		const cantidad = cantAprob + cantRech;
		const calidad = cantidad ? parseInt((cantAprob / cantidad) * 100) + "%" : "-";

		// Prepara el resultado
		const sufijo = petitFams == "edics" ? "Ediciones" : "Altas";
		const resultados = [
			{titulo: "Eficacia de " + sufijo, valor: calidad},
			{titulo: "Cant. de " + sufijo, valor: cantidad.toLocaleString("pt")},
		];

		// Fin
		return resultados;
	},
	obtieneMotivoDetalle: async (registro) => {
		// Variables
		const {entidad, id: entidad_id} = registro;
		const condicion = {entidad, entidad_id, statusFinal_id: inactivo_id};

		// Obtiene el motivo del último statusHistorial
		const statusHistorial = await baseDatos.obtienePorCondicionElUltimo("statusHistorial", condicion, "statusFinalEn");
		const motivo =
			statusHistorial && statusHistorial.motivo_id && statusMotivos.find((n) => n.id == statusHistorial.motivo_id);
		const motivoDetalle = motivo && (motivo.general ? statusHistorial.comentario : motivo.descripcion);

		// Fin
		return {motivoDetalle};
	},
};
