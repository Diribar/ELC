"use strict";

// Variables
import procesos from "./CN-Procesos.js";

export default {
	obtiene: {
		cabecerasPosibles: async (req, res) => {
			// Variables
			const usuario_id = req.session.usuario ? req.session.usuario.id : null;

			// Obtiene la cabecera de las configuraciones propias y las provistas por el sistema
			const cabeceras = await procesos.varios.cabeceras(usuario_id);

			// Fin
			return res.json(cabeceras);
		},
		datosIniciales: async (req, res) => {
			// Variables
			const datos = {
				...{unDia, setTimeOutStd, layoutsBD: cnLayouts},
				...{pppOpcsArray, pppOpcsSimples, pppOpcsObj},
				...{entRclvsNombre, religiones, epocasEstreno},
				...{filtrosConsConDefault, layoutDefault_id, religionesDefault},
				cliente: req.session.cliente,
			};

			// Datos del usuario
			if (req.session.usuario && req.session.usuario.id) {
				datos.usuario_id = req.session.usuario.id;
				datos.videoConsVisto = req.session.usuario.videoConsVisto;
				datos.usuarioTienePPP = await baseDatos
					.obtieneTodosPorCondicion("pppRegistros", {usuario_id: datos.usuario_id})
					.then((n) => n.length);
			}

			// Fin
			return res.json(datos);
		},
		cabecera: async (req, res) => {
			// Variables
			const usuario_id = req.session.usuario && req.session.usuario.id;

			// Obtiene la cabecera
			const cabecera_id =
				req.query.cabecera_id ||
				(req.session.configCons && req.session.configCons.cabecera_id) ||
				(req.session.usuario && req.session.usuario.configCons_id) ||
				cnCabeceraDefault_id;
			let cabecera =
				cabecera_id &&
				["string", "number"].includes(typeof cabecera_id) &&
				(await baseDatos.obtienePorId("consRegsCabecera", cabecera_id));

			// Errores de cabecera
			if (
				!cabecera || // no se encontró una cabecera
				(!usuario_id && cabecera.usuario_id != 1) || // usuario no logueado y la cabecera no es del sistema
				(usuario_id && ![usuario_id, 1].includes(cabecera.usuario_id)) // el usuario sólo puede ver las cabeceras propias y del sistema
			)
				cabecera = cnCabeceraDefault;

			// Fin
			return res.json(cabecera);
		},
		preferencias: async (req, res) => {
			// Variables
			const {cabecera_id} = req.query;
			let prefs = {};

			// Obtiene las preferencias cuando se cambia la cabecera
			if (cabecera_id) prefs = await procesos.varios.prefsBdObjeto({cabecera_id});
			// Obtiene las preferencias cuando se carga la vista
			else if (req.session.configCons) {
				// Variables
				const cabecera_id = req.session.configCons.cabecera_id || cnCabeceraDefault_id;
				const prefsBd = await procesos.varios.prefsBdObjeto({cabecera_id}); // {cabecera_id, ...prefs}
				prefs = {cabecera_id, ...req.session.configCons}; // {cabecera_id, ...prefs}

				// Averigua si hay cambios respecto a la BD
				for (const campo in {...prefs, ...prefsBd}) {
					// Variables
					const campo1 = prefs[campo];
					const campo2 = prefsBd[campo];
					const campo12 = campo1 || campo2;

					// Comparación básica
					if (campo1 == campo2) continue; // los valores son iguales

					// Comparaciones por si cambió algún default
					if (campo12 == filtrosConsConDefault[campo]) continue;
					if (campo == "cabecera_id" && campo12 == cnCabeceraDefault_id) continue;
					if (campo == "layout_id" && campo12 == layoutDefault_id) continue;
					if (campo == "religiones" && campo12 == religionesDefault) continue;

					// Hay cambios
					prefs.cambios = true;
				}
			}

			// Fin
			return res.json(prefs);
		},
	},
	cambiosEnBD: {
		actualizaEnUsuarioConfigCons_id: (req, res) => {
			// Variables
			const {configCons_id} = req.query;
			const usuario_id = req.session && req.session.usuario ? req.session.usuario.id : null;

			// Si está logueado, actualiza el usuario en la BD
			if (usuario_id) {
				baseDatos.actualizaPorId("usuarios", usuario_id, {configCons_id});
				req.session.usuario.configCons_id = configCons_id;
			}

			// Fin
			return res.json();
		},
		creaConfig: async (req, res) => {
			// Variables
			const cabecera = JSON.parse(req.query.cabecera);
			const usuario_id = req.session.usuario.id;

			// Guarda el registro de cabecera
			const objeto = {usuario_id, nombre: cabecera.nombre};
			const {id} = await baseDatos.agregaRegistro("consRegsCabecera", objeto);

			// Fin
			return res.json(id);
		},
		guardaConfig: async (req, res) => {
			// Variables
			const configCons = JSON.parse(req.query.configCons);
			const {cabecera} = configCons;
			const {id: cabecera_id, nombre} = cabecera;

			// Acciones para edición del nombre
			if (cabecera.edicion) {
				baseDatos.actualizaPorId("consRegsCabecera", cabecera_id, {nombre});
				return res.json();
			}

			// Si ya existen preferencias guardadas para esa cabecera, las elimina
			if (!cabecera.nuevo) await baseDatos.eliminaPorCondicion("consRegsPrefs", {cabecera_id});

			// Sólo se guarda lo que no es default
			const prefs = procesos.varios.quitaPrefsDefault(configCons.prefs);

			// Guarda la nueva información
			for (const campo in prefs) {
				const objeto = {cabecera_id, campo, valor: prefs[campo]};
				baseDatos.agregaRegistro("consRegsPrefs", objeto);
			}

			// Fin
			return res.json();
		},
		eliminaConfig: async (req, res) => {
			const {cabecera_id} = req.query;

			// Se eliminan los registros de campo de la configuración
			await baseDatos.eliminaPorCondicion("consRegsPrefs", {cabecera_id});

			// Se elimina el registro de cabecera de la configuración
			await baseDatos.eliminaPorId("consRegsCabecera", cabecera_id);

			// Fin
			return res.json();
		},
		guardaLayoutMovsBD: (req, res) => {
			// Variables
			const {cliente_id} = req.session.cliente || {};
			const ruta = "/";
			const {layout} = req.query;
			const comentario = layout.slice(0, 20);

			// Guarda el registro de navegación - sin await
			comp.guardaRegistroNavegac({cliente_id, ruta, comentario, reqHeaders: req.headers["user-agent"]});

			// Fin
			return res.json();
		},
	},
	session: {
		guardaConfig: (req, res) => {
			// Variables
			const configCons = JSON.parse(req.query.configCons);

			// Sólo se guarda lo que no es default
			req.session.configCons = procesos.varios.quitaPrefsDefault({...configCons}); // tiene que estar erscrito así para que no se cambie

			// Guarda la cabecera_id
			const {cabecera_id} = configCons;
			if (cabecera_id != cnCabeceraDefault_id) req.session.configCons.cabecera_id = cabecera_id;

			// Fin
			return res.json();
		},
		eliminaConfig: (req, res) => {
			delete req.session.configCons;
			return res.json();
		},
	},
	resultados: async (req, res) => {
		// Variables
		const prefs = JSON.parse(req.query.datos);
		const usuario_id = req.session.usuario ? req.session.usuario.id : null;
		const layout = cnLayouts.find((n) => n.id == prefs.layout_id);
		const {familia, palabrasClave} = prefs;

		// Obtiene los productos, rclvs y registros ppp del usuario
		let prods = procesos.resultados.obtieneProds.consolidado({...prefs, layout});
		let rclvs = procesos.resultados.obtieneRclvs.consolidado({...prefs, layout});
		let pppRegistros = usuario_id ? baseDatos.obtieneTodosPorCondicion("pppRegistros", {usuario_id}, "detalle") : [];
		[prods, rclvs, pppRegistros] = await Promise.all([prods, rclvs, pppRegistros]);

		// Cruces que siempre se deben realizar
		prods = procesos.resultados.cruce.prodsConPPP({prods, pppRegistros, prefs, usuario_id, layout});

		// Acciones varias
		if (familia == "productos") {
			// Filtros
			prods = procesos.resultados.cruce.prodsConRclvs({prods, rclvs, ...prefs, layout}); // Cruza 'prods' con 'rclvs'
			prods = procesos.resultados.cruce.prodsConPalsClave({prods, palabrasClave});
			prods = await procesos.resultados.cruce.prodsConMisCalifs({prods, usuario_id, layout});
			prods = await procesos.resultados.cruce.prodsConMisConsultas({prods, usuario_id, layout});
			prods = procesos.resultados.descartaCapsSiColPresente.prods(prods); // tiene que estar último
			prods = procesos.resultados.orden.prods.consolidado({prods, layout}); // Ordena los productos
			prods = procesos.resultados.quitaCamposPrescindibles({resultados: prods, layout, prefs});

			// Fin
			prods = procesos.resultados.camposNecesarios.prods(prods); // Deja sólo los campos necesarios
			return res.json(prods);
		} else {
			// Filtros
			rclvs = procesos.resultados.cruce.rclvsConProds({rclvs, prods, prefs}); // Cruza 'rclvs' con 'prods' - Descarta los 'prods de rclv' que no están en 'prods' y los rclvs sin productos
			rclvs = procesos.resultados.cruce.rclvsConPalsClave({rclvs, palabrasClave}); // Cruza 'rclvs' con 'palabrasClave' - Debe estar antes del cruce de 'rclvs' con 'prods'
			rclvs = procesos.resultados.descartaCapsSiColPresente.rclvs(rclvs);
			rclvs = procesos.resultados.orden.rclvs.consolidado({rclvs, ...prefs, layout}); // Tiene que estar antes del cruce con productos, porque quita rclvs con mismo producto
			rclvs = procesos.resultados.quitaCamposPrescindibles({resultados: rclvs, layout, prefs});

			// Fin
			rclvs = procesos.resultados.camposNecesarios.rclvs({rclvs, layout}); // Deja sólo los campos necesarios
			return res.json(rclvs);
		}
	},
};
