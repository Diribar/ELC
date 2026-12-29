"use strict";

// Imports
import cron from "node-cron";
import {fileURLToPath} from "url";
import procsFM_PRL from "../rutasContrs/2.0-Familias/FM-Procs1-PRL.js";
import procsFM_PR from "../rutasContrs/2.0-Familias/FM-Procs2-PR.js";
import procsFM_PL from "../rutasContrs/2.0-Familias/FM-Procs3-PL.js";
import procsFM_P from "../rutasContrs/2.0-Familias/FM-Procs4-P.js";
import procsFM_Gral from "../rutasContrs/2.0-Familias/FM-Procs9-Gral.js";
import procesos from "./RT-Procesos.js";
import mailDeFeedback from "./RT-MailFeedback.js";
import linksVencidos from "./RT-LinksVencidos.js";

// Variables
const {dirname} = path;
const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Procesos

// Exportar
export default {
	// Start-up y Configuración de Rutinas
	startupMasConfiguracion: async function () {
		// Rutinas iniciales
		RT_comp.variablesDiarias();
		RT_comp.variablesSemanales();
		await procsFM_PRL.actualizaCantLinksPorSem();
		await procsFM_PR.actualizaStatusErrores.consolidado();

		// Rutinas del día
		await this.gestionRutinasDiarias();
		ImagenesDerecha = RT_comp.lectura(carpRutsComp).ImagenesDerecha;

		// Rutinas programadas - compartidas diarias: 0:00hs
		cron.schedule("30 0 * * * *", () => this.gestionRutinasHorarias(), {timezone: "Etc/Greenwich"}); // Rutinas horarias (a las X:00hs); no importa que se superponga con las de 'CompArchs'
		cron.schedule("00 1 0 * * *", () => this.gestionRutinasDiarias(), {timezone: "Etc/Greenwich"}); // Rutinas diarias (a las 0:01hs)

		// Obtiene el tiempo transcurrido
		const tiempoTranscurrido = (Date.now() - horarioStartUp).toLocaleString("pt"); // 'es' no coloca el separador de miles
		const {fechaLocal, horarioLocal} = RT_comp.obtieneFechaHoraLocal();
		console.log("\n✅ Rutinas de inicio terminadas en", tiempoTranscurrido, "ms, el", fechaLocal, horarioLocal + "hs.");

		// Fin - this.rutinasSemanales.actualizaLinksPorProv();
		// this.verificaLinksAutoms();
		return;
	},

	// Consolidados
	gestionRutinasHorarias: async function () {
		// No aplica para el entorno de test
		if (entPrueba) return;

		// Actualiza todas las rutinas horarias
		console.log("\nRutinas horarias:");
		for (const rutina in this.rutinasHorarias) {
			const comienzo = Date.now();
			await this.rutinasHorarias[rutina]();
			const duracion = Date.now() - comienzo;
			procesos.finRutinasHorarias(rutina, duracion);
		}
		console.log("✅ Fin de rutinas horarias");

		// Fin
		return;
	},
	gestionRutinasDiarias: async function () {
		// Variables
		hoy = comp.fechaHora.anoMesDia(new Date());
		RT_comp.variablesDiarias();

		// Si la 'FechaUTC' actual es igual a la del archivo JSON, termina la función
		const {FechaUTC} = RT_comp.obtieneFechaHoraUTC();
		if (RT_info && RT_info.FechaUTC == FechaUTC) return;

		// Actualiza todas las rutinas diarias
		console.log("\nRutinas diarias:");
		for (const rutinaDiaria in this.rutinasDiarias) {
			// No aplica para el entorno de test (prueba)
			if (entPrueba && !["actualizaFechaHoraUTCenJson", "imagenDerecha"].includes(rutinaDiaria)) continue; // sólo se deben ejecutar algunas rutinas

			// Realiza la rutina
			const comienzo = Date.now();
			await this.rutinasDiarias[rutinaDiaria](); // ejecuta la rutina
			const duracion = Date.now() - comienzo;
			RT_comp.finRutinasDiariasSemanales({campo: rutinaDiaria, duracion}); // actualiza el archivo JSON
		}
		console.log("✅ Fin de rutinas diarias");

		// Ejecuta las rutinas semanales
		await this.gestionRutinasSemanales();

		// Verifica los links automáticamente - no lo incluye dentro de las rutinas diarias, para eximirlo del 'await' dado su extenso tiempo de proceso
		if (entProd) this.verificaLinksAutoms();

		// Fin
		return;
	},
	gestionRutinasSemanales: async function () {
		// Actualiza las variables semanales
		RT_comp.variablesSemanales();

		// Si la 'semanaUTC' actual es igual a la del archivo JSON, interrumpe la función
		if (RT_info.semanaUTC == semanaUTC) return;

		// No aplica para el entorno de pruebas
		if (entPrueba) return;

		// Actualiza las rutinasSemanales
		console.log("\nRutinas semanales:");
		for (const rutinaSemanal in this.rutinasSemanales) {
			const comienzo = Date.now();
			await this.rutinasSemanales[rutinaSemanal]();
			const duracion = Date.now() - comienzo;
			RT_comp.finRutinasDiariasSemanales({campo: rutinaSemanal, duracion});
		}
		console.log("✅ Fin de rutinas semanales");

		// Fin
		return;
	},

	// Rutinas
	rutinasHorarias: {
		// Actualizaciones
		eliminaCapturasVencidas: async () => {
			// Variables
			const haceDosHoras = comp.fechaHora.nuevoHorario(-2);
			const condicion = {capturadoEn: {[Op.lt]: haceDosHoras}};

			// Actualiza la BD
			baseDatos.eliminaPorCondicion("capturas", condicion);

			// Fin
			return;
		},
		feedbackParaUsers: async () => {
			// Obtiene de la base de datos, la información de todo el historial pendiente de comunicar
			const {regsStatus, regsEdic} = await mailDeFeedback.obtieneElHistorial();
			const regsTodos = [...regsStatus, ...regsEdic];

			// Si no hay registros a comunicar, termina el proceso
			if (!regsTodos.length) {
				procesos.finRutinasHorarias("feedbackParaUsers", 0);
				return;
			}

			// Variables
			const usuarios_id = [...new Set(regsTodos.map((n) => n.sugeridoPor_id || n.statusOriginalPor_id))]; // obtiene el id de los usuarios a los que hay que notificarles
			const usuarios = await baseDatos.obtieneTodosPorCondicion("usuarios", {id: usuarios_id}, "pais");
			const asunto = "Revisión de las sugerencias realizadas";
			let mailsEnviados = [];

			// Rutina por usuario
			for (const usuario of usuarios) {
				// Si corresponde, saltea la rutina
				const stopper = procesos.stoppersFeedbackParaUsers(usuario);
				if (stopper) continue;

				// Variables
				const regsStatusUs = regsStatus.filter((n) => n.statusOriginalPor_id == usuario.id);
				const regsEdicUs = regsEdic.filter((n) => n.sugeridoPor_id == usuario.id);

				// Arma el cuerpo del mail
				let cuerpoMail = "";
				if (regsStatusUs.length) cuerpoMail += await mailDeFeedback.mensajeStatus(regsStatusUs);
				if (regsEdicUs.length) cuerpoMail += await mailDeFeedback.mensajeEdicion(regsEdicUs);

				// Averigua si debe enviar el mail
				const debeEnviarMail =
					usuario.id !== usAutom_id && // no se envía para el usuario automático
					(!entDesarr || [1, 11].includes(usuario.id)); // en entDesarr, sólo envía el mail a los usuarios del programador

				// Si corresponde, envía el mail
				const {email, nombre, apellido} = usuario;
				const destinatario = nombre + " " + apellido + " <" + email + ">";
				const mailEnviado = debeEnviarMail
					? comp.enviaMail({destinatario, asunto, comentario: cuerpoMail})
					: Promise.resolve(true);

				// Actualiza la BD
				const otrosDatos = {regsStatusUs, regsEdicUs, usuario};
				const fin = mailEnviado.then((mailEnv) => mailDeFeedback.eliminaRegs.consolidado({mailEnv, ...otrosDatos}));
				mailsEnviados.push(fin);
			}

			// Espera a que se procese el envío de todos los emails
			await Promise.all(mailsEnviados);

			// Fin
			return;
		},
		actualizaProdsAlAzar: async () => {
			// Variables
			const espera = [];
			const condicion = {statusRegistro_id: aprobados_ids};

			// Rastrilla los productos
			for (const entidad of entProds) {
				// Variables
				const productos = await baseDatos.obtieneTodosPorCondicion(entidad, condicion);

				// Rastrilla los productos
				for (const producto of productos) {
					// Si corresponde, saltea la rutina
					if (entidad == "capitulos" && !producto.capEnCons) continue;

					// Variables
					const azar = procsFM_P.azar();

					// Actualiza la BD
					espera.push(baseDatos.actualizaPorId(entidad, producto.id, {azar}));
					if (espera.length == 20) {
						await Promise.all(espera);
						espera.length = 0;
					}
				}
			}

			// Fin
			return;
		},
	},
	rutinasDiarias: {
		// Actualizaciones
		actualizaFechaHoraUTCenJson: async () => {
			// Obtiene los datos
			const datos = RT_comp.obtieneFechaHoraUTC();

			// Actualiza el archivo
			await RT_comp.actualizaArchJson({datos, carpeta: __dirname, multilinea: true});

			// Fin
			return;
		},
		imagenDerecha: () => {
			// Variables
			ImagenesDerecha = RT_comp.lectura(carpRutsComp).ImagenesDerecha;
			const fechas = Object.keys(ImagenesDerecha);
			const carpDestino = path.join(carpImgsProp, "ImagenDerecha");

			// Borra los archivos de imagen que no se corresponden con las fechas
			RT_comp.borraLosArchsImgDerObs({carpeta: carpDestino, fechas});

			// Rutina por día
			for (const fecha of fechas) {
				// Variables
				const nombreDestino = fecha + ".jpg";
				const rutaNombreDestino = path.join(carpDestino, nombreDestino);

				// Si no existe el archivo de destino, lo agrega
				if (!comp.gestionArchivos.existe(rutaNombreDestino)) {
					// Variables
					const carpOrigenSug = path.join(carpImgsComp, "4-ImagenDerecha");
					const rutaNombreOrigenSug = path.join(carpOrigenSug, nombreDestino);
					const existeArchSug = comp.gestionArchivos.existe(rutaNombreOrigenSug);

					// Si no existe una imagen de origen que debería existir, le asigna la institucional
					const carpOrigen = existeArchSug ? carpOrigenSug : path.join(carpImgsProp, "Varios");
					const nombreOrigen = existeArchSug ? nombreDestino : "Institucional.jpg";

					// Lo copia y eventualmente le cambia el nombre
					comp.gestionArchivos.copiaRenombra(carpOrigen, nombreOrigen, carpDestino, nombreDestino);
				}
			}

			// Fin
			return;
		},
		navegsDia: async () => {
			// Variables
			const espera = [];
			let condicion;

			// Obtiene los registros de días anteriores
			const fechaMax = new Date(hoy);
			condicion = {fecha: {[Op.lt]: fechaMax}};
			const navegsDia = await baseDatos.obtieneTodosPorCondicion("navegsDia", condicion);
			if (!navegsDia.length) return;

			// Procesos
			// espera.push(prNavegsDia.porRuta.control(navegsDia));
			// espera.push(prNavegsDia.porProd.control(navegsDia));
			// espera.push(prNavegsDia.porHora.control(navegsDia));
			// await Promise.all(espera);

			// Elimina los registros de días anteriores
			const fechaEliminar = new Date(new Date(hoy).getTime() - unDia * 3);
			condicion = {fecha: {[Op.lt]: fechaEliminar}};
			await baseDatos.eliminaPorCondicion("navegsDia", condicion);

			// Fin
			return;
		},
		// Feedback
		ABM_noRevisores: async () => {
			// Si no hay casos, termina
			const {regs, edics} = await procesos.ABM_noRevs();
			if (!(regs.perl.length + edics.perl.length + regs.links.length + edics.links.length)) return;

			// Variables
			const asunto = {perl: "Productos y Rclvs prioritarios a revisar", links: "Links prioritarios a revisar"};
			let mailsEnviados = [];
			const cuerpoMail = mailDeFeedback.mensRevsTablero({regs, edics});

			// Obtiene los usuarios revisorPERL y revisorLinks
			let perl = baseDatos.obtieneTodosPorCondicion("usuarios", {rolUsuario_id: rolesRevPERL_ids});
			let links = baseDatos.obtieneTodosPorCondicion("usuarios", {rolUsuario_id: rolesRevLinks_ids});
			[perl, links] = await Promise.all([perl, links]);
			const revisores = {perl, links};

			// Rutina por usuario - envía el mail
			for (const tipo of ["perl", "links"])
				if (regs[tipo].length || edics[tipo].length)
					for (const revisor of revisores[tipo]) {
						const datos = {asunto: asunto[tipo], comentario: cuerpoMail[tipo]};
						const revisorNombre = revisor.nombre + " " + revisor.apellido;
						datos.destinatario = revisorNombre + " <" + revisor.email + ">";
						mailsEnviados.push(comp.enviaMail(datos));
					}

			// Avisa que está procesando el envío de los mails
			await Promise.all(mailsEnviados);

			// Fin
			return;
		},
		// Mantenimiento
		eliminaLinksInactivos: async () => {
			// Variables
			const fechaDeCorte = comp.fechaHora.nuevoHorario(-25);

			// Elimina las ediciones
			await baseDatos
				.obtieneTodos("linkEdics", "link")
				.then((n) => n.filter((m) => m.link.statusRegistro_id == inactivo_id && m.link.statusSugeridoEn < fechaDeCorte)) // deja solamente las ediciones que tienen links inactivos
				.then((n) => n.map((m) => m.id)) // se queda sólo con los ids
				.then(async (ids) => await baseDatos.eliminaPorCondicion("linkEdics", {id: ids})); // elimina esas ediciones

			// Elimina los links
			const condicion = {statusRegistro_id: inactivo_id, statusSugeridoEn: {[Op.lt]: fechaDeCorte}};
			await baseDatos.eliminaPorCondicion("links", condicion);

			// Fin
			return;
		},
	},
	rutinasSemanales: {
		// Actualizaciones
		actualizaSemanaUTCenJson: async () => {
			// Variables
			const {FechaUTC, HoraUTC} = RT_comp.obtieneFechaHoraUTC();
			const datos = {FechaSemUTC: FechaUTC, HoraSemUTC: HoraUTC, semanaUTC};

			// Actualiza los datos
			await RT_comp.actualizaArchJson({datos, carpeta: __dirname, multilinea: true});

			// Fin
			return;
		},
		actualizaCantProdsPorPais: async () => {
			// Variables
			const condicion = {statusRegistro_id: aprobados_ids};
			const entidades = ["peliculas", "colecciones"];
			const paises_Id = {};
			const espera = [];

			// Obtiene la frecuencia por país
			for (const entidad of entidades)
				espera.push(
					baseDatos
						.obtieneTodosPorCondicion(entidad, condicion)
						.then((n) => n.filter((m) => m.paises_id)) // deja sólo los productos con algún país
						.then((productos) => {
							for (const producto of productos) {
								const paises_idArray = producto.paises_id.split(" ");
								for (const pais_id of paises_idArray)
									paises_Id[pais_id] ? paises_Id[pais_id]++ : (paises_Id[pais_id] = 1);
							}
						}),
				);
			await Promise.all(espera);

			// Actualiza la frecuencia por país
			paises.forEach((pais, i) => {
				const cantProds = paises_Id[pais.id] || 0;
				paises[i].cantProds = cantProds; // actualiza la variable en 'globalThis'
				baseDatos.actualizaPorId("paises", pais.id, {cantProds});
			});

			// Fin
			return;
		},
		actualizaCantRclvsPorPais: async () => {
			// Variables
			const condicion = {statusRegistro_id: aprobado_id};
			const entidades = ["personajes", "hechos"];
			const paises_Id = {};
			const espera = [];

			// Obtiene la frecuencia por país
			for (const entidad of entidades)
				espera.push(
					baseDatos
						.obtieneTodosPorCondicion(entidad, condicion)
						.then((n) => n.filter((m) => m.pais_id)) // deja sólo los registros con algún país
						.then((registros) => {
							for (const registro of registros) {
								const {pais_id} = registro;
								paises_Id[pais_id] ? paises_Id[pais_id]++ : (paises_Id[pais_id] = 1);
							}
						}),
				);
			await Promise.all(espera);

			// Actualiza la frecuencia por país
			paises.forEach((pais, i) => {
				const cantRclvs = paises_Id[pais.id] || 0;
				paises[i].cantRclvs = cantRclvs; // actualiza la variable en 'globalThis'
				baseDatos.actualizaPorId("paises", pais.id, {cantRclvs});
			});

			// Fin
			return;
		},
		estableceLosNuevosLinksVencidos: async function () {
			// Variables generales
			const ahora = new Date();
			const novedades = {statusRegistro_id: creadoAprob_id, statusSugeridoPor_id: usAutom_id, statusSugeridoEn: ahora};
			const condicion = {statusRegistro_id: aprobado_id, prodAprob: true};
			const fechaDeCorte = new Date(lunesDeEstaSemana + unaSemana);
			const espera = [];
			let fechaVencim;

			// Actualiza el status a 'creadoAprob_id' en todos los links con fecha vencida
			fechaVencim = {[Op.lt]: fechaDeCorte}; // con fecha menor al corte
			espera.push(baseDatos.actualizaPorCondicion("links", {...condicion, fechaVencim}, novedades));

			// Actualiza el status a 'creadoAprob_id' en todos los links con fecha null y que no sean de actualización automática
			fechaVencim = {[Op.is]: null}; // sin fecha
			const links = await baseDatos.obtieneTodosPorCondicion("links", {...condicion, fechaVencim}, "prov");
			const ids = links.filter((n) => !n.prov.validacAutom).map((m) => m.id); // deja solamente los que no son de actualización automática
			if (ids.length) espera.push(baseDatos.actualizaPorId("links", ids, novedades));

			// Fin
			await Promise.all(espera);
			return;
		},
		actualizaLinksPorProv: async () => {
			// Variables
			const espera = [];

			// Obtiene todos los links activos
			const links = await baseDatos.obtieneTodosPorCondicion("links", {statusRegistro_id: aprobados_ids});

			// Links por proveedor
			for (const linkProv of linksProvs) {
				// Variables
				const linksPorProv = links.filter((link) => filtroLinksPorProv(link, linkProv));
				const cantLinks = linksPorProv.length;

				// Actualiza la cantidad de links por proveedor
				if (linkProv.cantLinks != cantLinks)
					espera.push(baseDatos.actualizaPorId("linksProvs", linkProv.id, {cantLinks}));

				// Revisa la relación links-proveedores
				for (const link of linksPorProv) {
					// Actualiza el link
					if (link.prov_id != linkProv.id)
						espera.push(baseDatos.actualizaPorId("links", link.id, {prov_id: linkProv.id}));

					// Si la longitud de espera es excesiva, espera a que se actualicen las promesas
					if (espera.length > 20) {
						await Promise.all(espera);
						espera.length = 0;
					}
				}
			}

			// Await
			await Promise.all(espera);

			// Fin
			return;
		},
		actualizaLinksGratuitosConCosto: async () => {
			// Variables
			const espera = [];

			// Rutina por linkProv
			for (const linkProv of linksProvs) {
				// Si el link es siempre gratuito o siempre con costo, actualiza los links
				if (linkProv.siempreGratuito)
					espera.push(baseDatos.actualizaPorCondicion("links", {prov_id: linkProv.id}, {gratuito: true}));
				else if (linkProv.siemprePago)
					espera.push(baseDatos.actualizaPorCondicion("links", {prov_id: linkProv.id}, {gratuito: false}));
			}
		},

		// Solución de errores con curva de aprendizaje madura
		revisaCorrigeSolapam: async () => await procsFM_Gral.actualizaSolapam(),
		revisaCorrigeLinksEnProd: async () => {
			// Variables
			const espera = [];
			let IDs;

			// Rutina por peliculas y capitulos
			for (const entidad of ["peliculas", "capitulos"]) {
				// Obtiene los ID de los registros de la entidad
				IDs = await baseDatos
					.obtieneTodosPorCondicion(entidad, {statusRegistro_id: aprobados_ids})
					.then((n) => n.map((m) => m.id));

				// Ejecuta la función linksEnProd
				for (const id of IDs) espera.push(procsFM_PRL.linksEnProd({entidad, id}));
			}
			await Promise.all(espera).then(async () => {
				// Rutina por colecciones
				IDs = await baseDatos
					.obtieneTodosPorCondicion("colecciones", {statusRegistro_id: aprobados_ids})
					.then((n) => n.map((m) => m.id));
				for (const id of IDs) await procsFM_PRL.actualizaCalidadDeLinkEnCol(id);
			});

			// Fin
			return;
		},
		revisaCorrigeCalidadesDeLinkEnColes: async () => {
			// Variables
			const colecciones = await baseDatos.obtieneTodos("colecciones");

			// Rutina
			for (const coleccion of colecciones) await procsFM_PRL.actualizaCalidadDeLinkEnCol(coleccion.id);

			// Fin
			return;
		},
		revisaCorrigeProdAprobEnLink: async () => {
			// Obtiene todos los links con su producto asociado
			const links = await baseDatos.obtieneTodos("links", entProdsAsocs);

			// Actualiza su valor
			procsFM_PL.actualizaProdAprobEnLinks(links);

			// Fin
			return;
		},
		revisaCorrigeProdsEnRclv: async () => {
			// Rutina por entidad
			for (const entidad of entRclvs) {
				// Obtiene los ID de los registros de la entidad
				const IDs = await baseDatos.obtieneTodos(entidad).then((n) => n.map((m) => m.id));

				// Rutina por ID
				for (const id of IDs) procsFM_PRL.actualizaProdsEnRclv({entidad, id});
			}

			// Fin
			return;
		},
		revisaCorrigeAprobadoConAvatarLink: async () => {
			// Variables
			const condicion = {statusRegistro_id: aprobado_id, avatar: {[Op.like]: "%/%"}};
			let descargas = [];

			// Revisa, descarga, actualiza
			for (const entidad of ["peliculas", "colecciones", ...entRclvs]) {
				// Variables
				const familias = comp.obtieneDesdeEntidad.familias(entidad);
				const carpeta = familias == "productos" ? carpProds.final : carpRclvs.final;

				// Descarga el avatar y actualiza el valor en el campo del registro original
				descargas.push(
					baseDatos.obtieneTodosPorCondicion(entidad, condicion).then((n) =>
						n.map((m) => {
							const nombre = Date.now() + path.extname(m.avatar);
							comp.gestionArchivos.descarga(m.avatar, carpeta, nombre);
							baseDatos.actualizaPorId(entidad, m.id, {avatar: nombre});
						}),
					),
				);
			}
			await Promise.all(descargas);

			// Fin
			return;
		},
		revisaCorrigeRclv_idEnCapsSiLaColeTieneUnValor: async () => {
			// Variables
			const colecciones = await baseDatos.obtieneTodos("colecciones");

			// Rutina por rclvCampo_id
			for (const rclvCampo_id of entRclvsCampos_id) {
				// Variables
				const espera = [];

				// Rutina por colección
				for (const coleccion of colecciones)
					if (coleccion[rclvCampo_id] > varios_id) {
						// Variables
						const condicion = {coleccion_id: coleccion.id, [rclvCampo_id]: ninguno_id};
						const datos = {[rclvCampo_id]: coleccion[rclvCampo_id]};

						// Actualiza el 'rclvCampo_id'
						espera.push(baseDatos.actualizaPorCondicion("capitulos", condicion, datos));
					}

				// Es necesario para que no se superponga más de un guardado simultáneamente en un registro
				await Promise.all(espera);
			}

			// Fin
			return;
		},
		revisaCorrigeStatusCapsColecs: async () => {
			// Variables
			let colecciones = baseDatos.obtieneTodos("colecciones");
			let capitulos = baseDatos.obtieneTodos("capitulos");
			[colecciones, capitulos] = await Promise.all([colecciones, capitulos]);

			// Cruza el status de las colecciones con el de los capítulos
			for (const coleccion of colecciones) {
				// Obtiene el status de la coleccion
				const {id: coleccion_id, statusRegistro_id: statusColeccion_id} = coleccion;

				// Obtiene algún capitulo con error
				const capituloConError = capitulos.find(
					(capitulo) => capitulo.coleccion_id == coleccion_id && capitulo.statusColeccion_id != statusColeccion_id,
				);

				// Corrige el error en los capitulos
				if (capituloConError) await baseDatos.actualizaPorCondicion("capitulos", {coleccion_id}, {statusColeccion_id});
			}

			// Cruza el status de los capítulos con el de las colecciones
			capitulos = await baseDatos.obtieneTodos("capitulos");
			for (const capitulo of capitulos) {
				// Variables
				const {id: capitulo_id, statusColeccion_id, statusRegistro_id: statusCapitulo_id} = capitulo;

				// Si el status del capitulo es diferente al de la colección, lo corrige
				if (
					statusCapitulo_id != statusColeccion_id &&
					([statusCapitulo_id, statusColeccion_id].every((n) => aprobados_ids.includes(n)) || // ambos están en aprobados_ids, pero son distintos
						statusColeccion_id > aprobado_id) // la colección está desaprobada
				)
					await baseDatos.actualizaPorId("capitulos", capitulo_id, {statusRegistro_id: statusColeccion_id});
			}

			// Fin
			return;
		},

		// Mantenimiento
		eliminaRegsSinEntidadId: () => procsFM_PR.eliminaRegsSinEntidadId(), // se prescinde del await porque es una sola linea de comando
		eliminaRegsHistComunicados: async () => {
			// Variables
			const espera = [];
			let condicion;

			// Elimina los registros comunicados de edición
			condicion = {comunicadoEn: {[Op.ne]: null}};
			espera.push(baseDatos.eliminaPorCondicion("edicsHistorial", condicion));

			// Busca los registros de status inactivar y recuperar
			condicion = {statusFinal_id: [inactivar_id, recuperar_id]};
			const registros = await baseDatos.obtieneTodosPorCondicion("statusHistorial", condicion);

			// Si tienen un registro posterior, lo elimina
			for (const registro of registros) {
				// Variables
				const {id, entidad, entidad_id} = registro;
				condicion = {entidad, entidad_id, statusOriginal_id: [inactivar_id, recuperar_id]};

				// Obtienen el último registro que cumpla con la condición
				const ultimo = await baseDatos.obtienePorCondicionElUltimo("statusHistorial", condicion, "id");

				// Elimina el registro
				if (ultimo && ultimo.id > id) espera.push(baseDatos.eliminaPorId("statusHistorial", id));
			}

			// Espera a que se eliminen los registros
			await Promise.all(espera);

			// Fin
			return;
		},
		elimImgsSinRegEnBd: async () => {
			await procsFM_PR.elimImgsSinRegEnBd.consolidado("productos");
			await procsFM_PR.elimImgsSinRegEnBd.consolidado("rclvs");
			return;
		},

		eliminaMisConsultasExcedente: async () => {
			// Elimina misConsultas > límite
			let misConsultas = await baseDatos.obtieneTodosConOrden("misConsultas", "id", "DESC");
			const limite = 20;
			while (misConsultas.length) {
				// Obtiene los registros del primer usuario
				const usuario_id = misConsultas[0].usuario_id;
				const registros = misConsultas.filter((n) => n.usuario_id == usuario_id);

				// Elimina los registros sobrantes en la BD
				if (registros.length > limite) {
					const idsBorrar = registros.map((n) => n.id).slice(limite);
					baseDatos.eliminaPorId("misConsultas", idsBorrar);
				}

				// Revisa las consultas de otro usuario
				misConsultas = misConsultas.filter((n) => n.usuario_id != usuario_id);
			}

			// Fin
			return;
		},
		eliminaCalifsSinPPP: async () => {
			// Variables
			const calRegistros = await baseDatos.obtieneTodos("calRegistros");
			const pppRegistros = await baseDatos.obtieneTodos("pppRegistros");

			// Si una calificación no tiene ppp, la elimina
			for (const calRegistro of calRegistros) {
				const {usuario_id, entidad, entidad_id} = calRegistro;
				if (!pppRegistros.find((n) => n.usuario_id == usuario_id && n.entidad == entidad && n.entidad_id == entidad_id))
					await baseDatos.eliminaPorId("calRegistros", calRegistro.id);
			}

			// Fin
			return;
		},

		// Gestiones
		idDeTablas: async () => {
			// Variables
			const tablas = [
				...["edicsHistorial", "statusHistorial"],
				...["prodEdics", "rclvEdics", "linkEdics"],
				...["capturas"],
				...["calRegistros", "misConsultas", "consRegsPrefs", "pppRegistros"],
				...["capsSinLink", "novsPeliculas"],
			];

			// Actualiza los valores de ID
			for (const tabla of tablas) {
				// Variables
				const registros = await baseDatos.obtieneTodos(tabla);
				let id = 1;

				// Actualiza los IDs - es crítico que sea un 'for', porque el 'forEach' no respeta el 'await'
				for (const registro of registros) {
					if (registro.id != id) await baseDatos.actualizaPorId(tabla, registro.id, {id}); // tiene que ser 'await' para no duplicar ids
					id++;
				}

				// Actualiza el próximo valor de ID
				const texto = bdNombre + "." + bd[tabla].tableName;
				await sequelize.query("ALTER TABLE " + texto + " AUTO_INCREMENT = " + id + ";");
			}

			// Fin
			return;
		},
	},
	verificaLinksAutoms: async function () {
		// Variables
		const distOkRu = "ok.ru/video";
		const distYT = "youtube.com";
		const distDM = "dailymotion.com";

		// Obtiene los links a revisar
		let links = await baseDatos
			.obtieneTodosPorCondicion("links", {statusRegistro_id: activos_ids, prodAprob: true})
			.then((n) => n.sort((a, b) => a.statusRegistro_id - b.statusRegistro_id)); // para que se revisen primero los que están en status menor

		// Primera revisión
		console.log("Verifica la vigencia de links - primera revisión");
		const YT = {links: links.filter((n) => n.url.startsWith(distYT)), prov: "youTube"};
		await linksVencidos.validaLinksPorProv(YT);
		const okRu = {links: links.filter((n) => n.url.startsWith(distOkRu)), prov: "okRu"};
		await linksVencidos.validaLinksPorProv(okRu);
		const DM = {links: links.filter((n) => n.url.startsWith(distDM)), prov: "dm"};
		await linksVencidos.validaLinksPorProv(DM);

		// Obtiene los links con el mismo orden que en Revisión
		links = await baseDatos
			.obtieneTodosPorCondicion("links", {statusRegistro_id: inactivar_id, prodAprob: true}, entProdsAsocs)
			.then((n) => n.sort((a, b) => (a.capitulo_id && !b.capitulo_id ? -1 : !a.capitulo_id && b.capitulo_id ? 1 : 0))) // agrupados por capítulos y no capítulos
			.then((n) => n.sort((a, b) => (a.capitulo_id && b.capitulo_id ? a.capitulo_id - b.capitulo_id : 0))) // ordenados por capítulos
			.then((n) => n.sort((a, b) => (a.capitulo_id && b.capitulo_id ? a.grupoCol_id - b.grupoCol_id : 0))); // ordenados por colección

		// Segunda revisión
		console.log("Verifica la vigencia de links - segunda revisión");
		YT.links = links.filter((n) => n.url.startsWith(distYT));
		await linksVencidos.validaLinksPorProv(YT);
		okRu.links = links.filter((n) => n.url.startsWith(distOkRu));
		await linksVencidos.validaLinksPorProv(okRu);
		DM.links = links.filter((n) => n.url.startsWith(distDM));
		await linksVencidos.validaLinksPorProv(DM);

		// Actualiza la cantidad de links por semana
		procsFM_PRL.actualizaCantLinksPorSem();

		// Fin
		console.log("Terminado!");
		return;
	},
};

const urlsDistintivos = linksProvs.filter((n) => n.urlDistintivo).map((m) => m.urlDistintivo);
const filtroLinksPorProv = (link, linkProv) => {
	// Variables
	const {url} = link;
	const {urlDistintivo} = linkProv;

	// Fin
	return (
		(urlDistintivo && url.startsWith(urlDistintivo)) || // el proveedor tiene un link distintivo y el link coincide con él
		(!urlDistintivo && !urlsDistintivos.some((m) => url.startsWith(m))) // el proveedor y el link no tienen un link distintivo conocido
	);
};
