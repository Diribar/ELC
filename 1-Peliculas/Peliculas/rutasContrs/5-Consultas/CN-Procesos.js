"use strict";

export default {
	varios: {
		cabeceras: async (usuario_id) => {
			// Obtiene la cabecera de las configuraciones propias y las provistas por el sistema
			usuario_id = usuario_id ? [1, usuario_id] : 1;
			const regsCabecera = await baseDatos.obtieneTodosPorCondicion("consRegsCabecera", {usuario_id});
			regsCabecera.sort((a, b) => (a.nombre < b.nombre ? -1 : 1)); // los ordena alfabéticamente

			// Fin
			return regsCabecera;
		},
		filtros: async function () {
			// Variable 'filtros'
			const filtros = {...variables.filtrosCons};

			// Agrega los filtros de código y opciones
			for (const prop in filtros) {
				// Le agrega el codigo a cada método
				filtros[prop].codigo = prop;

				// Agrega las opciones que correspondan
				if (!filtros[prop].opciones) {
					// Si es el prop 'epocasOcurrencia', quita la opción 'varias'
					if (prop == "epocasOcurrencia")
						filtros.epocasOcurrencia.opciones = epocasOcurrencia
							.filter((n) => n.id != "var")
							.map((n) => ({id: n.id, nombre: n.consulta}));
					else if (prop == "temas") filtros.temas.opciones = await this.filtrosConsTemas();
					else if (prop == "paisesRclv")
						filtros.paisesRclv.opciones = paises.map((n) => ({id: n.id, nombre: n.nombre}));
					else filtros[prop].opciones = globalThis[prop];
				}
			}

			// Fin
			return filtros;
		},
		filtrosConsTemas: async () => {
			// Variables
			const condicion = {statusRegistro_id: aprobados_ids, id: {[Op.gt]: idsReserv}};

			// Obtiene los registros asociados con productos
			const temas = await baseDatos
				.obtieneTodosPorCondicion("temas", condicion)
				.then((n) => n.map((m) => ({id: m.id, nombre: m.nombre})))
				.then((n) => n.sort((a, b) => (a.nombre < b.nombre ? -1 : 1)));

			// Fin
			return temas;
		},
		prefsBdObjeto: async ({usuario, cabecera_id}) => {
			// Obtiene el configCons_id del usuario
			if (!cabecera_id && usuario && usuario.configCons_id) cabecera_id = usuario.configCons_id;
			if (!cabecera_id) return {};

			// Obtiene las preferencias
			const registros = await baseDatos.obtieneTodosPorCondicion("consRegsPrefs", {cabecera_id});

			// Convierte el array en objeto literal
			const prefs = {};
			for (const registro of registros) prefs[registro.campo] = registro.valor;

			// Fin
			return {cabecera_id, ...prefs};
		},
		msjsLayout: (usuario_id) => {
			// Variables
			const parrafo = "Opciones:";

			// Obtiene las ayudas
			const dots = cnLayouts
				.map((n) => ({nombre: n.nombre, comentario: n.ayuda}))
				.filter((n) => n.comentario) // deja solamente las que tienen comentarioy
				.filter((n) => (!usuario_id ? !n.nombre.startsWith("Mis") : true)) // si el usuario no está logueado, quita las ayudas "Mis"
				.map((n) => "<span>" + n.nombre + "</span>: " + n.comentario + ".");

			// Fin
			return {parrafo, dots};
		},
		msjsPublRecom: () => {
			// Obtiene las ayudas individuales
			const dots = mensajesProds.publico
				.filter((n) => n.includes("apto")) // deja solamente las que necesitan aclaración
				.map((n) => n.split(":")) // separa el título del comentario
				.map((n) => "<span>" + n[0] + "</span>:" + n[1]); // agrega el span al título

			// Fin
			return dots;
		},
		configCons_url: async function (req, res) {
			// Variables
			const configCons = req.query;
			const usuario_id = req.session.usuario ? req.session.usuario.id : null;
			const configCons_id = configCons.cabecera_id || configCons.id; // 'id' es para los links antiguos
			const {layout_id} = configCons;

			// Acciones si existe el configCons_id
			if (configCons_id) {
				// Si no es un configCons_id válido, lo elimina
				const cabeceras = await this.cabeceras(usuario_id);
				if (!cabeceras.find((n) => n.id == configCons_id)) {
					delete configCons.id;
					delete configCons.cabecera_id;
				}

				// Si no se eliminó el 'id' lo guarda en el usuario
				if (usuario_id)
					if (configCons.cabecera_id || configCons.id) {
						baseDatos.actualizaPorId("usuarios", usuario_id, {configCons_id});
						req.session.usuario = {...req.session.usuario, configCons_id};
					} else delete req.session.usuario.configCons_id;
			}

			// Si se debe loguear, redirecciona
			if (!usuario_id && layout_id) {
				const layout = cnLayouts.find((n) => n.id == layout_id);
				if (layout && layout.grupoSelect == "loginNeces") return "loginNeces";
			}

			// Guarda la configuracion en cookies y session
			req.session.configCons = configCons;

			// Fin
			return;
		},
		quitaPrefsDefault: (prefs) => {
			if (!Object.keys(prefs).length) return {}; // no hay preferencias (object)

			// Variables
			const defaults = {...filtrosConsConDefault, layout_id: layoutDefault_id, religiones: religionesDefault};
			const filtrosCons = Object.keys(variables.filtrosCons); // Obtiene cuáles son las preferencias válidas
			filtrosCons.push("layout_id", "religiones");

			// Quita algunas preferencias
			for (const prop in prefs) {
				// Si la preferencia no pertenece a las válidas, la elimina
				if (!filtrosCons.includes(prop)) delete prefs[prop];
				// Acciones si es un array
				else if (prop == "pppOpciones" && Array.isArray(prefs[prop])) {
					prefs.pppOpciones = prefs.pppOpciones.toString(); // Convierte el array en un string
					const pppOpcion = pppOpcsArray.find((n) => n.combo == prefs.pppOpciones);
					if (pppOpcion) prefs.pppOpciones = pppOpcion.id;
					else delete prefs.pppOpciones;
				}

				// Elimina las preferencias con valor igual al default
				if (prefs[prop] == defaults[prop]) delete prefs[prop];
			}

			// Fin
			return prefs;
		},
	},
	resultados: {
		obtieneProds: {
			consolidado: async function (prefs) {
				// Include
				const {layout} = prefs;
				const include = [];

				// Condición
				const condicion = this.filtros(prefs);

				// Obtiene los productos
				let productos = [];
				for (const entidad of entProds) {
					if (entidad == "capitulos") condicion.capEnCons = true; // Agrega una condición si son capítulos
					productos.push(
						baseDatos
							.obtieneTodosPorCondicion(entidad, condicion, include)
							.then((prods) => prods.map((prod) => ({...prod, entidad}))),
					);
				}
				productos = await Promise.all(productos).then((n) => n.flat());

				// Fin
				return productos;
			},
			filtros: (prefs) => {
				// Variables
				const {filtrosCons} = variables;
				const {idiomas} = filtrosCons;
				let filtros = {statusRegistro_id: aprobados_ids}; // tiene que ser 'let' porque más adelante se vuelve a hacer 'filtros ='

				// Transfiere las preferencias simples a las condiciones
				for (const campo in prefs) {
					const campoFiltro = filtrosCons[campo] && filtrosCons[campo].campoFiltro;
					if (campoFiltro) filtros[campoFiltro] = prefs[campo]; // sólo cuando el campo está presente en el producto
				}

				// Religión - verifica si falta alguna religión del default
				if (!religionesDefault.split(",").every((n) => prefs.religiones.includes(n)))
					filtros.religion_id = prefs.religiones;

				// Calificación
				if (!prefs.paisesRclv && prefs.layout.codigo != "santoral")
					filtros.calificacion =
						prefs.layout.codigo == "calificacion" ? {[Op.gte]: 70} : {[Op.or]: [{[Op.is]: null}, {[Op.gte]: 70}]};

				// Conversión de 'idiomas'
				if (prefs.idiomas) {
					const condic = idiomas.opciones.find((n) => n.id == prefs.idiomas)?.condic; // obtiene las condiciones de idioma
					if (condic) {
						const tiposLink = prefs.tiposLink == "conLinksHD" ? "conLinksHD" : "conLinks"; // obtiene la sub-condición dentro de la condición
						filtros = agregaFiltros(filtros, condic[tiposLink]);
					}
				}

				// Conversión de campos con condición
				for (const campo of ["tiposLink", "publicos", "miscelaneas"])
					if (prefs[campo]) {
						const condic = filtrosCons[campo].opciones.find((n) => n.id == prefs[campo]).condic;
						if (condic) filtros = {...filtros, ...condic};
					}

				// Deja solamente los productos con personajes y hechos relevantes
				const {canons, rolesIgl, apMar} = prefs;
				if (canons || rolesIgl) filtros.personaje_id = {[Op.gt]: varios_id}; // personaje_id
				if (apMar) {
					const condicion = {[Op.or]: [{personaje_id: {[Op.gt]: varios_id}}, {hecho_id: {[Op.gt]: varios_id}}]};
					filtros = agregaFiltros(filtros, condicion);
				}

				// Fin
				return filtros;
			},
		},
		obtieneRclvs: {
			consolidado: async function (prefs) {
				// Si corresponde, obtiene todos los rclvs
				if (!averiguaSiNecesitaFiltrarLosRclvs(prefs)) return this.obtieneTodosLosRclvs(prefs);

				// Obtiene los rclvs filtrados
				const {canons, rolesIgl, apMar, epocasOcurrencia, paisesRclv, layout} = prefs;
				prefs.soloPers = canons || rolesIgl; // personajes
				prefs.soloPersHechos =
					!prefs.soloPers && (apMar || epocasOcurrencia || paisesRclv || layout.codigo == "anoOcurrencia"); // personajes y hechos
				return this.obtieneLosRclvFiltrados(prefs);
			},
			obtieneTodosLosRclvs: async () => {
				// Variables
				const condicion = {id: {[Op.gt]: varios_id}, statusRegistro_id: aprobado_id};
				let rclvs = [];

				// Obtiene los rclvs y les agrega la entidad
				for (const entidad of entRclvs)
					rclvs.push(
						baseDatos.obtieneTodosPorCondicion(entidad, condicion).then((n) => n.map((m) => ({...m, entidad}))),
					);
				rclvs = await Promise.all(rclvs).then((n) => n.flat());

				// Fin
				return rclvs;
			},
			obtieneLosRclvFiltrados: async function (prefs) {
				// Variables
				const {familia, layout, soloPers, soloPersHechos} = prefs;
				let rclvs = [];

				// Rutina por entidad para obtener los rclvs
				for (const entidad of entRclvs) {
					// Si corresponde, saltea la rutina
					if (soloPers && entidad != "personajes") continue; // personajes
					if (soloPersHechos && !["personajes", "hechos"].includes(entidad)) continue; // personajes y hechos

					// Condicion
					const condicion = this.obtieneLosFiltros(entidad, prefs);

					// Includes
					const include = [];
					if (layout.codigo == "santoral") include.push("fechaDelAno");
					if (layout.codigo == "anoOcurrencia") include.push("epocaOcurrencia");
					if (familia == "rclvs" && entidad == "personajes") include.push("canon", "rolIglesia");

					// Obtiene los rclvs y les agrega la entidad
					rclvs.push(
						baseDatos.obtieneTodosPorCondicion(entidad, condicion, include).then((n) =>
							n.map((m) => {
								m.entidad = entidad;
								if (layout.codigo == "anoOcurrencia") m.anoOcurrencia = m.anoNacim || m.anoComienzo;
								return m;
							}),
						),
					);
				}
				rclvs = await Promise.all(rclvs).then((n) => n.flat());

				// Fin
				return rclvs;
			},
			obtieneLosFiltros: (entidad, prefs) => {
				// Variables
				const filtros = {statusRegistro_id: aprobado_id, id: {[Op.gt]: varios_id}};
				const {soloPers, soloPersHechos} = prefs;
				if (!soloPers && !soloPersHechos) return filtros;

				// Más variables
				const {canons, rolesIgl, apMar, epocasOcurrencia, paisesRclv, layout} = prefs;

				// Filtros exlusivos de personajes
				if (entidad == "personajes") {
					if (canons)
						filtros.canon_id =
							(canons == "SB" && {[Op.or]: [{[Op.like]: "ST%"}, {[Op.like]: "BT%"}]}) || // Santos y Beatos
							(canons == "VS" && {[Op.or]: [{[Op.like]: "VN%"}, {[Op.like]: "SD%"}]}) || // Venerables y Siervos de Dios
							(canons == "TD" && {[Op.notLike]: "NN"}) || // Todos (Santos a Siervos)
							"NN"; // Sin proceso de canonización

					if (rolesIgl)
						filtros.rolIglesia_id =
							rolesIgl == "RS"
								? {[Op.or]: [{[Op.like]: "RE%"}, {[Op.like]: "SC%"}]} // religioso o sacerdote
								: {[Op.startsWith]: rolesIgl};

					if (apMar) filtros.apMar_id = apMar == "SI" ? {[Op.ne]: sinApMar_id} : sinApMar_id;
				}

				// Filtros exclusivos de hechos
				if (entidad == "hechos") {
					if (apMar) filtros.ama = apMar == "SI" ? 1 : 0;
				}

				// Filtros exclusivos de personajes y hechos
				if (["personajes", "hechos"].includes(entidad)) {
					if (epocasOcurrencia) filtros.epocaOcurrencia_id = epocasOcurrencia;
					if (paisesRclv) filtros.pais_id = paisesRclv;
				}

				if (layout.codigo == "santoral") filtros.fechaDelAno_id = {[Op.ne]: sinFecha_id};

				// Fin
				return filtros;
			},
		},
		cruce: {
			// Productos
			prodsConPPP: ({prods, pppRegistros, prefs, usuario_id, layout}) => {
				// Interrumpe la función
				if (!prods.length) return [];
				if (!usuario_id) return layout.codigo != "misPrefs" ? prods : [];

				// Variables
				const {pppOpciones: pppOpcion} = prefs;

				// Si se cumple un conjunto de condiciones, se borran todos los productos y termina la función
				if (
					pppOpcion && // se eligió una opción
					pppOpcion != "todos" && // no se eligió la opción "Todas las preferencias"
					!pppOpcion.includes(String(pppOpcsObj.sinPref.id)) && // la opción elegida no incluye a 'sinPref'
					!pppRegistros.length // no hay registros 'ppp'
				)
					return [];

				// Rutina por producto
				for (let i = prods.length - 1; i >= 0; i--) {
					// Averigua si el producto tiene un registro de preferencia del usuario
					let pppRegistro = pppRegistros.find((n) => n.entidad == prods[i].entidad && n.entidad_id == prods[i].id);

					// Si no tiene pppRegistro y es un capítulo, asume el de la colección
					if (!pppRegistro && prods[i].entidad == "capitulos")
						pppRegistro = pppRegistros.find(
							(n) => n.entidad == "colecciones" && n.entidad_id == prods[i].coleccion_id,
						);

					// Acciones si se eligió un tipo de preferencia
					if (pppOpcion && pppOpcion != "todos") {
						// Elimina los registros que correspondan
						if (
							(pppRegistro && !pppOpcion.includes(String(pppRegistro.ppp_id))) || // tiene alguna preferencia que no es la que se había elegido
							(!pppRegistro && !pppOpcion.includes(String(pppOpcsObj.sinPref.id))) // no tiene una preferencia y no se eligió 'sinPref'
						)
							prods.splice(i, 1);
						// Si no se eliminó, le agrega a los productos la 'ppp' del usuario
						else {
							// Variable
							const pppOpcionElegida =
								pppOpcion == pppOpcsObj.sinPref.id || !pppRegistro
									? pppOpcsObj.sinPref // si se eligió 'sin preferencia' o no hay un registro
									: pppOpcsArray.find((n) => n.id == pppRegistro.ppp_id); // elige la opción del producto que coincide con la elegida

							// Le agrega a los productos la 'ppp' del usuario
							prods[i].ppp = pppOpcionElegida;

							// Le agrega datos adicionales si se eligió la opción 'misPrefs'
							if (layout.codigo == "misPrefs") {
								prods[i].ppp_id = pppOpcionElegida.id;
								//prods[i].misPrefs = pppRegistro.creadoEn;
								prods[i].yaLaVi = pppOpcionElegida.codigo == pppOpcsObj.yaLaVi.codigo;
								prods[i].laQuieroVer = pppOpcionElegida.codigo == pppOpcsObj.laQuieroVer.codigo;
							}
						}
					}
					// Si no se eligió un tipo de preferencia, le agrega a los productos la ppp del usuario
					else prods[i].ppp = pppRegistro ? pppRegistro.detalle : pppOpcsObj.sinPref;
				}

				// Fin
				return prods;
			},
			prodsConRclvs: ({prods, rclvs, ...prefs}) => {
				// Interrumpe la función
				if (!rclvs) return prods; // Si no se pidió cruzar contra rclvs, devuelve la variable intacta
				if (!prods.length || !rclvs.length) return []; // Si no hay rclvs, reduce a cero los productos

				// Variables
				let hoy_id = 0;
				if (prefs.layout.codigo == "santoralAzar") {
					const {dia, mes} = prefs;
					const diaHoy = fechasDelAno.find((n) => n.dia == dia && n.mes_id == mes);
					hoy_id = diaHoy.id;
				}
				const resultado = [];

				// Para cada rclv, busca los productos
				for (const rclv of rclvs) {
					// Variables
					const campo_id = comp.obtieneDesdeEntidad.campo_id(rclv.entidad);
					let asoc = comp.obtieneDesdeEntidad.asociacion(rclv.entidad);
					asoc = comp.letras.inicialMayus(asoc);

					// Obtiene los productos cruzados con el rclv
					const prodsCruzadosConRclvs = prods
						.filter((n) => n[campo_id] == rclv.id)
						.map((n) => ({...n, asoc, rclv, hoy: rclv.fechaDelAno_id == hoy_id}));

					// Acciones si se encontraron productos
					if (prodsCruzadosConRclvs.length) {
						resultado.push(...prodsCruzadosConRclvs); // Los agrega
						prods = prods.filter((n) => n[campo_id] != rclv.id); // Los elimina de prods para que no se dupliquen
					}
				}

				// Si los rclvs no eran necesarios para filtrar, agrega los productos sin rclv
				if (!averiguaSiNecesitaFiltrarLosRclvs(prefs)) resultado.push(...prods);

				// Fin
				return resultado;
			},
			prodsConPalsClave: ({prods, palabrasClave}) => {
				if (!prods.length) return [];
				if (!palabrasClave) return prods;

				// Variables
				palabrasClave = palabrasClave.toLowerCase();

				// Rutina por producto
				for (let i = prods.length - 1; i >= 0; i--) {
					// Variables
					const prod = prods[i];

					// Busca las 'palsClave' dentro de sus campos simples
					for (const campo in prod)
						if (
							prod[campo] && // que tenga un valor
							typeof prod[campo] == "string" &&
							prod[campo].toLowerCase().includes(palabrasClave)
						) {
							prods[i].palsClave = true;
							break;
						}

					// Busca las 'palsClave' dentro de sus campos include
					if (!prods[i].palsClave)
						for (const rclvAsoc of entRclvsAsocs) {
							const rclv = prod[rclvAsoc];
							for (const campo in rclv)
								if (
									rclv[campo] && // que tenga un valor
									typeof rclv[campo] == "string" &&
									rclv[campo].toLowerCase().includes(palabrasClave)
								)
									prods[i].palsClave = true;
						}

					// Si el producto no tiene las palsClave, lo elimina
					if (!prods[i].palsClave) prods.splice(i, 1);
				}

				// Fin
				return prods;
			},
			prodsConMisCalifs: async ({prods, usuario_id, layout}) => {
				// Interrupciones de la función
				if (layout.codigo != "misCalificadas") return prods;
				if (!prods.length || !usuario_id) return [];

				// Obtiene los registros del usuario
				const misCalificadas = await baseDatos.obtieneTodosPorCondicion("calRegistros", {usuario_id});

				// Elimina los productos no calificados
				for (let i = prods.length - 1; i >= 0; i--) {
					// Averigua si fue calificada
					const calificada = misCalificadas.find((n) => n.entidad == prods[i].entidad && n.entidad_id == prods[i].id);

					// Según corresponda, agrega la calificación o elimina el producto
					if (calificada) prods[i].calificacion = calificada.resultado;
					else prods.splice(i, 1);
				}

				// Fin
				return prods;
			},
			prodsConMisConsultas: async ({prods, usuario_id, layout}) => {
				// Interrupciones de la función
				if (layout.codigo != "misConsultas") return prods;
				if (!prods.length || !usuario_id) return [];

				// Obtiene los registros del usuario
				let misConsultas = await baseDatos.obtieneTodosPorCondicion("misConsultas", {usuario_id});
				if (!misConsultas.length) return [];
				misConsultas.reverse();

				// Elimina los productos no consultados
				for (let i = prods.length - 1; i >= 0; i--) {
					const consulta = misConsultas.find((n) => n.entidad == prods[i].entidad && n.entidad_id == prods[i].id);
					if (!consulta) prods.splice(i, 1);
					else prods[i].fechaConsulta = consulta.visitadaEn;
				}

				// Fin
				return prods;
			},

			// Rclvs
			rclvsConProds: ({rclvs, prods, prefs}) => {
				// Cruza 'rclvs' con 'prods'
				if (!prods.length || !rclvs.length) return [];

				// Tareas por rclv
				let i = 0;
				while (i < rclvs.length) {
					// Variables
					const rclv = rclvs[i];

					// Agrupa los productos en el método 'productos'
					const campo_id = comp.obtieneDesdeEntidad.campo_id(rclv.entidad);
					rclvs[i].productos = prods.filter((n) => n[campo_id] == rclv.id);

					// Si el rclv no tiene productos, lo elimina
					if (!rclvs[i].productos.length) rclvs.splice(i, 1);
					// Acciones en caso contrario
					else {
						// Ordena los productos por su año de estreno
						rclvs[i].productos.sort((a, b) => b.anoEstreno - a.anoEstreno);

						// Deja solamente los campos necesarios
						rclvs[i].productos = rclvs[i].productos.map((n) => {
							// Obtiene campos simples
							const {entidad, id, nombreCastellano, ppp, direccion, anoEstreno, coleccion_id} = n;
							const datosProd = {entidad, id, nombreCastellano, ppp, direccion, anoEstreno, coleccion_id};

							// Achica el campo dirección
							if (direccion && direccion.indexOf(",") > 0)
								datosProd.direccion = direccion.slice(0, direccion.indexOf(","));

							// Obtiene el nombre de la entidad
							datosProd.entidadNombre = comp.obtieneDesdeEntidad.entidadNombre(entidad);

							// Si es una colección, agrega el campo 'anoFin'
							if (n.entidad == "colecciones") datosProd.anoFin = n.anoFin;

							// Fin
							return datosProd;
						});

						// Quita los productos usados, para no duplicarlos en los resultados
						if (prefs.codigo == "anoOcurrencia") prods = prods.filter((n) => n[campo_id] != rclv.id);

						// Actualiza el índice para analizar el siguiente registro
						i++;
					}
				}

				// Fin
				return rclvs;
			},
			rclvsConPalsClave: ({rclvs, palabrasClave}) => {
				if (!rclvs.length) return [];
				if (!palabrasClave) return rclvs;

				// Variables
				palabrasClave = palabrasClave.toLowerCase();

				// Rutina por rclv
				for (let i = rclvs.length - 1; i >= 0; i--) {
					// Variables
					const rclv = rclvs[i];

					// Busca las 'palsClave' dentro de sus campos simples
					for (const campo in rclv)
						if (
							rclv[campo] && // tiene un valor
							typeof rclv[campo] == "string" &&
							rclv[campo].toLowerCase().includes(palabrasClave)
						) {
							rclvs[i].palsClave = true;
							break;
						}

					// Busca las 'palsClave' dentro de sus productos
					if (!rclvs[i].palsClave)
						for (let j = rclv.productos.length - 1; j >= 0; j--) {
							// Variables
							const producto = rclv.productos[j];

							// Acciones si el producto tiene las 'palabrasClave'
							for (const campo in producto) {
								if (
									producto[campo] && // tiene un valor
									typeof producto[campo] == "string" &&
									producto[campo].toLowerCase().includes(palabrasClave)
								) {
									rclvs[i].palsClave = true;
									producto.palsClave = true;
									break;
								}
							}

							// Si el producto no tiene las 'palabrasClave', lo elimina del rclv
							if (!producto.palsClave) rclvs[i].productos.splice(j, 1);
						}

					// Si el rclv no tiene las palsClave, lo elimina
					if (!rclvs[i].palsClave) rclvs.splice(i, 1);
				}

				// Fin
				return rclvs;
			},
		},
		orden: {
			prods: {
				consolidado: function ({prods, layout}) {
					if (["santoralAzar", "azar"].includes(layout.codigo)) this.azar(prods);
					else this.ordenStd({prods, layout});

					// Fin
					return prods;
				},
				azar: (prods) => {
					prods.sort((a, b) =>
						a.azar && b.azar
							? b.azar - a.azar // si ambos tienen azar, los ordena por el azar decreciente
							: a.azar // si solo uno tiene azar, lo ordena por el azar decreciente
								? -1
								: b.azar
									? 1
									: 0,
					);
					return;
				},
				ordenStd: ({prods, layout}) => {
					// Variables
					const {codigo, ascDes} = layout;
					const campo =
						(codigo.startsWith("nombre") && "nombreCastellano") ||
						(codigo == "anoEstreno" && "anoEstreno") ||
						(codigo == "misCalificadas" && "calificacion") ||
						(codigo == "misConsultas" && "fechaConsulta") ||
						(codigo == "santoral" && "fechaDelAno_id") ||
						(codigo == "misPrefs" && "anoEstreno") ||
						codigo;

					// Ordena
					const menorPrimero = ascDes == "ASC" ? -1 : 1;
					prods.sort((a, b) =>
						typeof a[campo] == "string" && typeof b[campo] == "string"
							? menorPrimero * a[campo].localeCompare(b[campo], "es", {sensitivity: "base"}) // acciones para strings
							: (a[campo] < b[campo] && menorPrimero) || -menorPrimero,
					);

					// Orden adicional para "misPrefs"
					if (codigo == "misPrefs") {
						prods.sort((a, b) => (a.yaLaVi && !b.yaLaVi ? -1 : 0));
						prods.sort((a, b) => (a.laQuieroVer && !b.laQuieroVer ? -1 : 0));
					}

					// Fin
					return;
				},
			},
			rclvs: {
				consolidado: function ({rclvs, ...prefs}) {
					// Si no corresponde ordenar, interrumpe la función
					if (rclvs.length < 2) return rclvs;

					// Ordena los rclvs
					rclvs =
						(prefs.layout.codigo.startsWith("santoral") && this.santoral(rclvs, prefs)) ||
						(prefs.layout.codigo == "anoOcurrencia" && this.anoOcurrencia(rclvs)) ||
						this.otrosMotivos(rclvs, prefs.layout);

					// Fin
					return rclvs;
				},
				santoral: (rclvs, prefs) => {
					// Variables
					const {dia, mes} = prefs;
					const diaHoy = fechasDelAno.find((n) => n.dia == dia && n.mes_id == mes);

					// Ordena los registros
					rclvs
						.sort((a, b) => b.prioridad - a.prioridad) // Prioridad menor: prioridad
						.sort((a, b) => a.fechaDelAno_id - b.fechaDelAno_id); // Prioridad mayor: día ascendente

					// Acciones si el día es mayor al 1/ene
					const indice = rclvs.findIndex((n) => n.fechaDelAno_id >= diaHoy.id);
					if (indice) {
						// Mueve los pasados al futuro
						const pasados = rclvs.slice(0, indice);
						rclvs.splice(0, indice);
						rclvs.push(...pasados);

						// Mueve los 'sinFecha_id' al final
						const regsSinFecha = rclvs.filter((n) => n.fechaDelAno_id == sinFecha_id);
						regsSinFecha.sort((a, b) => a.nombre.localeCompare(b.nombre, "es", {sensitivity: "base"}));
						rclvs = rclvs.filter((n) => n.fechaDelAno_id != sinFecha_id);
						rclvs.push(...regsSinFecha);
					}

					// Elimina los registros con el nombre repetido
					if (rclvs.length > 1)
						for (let i = rclvs.length - 2; i >= 0; i--)
							if (rclvs[i].nombre == rclvs[i + 1].nombre) rclvs.splice(i + 1, 1);

					// Fin
					return rclvs;
				},
				anoOcurrencia: (rclvs) => {
					rclvs.sort(
						(a, b) =>
							(b.anoOcurrencia && a.anoOcurrencia && b.anoOcurrencia - a.anoOcurrencia) || // ordena en orden descendente
							(b.anoOcurrencia && -1), // el que tiene año va antes que el que no lo tiene
					);
					rclvs.sort((a, b) => b.epocaOcurrencia.orden - a.epocaOcurrencia.orden);
					return rclvs;
				},
				otrosMotivos: (rclvs, layout) => {
					rclvs.sort((a, b) =>
						a[layout.codigo] // sólo ordena si existe el campo
							? typeof a[layout.codigo] == "string" && b[layout.codigo] == "string"
								? layout.ascDes == "ASC" // para strings
									? (a[layout.codigo].toLowerCase() < b[layout.codigo].toLowerCase() && -1) || 1 // para acendente
									: (a[layout.codigo].toLowerCase() > b[layout.codigo].toLowerCase() && -1) || 1 // para descendente
								: layout.ascDes == "ASC" // para 'no strings'
									? (a[layout.codigo] < b[layout.codigo] && -1) || 1 // para acendente
									: (a[layout.codigo] > b[layout.codigo] && -1) || 1 // para descendente
							: 0,
					);
					return rclvs;
				},
			},
		},
		descartaCapsSiColPresente: {
			prods: (resultados) => {
				// Descarta capítulos si la colección está presente
				const colecciones = resultados.filter((n) => n.entidad == "colecciones");
				for (const coleccion of colecciones) resultados = resultados.filter((n) => n.coleccion_id != coleccion.id);

				// Descarta capítulos cuando ya hay uno existente de su colección
				for (let i = resultados.length - 1; i >= 0; i--) {
					// Si no es una colección, saltea la rutina
					if (!resultados[i].coleccion_id) continue;

					// Si corresponde, quita el capítulo
					if (resultados.find((n) => n.coleccion_id == resultados[i].coleccion_id).id != resultados[i].id)
						resultados.splice(i, 1);
				}

				// Fin
				return resultados;
			},
			rclvs: (rclvs) => {
				// Rutina por rclv
				rclvs.forEach((rclv, i) => {
					const colecciones = rclv.productos ? rclv.productos.filter((n) => n.entidad == "colecciones") : [];
					for (const coleccion of colecciones)
						rclvs[i].productos = rclv.productos.filter((n) => n.coleccion_id != coleccion.id);
				});

				// Fin
				return rclvs;
			},
		},
		quitaCamposPrescindibles: ({resultados, layout, prefs}) => {
			// Variables
			const cantResults = layout.cantidad;

			// Casos particulares
			if (["santoralAzar", "azar"].includes(layout.codigo))
				resultados = alAzar.consolidado({resultados, cantResults, prefs, layout});
			// Demás casos
			else if (cantResults) resultados.splice(cantResults);

			// Fin
			return resultados;
		},
		camposNecesarios: {
			prods: (prods) => {
				// Si no hay registros a achicar, interrumpe la función
				if (!prods.length) return [];

				// Deja solamente los campos necesarios
				prods = prods.map((prod) => {
					// Obtiene campos mandatorios
					const {entidad, id, nombreCastellano, ppp, avatar, religion_id, linksGral, asoc, rclv} = prod;
					const datosNeces = {entidad, id, nombreCastellano, ppp, avatar, religion_id, linksGral, asoc, rclv};

					// Campos a pulir
					const {direccion, anoEstreno} = prod;
					datosNeces.direccion = !direccion
						? "desconocido"
						: direccion.indexOf(",") > 0
							? direccion.slice(0, direccion.indexOf(",")) // Achica el campo dirección
							: direccion;
					datosNeces.anoEstreno = !anoEstreno ? "0 (desconocido)" : anoEstreno;

					// Obtiene campos opcionales
					const {epocaEstreno, coleccion_id, crueldad, calificacion} = prod;
					if (epocaEstreno) datosNeces.epocaEstreno = epocaEstreno.nombre;
					if (coleccion_id) datosNeces.coleccion_id = coleccion_id;
					if (crueldad) datosNeces.crueldad = true;
					if (calificacion) datosNeces.calificacion = prod.calificacion;

					// Obtiene el nombre de la entidad
					datosNeces.entidadNombre = comp.obtieneDesdeEntidad.entidadNombre(entidad);

					// Si es una colección, agrega el campo 'anoFin'
					if (prod.entidad == "colecciones") datosNeces.anoFin = prod.anoFin;

					// Fin
					return datosNeces;
				});

				// Fin
				return prods;
			},
			rclvs: ({rclvs, layout}) => {
				// Si no hay registros, interrumpe la función
				if (!rclvs.length) return [];

				// Deja solamente los campos necesarios
				rclvs = rclvs.map((rclv) => {
					// Arma el resultado
					const {entidad, id, nombre, productos, avatar, anoOcurrencia} = rclv; // necesarios
					const {fechaDelAno_id, fechaDelAno, epocaOcurrencia_id, epocaOcurrencia} = rclv; // eventuales
					const {religion_id, soloCfc, nombreAltern} = rclv; // eventuales
					let datosNeces = {entidad, id, nombre, productos, avatar, anoOcurrencia};

					// Casos especiales
					if (nombreAltern) datosNeces.nombreAltern = nombreAltern;
					if (religion_id) datosNeces.religion_id = religion_id;
					if (fechaDelAno && layout.codigo.startsWith("santoral"))
						datosNeces = {...datosNeces, fechaDelAno_id, fechaDelAno: fechaDelAno.nombre}; // sólo muestra la 'fechaDelAno_id' en el Front-End para las vistas con santoral
					if (epocaOcurrencia)
						datosNeces = {...datosNeces, epocaOcurrencia_id, epocaOcurrencia: epocaOcurrencia.consulta}; // hace falta la 'fechaDelAno_id' en el Front-End

					// Estandariza el campo religión
					if (soloCfc || ["eventos", "epocasDelAno"].includes(entidad)) datosNeces.cfc = true;

					// Obtiene campos en función de la entidad
					if (entidad == "personajes" && rclv.rolIglesia_id != "NN") {
						datosNeces.rolIglesiaNombre = rclv.rolIglesia[rclv.genero_id];
						if (rclv.canon_id != "NN") datosNeces.canonNombre = rclv.canon[rclv.genero_id];
					}

					// Fin
					return datosNeces;
				});

				// Fin
				return rclvs;
			},
		},
	},
};

