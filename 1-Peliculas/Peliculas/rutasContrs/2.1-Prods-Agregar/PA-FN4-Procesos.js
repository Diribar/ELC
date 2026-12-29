"use strict";

import {pathToFileURL} from "url";

// Variables
import procsFM_PR from "../2.0-Familias/FM-Procs2-PR.js";
import procsComp from "./PA-FN5-Compartidos.js";
import APIsTMDB from "./PA-FN6-APIsTMDB.js";

export default {
	// Compartidos
	borraSessions: (req, res, paso) => {
		// Variables
		const etapas = [
			"borrarTodo",
			...["pcHallazgos", "palabrasClave", "desambiguar"],
			...["IM", "datosOriginales", "FA"],
			...["datosDuros", "datosAdics", "confirma"],
			"terminaste",
		];
		const inicio = etapas.indexOf(paso);

		// Elimina las sessions posteriores
		etapas.forEach((etapa, i) => i > inicio && req.session && req.session[etapa] && delete req.session[etapa]);

		// Fin
		return;
	},
	prodsIMFA: async (palabras) => {
		// Variables
		const entidades = ["peliculas", "colecciones"];
		const campos = ["nombreCastellano", "nombreOriginal"];
		const omitirUserId = true;
		const original = true;
		let resultados = [];

		// Rutina por entidad
		for (const entidad of entidades) {
			// Variables
			const datos = {familia: "producto", entidad, campos};

			// Obtiene las condiciones de palabras y status
			let condicion = procsFM_PR.busquedaRapida.condicion({palabras, campos, original, omitirUserId});

			// Agrega la condición de que no provenga de 'TMDB'
			condicion[Op.and].push({fuente: {[Op.ne]: "TMDB"}});

			// Obtiene los registros que cumplen las condiciones
			resultados.push(procsFM_PR.busquedaRapida.registros(condicion, datos));
		}
		resultados = await Promise.all(resultados).then((n) => n.flat());

		// Rutina por producto
		if (resultados.length)
			resultados.forEach((resultado, i) => {
				resultados[i] = {
					...resultado,
					yaEnBD_id: resultado.id,
					anoEstreno: resultado.anoEstreno,
					epocaEstreno_id: epocasEstreno.find((n) => n.desde <= resultado.anoEstreno).id,
					nombreCastellano: resultado.nombre,
					entidadNombre: comp.obtieneDesdeEntidad.entidadNombre(resultado.entidad),
				};
			});

		// Fin
		return resultados;
	},
	grupos: {
		pers: (camposDA) => {
			// Variables
			const personajes = camposDA
				.find((n) => n.nombre == "personaje_id") // Obtiene los personajes
				.valores.filter((n) => !n.omitirEnProds)
				.map((producto) => {
					const {id, nombre, religion_id, epocaOcurrencia_id, rolIglesia_id, apMar_id} = producto;
					return {id, nombre, religion_id, epocaOcurrencia_id, rolIglesia_id, apMar_id};
				});
			const casosPuntuales = [];

			// Grupos Estándar
			let grupos = [
				{orden: 2, codigo: "ant", campo: "epocaOcurrencia_id", label: "Antiguo Testamento", categ: "CFC"},
				{orden: 3, codigo: "SF", campo: "rolIglesia_id", label: "Sagrada Familia", categ: "CFC"},
				{orden: 4, codigo: "AP", campo: "rolIglesia_id", label: "Apóstoles", categ: "CFC"},
				{orden: 5, codigo: "cnt", campo: "epocaOcurrencia_id", label: "Contemporáneos de Cristo", categ: "CFC"},
				{orden: 6, codigo: "PP", campo: "rolIglesia_id", label: "Papas", categ: "CFC"},
				{orden: 7, codigo: "pst", campo: "epocaOcurrencia_id", label: "Post. a Cristo", categ: "CFC MP VPC"},
			];
			for (const grupo of grupos) grupo.valores = [];

			// Ubica al personaje en algún grupo
			for (const personaje of personajes) {
				// Clase
				personaje.categ = personaje.religion_id || "CFC MP VPC";
				if (personaje.apMar_id != sinApMar_id) personaje.categ += " AMA AM" + personaje.apMar_id;

				// Si tiene 'rolIglesia_id' (todos salvo 'ninguno' y 'varios')
				if (personaje.religion_id) {
					for (const grupo of grupos)
						// Si el campo inicia con el código y la categoría incluye la religión del personaje, lo agrega al grupo
						if (personaje[grupo.campo].startsWith(grupo.codigo) && grupo.categ.includes(personaje.religion_id)) {
							grupo.valores.push(personaje);
							break; // para que se lo incluya en un sólo grupo
						}
				}
				// 'ninguno' y 'varios' --> los agrega a los casos puntuales
				else casosPuntuales.push(personaje);
			}
			// Grupo 'Casos Puntuales'
			grupos.push({codigo: "CP", orden: 1, label: "Casos Puntuales", valores: casosPuntuales, categ: "CFC MP VPC"});

			// Ordena los grupos
			grupos.sort((a, b) => a.orden - b.orden);

			// Fin
			return grupos;
		},
		hechos: (camposDA) => {
			// Variables
			const hechos = camposDA
				.find((n) => n.nombre == "hecho_id")
				.valores.filter((n) => !n.omitirEnProds)
				.map((n) => {
					const {id, nombre, soloCfc, epocaOcurrencia_id, ama} = n;
					return {id, nombre, soloCfc, epocaOcurrencia_id, ama};
				});
			const apMar = [];
			const casosPuntuales = [];

			// Grupos estándar
			const grupos = [
				{codigo: "ant", orden: 2, label: "Antiguo Testamento"},
				{codigo: "cnt", orden: 3, label: "Nuevo Testamento"},
				{codigo: "pst", orden: 4, label: "Posterior a los Apóstoles", categ: "CFC MP VPC"},
			];
			for (const grupo of grupos) grupo.valores = [];

			// Valores para los grupos
			for (const hecho of hechos) {
				// Si es un caso que no se debe mostrar, lo saltea
				if (hecho.id == sinApMar_id) continue;

				// Variables
				let OK = false;
				hecho.categ = "CFC";
				if (!hecho.soloCfc) hecho.categ += " MP VPC";

				// Apariciones Marianas
				if (hecho.ama) {
					hecho.categ += " ama";
					apMar.push(hecho);
					OK = true;
				}

				// Si es alguno de los 'grupos'
				if (!OK)
					for (const grupo of grupos)
						if (hecho.epocaOcurrencia_id == grupo.codigo) {
							hecho.categ += grupo.codigo;
							grupo.valores.push(hecho);
							OK = true;
							break;
						}
				// Si no es ninguno de los 'grupos' --> lo agrega a los casos puntuales
				if (!OK) casosPuntuales.push(hecho);
			}

			// Grupos particulares
			grupos.push({codigo: "CP", orden: 1, label: "Casos Puntuales", categ: "CFC MP VPC", valores: casosPuntuales});
			grupos.push({codigo: "ama", orden: 5, label: "Apariciones Mariana", categ: "CFC", valores: apMar});

			// Ordena los grupos
			grupos.sort((a, b) => a.orden - b.orden);

			// Fin
			return grupos;
		},
	},
	imgDerPers: ({avatar}) =>
		avatar
			? avatar.includes("/") // tiene avatar
				? avatar
				: "/imgsComp/9-Provisorio/" + avatar
			: "/imgsPropio/Avatar/Sin-Avatar.jpg", // no tiene avatar

	// Particulares
	datosDuros: {
		paises_idToNombre: (paises_id) => {
			// Función para convertir 'string de ID' en 'string de nombres'
			let paisesNombre = [];
			if (paises_id.length) {
				let paises_idArray = paises_id.split(" ");
				// Convertir 'IDs' en 'nombres'
				for (const pais_id of paises_idArray) {
					let paisNombre = paises.find((n) => n.id == pais_id);
					if (paisNombre) paisesNombre.push(paisNombre.nombre);
				}
			}
			// Fin
			return paisesNombre.join(", ");
		},
		datosProvs: (datos) => {
			// Datos de proveedores de información
			const datosProvs = [
				{
					href:
						"imdb.com/" +
						(datos.IMDB_id
							? "title/" + datos.IMDB_id + "/technical"
							: datos.nombreOriginal
								? "find?q=" + datos.nombreOriginal
								: ""),
					src: "IMDB",
					title: "Internet Movie Database",
				},
				{
					href:
						"filmaffinity.com/es/" +
						(datos.nombreCastellano || datos.nombreOriginal
							? "search.php?stext=" + datos.nombreCastellano || datos.nombreOriginal
							: ""),
					src: "FA",
					title: "Film Affinity",
				},
				{
					href: "es.wikipedia.org/wiki/" + (datos.nombreCastellano ? datos.nombreCastellano.toLowerCase() : ""),
					src: "Wiki",
					title: "Wikipedia",
				},
				{
					href:
						"google.com/" +
						(datos.nombreCastellano ? "search?q=película " + datos.nombreCastellano.toLowerCase() : ""),
					src: "Google",
					title: "Google",
				},
			];

			// Fin
			return datosProvs;
		},
	},

	datosAdics: {
		puleLosCampos: (datos) => {
			// Variables
			const camposRclv = camposProdsDA.filter((n) => n.rclv).map((m) => m.nombre);

			// Recorre los campos
			for (const prop in datos) {
				// Pule los campos
				if (false)
					false; // para facilitar agregar nuevas condiciones
				else if (!datos[prop])
					delete datos[prop]; // elimina los campos vacíos
				else if (camposRclv.includes(prop) && (datos.sinRclv || datos[prop] == ninguno_id))
					delete datos[prop]; // elimina los campos rclv si corresponde
				else if (datos[prop] == "on")
					datos[prop] = 1; // convierte "on" en 1 (caso de checkbox)
				else if (datos[prop] == "1")
					datos[prop] = 1; // convierte "1" en 1
				else if (datos[prop] == "0")
					datos[prop] = 0; // convierte "0" en 0
				else if (typeof datos[prop] == "string") datos[prop] = datos[prop].trim(); // pule los espacios innecesarios
			}

			// Si no es BHR, quita personaje_id y hecho_id
			if (!datos.bhr) {
				delete datos.personaje_id;
				delete datos.hecho_id;
			}

			// Valores para 'actores'
			datos.actores =
				(datos.tipoActuacion_id == anime_id && dibujosAnimados) ||
				(datos.tipoActuacion_id == documental_id && documental) ||
				datos.actores;

			// Fin
			return datos;
		},
		ayudas: {
			tituloSecundario: [
				"Necesitamos que nos des la información que no disponemos.",
				"Para cada dato, te sugerimos que consultes las ayudas.",
			],
			rclvs1: [
				"Podés ingresar un registro nuevo o modificar los actuales, haciendo <em>click</em> en los íconos de la derecha.",
				"Necesitamos que respondas por lo menos uno de los campos.",
			],
			rclv2: [
				"Podés ingresar un registro nuevo o modificar el actual, haciendo <em>click</em> en los íconos de la derecha.",
			],
		},
	},
	confirma: {
		quitaLargoExcedenteDeCampos: async (entidad, registro) => {
			// Arma el nombre del archivo y con su ruta
			const indice = entProds.indexOf(entidad) + 1;
			const archivo = "PROD_" + indice + entidad + ".js";
			const rutaArchivo = path.join(carpRaiz, "baseDatos/1-productos", archivo);

			// Obtiene el modelo
			const modulo = await import(pathToFileURL(rutaArchivo).href);
			const modelo = modulo.default(sequelize, Sequelize.DataTypes);

			// Quita el excedente
			for (const [nombre, attr] of Object.entries(modelo.rawAttributes)) {
				// Elimina los campos sin contenido
				if (!registro[nombre]) delete registro[nombre];

				// Quita el excedente
				if (attr.type.key != "STRING") continue;
				const largoMax = attr.type.options.length;
				if (registro[nombre] && registro[nombre].length > largoMax)
					registro[nombre] = registro[nombre].slice(0, largoMax);
			}

			// Fin
			return;
		},
		verificaQueExistanLosRclv: async (confirma) => {
			// Variables
			let existe = true;
			let epocaOcurrencia_id = null;

			// Revisa que exista el rclv
			for (const rclvEnt of entRclvs) {
				// Variables
				const campo_id = comp.obtieneDesdeEntidad.campo_id(rclvEnt);
				const rclv_id = confirma[campo_id];

				// Averigua si existen los rclv_id y que no sean triviales
				if (rclv_id && rclv_id > varios_id) {
					const registro = await baseDatos.obtienePorId(rclvEnt, rclv_id);
					if (!registro) {
						existe = false;
						break;
					} else if (registro.epocaOcurrencia_id && !confirma.epocaOcurrencia_id && !epocaOcurrencia_id)
						epocaOcurrencia_id = registro.epocaOcurrencia_id;
				}
			}

			// Fin
			return {existe, epocaOcurrencia_id};
		},
		// Colecciones
		agregaCaps_Colec: async function (datos) {
			// Replica para todos los capítulos de la colección - ¡No se debe usar 'forEach' porque no respeta el await!
			let indice = 0;
			for (const capTMDB_id of datos.capsTMDB_id) {
				indice++;
				await this.agregaUnCap_Colec(datos, capTMDB_id, indice);
			}

			// Fin
			return;
		},
		agregaUnCap_Colec: async function (datosCol, capTMDB_id, indice) {
			// Toma los datos de la colección
			const {id: coleccion_id, paises_id, idiomaOriginal_id} = datosCol;
			const {direccion, guion, musica, actores, produccion} = datosCol;
			const statusColeccion_id = datosCol.statusColeccion_id || creado_id;

			// Genera la información a guardar - los datos adicionales se completan en la revisión
			const datosCap = {
				...{coleccion_id, numTemp: 1, numCap: indice, capEnCons: true},
				...{paises_id, idiomaOriginal_id},
				...{direccion, guion, musica, actores, produccion},
				...{creadoPor_id: usAutom_id, statusSugeridoPor_id: usAutom_id, statusColeccion_id},
			};

			// Guarda los datos del capítulo
			await procsComp
				.obtieneInfoDeMovie({TMDB_id: capTMDB_id}) // Obtiene los datos del capítulo
				.then((n) => (n = {...datosCap, ...n})) // Le agrega los datos de cabecera
				.then(async (n) => await baseDatos.agregaRegistroIdCorrel("capitulos", n));

			// Fin
			return;
		},
		// TV
		agregaTemps_TV: async function (datosCol) {
			// Loop de TEMPORADAS
			for (let numTemp = 1; numTemp <= datosCol.cantTemps; numTemp++) await this.agregaUnaTemp_TV(datosCol, numTemp);

			// Fin
			return;
		},
		agregaUnaTemp_TV: async function (datosCol, numTemp) {
			// Datos de UNA TEMPORADA
			let datosTemp = await Promise.all([
				APIsTMDB.details(numTemp, datosCol.TMDB_id),
				APIsTMDB.credits(numTemp, datosCol.TMDB_id),
			]).then(([a, b]) => ({...a, ...b}));

			// Guarda los CAPITULOS
			for (const datosCap of datosTemp.episodes) {
				const datos = this.datosCap(datosCol, datosTemp, datosCap); // Obtiene la información del capítulo
				await baseDatos.agregaRegistroIdCorrel("capitulos", datos); // Guarda el capítulo
			}

			// Fin
			return;
		},
		datosCap: function (datosCol, datosTemp, datosCap) {
			// Variables
			const {paises_id, idiomaOriginal_id, produccion} = datosCol;
			const datosCrew = datosCap.crew.length;

			// Genera la información a guardar
			let datos = {
				...{coleccion_id: datosCol.id, numTemp: datosTemp.season_number, numCap: datosCap.episode_number},
				...{fuente: "TMDB", creadoPor_id: usAutom_id, statusSugeridoPor_id: usAutom_id, capEnCons: false},
				...{TMDB_id: datosCap.id, nombreCastellano: datosCap.name},
				...{paises_id, idiomaOriginal_id, produccion},
				...{duracion: datosCap.runtime, sinopsis: datosCap.overview},
				anoEstreno: datosCap.air_date ? parseInt(datosCap.air_date.slice(0, 4)) : "",
			};

			// Dirección
			const direccion = datosCrew ? procsComp.valores(datosCap.crew.filter((n) => n.department == "Directing")) : "";
			datos.direccion = direccion ? direccion : datosCol.direccion;

			// Guión
			const guion = datosCrew ? procsComp.valores(datosCap.crew.filter((n) => n.department == "Writing")) : "";
			datos.guion = guion ? guion : datosCol.guion;

			// Música
			const musica = datosCrew ? procsComp.valores(datosCap.crew.filter((n) => n.department == "Sound")) : "";
			datos.musica = musica ? musica : datosCol.musica;

			// Actores
			let actores = [...datosTemp.cast, ...datosCap.guest_stars];
			if (!actores.length && datosCol.actores) actores = [{name: datosCol.actores}];
			datos.actores = procsComp.actores(actores);

			// Limpia el resultado
			for (const prop in datos) if (!datos[prop]) delete datos[prop];
			datos = comp.letras.convierteAlCastell(datos);

			// Avatar
			const avatar = datosCap.still_path ? datosCap.still_path : datosCap.poster_path ? datosCap.poster_path : "";
			if (avatar) datos.avatar = "https://image.tmdb.org/t/p/original" + avatar;

			// Fin
			return datos;
		},
	},

	// IM y FA
	capsIMFA: {
		consolidado: async function (datos) {
			// Actualiza la cant. de temps. en la colección
			const coleccion = await baseDatos.obtienePorId("colecciones", datos.coleccion_id);
			if (!coleccion.cantTemps || coleccion.cantTemps < Number(datos.numTemp))
				await baseDatos.actualizaPorId("colecciones", datos.coleccion_id, {cantTemps: datos.numTemp});

			// Actualiza variables del capítulo
			datos.coleccion_id = coleccion.id;
			datos.statusColeccion_id = coleccion.statusRegistro_id;
			if (!datos.nombreCastellano) datos.nombreCastellano = "Capítulo " + datos.numCap;

			// Toma datos de la colección
			datos = {...datos, ...this.tomaDatosDeLaColeccion(coleccion, datos)};

			// Guarda el registro original
			const id = await baseDatos.agregaRegistroIdCorrel("capitulos", datos).then((n) => n.id);

			// Fin
			return id;
		},
		tomaDatosDeLaColeccion: (coleccion, capitulo) => {
			// Variables
			const {camposTransfCaps} = variables;
			const camposAceptados = Object.values(camposTransfCaps).flat();

			// Cambia los valores de la colección
			for (const campo of camposAceptados) {
				// Descarta el campo si la colección no tiene un valor
				const dato = coleccion[campo];
				if (dato === null) continue;

				// Si corresponde, reemplaza
				const reemplazar =
					(campo == "actores" && ([dibujosAnimados, documental].includes(dato) || capitulo[campo] === undefined)) || // Actuación
					camposTransfCaps.siempre.includes(campo) || // Campos que se reemplazan siempre
					// Campos 'depende'
					(camposTransfCaps.depende.includes(campo) &&
						capitulo[campo] === undefined && // se cumple la condición 'soloVacios'
						(!["personaje_id", "epocaOcurrencia_id"].includes(campo) ||
							(campo == "personaje_id" && dato != varios_id) ||
							(campo == "epocaOcurrencia_id" && dato != epocaVarias.id))); // se evita copiar el valor "varios" en "personaje_id" y "epocaOcurrencia_id"
				if (reemplazar) capitulo[campo] = dato;
			}

			// Fin
			return capitulo;
		},
	},
	// IM
	obtieneCapsTemp: async (capitulo) => {
		// Variables
		const {coleccion_id, numTemp, statusRegistro_id} = capitulo;
		const condicion = {coleccion_id, numTemp};
		if (statusRegistro_id) condicion.statusRegistro_id = statusRegistro_id;

		// Obtiene registros
		const registros = await baseDatos
			.obtieneTodosPorCondicion("capitulos", condicion)
			.then((n) => n.sort((a, b) => a.numCap - b.numCap))
			.then((n) => n.map((m) => ({id: m.id, numCap: m.numCap, nombre: m.nombreCastellano || m.nombreOriginal})));

		// Fin
		return registros;
	},
	FA: {
		infoFAparaDD: function (datos) {
			// Obtiene los campos del formulario
			const {entidad, url, contenido: contOrig} = datos;

			// Genera la información
			const entidadNombre = comp.obtieneDesdeEntidad.entidadNombre(entidad);
			const FA_id = this.obtieneFA_id(url);
			const contenido = this.contenidoFA(contOrig);

			// Obtiene el pais_id y el idiomaOriginal_id
			if (contenido.paisNombre) {
				// Variables
				let resultado = [];

				// Obtiene el país
				const pais_nombreArray = contenido.paisNombre.split(", ");
				for (const paisNombre of pais_nombreArray) {
					const pais = paises.find((n) => n.nombre == paisNombre);
					if (pais) resultado.push(pais.id);
				}
				if (resultado.length) contenido.paises_id = resultado.join(" ");

				// Obtiene el idioma
				if (contenido.paises_id && contenido.paises_id.length == 2) {
					const pais = paises.find((n) => n.id == contenido.paises_id);
					if (pais) contenido.idiomaOriginal_id = pais.idioma_id;
				}
			}
			delete contenido.paisNombre;

			// Genera el resultado
			let resultado = {entidadNombre, entidad, fuente: "FA", FA_id, ...contenido};
			if (datos.coleccion_id) resultado.coleccion_id = datos.coleccion_id;

			// Limpia el resultado de caracteres especiales
			resultado = comp.letras.convierteAlCastell(resultado);

			// Fin
			return resultado;
		},
		contenidoFA: function (texto) {
			// Convierte en array
			const contenidos = texto.split("\n");

			// Limpia espacios innecesarios
			contenidos.forEach((contenido, i) => (contenidos[i] = contenido.trim()));

			// Arma el objeto literal
			const resultado = {};
			const indice = (queBuscar) => {
				return contenidos.findIndex((n) => n.startsWith(queBuscar));
			};
			resultado.nombreCastellano = contenidos[0];
			if (indice("Título original") > 0)
				resultado.nombreOriginal = this.eliminaParentesis(contenidos[indice("Título original") + 1]);
			if (indice("Año") > 0) resultado.anoEstreno = parseInt(contenidos[indice("Año") + 1]);
			if (indice("Duración") > 0) {
				let duracion = contenidos[indice("Duración") + 1];
				resultado.duracion = parseInt(duracion.slice(0, duracion.indexOf(" ")));
			}
			if (indice("País") > 0) {
				let paisNombre = contenidos[indice("País") + 1];
				resultado.paisNombre = paisNombre.slice((paisNombre.length + 1) / 2);
			}
			if (indice("Dirección") > 0) resultado.direccion = contenidos[indice("Dirección") + 1];
			if (indice("Guion") > 0) resultado.guion = contenidos[indice("Guion") + 1];
			// if (indice("Reparto") > 0) resultado.actores = contenidos[indice("Reparto") + 1];
			if (indice("Música") > 0) resultado.musica = contenidos[indice("Música") + 1];
			if (indice("Productora") > 0) resultado.produccion = contenidos[indice("Productora") + 1];
			else if (indice("Compañías") > 0) resultado.produccion = contenidos[indice("Compañías") + 1];
			if (indice("Sinopsis") > 0) {
				let aux = contenidos[contenidos.indexOf("Sinopsis") + 1];
				if (!aux.includes("(FILMAFFINITY)")) aux += " (FILMAFFINITY)";
				resultado.sinopsis = aux.replace(/"/g, "'");
			}

			// Fin
			return resultado;
		},
		obtieneFA_id: (url) => {
			// Protección
			if (!url) return;

			// Quita "/film" y lo previo
			let indice = url.indexOf("/film");
			if (indice) url = url.slice(indice + 5);
			else return;

			// Quita la terminación
			indice = url.indexOf(".html");
			if (indice) url = url.slice(0, indice);
			else return;

			// Fin
			return url;
		},
		eliminaParentesis: (dato) => {
			const desde = dato.indexOf(" (");
			const hasta = dato.indexOf(")");
			return desde > 0 ? dato.slice(0, desde) + dato.slice(hasta + 1) : dato;
		},
	},
};
