"use strict";

import procsFM_PRL from "../2.0-Familias/FM-Procs1-PRL.js";
import procsFM_PR from "../2.0-Familias/FM-Procs2-PR.js";
import procsFM_PL from "../2.0-Familias/FM-Procs3-PL.js";
import procsFM_P from "../2.0-Familias/FM-Procs4-P.js";
import validaFM from "../2.0-Familias/FM-FN-Validar.js";
import procsFM_Gral from "../2.0-Familias/FM-Procs9-Gral.js";
import procsProds_PA from "../2.1-Prods-Agregar/PA-FN4-Procesos.js";
import procsProds_PR from "../2.1-Prods-RUD/PR-FN-Procesos.js";

// Variables
const anchoMaxTablero = 32;

export default {
	// Tableros
	tablRev: {
		obtieneProdsRclvs: () => {
			// Variables
			let respuesta = {};

			// Convierte el array en un objeto
			for (const opcion of ["ST", "SH", "IN", "RC"]) respuesta[opcion] = statusErrores.filter((n) => n[opcion]);

			// Fin
			return respuesta;
		},

		// Productos - AL, SE
		obtieneProds1: async (revId) => {
			// Variables
			const campos = {entidades: entProds, status_id: creados_ids, revId};
			const productos = await procsFM_Gral
				.obtieneRegsSinProblsDeCaptura(campos) // Obtiene los productos en status 'creado' o 'creadoAprob'
				.then((n) =>
					n.filter(
						(m) =>
							m.entidad != "capitulos" || // películas y colecciones
							(aprobados_ids.includes(m.statusColeccion_id) && m.statusRegistro_id == creado_id),
					),
				)
				.then((n) => n.sort((a, b) => b.statusSugeridoEn - a.statusSugeridoEn)) // para los AL
				.then((n) => n.sort((a, b) => b.altaRevisadaEn - a.altaRevisadaEn)); // para los AC

			// AL y AC - Altas y A Completar
			const AL = productos.filter((n) => n.statusRegistro_id == creado_id); // Deja solamente los en status 'creado'
			const AC = productos.filter((n) => n.statusRegistro_id == creadoAprob_id); // Deja solamente los en status 'creadoAprob'

			// Fin
			return {AL, AC};
		},
		// Productos - ED
		obtieneProds2: async (revId) => {
			// Variables
			const include = [...entProdsAsocs, ...entRclvsAsocs];
			const ediciones = await baseDatos.obtieneTodos("prodEdics", include);
			let ED = [];

			// Filtra las ediciones y obtiene los productos
			for (const edicion of ediciones) {
				// Descarta la edición si su producto no está aprobado
				const entidad = comp.obtieneDesdeCampo_id.prodEnt(edicion);
				const asociacion = comp.obtieneDesdeEntidad.asociacion(entidad);
				const producto = edicion[asociacion];
				if (!producto || !aprobados_ids.includes(producto.statusRegistro_id)) continue; // Descarta la edición si su producto no está aprobado

				// Obtiene los productos
				FN_edicion.obtieneElOriginal({edicion, ED, esProd: true, entidad, producto});
			}

			// Acciones varias
			if (ED.length) ED = await procsFM_Gral.sinProblemasDeCaptura(ED, revId); // Descarta los productos con problemas de captura
			if (ED.length > 1) ED = procsFM_PL.eliminaRepetidos(ED); // Descarta los productos repetidos
			if (ED.length > 1) ED.sort((a, b) => b.fechaRef - a.fechaRef); // Ordena por fecha descendente

			// Fin
			return {ED};
		},
		// Productos - RP (no lo estamos usando)
		obtieneProds3: async (revId) => {
			// Obtiene los datos clave de los registros
			const statusRegistro_id = activos_ids;
			let registros = await Promise.all([
				baseDatos.obtieneTodosPorCondicion("peliculas", {statusRegistro_id}),
				baseDatos.obtieneTodosPorCondicion("capitulos", {statusRegistro_id}),
			])
				.then((n) => [
					...n[0].map((m) => ({entidad: "peliculas", ...m})),
					...n[1].map((m) => ({entidad: "capitulos", ...m})),
				])
				.then((n) => n.filter((m) => m.TMDB_id || m.IMDB_id || m.FA_id)); // excluye los que no tengan alguno de esos códigos

			// Obtiene los repetidos
			let repetidos = [];
			while (registros.length > 1) {
				// Obtiene el primer registro y lo elimina
				const registro = registros[0];
				registros.splice(0, 1);

				// Acciones si se encuentra un repetido
				let indice = registros.findIndex(
					(n) =>
						(n.TMDB_id && n.TMDB_id == registro.TMDB_id) ||
						(n.IMDB_id && n.IMDB_id == registro.IMDB_id) ||
						(n.FA_id && n.FA_id == registro.FA_id),
				);
				if (indice > -1) {
					repetidos.push(registro, registros[indice]);
					registros.splice(indice, 1);
				}
			}

			// Fin
			return {RP: repetidos};
		},
		// Rclvs - AL, SL, FM
		obtieneRclvs1: async (revId) => {
			// Variables
			const campos = {entidades: entRclvs, status_id: [creado_id, aprobado_id], revId};
			const rclvs = await procsFM_Gral.obtieneRegsSinProblsDeCaptura(campos);
			let ediciones;

			// Altas
			const AL = rclvs
				.filter((n) => n.statusRegistro_id == creado_id) // AL: Altas
				.sort((a, b) => b.statusSugeridoEn - a.statusSugeridoEn);

			// Con solapamiento
			const SL = rclvs.filter((n) => n.statusRegistro_id == aprobado_id && n.solapamiento);
			if (SL.length) {
				ediciones = ediciones || (await baseDatos.obtieneTodos("rclvEdics"));
				for (let i = SL.length - 1; i > -1; i--) if (ediciones.find((n) => n.epocaDelAno_id == SL[i].id)) SL.splice(i, 1);
			}
			if (SL.length > 1) SL.sort((a, b) => b.statusSugeridoEn - a.statusSugeridoEn);

			// Con fecha móvil
			const FM = rclvs
				.filter((n) => n.fechaMovil && n.statusRegistro_id == aprobado_id) // AL: Altas con fecha móvil
				.filter((n) => {
					let fechaFin_id = n.fechaDelAno_id + (n.diasDeDuracion || 0);
					if (fechaFin_id > 366) fechaFin_id -= 366;
					const actualizar =
						!n.anoFM || // no tiene año
						n.anoFM < anoHoy - 1 || // el año es menor que el año pasado
						(n.anoFM < anoHoy && fechaFin_id < fechaDelAnoHoy_id) || // comenzó el año pasado y ya terminó
						(n.anoFM == anoHoy && // comienza este año
							n.fechaDelAno_id < fechaDelAnoHoy_id && // ya comenzó
							n.fechaDelAno_id <= fechaFin_id && // termina este año
							fechaFin_id < fechaDelAnoHoy_id); // ya terminó
					return actualizar;
				}); // Descarta los que por su fecha, no se deben actualizar
			// Descarta los que ya tienen una edición
			if (FM.length) {
				ediciones = ediciones || (await baseDatos.obtieneTodos("rclvEdics"));
				for (let i = FM.length - 1; i > -1; i--) {
					const {entidad, id} = FM[i];
					const campo_id = comp.obtieneDesdeEntidad.campo_id(entidad);
					if (ediciones.find((n) => n[campo_id] == id)) FM.splice(i, 1);
				}
			}
			// Agrega la fecha de referencia y los ordena
			for (let i = 0; i < FM.length; i++)
				FM[i].fechaRefTexto = fechasDelAno.find((n) => n.id == FM[i].fechaDelAno_id)?.nombre;
			if (FM.length > 1) FM.sort((a, b) => a.fechaDelAno_id - b.fechaDelAno_id);

			// Fin
			return {AL, SL, FM};
		},
		// Rclvs - ED
		obtieneRclvs2: async (revId) => {
			// Variables
			const ediciones = await baseDatos.obtieneTodos("rclvEdics", entRclvsAsocs);
			let ED = [];

			// Obtiene los rclvs
			for (const edicion of ediciones) FN_edicion.obtieneElOriginal({edicion, ED, esRclv: true});

			// Acciones varias
			if (ED.length) ED = await procsFM_Gral.sinProblemasDeCaptura(ED, revId); // Deja solamente los sin problemas de captura
			if (ED.length > 1) ED = procsFM_PL.eliminaRepetidos(ED); // Descarta los repetidos
			if (ED.length > 1) ED.sort((a, b) => new Date(a.fechaRef) - new Date(b.fechaRef)); // Los ordena

			// Fin
			return {ED};
		},
		procesaProdsRclvs: (registros) => {
			// Reconvierte los elementos
			for (const rubro in registros)
				registros[rubro] = registros[rubro].map((n) => {
					// Variables
					const {entidad, entidad_id: id, nombre, fechaRef} = n;
					const fechaRefTexto = comp.fechaHora.diaMesAnoUTC(fechaRef);
					const abrev = entidad.slice(0, 3).toUpperCase();

					// Fin
					return {entidad, id, nombre, fechaRef, fechaRefTexto, abrev};
				});

			// Fin
			return registros;
		},
		procesaProds: (productos) => {
			// Reconvierte los elementos
			for (const rubro in productos)
				productos[rubro] = productos[rubro].map((n) => {
					// Variables
					const {entidad, id} = n;
					const nombre =
						(n.nombreCastellano.length > anchoMaxTablero
							? n.nombreCastellano.slice(0, anchoMaxTablero - 1).trim() + "…"
							: n.nombreCastellano) + (n.anoEstreno ? " (" + n.anoEstreno + ")" : "");
					const fechaRef = n.fechaRef || n.altaRevisadaEn || n.statusSugeridoEn;
					const fechaRefTexto = n.fechaRefTexto || comp.fechaHora.diaMesAnoUTC(fechaRef);
					const abrev = entidad.slice(0, 3).toUpperCase();
					const links = n.linksGral || n.linksTrailer;

					// Comienza el armado de los datos
					let datos = {entidad, id, nombre, fechaRef, fechaRefTexto, abrev, links};

					// Completa los datos
					if (rubro == "ED") datos.edicId = n.edicId;
					if (n.entidad == "colecciones") datos.csl = n.csl;

					// Fin
					return datos;
				});

			// Fin
			return productos;
		},
		procesaRclvs: (rclvs) => {
			// Reconvierte los elementos
			for (const rubro in rclvs)
				rclvs[rubro] = rclvs[rubro].map((n) => {
					// Variables
					const {entidad, id} = n;
					const nombre = n.nombre.length > anchoMaxTablero ? n.nombre.slice(0, anchoMaxTablero - 1) + "…" : n.nombre;
					const fechaRef = n.fechaRef || n.statusSugeridoEn;
					const fechaRefTexto = n.fechaRefTexto || comp.fechaHora.diaMesUTC(fechaRef);
					const abrev = entidad.slice(0, 3).toUpperCase();

					// Comienza el armado de los datos
					const datos = {entidad, id, nombre, fechaRef, fechaRefTexto, abrev};

					// Completa los datos
					if (rubro == "ED") datos.edicId = n.edicId;

					// Fin
					return datos;
				});

			// Fin
			return rclvs;
		},
	},

	// Alta
	cambioStatus: {
		obtieneDatos: async (req) => {
			// Variables
			const {baseUrl, tarea, entidad} = comp.partesDelUrl(req);
			const {id, origen, desaprueba} = req.query;
			const tema = baseUrl.slice(1);
			const codigo = tarea.slice(1); // 'alta', 'rechazar', 'inactivar', 'recuperar'

			// Más variables
			const familia = comp.obtieneDesdeEntidad.familia(entidad);
			const aprobado = !desaprueba || codigo == "alta"; // si aprueba la propuesta del usuario
			const producto = familia == "producto";
			const rclv = familia == "rclv";

			// Obtiene el registro original
			const include = procsFM_Gral.obtieneTodosLosCamposInclude(entidad);
			if (producto) include.push("links");
			const original = await baseDatos.obtienePorId(entidad, id, include);

			// Obtiene el status final, motivo_id, y comentario
			const {statusFinal_id, motivo_id} = await FN.statusFinalMasMotivo({codigo, desaprueba, rclv, entidad, original, req});
			const statusOriginal_id = original.statusRegistro_id;
			const comentario = await procsFM_Gral.comentario({
				...req.body,
				...{entidad, id},
				...{tema, codigo, motivo_id},
				...{statusOriginal_id, statusFinal_id},
			});

			// Más variables
			const revId = req.session.usuario.id;
			const ahora = comp.fechaHora.ahora();
			const revisorPERL = req.session.usuario && req.session.usuario.rol.revisorPERL;
			const petitFams = comp.obtieneDesdeEntidad.petitFams(entidad);
			const usuario_id = original.statusSugeridoPor_id;
			const campoDecision = petitFams + (aprobado ? "Aprob" : "Rech");

			// Fin
			return {
				...{entidad, id, original, statusOriginal_id, statusFinal_id, origen},
				...{codigo, producto, rclv, motivo_id, comentario, aprobado},
				...{revId, ahora, revisorPERL, petitFams, tema, usuario_id, campoDecision},
			};
		},
		actualizaProdAprobEnLink: async (coleccion_id, statusCol) => {
			// Variables
			const prodAprob = activos_ids.includes(statusCol); // antes era 'aprobados_ids'
			const capsID = await baseDatos.obtieneTodosPorCondicion("capitulos", {coleccion_id}).then((n) => n.map((m) => m.id));

			// Actualiza el campo 'prodAprob' a los links de la colección
			await baseDatos.actualizaPorCondicion("links", {capitulo_id: capsID}, {prodAprob});

			// Fin
			return;
		},
		avatarRclv: (reqFile, original) => {
			// Si se recibió un archivo, lo mueve de 'Provisorio' a 'Final' y elimina el original
			if (reqFile) {
				comp.gestionArchivos.mueve(carpProvisorio, carpRclvs.final, reqFile.filename);
				if (original.avatar) comp.gestionArchivos.elimina(carpRclvs.revisar, original.avatar);
			}

			// Si proviene del status 'creado', mueve el avatar de 'Revisar' a 'Final'
			else if (original.statusRegistro_id == creado_id && original.avatar)
				comp.gestionArchivos.mueve(carpRclvs.revisar, carpRclvs.final, original.avatar);

			// Fin
			return;
		},
		prodsAsocs: async (entidad, rclv_id) => {
			// Variables
			const campo_id = comp.obtieneDesdeEntidad.campo_id(entidad);
			const statusSugeridoPor_id = usAutom_id;
			const statusSugeridoEn = comp.fechaHora.ahora();
			const statusCreadoAprob = {statusSugeridoPor_id, statusSugeridoEn, statusRegistro_id: creadoAprob_id};

			// Rutina por prodEnt
			for (const prodEnt of entProds) {
				// Obtiene los productos aprobados vinculados
				const condicion = {[campo_id]: rclv_id, statusRegistro_id: aprobado_id};
				const prodsVinculados = await baseDatos.obtieneTodosPorCondicion(prodEnt, condicion);

				// Actualiza los productos vinculados, quitándole el valor al 'campo_id'
				FN.actualizaLosProdsVinculados({entidad: prodEnt, campo_id, rclv_id});

				// Actualiza los productos aprobados, fijándose si tiene errores
				for (const prodVinculado of prodsVinculados) {
					// Averigua si el producto tiene errores cuando se le actualiza el 'campo_id'
					prodVinculado[campo_id] = 1;
					const errores = await validaFM.consolidado({datos: prodVinculado});

					// Si tiene errores, se le cambia el status a 'creadoAprob'
					if (errores.impideAprobado) {
						baseDatos.actualizaPorId(prodEnt, prodVinculado.id, statusCreadoAprob);

						// Acciones si es una colección
						if (prodEnt == "colecciones") {
							// Actualiza el status de la colección en sus capítulos
							const condicion = {coleccion_id: prodVinculado.id};
							baseDatos.actualizaPorCondicion("capitulos", condicion, {statusColeccion_id: creadoAprob_id});

							// Actualiza sus capítulos que tengan status aprobado
							condicion.statusRegistro_id = aprobado_id;
							baseDatos.actualizaPorCondicion("capitulos", condicion, statusCreadoAprob);
						}
					}
				}
			}
		},
		edicRclvAprobRech: async (entidad, original, revId) => {
			// Variables
			const usuario_id = original.creadoPor_id;
			const familia = comp.obtieneDesdeEntidad.familias(entidad);
			const camposRevisar = variables.camposRevisar[familia].filter((n) => n[entidad] || n[familia]);
			const ahora = comp.fechaHora.ahora();
			let ediciones = {edicsAprob: 0, edicsRech: 0};
			let datosCompleto = {};

			// Prepara la información
			const datosCabecera = {
				entidad,
				entidad_id: original.id,
				sugeridoPor_id: original.creadoPor_id,
				sugeridoEn: original.creadoEn,
				revisadoPor_id: revId,
				revisadoEn: ahora,
				leadTimeEdicion: procsProds_PR.obtieneLeadTime(original.creadoEn, ahora),
			};

			// Obtiene el rclv actual
			const include = procsFM_Gral.obtieneTodosLosCamposInclude(entidad);
			const rclvActual = await baseDatos.obtienePorId(entidad, original.id, include);

			// Rutina para comparar los campos
			for (const campoRevisar of camposRevisar) {
				// Variables
				const campo = campoRevisar.nombre;
				const relacInclude = campoRevisar.relacInclude;

				// Si el campo no fue sugerido por el usuario, saltea la ruta
				if (campo == "prioridad_id") continue;

				// Valores a comparar
				const {valorAprob, valorDesc} = FN.valoresComparar(original, rclvActual, relacInclude, campo);

				// Si ninguna de las variables tiene un valor, saltea la rutina
				if (!valorAprob && !valorDesc) continue;

				// Genera la información
				datosCompleto = {...datosCabecera, campo, titulo: campoRevisar.titulo};
				datosCompleto.valorAprob = FN_edicion.limitaLargo(valorAprob);

				// Si hubo una edición del revisor, actualiza/completa los datos
				if (valorAprob != valorDesc) {
					datosCompleto.valorDesc = FN_edicion.limitaLargo(valorDesc);
					const motivo = ["nombre", "nombreAltern"].includes(campo) ? motivoVersionActual : motivoInfoErronea;
					datosCompleto.motivo_id = motivo.id; // con este campo se sabe si fue rechazado
					datosCompleto.penalizac = motivo.penalizac;
				}

				// Guarda los registros en "edicsHistorial"
				baseDatos.agregaRegistro("edicsHistorial", datosCompleto);

				// Aumenta la cantidad de edicsAprob / edicsRech
				const aprobRech = valorAprob == valorDesc ? "Aprob" : "Rech";
				ediciones["edics" + aprobRech]++;
			}

			// Actualiza en el usuario el campo edicsAprob / edicsRech, según cuál tenga más
			const campoEdic =
				ediciones.edicsAprob > ediciones.edicsRech
					? "edicsAprob"
					: ediciones.edicsAprob < ediciones.edicsRech
						? "edicsRech"
						: "";
			if (campoEdic) baseDatos.variaElValorDeUnCampo("usuarios", usuario_id, campoEdic);

			// Fin
			return;
		},
		producto: async function ({entidad, id, registro, datos, statusFinal_id}) {
			// Variables
			const statusRegistro_id = statusFinal_id;

			// Impacto en campo 'azar'
			FN.asignaAzarEnProd({entidad, id, statusFinal_id});

			// Impactos en rclvs y links --> debe estar después de que se grabó el registro
			await procsFM_PRL.accsEnDependsPorCambioDeStatus(entidad, {...registro, statusRegistro_id});

			// COLECCIONES - Impacto en capitulos y links
			if (entidad == "colecciones") {
				// 1. Actualiza el status de los capítulos
				statusFinal_id == aprobado_id
					? await procsProds_PR.cambioDeStatusCaps(id)
					: await baseDatos.actualizaPorCondicion(
							"capitulos",
							{coleccion_id: id},
							{...datos, statusColeccion_id: statusFinal_id, statusSugeridoPor_id: usAutom_id},
						);

				// 2. Actualiza el campo 'prodAprob' en los links de sus capítulos
				this.actualizaProdAprobEnLink(id, statusFinal_id);

				// 3. Si la colección fue aprobada, actualiza sus status de links
				if (aprobados_ids.includes(statusFinal_id)) {
					// Si no existe su registro 'capsSinLink', lo agrega
					if (!(await baseDatos.obtienePorCondicion("capsSinLink", {coleccion_id: id})))
						await baseDatos.agregaRegistro("capsSinLink", {coleccion_id: id});

					// Actualiza su link
					procsFM_PRL.actualizaCalidadDeLinkEnCol(id);
				}
			}

			// CAPÍTULOS - Impacto en links de su colección
			if (entidad == "capitulos") procsFM_PRL.actualizaCalidadDeLinkEnCol(registro.coleccion_id);

			// Fin
			return;
		},
		rclv: async function ({entidad, id, original, statusFinal_id}) {
			// Si es un aprobado, actualiza el solapamiento
			if (entidad == "epocasDelAno" && statusFinal_id == aprobado_id) procsFM_Gral.actualizaSolapam();

			// Impactos en paises --> debe estar después de que se grabó el original
			await procsFM_PRL.accsEnDependsPorCambioDeStatus(entidad, {...original, statusRegistro_id: statusFinal_id});

			// Impactos en 'productos'
			if (statusFinal_id == inactivo_id) {
				// Borra el vínculo en las ediciones de producto y las elimina si quedan vacías
				procsFM_PRL.elimina.vinculoEdicsProds({rclvEnt: entidad, rclv_id: id});

				// Sus productos asociados dejan de estar vinculados y si no pasan el control de error y estaban aprobados, pasan al status 'creadoAprob'
				await this.prodsAsocs(entidad, id, statusFinal_id);
			}

			// Fin
			return;
		},
	},

	// Edición - Vista
	ingrReempl: async (original, edicion) => {
		// Obtiene la familia
		const familias = original.fuente ? "productos" : "rclvs";

		// Obtiene todos los campos a revisar
		const camposRevisar = [...variables.camposRevisar[familias]]; // Escrito así para desligarlos
		let resultado = [];

		// Deja solamente la intersección entre: los campos presentes en edición y los que se comparan
		for (const campoEdicion in edicion) {
			// Obtiene el campo con varios datos
			const campoRevisar = camposRevisar.find((n) => n.nombre == campoEdicion);

			// Si el campoRevisar no existe en los campos a revisar, saltea la rutina
			if (!campoRevisar) continue;

			// Obtiene las variables de include
			let {relacInclude} = campoRevisar;

			// Criterio para determinar qué valores mostrar
			const esEdicion = true;
			campoRevisar.mostrarOrig = await FN_edicion.valoresParaMostrar(original, relacInclude, campoRevisar);
			campoRevisar.mostrarEdic = await FN_edicion.valoresParaMostrar(edicion, relacInclude, campoRevisar, esEdicion);
			if (!campoRevisar.mostrarEdic) campoRevisar.mostrarEdic = "(vacío)";

			// Consolida los resultados
			resultado.push(campoRevisar);
		}

		// Paises
		const indicePais = resultado.findIndex((n) => n.nombre == "paises_id");
		if (indicePais >= 0) {
			let paises_id;

			// Países original
			paises_id = resultado[indicePais].mostrarOrig;
			const mostrarOrig = paises_id ? await procsProds_PA.datosDuros.paises_idToNombre(paises_id) : "";

			// Países edición
			paises_id = resultado[indicePais].mostrarEdic;
			const mostrarEdic = await procsProds_PA.datosDuros.paises_idToNombre(paises_id);

			// Fin
			resultado[indicePais] = {...resultado[indicePais], mostrarOrig, mostrarEdic};
		}

		// Separa los resultados entre ingresos y reemplazos
		const ingresos = resultado.filter((n) => !n.mostrarOrig); // Datos de edición, sin valor en la versión original
		const reemplazos = resultado.filter((n) => n.mostrarOrig);

		// Fin
		return [ingresos, reemplazos];
	},

	// Links - Vista, API
	obtieneSigProd: async (datos) => {
		// Variables
		const {ediciones, prods} = cantLinksVencPorSem["0"];
		let respuesta;

		// Si no hay nada para revisar, interrumpe la función
		if (!prods) return;

		// Ediciones
		if (ediciones) {
			const edicsConProd = await baseDatos.obtieneTodos("linkEdics", entProdsAsocs);
			respuesta = await FN_links.obtieneProdLink({links: edicsConProd, datos});
			if (respuesta) return respuesta;
		}

		// Obtiene los links
		const links = await FN_links.obtieneLinks.links(); // obtiene los links 'a revisar'
		if (!links.length) return; // Si no hay links, interrumpe la función

		// Inactivar
		const inactivar = links.filter((n) => n.statusRegistro_id == inactivar_id);
		respuesta = await FN_links.obtieneProdLink({links: inactivar, datos});
		if (respuesta) return respuesta;

		// Altas
		const creados = links.filter((n) => n.statusRegistro_id == creado_id);
		respuesta = await FN_links.obtieneProdLink({links: creados, datos});
		if (respuesta) return respuesta;

		// Estándar - Capítulos
		const capitulos = links.filter((n) => n.capitulo_id);
		respuesta = await FN_links.obtieneProdLink({links: capitulos, datos});
		if (respuesta) return respuesta;

		// Estándar - Películas y Colecciones
		const pelisColes = links.filter((n) => !n.capitulo_id);
		respuesta = await FN_links.obtieneProdLink({links: pelisColes, datos});
		if (respuesta) return respuesta;

		// Fin
		return null;
	},
	// Links - Vista
	prodSinLinks: (producto, urlAnterior) => {
		// Variables
		let informacion;
		const vistaAnterior = variables.vistaAnterior(urlAnterior);
		const vistaTablero = variables.vistaTablero;

		// El producto no posee links
		if (!informacion && !producto.links.length)
			informacion = {mensajes: ["Este producto no tiene links en nuestra Base de Datos"]};
		// Agrega los íconos
		if (informacion) informacion.iconos = [vistaAnterior, vistaTablero];

		// Fin
		return informacion;
	},
	// Links - API
	varsLinks: ({link, req}) => {
		const {IN, aprob, motivo_id} = req.query;
		const id = link.id;
		const revId = req.session.usuario.id;
		const decisAprob = aprob == "SI";
		const campoDecision = "links" + (decisAprob ? "Aprob" : "Rech");
		const prodAsoc = comp.obtieneDesdeCampo_id.prodAsoc(link);
		const anoEstreno = link[prodAsoc].anoEstreno;
		const ahora = comp.fechaHora.ahora();
		const fechaVencim = FN_links.fechaVencim({link, IN, ahora});
		const statusRegistro_id = IN == "SI" ? aprobado_id : inactivo_id;
		const statusCreado = link.statusRegistro_id == creado_id;

		// Variables para el historial
		const {statusRegistro_id: statusOriginal_id, statusSugeridoPor_id: statusOriginalPor_id} = link;
		const statusFinal_id = statusRegistro_id;

		// Arma los datos
		const datosLink = {
			...{fechaVencim, anoEstreno, statusSugeridoPor_id: revId, statusSugeridoEn: ahora, statusRegistro_id},
			motivo_id: statusRegistro_id == inactivo_id ? (motivo_id ? motivo_id : link.motivo_id) : null,
		};
		if (statusCreado) {
			datosLink.altaRevisadaPor_id = revId;
			datosLink.altaRevisadaEn = ahora;
			datosLink.leadTimeCreacion = procsProds_PR.obtieneLeadTime(link.creadoEn, ahora);
		}

		// Fin
		let respuesta = {id, statusRegistro_id, statusCreado, decisAprob, datosLink, campoDecision};
		respuesta = {...respuesta, motivo_id, revId, statusOriginalPor_id, statusOriginal_id, statusFinal_id};
		return respuesta;
	},

	// Varios
	edicAprobRech: async function (objeto) {
		// Variables
		const {entidad, original, originalGuardado, revId, campo, aprob, motivo_id} = objeto;
		let {edicion} = objeto;
		const familias = comp.obtieneDesdeEntidad.familias(entidad);
		const entEdic = comp.obtieneDesdeEntidad.entEdic(entidad);
		const decision = "edics" + (aprob ? "Aprob" : "Rech");
		const ahora = comp.fechaHora.ahora();
		const camposRevisar =
			familias == "links"
				? variables.camposRevisar[familias]
				: variables.camposRevisar[familias].filter((n) => n[entidad] || n[familias]);
		const campoRevisar = camposRevisar.find((n) => n.nombre == campo); // obtiene el objeto del campo a revisar
		const {relacInclude} = campoRevisar; // obtiene el método del include
		const titulo = campoRevisar.titulo;
		let motivo;

		// Genera la información a actualizar
		const datos = {
			editadoPor_id: edicion.editadoPor_id,
			editadoEn: edicion.editadoEn,
			edicRevisadaPor_id: revId,
			edicRevisadaEn: ahora,
			leadTimeEdicion: procsProds_PR.obtieneLeadTime(edicion.editadoEn, ahora),
		};

		// Acciones si se aprobó el campo
		if (aprob) {
			// 1. Prepara la info a guardar
			datos[campo] = edicion[campo];
			if (campo == "anoEstreno") datos.epocaEstreno_id = epocasEstreno.find((n) => n.desde <= edicion.anoEstreno).id;

			// 2. Actualiza el registro 'original'
			await baseDatos.actualizaPorId(entidad, original.id, datos);

			// 3. Si es una colección, revisa si corresponde actualizar ese campo en sus capítulos
			if (entidad == "colecciones") await procsProds_PR.transfDatosDeColParaCaps(original, edicion, campo);
		}

		// Acciones si el campo fue sugerido por el usuario
		const camposNoPermInput = ["epocaOcurrencia_id", "publico_id", "prioridad_id"]; // campos que en 'creadoAprob_id' no se completan con el rol 'permInput'
		const fueProvistoPorElUsuario1 = original.statusRegistro_id == creadoAprob_id && !camposNoPermInput.includes(campo);
		const fueProvistoPorElUsuario2 = original.statusRegistro_id == aprobado_id;
		if (fueProvistoPorElUsuario1 || fueProvistoPorElUsuario2) {
			// Actualiza la tabla de 'edicsHistorial'
			let datosEdic = {entidad, entidad_id: original.id, campo, titulo};
			datosEdic = {
				...datosEdic,
				sugeridoPor_id: edicion.editadoPor_id,
				sugeridoEn: edicion.editadoEn,
				revisadoPor_id: revId,
				revisadoEn: ahora,
			};
			// Agrega el motivo del rechazo
			if (!aprob) {
				motivo = edicsMotivos.find((n) => (motivo_id ? n.id == motivo_id : n.info_erronea));
				datosEdic.penalizac = motivo.penalizac;
				datosEdic.motivo_id = motivo.id;
			}
			// Asigna los valores 'aprob' y 'rech'
			const mostrarOrig = await FN_edicion.valoresParaMostrar(original, relacInclude, campoRevisar);
			const mostrarEdic = await FN_edicion.valoresParaMostrar(edicion, relacInclude, campoRevisar);
			datosEdic = FN_edicion.aprobDescParaGuardarEnBd(datosEdic, aprob, mostrarOrig, mostrarEdic);

			// Agrega el registro
			baseDatos.agregaRegistro("edicsHistorial", datosEdic);

			// Aumenta el campo 'edicsAprob/edicsRech' en el registro del usuario
			baseDatos.variaElValorDeUnCampo("usuarios", edicion.editadoPor_id, decision);

			// Si corresponde, penaliza al usuario
			if (motivo) comp.penalizacAcum(edicion.editadoPor_id, motivo, familias);
		}

		// Elimina el valor del campo en el registro de 'edición' y en la variable
		await baseDatos.actualizaPorId(entEdic, edicion.id, {[campo]: null});
		delete edicion[campo];
		if (relacInclude) delete edicion[relacInclude]; // Es necesario eliminarla para que no la compare

		// Disminuye la edición a su mínima expresión, y si corresponde la elimina
		edicion = await procsFM_PR.puleEdicion(entidad, originalGuardado, edicion);

		// Fin
		return edicion;
	},
	carpRaiz: (entidad) => {
		const petitFams = comp.obtieneDesdeEntidad.petitFams(entidad);
		return "carp" + comp.letras.inicialMayus(petitFams);
	},
	revisaAvatar: async function ({entidad, original, edicion, aprob}) {
		// Variables
		const avatarOrig = original.avatar;
		const avatarEdic = edicion.avatar;
		const carpRaiz = this.carpRaiz(entidad);
		const rutaRevisar = globalThis[carpRaiz].revisar;
		const rutaFinal = globalThis[carpRaiz].final;

		// Reemplazo
		if (aprob) {
			// ARCHIVO ORIGINAL: si el 'avatar original' es un archivo, lo elimina
			if (avatarOrig) comp.gestionArchivos.elimina(rutaFinal, avatarOrig);

			// ARCHIVO NUEVO: mueve el archivo de edición a la carpeta definitiva
			comp.gestionArchivos.mueve(rutaRevisar, rutaFinal, avatarEdic);
		}

		// Rechazo - Elimina el archivo de edicion
		else comp.gestionArchivos.elimina(rutaRevisar, avatarEdic);

		// Si es un registro de 'epocasDelAno', guarda el avatar en la carpeta tematica
		if (entidad == "epocasDelAno" && aprob) {
			const carpAvatar = edicion.carpetaAvatars || original.carpetaAvatars;
			const carpDestino = path.join(carpImgsComp, "3-EpocasDelAno", carpAvatar);
			comp.gestionArchivos.copia(carpRclvs.final, carpDestino, edicion.avatar);
		}

		// Fin
		return;
	},
	destinos: {
		cambioStatus: async ({entidad, id, statusFinal_id, origen}) => {
			// Variables
			const idOrigen = "/?id=" + id + "&origen=" + (origen || "TE");
			const entEdic = comp.obtieneDesdeEntidad.entEdic(entidad);
			const campo_id = comp.obtieneDesdeEntidad.campo_id(entidad);
			const siglaFam = comp.obtieneDesdeEntidad.siglaFam(entidad);
			const edicion = await baseDatos.obtienePorCondicion(entEdic, {[campo_id]: id});

			// Destino
			const destino =
				edicion && edicion.avatar // es clave para enviar también los rechazados
					? "/revision/avatar/" + entidad + idOrigen
					: statusFinal_id == creadoAprob_id
						? edicion
							? "/revision/edicion/" + entidad + idOrigen // status creadoAprob
							: "/" + entidad + "/edicion/" + siglaFam + "/?id=" + id // sin edicion
						: "/" + entidad + "/inactivar-captura" + idOrigen; // al tablero de revisión

			// Fin
			return destino;
		},
		avatar: async ({entidad, id, original, edicion, origen}) => {
			// Variables
			const idOrigen = "/?id=" + id + "&origen=" + origen;
			if (!original) original = await baseDatos.obtienePorId(entidad, id);

			// Destino
			const destino =
				original.statusRegistro_id == creadoAprob_id || (edicion && original.statusRegistro_id == aprobado_id)
					? "/revision/edicion/" + entidad + idOrigen // quedan campos por revisar y el status es aprobados, se redirige a la edición del producto
					: "/" + entidad + "/inactivar-captura" + idOrigen; // De lo contrario, libera el registro y se redirige al origen

			// Fin
			return destino;
		},
		unificaStatus: async ({entidad, id, statusRegistro_id, siglaFam, producto, rclv}) => {
			// Variables
			let destino;

			// Producto y Rclv
			if (producto || rclv)
				destino =
					statusRegistro_id == recuperar_id
						? "/revision/recuperar/" + entidad + "/?id=" + id // Revisión de recuperar
						: statusRegistro_id == inactivar_id
							? "/revision/inactivar/" + entidad + "/?id=" + id // Revisión de inactivar
							: "/" + entidad + "/detalle/" + siglaFam + "/?id=" + id;
			// Links
			else {
				// Obtiene el producto
				const link = await baseDatos.obtienePorId("links", id);
				const prodEnt = comp.obtieneDesdeCampo_id.prodEnt(link);
				const prodCampo_id = comp.obtieneDesdeCampo_id.prodCampo_id(link);
				const prodId = link[prodCampo_id];

				// Destino
				destino = "/" + prodEnt + "/abm-links/p/?id=" + prodId;
			}

			// Fin
			return destino;
		},
	},
};

