"use strict";

// Variables
import procsFM_PRL from "../2.0-Familias/FM-Procs1-PRL.js";
import procsFM_PR from "../2.0-Familias/FM-Procs2-PR.js";
import procsFM_PL from "../2.0-Familias/FM-Procs3-PL.js";
import procsFM_R from "../2.0-Familias/FM-Procs5-R.js";
import procsFM_Gral from "../2.0-Familias/FM-Procs9-Gral.js";
import procsProds_PA from "../2.1-Prods-Agregar/PA-FN4-Procesos.js";
import procsProds_PR from "../2.1-Prods-RUD/PR-FN-Procesos.js";
import procsRclvs from "../2.2-RCLVs/RCLV-FN-Procesos.js";
import validaRclvs from "../2.2-RCLVs/RCLV-FN-Validar.js";
import procsLinks from "../2.3-Links/LK-FN-Procesos.js";
import procesos from "./RE-Procesos.js";

export default {
	// Tablero
	tableroControl: async (req, res) => {
		const tiempo0 = Date.now();
		// Variables
		const tema = "revisionEnts";
		const codigo = "tableroControl";
		const revId = req.session.usuario.id;

		// De uso general
		let prodsRclvs = procesos.tablRev.obtieneProdsRclvs();

		// Productos y Ediciones
		let prods1 = procesos.tablRev.obtieneProds1(revId); // AL: Altas, AC: Aprobados a completar
		let prods2 = procesos.tablRev.obtieneProds2(revId); // Ediciones
		let prods3 = []; //  procesos.tablRev.obtieneProds3(); // películas y capítulos repetidos

		// Rclvs
		let rclvs1 = procesos.tablRev.obtieneRclvs1(revId); // AL, SL, FM
		let rclvs2 = procesos.tablRev.obtieneRclvs2(revId); // Ediciones

		// Links
		let sigProd = procesos.obtieneSigProd({revId});

		// Espera a que se actualicen todos los resultados
		let datos = [prods1, prods2, prods3, rclvs1, rclvs2, sigProd];
		[prods1, prods2, prods3, rclvs1, rclvs2, sigProd] = await Promise.all(datos);

		// Consolida por familia
		let prods = {...prods1, ...prods2, ...prods3};
		let rclvs = {...rclvs1, ...rclvs2};

		// Elimina duplicados entre ED y AL
		if (prods.ED.length && prods.AC.length) prods.AC = prods.AC.filter((ac) => !prods.ED.find((ed) => ed.id == ac.id));

		// Consolida y procesa los productos y rclvs
		prodsRclvs = procesos.tablRev.procesaProdsRclvs(prodsRclvs);
		prods = procesos.tablRev.procesaProds(prods);
		rclvs = procesos.tablRev.procesaRclvs(rclvs);

		// Genera información para la vista
		const dataEntry = (req.session.tableros && req.session.tableros.entidades) || {};
		const mostrarRclvs = Object.values(rclvs).reduce((acum, i) => acum + i.length, 0);
		const dt = "/detalle/";
		const ed = "/edicion/";
		const rv = "revision/";

		// Va a la vista - return res.send({prodsRclvs, prods, rclvs, sigProd, dataEntry, mostrarRclvs});
		return res.render("CMP-0Estructura", {
			...{tema, codigo, titulo: "Tablero de Revisión"},
			...{prodsRclvs, prods, rclvs, sigProd, dataEntry, mostrarRclvs},
			...{dt, ed, rv},
		});
	},

	// Revisión de registros
	form: {
		altaProd: async (req, res) => {
			// Variables
			const tema = "revisionEnts";
			const codigo = "alta/p";
			const entidad = comp.obtieneEntidadDesdeUrl(req);
			const {id} = req.query;
			const origen = req.query.origen || "TE"; // puede venir de Detalle
			const familia = comp.obtieneDesdeEntidad.familia(entidad);

			// Obtiene el registro original
			const include = procsFM_Gral.obtieneTodosLosCamposInclude(entidad);
			include.push("statusRegistro", "creadoPor", "statusSugeridoPor");
			if (entidad == "colecciones") include.push("capitulos");
			if (entidad == "capitulos") include.push("coleccion");
			const original = await baseDatos.obtienePorId(entidad, id, include);

			// Obtiene avatar original
			const imgDerPers = procsFM_Gral.obtieneAvatar(original).orig;

			// Configura el título de la vista
			const entidadNombre = comp.obtieneDesdeEntidad.entidadNombre(entidad);
			const titulo = "Revisar el Alta de" + (entidad == "capitulos" ? "l " : " la ") + entidadNombre;
			// Ayuda para el titulo
			const ayudasTitulo = [
				"Necesitamos que nos digas si estás de acuerdo en que está alineado con nuestro perfil.",
				"Si considerás que no, te vamos a pedir que nos digas el motivo.",
			];

			// Info para el bloque Izquierdo
			const {infoGral, actores} = procsProds_PR.bloqueIzq(original);
			const bloqueIzq = {infoGral, actores};

			// Bloque Derecho
			const bloqueDer = {
				registro: await procsFM_PR.obtieneDatos.bloques.registro({...original, entidad}),
				usuario: await procsFM_PR.obtieneDatos.bloques.usuario(original.statusSugeridoPor_id, entidad),
			};

			// Info para la vista
			const statusRegistro_id = original.statusRegistro_id;
			const statusCreado = statusRegistro_id == creado_id;
			const statusLink_id = [creado_id, aprobado_id, recuperar_id];
			const links = await procsProds_PR.obtieneLinksDelProducto({entidad, id, statusLink_id, origen: "RA"});
			const status_id = statusRegistro_id;
			const datosProvs = procsProds_PA.datosDuros.datosProvs(original);

			// Va a la vista
			return res.render("CMP-0Estructura", {
				...{tema, codigo, titulo, ayudasTitulo, origen},
				...{entidad, id, familia, status_id, statusCreado},
				...{entidadNombre, registro: original, links},
				...{imgDerPers, tituloImgDerPers: original.nombreCastellano},
				...{bloqueIzq, bloqueDer, rclvs: [], datosProvs},
				...{urlActual: req.session.urlActual, cartelRechazo: true},
			});
		},
		avatar: async (req, res) => {
			// Tema y Código
			const tema = "revisionEnts";
			const codigo = "edicionAvatar";

			// Variables
			const entidad = comp.obtieneEntidadDesdeUrl(req);
			const {id, edicId} = req.query;
			const entEdic = comp.obtieneDesdeEntidad.entEdic(entidad);
			const origen = req.query.origen || "TE"; // puede venir de Detalle

			// Obtiene el producto 'Original' y 'Editado'
			const usuario_id = await baseDatos.obtienePorId(entEdic, edicId).then((n) => n.editadoPor_id);
			let [original, edicion] = await procsFM_PRL.obtieneOriginalEdicion({entidad, entId: id, usuario_id});
			original = await procsFM_PL.obtieneColCaps.consolidado(original, entidad, usuario_id);

			// Obtiene el avatar
			const avatar = procsFM_Gral.obtieneAvatar(original, edicion);
			if (avatar.orig == avatar.edic) {
				// Limpia el valor del campo avatar en la BD
				await baseDatos.actualizaPorId(entEdic, edicId, {avatar: null});

				// Redirige
				const destino = await procesos.destinos.avatar({entidad, id, original, edicion, origen});
				return res.redirect(destino);
			}

			// Más variables
			const familia = comp.obtieneDesdeEntidad.familia(entidad);
			const entidadNombre = comp.obtieneDesdeEntidad.entidadNombre(entidad);
			const delLa = comp.obtieneDesdeEntidad.delLa(entidad);
			const nombre = original.nombreCastellano || original.nombre;
			const titulo = "Revisión del la Imagen" + delLa + entidadNombre + ": " + nombre;
			const avatarsExternosPelis = variables.avatarsExternosPelis(nombre);
			const motivos = edicsMotivos.filter((m) => m.avatar_prods);

			// Fin
			return res.render("CMP-0Estructura", {
				...{tema, codigo, titulo, origen},
				...{entidad, id, familia, entidadNombre, urlActual: req.session.urlActual},
				...{registro: original, prodOrig: original, prodEdic: edicion},
				...{motivos, avatar, avatarsExternosPelis},
				...{cartelGenerico: true, cartelRechazo: true, estrucPers: true},
			});
		},
		edicion: async (req, res) => {
			// Tema y Código
			const tema = "revisionEnts";
			const codigo = "edicion";

			// Variables
			const entidad = comp.obtieneEntidadDesdeUrl(req);
			const {id, edicId} = req.query;
			const origen = req.query.origen || "TE"; // puede venir de Detalle
			const familia = comp.obtieneDesdeEntidad.familia(entidad);
			const entEdic = comp.obtieneDesdeEntidad.entEdic(entidad);
			const entidadNombre = comp.obtieneDesdeEntidad.entidadNombre(entidad);
			const delLa = comp.obtieneDesdeEntidad.delLa(entidad);
			const titulo = "Revisión de la Edición" + delLa + entidadNombre;

			// Obtiene el producto 'Original' y 'Editado'
			const usuario_id = await baseDatos.obtienePorId(entEdic, edicId).then((n) => n.editadoPor_id);
			let [original, edicion] = await procsFM_PRL.obtieneOriginalEdicion({entidad, entId: id, usuario_id});
			original = await procsFM_PL.obtieneColCaps.consolidado(original, entidad, usuario_id);

			// Más variables
			const canonNombre = familia == "rclv" ? procsFM_R.canonNombre(original) : null;
			const bloqueDer = {
				registro: await procsFM_PR.obtieneDatos.bloques.registro({...original, entidad}),
				usuario: await procsFM_PR.obtieneDatos.bloques.usuario(usuario_id),
			};
			const imgDerPers = procsFM_Gral.obtieneAvatar(original).orig;
			const motivos = edicsMotivos.filter((m) => m.prods);

			// Obtiene los ingresos y reemplazos
			const [ingresos, reemplazos] = await procesos.ingrReempl(original, edicion);

			// Variables para la vista
			const datosProvs = procsProds_PA.datosDuros.datosProvs(original);
			const ayudasTitulo = [
				"Necesitamos que nos digas si estás de acuerdo con la información editada.",
				"Si considerás que no, te vamos a pedir que nos digas el motivo.",
			];

			// Va a la vista
			return res.render("CMP-0Estructura", {
				...{tema, codigo, titulo, ayudasTitulo, origen}, //title: original.nombreCastellano,
				...{entidad, id, familia, registro: original, prodOrig: original, prodEdic: edicion},
				...{canonNombre, entidadNombre, imgDerPers, datosProvs},
				...{ingresos, reemplazos, motivos, bloqueDer, urlActual: req.session.urlActual},
				...{cartelGenerico: true},
			});
		},
		links: async (req, res) => {
			// Variables
			const tema = "revisionEnts";
			const codigo = "abmLinks";
			const entidad = comp.obtieneEntidadDesdeUrl(req);
			const {id} = req.query;
			const revId = req.session.usuario.id;
			const origen = "TE";

			// Configura el título
			const entidadNombre = comp.obtieneDesdeEntidad.entidadNombre(entidad);
			const titulo = "Revisar los Links de" + (entidad == "capitulos" ? "l " : " la ") + entidadNombre;

			// Obtiene el prodOrig con sus links originales para verificar que los tenga
			let [original, edicion] = await procsFM_PRL.obtieneOriginalEdicion({entidad, entId: id, usuario_id: revId});
			original = await procsFM_PL.obtieneColCaps.consolidado(original, entidad, revId);
			const producto = {...original, ...edicion, id: original.id};

			// Obtiene todos los links
			const campo_id = comp.obtieneDesdeEntidad.campo_id(entidad);
			const include = ["statusRegistro", "ediciones", "prov", "tipo", "motivo"];
			const links = await baseDatos.obtieneTodosPorCondicion("links", {[campo_id]: id}, include);
			links.sort((a, b) => a.tipo_id - b.tipo_id);
			for (const link of links) {
				if (!link.prov.embededAgregar || !link.gratuito) link.href = "//" + link.url;
				link.cond = procsLinks.condicion(link, revId, tema);
				link.idioma = link.castellano ? "enCast" : link.subtitulos ? "subtCast" : "otroIdioma";
			}
			producto.links = links;

			// Errores del producto a verificar
			const informacion = procesos.prodSinLinks(producto, req.session.urlAnterior);
			if (informacion) return res.render("CMP-0Estructura", {informacion});

			// Información para la vista
			const avatar = producto.avatar
				? (!producto.avatar.includes("/") ? "/imgsPropio/1-Productos/Final/" : "") + producto.avatar
				: "/imgsPropio/Avatar/Prod-Generico.jpg";
			const motivos = statusMotivos.filter((n) => n.links).map((n) => ({id: n.id, descripcion: n.descripcion}));
			const camposARevisar = camposLinks.map((n) => n.nombre);
			const imgDerPers = procsFM_Gral.obtieneAvatar(producto).orig;
			const ayudasTitulo = ["Sé muy cuidadoso de aprobar sólo links que respeten los derechos de autor"];
			const interesDelUsuario = await procsProds_PR.obtieneInteresDelUsuario({usuario_id: revId, entidad, entidad_id: id});

			// Va a la vista
			return res.render("CMP-0Estructura", {
				...{tema, codigo, titulo, ayudasTitulo, origen},
				...{entidad, id, registro: producto, prodOrig: producto, avatar, usuario_id: revId, familia: "producto"},
				...{links, linksProvs, linksTipos, motivos},
				...{camposARevisar, calidadesDeLink, interesDelUsuario},
				...{imgDerPers, cartelGenerico: true},
			});
		},
		cambiarMotivo: async (req, res) => {
			// Variables
			const tema = "fmCrud";
			const codigo = "cambiarMotivo";
			const entidad = comp.obtieneEntidadDesdeUrl(req);
			const {id, origen, prodRclv, ultHist} = {...req.query, ...req.parametros};
			const petitFams = comp.obtieneDesdeEntidad.petitFams(entidad);
			const entPetitFams = comp.obtieneEntPetitFams(petitFams);
			const titulo = "Cambiar el Motivo";

			// Datos para la vista
			const motivo = ultHist.motivo_id ? statusMotivos.find((n) => n.id == ultHist.motivo_id) : null;
			const motivos = statusMotivos.filter((n) => n[petitFams]);
			const entidades = globalThis[entPetitFams];
			const entsNombre = globalThis[entPetitFams + "Nombre"];
			const imgDerPers = procsFM_Gral.obtieneAvatar(prodRclv).orig;
			const familia = comp.obtieneDesdeEntidad.familia(entidad);

			// Envía la info a la vista
			return res.render("CMP-0Estructura", {
				...{tema, codigo, titulo, origen},
				...{familia, entidad, id, registro: prodRclv, motivo, ultHist, imgDerPers},
				...{entidades, entsNombre, motivos},
				cartelGenerico: true,
			});
		},
		unificaStatus: async (req, res) => {
			// Variables
			const tema = "fmCrud";
			const codigo = "unificaStatus";
			const entidad = comp.obtieneEntidadDesdeUrl(req);
			const esLink = entidad == "links";
			const titulo = "Corregir el Status";
			const {id, prodRclv: registro} = {...req.query, ...req.parametros};
			const {originalUrl} = req;
			const origen = "TE";

			// Obtiene el historial
			const historialStatus = await procsFM_Gral.historialDeStatus.obtiene({entidad, ...registro});

			// Links
			if (esLink) {
				const prodEnt = comp.obtieneDesdeCampo_id.prodEnt(registro);
				const prodCampo_id = comp.obtieneDesdeCampo_id.prodCampo_id(registro);
				const prodId = registro[prodCampo_id];
				const producto = await baseDatos.obtienePorId(prodEnt, prodId);
				registro.nombreCastellano = "Link - " + producto.nombreCastellano;
			}

			// Datos para la vista
			const imgDerPers = esLink ? "/imgsPropio/Varios/Link.jpg" : procsFM_Gral.obtieneAvatar(registro).orig;
			const familia = comp.obtieneDesdeEntidad.familia(entidad);
			registro.fecha = comp.fechaHora.diaMesAnoUTC(registro.statusSugeridoEn);

			// Fin
			return res.render("CMP-0Estructura", {
				...{tema, codigo, titulo, origen, originalUrl},
				...{entidad, id, registro, imgDerPers},
				...{historialStatus, familia},
				cartelGenerico: true,
			});
		},
	},
	guardar: {
		avatar: async (req, res) => {
			// Variables
			const entidad = comp.obtieneEntidadDesdeUrl(req);
			const {id, edicId, rechazar, motivo_id} = {...req.query, ...req.body};
			const original = await baseDatos.obtienePorId(entidad, id);
			const entEdic = comp.obtieneDesdeEntidad.entEdic(entidad);
			let edicion = await baseDatos.obtienePorId(entEdic, edicId);
			const aprob = !rechazar;

			// 1. PROCESOS PARTICULARES PARA AVATAR
			await procesos.revisaAvatar({entidad, original, edicion, aprob});

			// Más variables
			const revId = req.session.usuario.id;
			const originalGuardado = aprob ? {...original, avatar: edicion.avatar} : {...original};
			const origen = req.query.origen || "TE"; // puede venir de Detalle

			// 2. PROCESOS COMUNES A TODOS LOS CAMPOS
			edicion = await procesos.edicAprobRech({
				...{entidad, original, originalGuardado},
				...{edicion, revId, campo: "avatar", aprob, motivo_id},
			});

			// 3. Acciones si se terminó de revisar la edición de un producto
			if (!edicion && entEdic == "prodEdics")
				await procsProds_PR.accionesPorCambioDeStatus({entidad, registro: originalGuardado});

			// Opciones de redireccionamiento
			const destino = await procesos.destinos.avatar({entidad, id, original, edicion, origen});

			// Fin
			return res.redirect(destino);
		},
		solapam: async (req, res) => {
			// Variables
			const {entidad, id} = req.query;
			const revId = req.session.usuario.id;
			const ahora = comp.fechaHora.ahora();
			let datos = {...req.body, entidad}; // la 'entidad' hace falta para una función posterior

			// Averigua si hay errores de validación y toma acciones
			const errores = await validaRclvs.fecha(datos);
			if (errores) {
				// Guarda session
				req.session.epocasDelAno = datos;

				// Fin
				return res.redirect(req.originalUrl);
			}

			// Procesa los datos del Data Entry
			datos = procsRclvs.altaEdicGuardar.procesaLosDatos(datos);
			for (const prop in datos) if (datos[prop] === null) delete datos[prop];

			// Actualiza el registro original
			datos = {...datos, editadoPor_id: revId, editadoEn: ahora};
			await baseDatos.actualizaPorId("epocasDelAno", id, datos);

			// Actualiza el solapamiento
			procsFM_Gral.actualizaSolapam(); // no hace falta el await, porque no se usa en la vista

			// Fin
			return res.redirect("/revision/tablero");
		},
		cambiarMotivo: async (req, res) => {
			// Variables
			const {siglaFam, entidad} = comp.partesDelUrl(req);
			const {id, motivo_id, entDupl, idDupl, ultHist, origen} = {...req.query, ...req.body};
			const {statusFinal_id} = ultHist;

			// Genera el comentario
			let {comentario} = req.body;
			comentario = await procsFM_Gral.comentario({entidad, id, motivo_id, comentario, entDupl, idDupl, statusFinal_id});

			// Actualiza el motivo en el último registro del historial
			await baseDatos.actualizaPorId("statusHistorial", ultHist.id, {motivo_id, comentario});

			// Genera la 'cola'
			let cola = "/?id=" + id;
			if (origen) cola += "&origen=" + origen;

			// Fin
			return res.redirect("/" + entidad + "/historial/" + siglaFam + cola);
		},
		unificaStatus: {
			conEntidad: async (req, res) => {
				// Variables
				const entidad = comp.obtieneEntidadDesdeUrl(req);
				const familia = comp.obtieneDesdeEntidad.familia(entidad);
				const siglaFam = comp.obtieneDesdeEntidad.siglaFam(entidad);
				const producto = familia == "producto";
				const rclv = familia == "rclv";
				const {id, ultHist, prodRclv} = {...req.query, ...req.parametros};
				const statusFinal_id = prodRclv.statusRegistro_id;

				// CONSECUENCIAS SIEMPRE - Actualiza el Historial en la BD --> es crítico el uso del 'await'
				const datos = {
					// Encabezado
					entidad,
					entidad_id: id,
					// Status original
					statusOriginal_id: creado_id,
					statusOriginalPor_id: prodRclv.creadoPor_id,
					statusOriginalEn: prodRclv.creadoEn,
					// Status final
					statusFinal_id: prodRclv.statusRegistro_id,
					statusFinalPor_id: prodRclv.statusSugeridoPor_id,
					statusFinalEn: prodRclv.statusSugeridoEn,
				};
				await baseDatos.agregaRegistro("statusHistorial", datos);

				// CONSECUENCIAS SIEMPRE - Impacto en la variable 'statusErrores'
				statusErrores = statusErrores.filter((n) => !n.ST || n.entidad_id != id || n.entidad != entidad); // quita el registro reciente
				procsFM_PR.actualizaStatusErrores.consolidado();

				// Opciones de redireccionamiento
				const destino = await procesos.destinos.unificaStatus({entidad, id, statusFinal_id, siglaFam, producto, rclv});

				// Fin
				return res.redirect(destino);
			},
			conHistorial: async (req, res) => {
				// Variables
				const entidad = comp.obtieneEntidadDesdeUrl(req);
				const familia = comp.obtieneDesdeEntidad.familia(entidad);
				const siglaFam = comp.obtieneDesdeEntidad.siglaFam(entidad);
				const producto = familia == "producto";
				const rclv = familia == "rclv";
				const {id, ultHist, prodRclv: registro} = {...req.query, ...req.parametros};

				// Obtiene los datos para cambiar el registro de la entidad
				const {statusFinal_id} = ultHist;
				const datos = {
					// Altas
					altaRevisadaEn: registro.altaRevisadaEn || ultHist.statusFinalEn,
					altaRevisadaPor_id: registro.altaRevisadaPor_id || ultHist.statusFinalPor_id,
					// Status
					statusSugeridoPor_id: ultHist.statusFinalPor_id,
					statusSugeridoEn: Math.max(ultHist.statusFinalEn, registro.altaRevisadaEn, registro.altaTermEn),
					statusRegistro_id: statusFinal_id,
				};
				if (producto && !creados_ids.includes(statusFinal_id) && !registro.altaTermEn)
					datos.altaTermEn = datos.altaRevisadaEn;

				// CONSECUENCIAS SIEMPRE - Actualiza el registro en la BD --> es crítico el uso del 'await'
				await baseDatos.actualizaPorId(entidad, id, datos);

				// CONSECUENCIAS SI ES PRODUCTO
				if (producto) await procesos.cambioStatus.producto({entidad, id, registro, datos, statusFinal_id});

				// CONSECUENCIAS SI ES RCLV
				if (rclv) await procesos.cambioStatus.rclv({entidad, id, original: registro, statusFinal_id});

				// CONSECUENCIAS SIEMPRE - Impacto en la variable 'statusErrores'
				statusErrores = statusErrores.filter((n) => !n.ST || n.entidad_id != id || n.entidad != entidad);
				procsFM_PR.actualizaStatusErrores.consolidado();

				// Opciones de redireccionamiento
				const destino = await procesos.destinos.unificaStatus({entidad, id, statusFinal_id, siglaFam, producto, rclv});

				// Fin
				return res.redirect(destino);
			},
		},
	},
};
