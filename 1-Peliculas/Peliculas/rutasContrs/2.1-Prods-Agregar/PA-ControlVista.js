"use strict";

// Variables
import procsFM_PRL from "../2.0-Familias/FM-Procs1-PRL.js";
import validaFM from "../2.0-Familias/FM-FN-Validar.js";
import procsFM_Gral from "../2.0-Familias/FM-Procs9-Gral.js";
import valida from "./PA-FN3-Validar.js";
import procesos from "./PA-FN4-Procesos.js";
const tema = "prodAgregar";

export default {
	palabrasClave: {
		form: async (req, res) => {
			// Tema y Código
			const codigo = "palabrasClave";
			const titulo = "Agregar - Palabras Clave";

			// Obtiene el Data Entry de session
			const {palabrasClave} = req.session;

			// Variables para la vista
			const mensajesAyuda = [
				"Ingresá palabras del <b><u>Título de la Película</u></b>, en el idioma <b><em>original</em></b> o en <b><em>castellano</em></b>.",
				"Escribí de manera precisa todas las palabras que sepas.",
			];
			const datosProvs = [
				{href: "themoviedb.org/?language=es", src: "TMDB", title: "The Movie Database"},
				{href: "imdb.com/", src: "IMDB", title: "Internet Movie Database"},
				{href: "filmaffinity.com", src: "FA", title: "Film Affinity"},
			];

			// Render del formulario
			return res.render("CMP-0Estructura", {
				...{tema, codigo, titulo},
				...{mensajesAyuda, datosProvs},
				dataEntry: {palabrasClave},
			});
		},
		guardar: async (req, res) => {
			// Elimina los campos vacíos y pule los espacios innecesarios
			for (const prop in req.body)
				if (!req.body[prop]) delete req.body[prop];
				else req.body[prop] = req.body[prop].trim();

			// Obtiene el Data Entry
			const {palabrasClave, metodo} = req.body;

			// Guarda el Data Entry en session de palabrasClave
			req.session.palabrasClave = palabrasClave;

			// Si no se eswcribió nada, redirige a IM
			if (!palabrasClave) {
				req.session.IM = {palabrasClave: ""};
				return res.redirect("agregar-im");
			}

			// Si hay errores de validación, redirecciona
			const errores = valida.palabrasClave(palabrasClave, 3);
			if (errores.hay) return res.redirect(req.originalUrl);

			// Si corresponde, redirecciona a 'ingreso manual'
			if (metodo == "Ingr. Man.") {
				req.session.IM = {palabrasClave};
				return res.redirect("agregar-im");
			}

			// Si corresponde, redirecciona a 'datos duros'
			if (metodo == "Datos Duros") return res.redirect("agregar-dd");
			if (metodo == "Datos Adics") return res.redirect("agregar-da");

			// Redirecciona a 'desambiguar'
			req.session.desambiguar = palabrasClave;
			return res.redirect("agregar-ds");
		},
	},
	desambiguar: async (req, res) => {
		// Tema y Código
		const codigo = "desambiguar";
		const titulo = "Agregar - Desambiguar";

		// Obtiene la palabraClave
		const palabrasClave = req.session.desambiguar;

		// Render del formulario
		return res.render("CMP-0Estructura", {
			...{tema, codigo, titulo},
			...{palabrasClave, omitirImagenDerecha: true},
		});
	},
	datosDuros: {
		form: async (req, res) => {
			// Tema y Código
			const codigo = "datosDuros";
			const titulo = "Agregar - Datos Duros";

			// Obtiene el Data Entry de session
			const {datosDuros} = req.session;

			// Obtiene los errores
			const camposDD = camposProdsDD.filter((n) => n[datosDuros.entidad] || n.productos);
			const camposDD_nombre = camposDD.map((n) => n.nombre);
			const errores = await validaFM.datosDuros(camposDD_nombre, datosDuros);

			// Variables
			const camposInput = camposDD.filter((n) => n.campoInput);
			const paisesNombre = datosDuros.paises_id ? procesos.datosDuros.paises_idToNombre(datosDuros.paises_id) : [];
			const paisesTop5 = [...paises].sort((a, b) => b.cantProds - a.cantProds).slice(0, 5); // 'paises' va entre corchetes, para no alterar su orden original

			// Imagen derecha
			const imgDerPers = procesos.imgDerPers(datosDuros);

			// Datos para la vista
			const origen = req.session.FA ? "agregar-fa" : req.session.IM ? "agregar-im" : "agregar-ds";
			const camposInput1 = camposInput.filter((n) => n.campoInput == 1);
			const camposInput2 = camposInput.filter((n) => n.campoInput == 2);
			const datosProvs = procesos.datosDuros.datosProvs(datosDuros);
			const {entidad, nombreCastellano, nombreOriginal, idiomaOriginal_id, avatar} = datosDuros;

			// Render del formulario
			return res.render("CMP-0Estructura", {
				...{tema, codigo, titulo, origen},
				...{dataEntry: datosDuros, imgDerPers, errores},
				...{camposInput1, camposInput2, datosProvs},
				...{paises, paisesTop5, paisesNombre, idiomas},
				...{entidad, nombreCastellano, nombreOriginal, idiomaOriginal_id, avatar},
				estrucPers: true,
			});
		},
		guardar: async (req, res) => {
			// Actualiza datosDuros con la info ingresada. Si se ingresa manualmente un avatar, no lo incluye
			let {datosDuros} = req.session;

			// Acciones si se ingresó un archivo de imagen (ej: IM)
			if (req.file) {
				// Si ya existe un archivo ingresado anteriormente, lo elimina
				const {avatar} = datosDuros;
				if (avatar && !avatar.includes("/")) comp.gestionArchivos.elimina(carpProvisorio, avatar);

				// Obtiene la información sobre el avatar
				datosDuros.avatar = req.file.filename;
				datosDuros.tamano = req.file.size;
			}

			// Actualiza la variable 'datosDuros'
			datosDuros = {...datosDuros, ...req.body};

			// Elimina los campos vacíos y pule los espacios innecesarios
			for (const prop in datosDuros)
				if (!datosDuros[prop]) delete datosDuros[prop];
				else if (typeof datosDuros[prop] == "string") datosDuros[prop] = datosDuros[prop].trim();

			// Guarda session de Datos Duros
			req.session.datosDuros = datosDuros;

			// Si hay errores de validación, redirige
			const camposDD_nombre = camposProdsDD.filter((n) => n[datosDuros.entidad] || n.productos).map((n) => n.nombre);
			const errores = await validaFM.datosDuros(camposDD_nombre, datosDuros);
			if (errores.hay) return res.redirect(req.originalUrl);

			// Guarda session de Datos Adicionales
			const datosAdics = {...datosDuros};
			delete datosAdics.tamano;
			req.session.datosAdics = datosAdics;

			// Campos que se agregan a los Datos Originales - nombreOriginal, nombreCastellano, anoEstreno, epocaEstreno_id, sinopsis
			if (datosDuros.fuente == "IM" || datosDuros.fuente == "FA") {
				// Variables - campos que se agregan (no se agrega el avatar)
				const {nombreOriginal, nombreCastellano, anoEstreno, sinopsis} = datosDuros;
				const epocaEstreno_id = epocasEstreno.find((n) => n.desde <= Number(anoEstreno)).id; // se debe agregar en el original

				// Se guarda la session
				req.session.datosOriginales = {
					...req.session.datosOriginales,
					...{nombreOriginal, nombreCastellano, anoEstreno, epocaEstreno_id, sinopsis},
				}; // No se guarda nada en el campo 'avatar' de datosOriginales, para revisarlo en Revisión
			}

			// Redirecciona a la siguiente instancia
			return res.redirect("agregar-da");
		},
	},
	datosAdics: {
		form: async (req, res) => {
			// Tema y Código
			const codigo = "datosAdics";
			const titulo = "Agregar - Datos Adicionales";
			const usuario_id = req.session.usuario.id;

			// Prepara variables para la vista
			const camposDA = await variables.camposDaConVals(usuario_id);
			const {datosAdics} = req.session;
			const camposChkBox = camposDA.filter((n) => n.chkBox && (!n.exclusivo || n.exclusivo.includes(datosAdics.entidad)));
			const camposDE = Object.keys(datosAdics);

			// Grupos rclv
			const gruposPers = procesos.grupos.pers(camposDA);
			const gruposHechos = procesos.grupos.hechos(camposDA);

			// Datos para la vista
			const imgDerPers = procesos.imgDerPers(datosAdics);
			const ayudas = procesos.datosAdics.ayudas;

			// Render del formulario
			return res.render("CMP-0Estructura", {
				...{tema, codigo, titulo},
				...{dataEntry: datosAdics, imgDerPers, camposDA, camposDE, camposChkBox},
				...{gruposPers, gruposHechos, ayudas},
			});
		},
		guardar: async (req, res) => {
			// Obtiene el Data Entry de session
			let {datosAdics} = req.session;
			delete datosAdics.sinRclv;

			// Obtiene los datosAdics, los pule y los guarda en session
			datosAdics = {...datosAdics, ...req.body};
			datosAdics = procesos.datosAdics.puleLosCampos(datosAdics);
			req.session.datosAdics = datosAdics;

			// Si hay errores de validación, redirecciona
			const camposDA = camposProdsDA.map((m) => m.nombre);
			const errores = await validaFM.datosAdics(camposDA, datosAdics);
			if (errores.hay) return res.redirect(req.originalUrl);

			// Guarda el data entry en session para el siguiente paso
			req.session.confirma = req.session.datosAdics;

			// Redirecciona a la siguiente instancia
			return res.redirect("agregar-cn");
		},
	},
	confirma: {
		form: (req, res) => {
			// Tema y Código
			const codigo = "confirma";
			const titulo = "Agregar - Confirma";
			let maximo;

			// Obtiene el Data Entry de session
			const {confirma} = req.session;

			// Datos de la producción
			maximo = 50;
			let direccion = confirma.direccion;
			if (direccion.length > maximo) {
				direccion = direccion.slice(0, maximo);
				if (direccion.includes(",")) direccion = direccion.slice(0, direccion.lastIndexOf(","));
			}

			// Datos de la actuación
			maximo = 170;
			let {actores} = confirma;
			if (actores.length > maximo) {
				actores = actores.slice(0, maximo);
				if (actores.includes(",")) actores = actores.slice(0, actores.lastIndexOf(","));
			}

			// Imagen derecha
			const imgDerPers = procesos.imgDerPers(confirma);

			// Render del formulario
			return res.render("CMP-0Estructura", {
				...{tema, codigo, titulo},
				...{dataEntry: confirma, direccion, actores, imgDerPers},
				tituloImgDerPers: confirma.nombreCastellano,
			});
		},
		guardar: async (req, res) => {
			// Variables
			const usuario_id = req.session.usuario.id;

			// Obtiene el Data Entry de session
			const {confirma} = req.session;
			const {entidad, fuente, TMDB_entidad, capsTMDB_id, cantTemps, entidadNombre} = confirma;

			// Si se eligió algún rclv que no existe, vuelve a la instancia anterior
			if (!confirma.sinRclv) {
				const {existe, epocaOcurrencia_id} = await procesos.confirma.verificaQueExistanLosRclv(confirma);
				if (!existe) return res.redirect("agregar-da");
				else confirma.epocaOcurrencia_id = epocaOcurrencia_id;
			}

			// Guarda el registro original, con el avatar actualizado
			const original = {...req.session.datosOriginales, creadoPor_id: usuario_id, statusSugeridoPor_id: usuario_id};
			// Solo para TMDB con url de avatar (FA no permite descargar el url desde el BE)
			if (original.avatar) {
				const nuevoAvatar = Date.now() + path.extname(original.avatar);
				comp.gestionArchivos.descarga(original.avatar, carpProds.revisar, nuevoAvatar); // No hace falta el 'await', el proceso no espera el resultado
				original.avatar = nuevoAvatar;
			}
			await procesos.confirma.quitaLargoExcedenteDeCampos(entidad, original);
			const registro = await baseDatos.agregaRegistroIdCorrel(entidad, original);

			// Si es una "collection" o "tv" (TMDB), agrega los capítulos en forma automática (no hace falta esperar a que concluya). En los capítulos, no se guardan los datos editados de la colección, eso se realiza en la revisión
			if (fuente == "TMDB") {
				if (TMDB_entidad == "collection") procesos.confirma.agregaCaps_Colec({...registro, capsTMDB_id});
				if (TMDB_entidad == "tv") procesos.confirma.agregaTemps_TV({...registro, cantTemps});
			}

			// Guarda los datos de 'edición' y mueve el archivo avatar de 'provisorio' a 'revisar'
			let edicion = {...confirma}; // tiene que ser 'let', porque se modifica en 'guardaActEdic'
			const originalParaEdicion = {...req.session.datosOriginales, id: registro.id};
			await procsFM_PRL.guardaActEdic({entidad, original: originalParaEdicion, edicion, usuario_id});
			if (edicion.avatar) comp.gestionArchivos.mueve(carpProvisorio, carpProds.revisar, edicion.avatar); // ej: IM y FA

			// SESSION - Establece como vista anterior la vista del primer paso
			req.session.urlActual = "/";

			// SESSION - Crea la session 'Terminaste' para la vista siguiente
			req.session.terminaste = {entidad, id: registro.id, entidadNombre};
			req.session.terminaste.imgDerPers =
				req.session.datosOriginales.avatar || // es un url
				procsFM_Gral.obtieneAvatar(original, edicion).edic; // 'edic' va a traer el propio o el original

			// REDIRECCIONA --> es necesario que sea una nueva url, para que no se pueda recargar el post de 'guardar'
			return res.redirect("agregar-tr");
		},
	},
	terminaste: async (req, res) => {
		// Tema y Código
		const codigo = "terminaste";
		const titulo = "Agregar - Terminaste";
		const usuario_id = req.session.usuario.id;
		const {terminaste} = req.session;

		// Si no existe información, redirige al paso anterior
		if (!terminaste) return res.redirect("agregar-cn");

		// Elimina todas las sessions del proceso
		procesos.borraSessions(req, res, "borrarTodo");

		// Obtiene los datos del producto
		const {entidad, id, entidadNombre, imgDerPers} = terminaste;
		const [original, edicion] = await procsFM_PRL.obtieneOriginalEdicion({
			...{entidad, entId: id, usuario_id},
			excluirInclude: true,
		});
		const prodComb = {...original, ...edicion, id: original.id, entidadNombre};

		// Prepara la imagen 'Muchas Gracias'
		const carpMuchasGracias = "/imgsPropio/MuchasGracias/";
		const ruta = path.join(carpImgsProp, "MuchasGracias");
		const nombre = comp.gestionArchivos.imagenAlAzar(ruta);
		const carpNombre = carpMuchasGracias + nombre;

		// Prepara variables para la vista
		const tituloImgDerPers = prodComb.nombreCastellano;
		const origen = "DT";
		const siglaFam = comp.obtieneDesdeEntidad.siglaFam(entidad);
		const oa = comp.obtieneDesdeEntidad.oa(entidad);
		const tituloLink = "Califical" + oa;
		const agregaste = true;

		// Render del formulario
		return res.render("CMP-0Estructura", {
			...{tema, codigo, titulo, imagenMG: carpNombre, agregaste, origen, siglaFam},
			...{entidad, familia: "producto", id, prodComb, dataEntry: terminaste, oa, tituloLink},
			...{imgDerPers, tituloImgDerPers, status_id: creado_id},
		});
	},

	// Ingresos Manuales
	IM: {
		form: async (req, res) => {
			// Variables
			const codigo = "IM";
			const titulo = "Agregar - Tipo de Producto";

			// Si existe query, guarda los datos y los descarta del url
			const {entidad, coleccion_id, numTemp, numCap} = req.query;
			if (entidad || coleccion_id || numTemp || numCap) {
				// Copia session
				req.session.IM = {entidad, coleccion_id, numTemp, numCap};

				// Redirige - no se puede usar 'req.originalUrl' para descartar el query
				return res.redirect(req.baseUrl + req.path);
			}

			// Entidades
			let entidades = [];
			entProds.forEach((prod, i) => entidades.push({codigo: prod, nombre: entProdsNombre[i]}));

			// Obtiene el Data Entry de session
			const {IM, urlActual} = req.session || {};

			// Render del formulario
			return res.render("CMP-0Estructura", {
				...{tema, codigo, titulo},
				...{entidades, dataEntry: IM},
				...{autorizadoFA: req.session.usuario.autorizadoFA, urlActual},
			});
		},
		guardar: async (req, res) => {
			// Prepara los datos
			let IM = {...req.body, entidadNombre: comp.obtieneDesdeEntidad.entidadNombre(req.body.entidad)};
			if (req.query.ingreso_fa) IM.fuente = "FA";
			else IM = {...IM, fuente: "IM", imgOpcional: "NO"};

			// Los guarda en 'session'
			req.session.IM = IM;

			// Si hay errores de validación, redirecciona al Form
			const errores = await valida.IM(IM);
			if (errores.hay) return res.redirect(req.baseUrl + req.path); // No se puede usar 'req.originalUrl' porque en el query tiene la alusión a FA

			// Acciones si es un capítulo
			if (IM.entidad == "capitulos") {
				// Genera información a guardar
				IM.creadoPor_id = req.session.usuario.id;
				IM.statusSugeridoPor_id = req.session.usuario.id;

				// Acciones si es un 'IM'
				if (IM.fuente == "IM") {
					// Guarda el capítulo y obtiene su 'id'
					const id = await procesos.capsIMFA.consolidado(IM);

					// Redirecciona a su edición
					return res.redirect("/capitulos/edicion/p/?id=" + id);
				}
			}

			// Si no es un capítulo, guarda en 'session' de datosOriginales
			else req.session.datosOriginales = IM;

			// Guarda en 'session' del siguiente paso
			const sigPaso = IM.fuente == "FA" ? {codigo: "FA", url: "agregar-fa"} : {codigo: "datosDuros", url: "agregar-dd"};
			req.session[sigPaso.codigo] = IM;

			// Redirecciona a la siguiente instancia
			return res.redirect(req.baseUrl + "/" + sigPaso.url); // se escribe así, porque si no falla para 'fa'
		},
	},
	FA: {
		form: async (req, res) => {
			// Variables
			const codigo = "FA";
			const titulo = "Agregar - Copiar FA";
			const dataEntry = req.session.FA;

			// Fin
			return res.render("CMP-0Estructura", {tema, codigo, titulo, dataEntry});
		},
		guardar: async (req, res) => {
			// Obtiene el Data Entry de session y actualiza la información
			const FA = {...req.session.FA, ...req.body};

			// Elimina los campos vacíos y pule los espacios innecesarios
			for (const prop in FA)
				if (!FA[prop]) delete FA[prop];
				else if (typeof FA[prop] == "string") FA[prop] = FA[prop].trim();

			// Actualiza session FA
			req.session.FA = FA;

			// Si hay errores de validación, redirecciona
			const errores = valida.FA(FA);
			if (errores.hay) return res.redirect(req.originalUrl);

			// Procesa la información
			const datosDuros = procesos.FA.infoFAparaDD(FA);

			// Acciones si es un capítulo
			if (datosDuros.entidad == "capitulos") {
				// Guarda el capítulo y obtiene su 'id'
				const id = await procesos.capsIMFA(datosDuros);

				// Redirecciona a su edición
				return res.redirect("/capitulos/edicion/p/?id=" + id);
			}

			// Actualiza sessions
			req.session.datosDuros = datosDuros;
			req.session.datosOriginales.FA_id = datosDuros.FA_id;

			// Redirecciona a la siguiente instancia
			return res.redirect("agregar-dd");
		},
	},
};
