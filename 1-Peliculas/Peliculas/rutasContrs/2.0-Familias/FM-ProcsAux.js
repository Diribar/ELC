"use strict";

// Exportar
export default {
	// Entidades
	obtieneDesdeFamilias: {
		petitFams: (familias) => (familias == "productos" ? "prods" : familias),
	},
	obtieneDesdeEntidad: {
		// Familia y derivados
		familia: (entidad) => {
			return (
				([...entProds, "prodEdics"].includes(entidad) && "producto") ||
				([...entRclvs, "rclvEdics"].includes(entidad) && "rclv") ||
				(["links", "linkEdics"].includes(entidad) && "link") ||
				(entidad == "usuarios" && "usuario")
			);
		},
		familias: function (entidad) {
			const familia = this.familia(entidad);
			const familias = familia ? familia + "s" : null;
			return familias;
		},
		petitFams: function (entidad) {
			const familias = this.familias(entidad);
			const petitFams = comp.obtieneDesdeFamilias.petitFams(familias);
			return petitFams;
		},
		entEdic: function (entidad) {
			const petitFams = this.petitFams(entidad);
			const petitFam = petitFams.slice(0, -1);
			const entEdic = petitFam + "Edics";
			return entEdic;
		},
		// Campos vinculados
		campo_id: (entidad) => {
			const indice = variables.entidades.todos.indexOf(entidad);
			const campo_id = indice > -1 && variables.entidades.todos_id[indice];
			return campo_id;
		},
		asociacion: (entidad) => {
			const indice = variables.entidades.todos.indexOf(entidad);
			const asociacion = indice > -1 ? variables.entidades.todosAsocs[indice] : null;
			return asociacion;
		},
		siglaFam: (entidad) => FN.siglaFam(entidad),
		entidadNombre: (entidad) => FN.entidadNombre(entidad),

		// Masculino / Femenino
		delLa: (entidad) => (variables.entidades.femenino.includes(entidad) ? " de la " : " del "),
		elLa: (entidad) => (variables.entidades.femenino.includes(entidad) ? " la " : " el "),
		oa: (entidad) => (variables.entidades.femenino.includes(entidad) ? "a" : "o"),
		ea: (entidad) => (variables.entidades.femenino.includes(entidad) ? "a" : "e"),
		unaUn: (entidad) => (variables.entidades.femenino.includes(entidad) ? " una " : " un "),
	},
	obtieneDesdeCampo_id: {
		// Entidad
		prodEnt: (registro) => {
			for (let i = 0; i < entProdsCampos_id.length; i++) if (registro[entProdsCampos_id[i]]) return entProds[i];
			return null;
		},
		rclvEnt: (registro) => {
			for (let i = 0; i < entRclvsCampos_id.length; i++) if (registro[entRclvsCampos_id[i]]) return entRclvs[i];
			return null;
		},
		entidad: function (registro, familiaEdic) {
			const prodEnt = this.prodEnt(registro);
			const rclvEnt = this.rclvEnt(registro);

			// Fin
			if (familiaEdic) return familiaEdic == "prodEdics" ? prodEnt : familiaEdic == "rclvEdics" ? rclvEnt : null;
			else return registro.link_id ? "links" : prodEnt || rclvEnt;
		},

		// campo_id
		prodCampo_id: (registro) => {
			for (const campo_id of entProdsCampos_id) if (registro[campo_id]) return campo_id;
			return null;
		},
		rclvCampo_id: (registro) => {
			for (const campo_id of entRclvsCampos_id) if (registro[campo_id]) return campo_id;
			return null;
		},
		campo_id: function (registro) {
			// Variables
			const prodCampo_id = this.prodCampo_id(registro);
			const rclvCampo_id = this.rclvCampo_id(registro);

			// Fin - es importante el orden link_id, prodCampo_id, rclvCampo_id, por sus ediciones
			return registro.link_id ? "link_id" : prodCampo_id || rclvCampo_id;
		},

		// Asociación
		prodAsoc: (registro) => FN.obtieneProdAsoc(registro),
		asociacion: (registro) => {
			const prodAsoc = FN.obtieneProdAsoc(registro);
			const rclvAsoc = FN.obtieneRclvAsoc(registro);
			return registro.link_id ? "link" : prodAsoc || rclvAsoc;
		},
	},
	obtieneDesdeAsoc: {
		// Entidad
		entidad: (asoc) => {
			const indice = variables.entidades.prodsRclvsAsoc.indexOf(asoc);
			const entidad = indice > -1 ? variables.entidades.prodsRclvs[indice] : null;
			return entidad;
		},
		entidadNombre: (asoc) => {
			const indice = variables.entidades.prodsRclvsAsoc.indexOf(asoc);
			const entNombre = indice > -1 ? variables.entidades.todosNombre[indice] : null;
			return entNombre;
		},

		// Masculino y Femenino
		oa: (asoc) => (["pelicula", "coleccion", "epocaDelAno"].includes(asoc) ? "a" : "o"),
		a: (asoc) => (["pelicula", "coleccion", "epocaDelAno"].includes(asoc) ? "a" : ""),
	},
	obtieneEntidadDesdeUrl: (req) => {
		// Lo obtiene del path
		let {entidad} = req.params;
		if (entidad) return entidad;

		// Lo obtiene del url
		const url = req.originalUrl;
		entidad = variables.entidades.todos.find((n) => url.includes("/" + n + "/"));
		return entidad;
	},
	obtieneEntPetitFams: (petitFams) => "ent" + comp.letras.inicialMayus(petitFams),

	// Otras
	rutasConHistorial: (url) => {
		// Variables
		let resultado;

		// Vigentes - busca la ruta
		if (!resultado) resultado = rutasConHistorial.iguales.find((n) => url == n[0]);
		if (!resultado) resultado = rutasConHistorial.startsWith.find((n) => url.startsWith(n[0]));
		if (!resultado) resultado = rutasConHistorial.includes.find((n) => url.includes(n[0]));

		// Discontinuados - busca la ruta
		if (!resultado) resultado = rutasConHistorial.disconts.find((n) => url.startsWith(n[0]));

		// Fin
		if (resultado) resultado = resultado[1];
		return resultado;
	},
	partesDelUrl: function (req) {
		// Obtiene la base
		let url = req.baseUrl + req.path;
		const baseUrl = url.slice(0, url.indexOf("/", 1));

		// Obtiene la tarea
		url = url.replace(baseUrl, "");
		const indice = url.indexOf("/", 1);
		const tarea = indice > -1 ? url.slice(0, indice) : url;

		// Obtiene la entidad
		let {entidad} = req.params;
		if (!entidad) entidad = baseUrl.slice(1);

		// Obtiene la siglaFam
		let {siglaFam} = req.params;
		if (!siglaFam) {
			url = url.replace(tarea, ""); // si contiene la tarea, la quita
			if (url) {
				siglaFam = url.slice(1); // le quita el "/" del comienzo
				siglaFam = siglaFam[1] == "/" ? siglaFam[0] : null;
			}
		}
		if (siglaFam && !["p", "r", "l"].includes(siglaFam)) siglaFam = null;
		if (!siglaFam) siglaFam = FN.siglaFam(entidad);

		// Fin
		return {baseUrl, tarea, siglaFam, entidad, url};
	},
	guardaRegistroNavegac: async function ({cliente_id, ruta, comentario, reqHeaders}) {
		// Si es el usuario de Diego, interrumpe la función
		if (!cliente_id || cliente_id == "U0000000011") return;

		// Limpia la ruta
		if (ruta.endsWith("/") && ruta != "/") ruta = ruta.slice(0, -1);

		// Actualiza el comentario
		const nombre = comentario || (await this.prodRclvNombre(ruta));
		if (nombre) comentario = nombre.slice(0, 20);

		// Averigua el dispositivo del cliente
		let dispCliente = reqHeaders;
		for (const metodo in requestsClientes) if (requestsClientes[metodo] == dispCliente) dispCliente = metodo; // convierte la descripción larga en un código

		// Guarda el registro
		await baseDatos.agregaRegistro("navegsDia", {cliente_id, ruta, comentario, dispCliente});

		// Fin
		return;
	},
	prodRclvNombre: async function (ruta) {
		// Si no tiene id, interrumpe la función
		const tieneId = ruta.split("/?id=").length > 1;
		if (!tieneId) return;

		// Averigua la entidad y el id
		let entidad = variables.entidades.todos.find((n) => ruta.includes("/" + n + "/"));
		let id = ruta.split("/?id=")[1].split("&")[0];
		if (!entidad || !id) return;

		// Si es un link, averigua el producto
		if (ruta.startsWith("/links/mirar/l")) {
			const link = await baseDatos.obtienePorId("links", id);
			entidad = this.obtieneDesdeCampo_id.prodEnt(link);
			const campo_id = this.obtieneDesdeCampo_id.campo_id(link);
			id = link[campo_id];
		}

		// Obtiene el nombre
		const nombre = await baseDatos
			.obtienePorId(entidad, id)
			.then((n) => n && (n.nombreCastellano || n.nombreOriginal || n.nombre));

		// Fin
		return nombre;
	},
};

// Funciones
const FN = {
	// Entidades
	entidadNombre: (entidad) => {
		const indice = [...variables.entidades.todos].indexOf(entidad);
		const entNombre = indice > -1 ? [...variables.entidades.todosNombre][indice] : null;
		return entNombre;
	},
	obtieneProdAsoc: (registro) => {
		for (let i = 0; i < entProdsCampos_id.length; i++) if (registro[entProdsCampos_id[i]]) return entProdsAsocs[i];
		return null;
	},
	obtieneRclvAsoc: (registro) => {
		for (let i = 0; i < entRclvsCampos_id.length; i++) if (registro[entRclvsCampos_id[i]]) return entRclvsAsocs[i];
		return null;
	},
	siglaFam: (entidad) =>
		([...entProds, "prodEdics"].includes(entidad) && "p") ||
		([...entRclvs, "rclvEdics"].includes(entidad) && "r") ||
		(entidad == "links" && "l") ||
		(entidad == "usuarios" && "u") ||
		"",
};