// Funciones
const averiguaSiNecesitaFiltrarLosRclvs = (prefs) => {
	// Si los rclvs no tienen nada que aportar, interrumpe la función
	const {familia, canons, rolesIgl, apMar, epocasOcurrencia, paisesRclv, layout} = prefs;

	// Averigua si se necesitan los rclvs
	let buscarRclvs = familia == "rclvs";
	buscarRclvs = buscarRclvs || canons || rolesIgl; // personajes
	buscarRclvs = buscarRclvs || apMar || epocasOcurrencia || paisesRclv; // personajes y hechos
	buscarRclvs = buscarRclvs || layout.codigo == "santoralAzar"; // por layout_id

	// Fin
	return buscarRclvs;
};
const agregaFiltros = (filtros, condicion) => {
	// Acciones si es un OR o AND
	if (condicion[Op.or] || condicion[Op.and]) {
		if (!filtros[Op.and]) filtros[Op.and] = []; // si no existe el AND, lo crea
		filtros[Op.and].push(condicion); // agrega la condicion al AND
	}

	// Else
	else filtros = {...filtros, ...condicion};

	// Fin
	return filtros;
};
const alAzar = {
	consolidado: function ({resultados, cantResults, prefs, layout}) {
		// Variables
		const v = {
			resultados,
			cantResults,
			ahora: new Date(),
			epocasEstrenoRecientes: epocasEstreno.slice(0, -1), // descarta la época más antigua, para que salga con menor frecuencia
			cfc: 0,
			vpc: 0,
			contador: 0,
			prodsFrontEnd: [],
		};

		// 1. Elije las altas del último día
		this.porAltaUltimosDias(v);
		if (layout.codigo == "santoralAzar" && v.contador < 4) this.porDiaVigente(v);

		// 2. Elige por la 'epocaEstreno', balanceando entre cfc y vpc
		if (v.contador < 4)
			for (const epocaEstreno of v.epocasEstrenoRecientes) if (v.contador < 4) this.porEpocaDeEstreno({epocaEstreno, v});

		// 3. Agrega registros hasta llegar a cuatro, balanceando entre cfc y vpc mientras sea posible
		while (v.contador < 4 && v.resultados.length) {
			// Busca cualquier producto
			v.resultado = v.resultados[0];

			// Lo agrega a la respuesta
			this.agregaUnBoton(v);
		}

		// 4. Ordena los 4 resultados
		v.prodsFrontEnd.sort((a, b) => b.anoEstreno - a.anoEstreno);
		if (layout.codigo == "santoralAzar") v.prodsFrontEnd.sort((a, b) => (a.hoy === b.hoy ? 0 : a.hoy ? -1 : 1)); // prioriza los productos del día

		// Agrega registros hasta completar los de 'cantResults'
		while ((v.contador < cantResults || !cantResults) && v.resultados.length) {
			v.resultado = v.resultados[0];
			this.agregaUnBoton(v);
		}

		// Fin
		return v.prodsFrontEnd;
	},
	porAltaUltimosDias: function (v) {
		// Outputs - Último día
		v.resultado = v.resultados.find((n) => n.altaRevisadaEn.getTime() > v.ahora.getTime() - unDia);
		this.agregaUnBoton(v);

		// Fin
		return;
	},
	porDiaVigente: function (v) {
		// Agrega un botón por epoca de estreno
		for (const epocaEstreno of v.epocasEstrenoRecientes) {
			// Si se llegó a la cantidad establecida, interrumpe la función
			if (v.contador >= v.cantResults) break;

			// Variables
			const epoca_id = epocaEstreno.id;

			// Obtiene el primer producto del día y de esa época de estreno
			v.resultado = v.resultados.find((n) => n.hoy && n.epocaEstreno_id == epoca_id);

			// Agrega un botón
			if (v.resultado) this.agregaUnBoton(v);
		}

		// Completa con los del día hasta llegar a la cantidad establecida
		while (v.resultados.find((n) => n.hoy) && v.contador < v.cantResults && v.resultados.length) {
			v.resultado = v.resultados.find((n) => n.hoy);
			this.agregaUnBoton(v);
		}

		// Fin
		return;
	},
	porEpocaDeEstreno: function ({epocaEstreno, v}) {
		// Variables
		const epoca_id = epocaEstreno.id;

		// Si ya existe un producto para esa epoca de estreno, termina la función
		if (v.prodsFrontEnd.find((n) => n.epocaEstreno_id == epoca_id)) return;

		// Obtiene los productos de esa época de estreno
		v.resultado = v.resultados.filter((n) => n.epocaEstreno_id == epoca_id);

		// Agrega un botón
		if (v.resultado.length) {
			v.resultado = v.resultado[0];
			this.agregaUnBoton(v);
		}

		// Fin
		return;
	},
	agregaUnBoton: (v) => {
		// Si se llegó a los cuatro, aborta
		if (v.contador == v.cantResults || !v.resultado) return;

		// Miscelaneas
		v.prodsFrontEnd.push(v.resultado);
		v.contador++;
		v.resultado.religion_id == "CFC" ? v.cfc++ : v.vpc++;

		// Quita el registro de los resultados
		const indice = v.resultados.findIndex((n) => n.id == v.resultado.id && n.entidad == v.resultado.entidad);
		v.resultados.splice(indice, 1);

		// Borra los últimos resultados
		delete v.resultado;

		// Fin
		return;
	},
};