// Funciones
const FN_links = {
	obtieneLinks: {
		ediciones: () => baseDatos.obtieneTodos("linkEdics", entProdsAsocs),
		links: async () => {
			// Obtiene los links en status 'a revisar'
			const condicion = {statusRegistro_id: revisar_ids, prodAprob: true};
			const originales = await baseDatos
				.obtieneTodosPorCondicion("links", condicion, entProdsAsocs)
				.then((n) => n.sort((a, b) => (a.capitulo_id && !b.capitulo_id ? -1 : !a.capitulo_id && b.capitulo_id ? 1 : 0))) // agrupados por capítulos y no capítulos
				.then((n) => n.sort((a, b) => (a.capitulo_id && b.capitulo_id ? a.capitulo_id - b.capitulo_id : 0))) // ordenados por capítulos
				.then((n) => n.sort((a, b) => (a.capitulo_id && b.capitulo_id ? a.grupoCol_id - b.grupoCol_id : 0))); // ordenados por colección

			// Fin
			return originales;
		},
	},
	obtieneProdLink: async function ({links, datos}) {
		if (!links.length) return;

		// Variables
		const {entidad, id, revId} = datos;
		let productos;

		// Obtiene los productos
		productos = this.obtieneProds(links);
		productos = await this.puleLosResultados({productos, revId});

		// Si no hay productos, interrumpe la función
		if (!productos.length) return;

		// Fin
		return entidad && id
			? this.prodDistintoAlActual({productos, entidad, id}) || null // Devuelve un producto con link a revisar
			: {entidad: productos[0].entidad, id: productos[0].id}; // Devuelve un producto con edición de link a revisar
	},
	obtieneProds: (links) => {
		// Variables
		let productos = [];

		// Obtiene los productos
		for (const link of links) {
			// Variables
			const entidad = comp.obtieneDesdeCampo_id.prodEnt(link);
			const asociacion = comp.obtieneDesdeEntidad.asociacion(entidad);

			// Obtiene la fechaRef
			const campoFecha = link.statusRegistro_id ? "statusSugeridoEn" : "editadoEn";
			const fechaRef = link[campoFecha];

			// Acumula los productos
			productos.push({...link[asociacion], entidad, fechaRef});
		}

		// Fin
		return productos;
	},
	puleLosResultados: async ({productos, revId}) => {
		// Deja solamente los registros sin problemas de captura
		if (productos.length) productos = await procsFM_Gral.sinProblemasDeCaptura(productos, revId);

		// Acciones si hay más de un producto
		if (productos.length > 1) {
			// Elimina los repetidos dentro del grupo
			productos = procsFM_PL.eliminaRepetidos(productos);

			// Ordena los productos
			// productos
			// 	.sort((a, b) => a.fechaRef - b.fechaRef) // por fecha más antigua
			// 	.sort((a, b) => (a.numCap && b.numCap ? a.numCap - b.numCap : a.numCap ? -1 : 0)) // por capítulo
			// 	.sort((a, b) => (a.numTemp && b.numTemp ? a.numTemp - b.numTemp : a.numTemp ? -1 : 0))
			// 	.sort((a, b) => (a.coleccion_id && b.coleccion_id ? a.coleccion_id - b.coleccion_id : a.coleccion_id ? -1 : 0)) // por colección
			// 	.sort((a, b) => (a.entidad < b.entidad ? -1 : a.entidad > b.entidad ? 1 : 0)); // por entidad
		}

		// Fin
		return productos;
	},
	prodDistintoAlActual: ({productos, entidad, id}) => {
		// Elije un producto distinto al actual
		let sigProd = productos.find((n) => n.entidad != entidad || n.id != id);
		if (sigProd) sigProd = {entidad: sigProd.entidad, id: sigProd.id};

		// Fin
		return sigProd;
	},
	fechaVencim: ({link, ahora, IN}) => {
		// Resultado para rechazado
		if (IN != "SI") return null;

		// Variables
		const ahoraTiempo = ahora.getTime();
		const entidad = link.capitulo_id ? "capitulos" : "pelisColes";

		// Obtiene la cantidad de links que vence cada semana
		const cantLinksVencPorSem_valores = Object.values(cantLinksVencPorSem)
			.slice(0, -1) // descarta los registros que no pertenecen a semanas
			.slice(linkSemInicial) // descarta los registros de las semanas anteriores a linkSemInicial
			.map((n) => n[entidad]);
		const menorCantLinks = Math.min(...cantLinksVencPorSem_valores);

		// Obtiene la semana a la cual agregarle una fecha de vencimiento, comenzando desde la más reciente
		const semana = cantLinksVencPorSem_valores.findLastIndex((n) => n == menorCantLinks) + linkSemInicial;

		// Actualiza provisoriamente los links vencidos por semana
		cantLinksVencPorSem[semana][entidad]++;

		// Fin
		return new Date(ahoraTiempo + semana * unaSemana);
	},
};
const FN_edicion = {
	obtieneElOriginal: ({edicion, ED, esProd, esRclv, entidad, producto}) => {
		// Variables
		const entidadRclv = comp.obtieneDesdeCampo_id.rclvEnt(edicion);
		let rclv;
		// Descarta la edición si su rclv no está aprobado
		if (entidadRclv) {
			// Variables
			const asociacionRclv = comp.obtieneDesdeEntidad.asociacion(entidadRclv);
			rclv = edicion[asociacionRclv];

			// Descarta la edición
			if (esProd && rclv && rclv.statusRegistro_id != aprobado_id) return; // Descarta la edición si tiene un rclv y no está aprobado
			if (esRclv && (!rclv || rclv.statusRegistro_id != aprobado_id)) return;
		}

		// Obtiene los productos
		const original = producto || rclv;
		const {editadoEn} = edicion;
		entidad = entidad || entidadRclv;
		ED.push({
			...{entidad, edicId: edicion.id, ...original},
			...{fechaRef: editadoEn, fechaRefTexto: comp.fechaHora.diaMesAnoUTC(editadoEn)},
		});

		// Fin
		return;
	},
	valoresParaMostrar: async (registro, relacInclude, campoRevisar, esEdicion) => {
		// Variables
		const {camposSiNo} = variables;
		const campo = campoRevisar.nombre;

		// Obtiene una primera respuesta
		let resultado = relacInclude
			? registro[relacInclude] && registro[relacInclude].nombre // con relación include
			: registro[campo]; // Muestra el valor 'simple'

		// Casos especiales
		if (camposSiNo.includes(campo)) resultado = resultado == 1 ? "SI" : resultado == 0 ? "NO" : "";
		// Prioridad
		else if (campo == "prioridad_id") resultado = prioridadesRclv.find((n) => n.id == resultado).nombre;
		// Reemplaza 'Ninguno' por 'null'
		else if (!esEdicion && entRclvsCampos_id.includes(campo) && registro[campo] == ninguno_id) resultado = null;

		// Últimas correcciones
		if (resultado === "") resultado = null;

		// Fin
		return resultado;
	},
	aprobDescParaGuardarEnBd: function (datos, aprob, mostrarOrig, mostrarEdic) {
		// Variables
		const valorDesc = aprob ? mostrarOrig : mostrarEdic;
		const valorAprob = aprob ? mostrarEdic : mostrarOrig;

		// Acota el largo a su máximo valor permitido
		datos.valorDesc = valorDesc && this.limitaLargo(valorDesc);
		datos.valorAprob = valorAprob && this.limitaLargo(valorAprob);

		// Fin
		return datos;
	},
	limitaLargo: (valor) => (typeof valor == "string" ? valor.slice(0, 100) : valor), // 100 es el largo máximo del valor en la BD
};
const FN = {
	purgaEdicionRclv: (edicion, entidad) => {
		// Quita de edición los campos 'null'
		for (const prop in edicion) if (edicion[prop] === null) delete edicion[prop];

		// Quita de edición los campos que no se comparan
		const familias = comp.obtieneDesdeEntidad.familias(entidad);
		const campos = variables.camposRevisar[familias].map((n) => n.nombre);
		for (const prop in edicion) if (!campos.includes(prop)) delete edicion[prop];

		// Fin
		return edicion;
	},
	actualizaLosProdsVinculados: async ({entidad, campo_id, rclv_id}) => {
		// Variables
		const condicion = {[campo_id]: rclv_id};
		const datos = {[campo_id]: 1};

		// Actualiza
		await baseDatos.actualizaPorCondicion(entidad, condicion, datos);

		// Fin
		return;
	},
	statusFinalMasMotivo: async ({codigo, desaprueba, rclv, entidad, original, req}) => {
		// Variables
		const statusAprob = codigo == "alta" || (codigo == "inactivar" && desaprueba) || (codigo == "recuperar" && !desaprueba);
		const datos = {entidad, ...original, publico: true, epocaOcurrencia: true};
		const impideAprobado = statusAprob && !rclv ? await validaFM.consolidado({datos}).then((n) => n.impideAprobado) : null;

		// Obtiene el status final
		const statusFinal_id = statusAprob
			? rclv
				? aprobado_id // si es un rclv, se aprueba
				: impideAprobado // si es un producto, revisa si tiene errores que impidan su aprobación
					? creadoAprob_id // si tiene errores que impiden el aprobado, status 'creadoAprob'
					: entidad == "capitulos"
						? original.statusColeccion_id // capítulo sin errores, toma el status de su colección
						: aprobado_id // película/colección sin errores, queda aprobado
			: inactivo_id;

		// Obtiene el motivo
		const motivoRegAnt = ["inactivar", "recuperar"].includes(codigo)
			? await baseDatos
					.obtienePorCondicionElUltimo("statusHistorial", {entidad, entidad_id: original.id}, "statusFinalEn")
					.then((n) => n.motivo_id)
			: null;
		const motivo_id = motivoRegAnt
			? motivoRegAnt // si es un inactivar o recuperar, lo toma del registro anterior
			: codigo == "rechazar"
				? req.body.motivo_id // si es un rechazo, lo toma del formulario
				: null;

		// Fin
		return {statusFinal_id, motivo_id};
	},
	valoresComparar: (original, rclvActual, relacInclude, campo) => {
		// Valores a comparar
		let valorAprob = relacInclude ? rclvActual[relacInclude].nombre : rclvActual[campo];
		let valorDesc = relacInclude ? original[relacInclude].nombre : original[campo];

		// Casos especiales
		if (["soloCfc", "ama"].includes(campo)) {
			valorAprob = rclvActual[campo] == 1 ? "SI" : "NO";
			valorDesc = original[campo] == 1 ? "SI" : "NO";
		}
		if (campo == "epocaOcurrencia_id") {
			valorAprob = rclvActual[relacInclude].nombre_pers;
			valorDesc = original[relacInclude].nombre_pers;
		}

		// Fin
		return {valorAprob, valorDesc};
	},
	asignaAzarEnProd: async ({entidad, id, statusFinal_id}) => {
		// Si el registro no está aprobado, interrumpe la función
		if (!aprobados_ids.includes(statusFinal_id)) return;

		// Impacto en campo 'azar'
		const azar = procsFM_P.azar();
		baseDatos.actualizaPorId(entidad, id, {azar});

		// Fin - en el status 'creadoAprob_id', no se le aplican los azar a los capítulos, porque el campo 'capEnCons' es false
		return;
	},
};
