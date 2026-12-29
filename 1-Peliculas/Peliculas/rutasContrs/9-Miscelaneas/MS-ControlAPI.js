"use strict";

// Variables
import procsFM_PR from "../2.0-Familias/FM-Procs2-PR.js";

// Controlador
export default {
	horarioInicial: async (req, res) => {
		// Variables
		const {entidad, id} = req.query;
		const usuario_id = req.session.usuario.id;

		// Datos de captura
		const condicion = {entidad, entidad_id: id, activa: true};
		const captura = await baseDatos.obtienePorCondicion("capturas", condicion);
		const {capturadoEn, capturadoPor_id} = captura ? captura : {};

		// Datos del registro
		const registro = !capturadoEn ? await baseDatos.obtienePorId(entidad, id) : {};
		const {creadoEn, creadoPor_id} = registro ? registro : {};

		// Genera los datos
		const datos = {creadoEn, creadoPor_id, capturadoEn, capturadoPor_id, usuario_id};

		// Fin
		return res.json(datos);
	},
	busquedaRapida: async (req, res) => {
		// Variables
		const {palabras, omitirStatus} = req.query;
		const usuario_id = req.session.usuario ? req.session.usuario.id : 0;
		const autTablEnts = req.session.usuario && req.session.usuario.rol.autTablEnts;
		const camposProds = ["nombreCastellano", "nombreOriginal"];
		const camposRclvs = ["nombre", "nombreAltern"];
		const original = true;
		let datos = [];
		let resultados = [];
		let campos;

		// Armado de la variable 'datos' para productos originales
		campos = camposProds;
		for (const entidad of entProds) datos.push({familia: "producto", entidad, campos, original});

		// Armado de la variable 'datos' para rclvs originales
		for (const entidad of entRclvs) {
			campos = ["personajes", "hechos"].includes(entidad) ? camposRclvs : ["nombre"];
			datos.push({familia: "rclv", entidad, campos, original});
		}

		// Armado de la variable 'datos' para ediciones
		campos = camposProds;
		datos.push({familia: "producto", entidad: "prodEdics", campos, include: entProdsAsocs}); // productos
		campos = camposRclvs;
		datos.push({familia: "rclv", entidad: "rclvEdics", campos, include: entRclvsAsocs}); // rclvs

		// Obtiene las condiciones
		for (const dato of datos) {
			// Variables
			campos = dato.campos;
			const {original} = dato;

			// Obtiene las condiciones
			const condicion = procsFM_PR.busquedaRapida.condicion({
				...{palabras, campos, usuario_id},
				...{original, autTablEnts, omitirStatus},
			});

			// Obtiene los registros que cumplen las condiciones
			resultados.push(
				dato.original
					? procsFM_PR.busquedaRapida.registros(condicion, dato) // originales
					: procsFM_PR.busquedaRapida.ediciones(condicion, dato), // ediciones
			);
		}
		resultados = await Promise.all(resultados).then((n) => n.flat());

		// Acciones si hay más de un resultado
		if (resultados.length > 1) {
			// Ordena los resultados
			resultados.sort((a, b) => (a.anoEstreno < b.anoEstreno ? -1 : 1)); // tercera prioridad: anoEstreno
			resultados.sort((a, b) =>
				typeof a.nombre == "string" && typeof b.nombre == "string"
					? a.nombre.localeCompare(b.nombre, "es", {sensitivity: "base"})
					: 0,
			); // segunda prioridad: nombre
			resultados.sort((a, b) => (a.familia < b.familia ? -1 : 1)); // primera prioridad: familia

			// Elimina duplicados
			for (let i = resultados.length - 2; i >= 0; i--) {
				const {entidad: entidad1, id: id1} = resultados[i];
				const {entidad: entidad2, id: id2} = resultados[i + 1];
				if (entidad1 == entidad2 && id1 == id2) resultados.splice(i + 1, 1);
			}
		}

		// Envia la info al FE
		return res.json(resultados);
	},
	guardaUrlBusqRap: (req, res) => {
		// Variables
		const {cliente_id} = req.session.cliente || req.cookies || {};
		const ruta = "busqueda-rapida";
		const {comentario} = req.query;

		// Si corresponde, guarda el registro - sin await
		comp.guardaRegistroNavegac({cliente_id, ruta, comentario, reqHeaders: req.headers["user-agent"]});

		// Fin
		return res.json();
	},
	bienvenidoAceptado: (req, res) => {
		req.session.bienvenido = true;
		return res.json();
	},
	obtieneCookies: (req, res) => res.json(req.cookies),
};
