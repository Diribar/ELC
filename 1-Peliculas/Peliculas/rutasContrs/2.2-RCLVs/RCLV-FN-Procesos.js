"use strict";

// Variables
import procsFM_PRL from "../2.0-Familias/FM-Procs1-PRL.js";
import procsFM_Gral from "../2.0-Familias/FM-Procs9-Gral.js";

export default {
	prodsDelRclv: {
		consolidado: async function (entidad, rclv, usuario_id, prodsCons) {
			// Obtiene los productos
			rclv = await this.obtieneProds(entidad, rclv, usuario_id);
			rclv = this.agregaProdsDesdeEdicsRclv(rclv, usuario_id);
			let prodsDelRclv = await this.consolidaLosProds(rclv, usuario_id);

			// Agrega info
			prodsDelRclv = await this.agregaInfoALosProds(prodsDelRclv, usuario_id);
			prodsDelRclv = this.fueraDeConsulta(prodsDelRclv, prodsCons);

			// Fin
			return prodsDelRclv;
		},
		obtieneProds: async (entidad, rclv, usuario_id) => {
			// Variables
			const campo_id = comp.obtieneDesdeEntidad.campo_id(entidad);
			let productos = [];

			// Obtiene las ediciones de productos vinculados, realizadas por el usuario
			const condEdic = {[campo_id]: rclv.id, editadoPor_id: usuario_id};
			const ediciones = usuario_id && baseDatos.obtieneTodosPorCondicion("prodEdics", condEdic);
			productos.push(ediciones);

			// Obtiene los productos vinculados
			for (const prodEnt of entProds) productos.push(baseDatos.obtieneTodosPorCondicion(prodEnt, {[campo_id]: rclv.id}));

			// Espera a que se terminen las lecturas
			productos = await Promise.all(productos);

			// Vincula los productos
			["prodEdics", ...entProds].forEach((ent, i) => (rclv[ent] = productos[i]));

			// Quita los capitulos cuyas colecciones están presentes
			const colecs_ids = rclv.colecciones.map((n) => n.id);
			rclv.capitulos = rclv.capitulos.filter((n) => !colecs_ids.includes(n.coleccion_id));

			// Fin
			return rclv;
		},
		agregaProdsDesdeEdicsRclv: (rclv, usuario_id) => {
			// Si no existe un usuario, interrumpe la función
			if (!usuario_id || !rclv.prodEdics || !rclv.prodEdics.length) return rclv;

			// Si no hay ediciones propias interrumpe la función
			if (!rclv.prodEdics.length) return rclv;

			for (const edicion of rclv.prodEdics) {
				// Obtiene la entidad con la que está asociada la edición del producto, y su campo 'producto_id'
				const prodEnt = comp.obtieneDesdeCampo_id.prodEnt(edicion);
				const campo_id = comp.obtieneDesdeEntidad.campo_id(prodEnt);
				const entId = edicion[campo_id];

				// Genera la variable del producto y lo agrega
				const producto = {id: entId};
				rclv[prodEnt].push(producto);
			}

			// Elimina las ediciones
			delete rclv.prodEdics;

			// Fin
			return rclv;
		},
		consolidaLosProds: async (rclv, usuario_id) => {
			// Variables
			let prodsDelRclv = [];

			// Une los productos en una sola array
			for (const entidad of entProds) {
				for (let producto of rclv[entidad]) {
					// Obtiene el producto
					const params = {entidad, entId: producto.id, usuario_id, excluirInclude: true};
					producto = obtieneProd(params, usuario_id);

					// Lo agrega al consolidado
					prodsDelRclv.push(producto);
				}
			}

			// Consolida el resultado y elimina los prescindibles
			prodsDelRclv = await Promise.all(prodsDelRclv).then((n) => n.filter((m) => !!m));

			// Si no existen productos, interrumpe la función
			if (!prodsDelRclv.length) return [];

			// Ordena por año (decreciente)
			prodsDelRclv.sort((a, b) => b.anoEstreno - a.anoEstreno);

			// Fin
			return prodsDelRclv;
		},
		agregaInfoALosProds: async (productos, usuario_id) => {
			// Si no existen productos, interrumpe la función
			if (!productos) return [];

			// Variables
			const pppRegs = usuario_id && (await baseDatos.obtieneTodosPorCondicion("pppRegistros", {usuario_id}, "detalle"));

			// Completa la información de cada tipo de producto
			productos.forEach((producto, i) => {
				// Variables
				const {entidad} = producto;
				const avatar = procsFM_Gral.obtieneAvatar(producto).edic; // es indistinto 'orig' y 'edic', porque no existe la variable 'edición'
				const entidadNombre = comp.obtieneDesdeEntidad.entidadNombre(entidad);

				// Deja sólo 2 directores
				if (producto.direccion.includes(",")) producto.direccion = producto.direccion.split(", ").slice(0, 2).join(", ");

				// Preferencia por usuario
				let ppp = pppOpcsObj.sinPref;
				if (usuario_id && pppRegs.length) {
					const pppReg = pppRegs.find((n) => n.entidad == entidad && n.entidad_id == producto.id);
					if (pppReg) ppp = pppReg.detalle;
				}
				// Agrega datos
				productos[i] = {...producto, avatar, entidadNombre, ppp};
			});

			// Fin
			return productos;
		},
		fueraDeConsulta: (productos, prodsCons) => {
			// Obtiene los prodsCons
			if (prodsCons)
				try {
					prodsCons = JSON.parse(prodsCons);
				} catch (error) {
					prodsCons = null;
				}

			// Si no hay prodsCons, interrumpe la función
			if (!prodsCons) return productos;

			// Si el producto no está en la consulta, lo marca
			for (const producto of productos)
				if (!prodsCons.some(([urlEnt, urlId]) => producto.entidad == urlEnt && producto.id == urlId))
					producto.fueraDeConsulta = true;

			// Fin
			return productos;
		},
		noTenemos: (entidad, rclv) => {
			// Variables
			let frase;
			// Si la entidad es 'personajes', se fija en su sexo
			if (entidad == "personajes") {
				const {genero_id} = rclv;
				frase =
					(genero_id == "MS" && "él") ||
					(genero_id == "FS" && "ella") ||
					(genero_id == "MP" && "ellos") ||
					(genero_id == "FP" && "ellas") ||
					(genero_id == "MFP" && "ellos");
			}

			// De lo contrario, se fija en el genero de la entidad
			else {
				const ea = comp.obtieneDesdeEntidad.ea(entidad);
				const entidadNombre = comp.obtieneDesdeEntidad.entidadNombre(entidad);
				frase = "es" + ea + " " + entidadNombre;
			}

			// Fin
			return frase;
		},
	},
	altaEdicForm: {
		tipoFecha_id: (dataEntry, entidad) =>
			(dataEntry.fechaMovil && "FM") ||
			(dataEntry.fechaDelAno_id == sinFecha_id && "SF") ||
			(dataEntry.fechaDelAno_id && dataEntry.fechaDelAno_id < sinFecha_id && "FF") ||
			((entidad == "personajes" || entidad == "hechos") && "FF") ||
			((entidad == "eventos" || entidad == "epocasDelAno") && "FM") ||
			(entidad == "temas" && "SF") ||
			"",

		prioridad_id: (dataEntry, entidad) => {
			let prioridad = {};
			for (const elemento of prioridadesRclv) prioridad[elemento.codigo] = elemento.id;

			// Fin
			return (
				(entidad == "personajes" && prioridad.estandar) ||
				(entidad == "hechos" && (dataEntry.soloCfc ? prioridad.estandar : prioridad.menor)) ||
				(entidad == "temas" && prioridad.menor) ||
				(entidad == "eventos" && prioridad.mayor) || // eventos siempre tiene la mayor prioridad
				(entidad == "epocasDelAno" && prioridad.menor) ||
				""
			);
		},
		opcsLeyNombre: (registro) => {
			// Variables
			const {nombre, nombreAltern, personajes} = registro;
			let opciones = [];

			// Opciones para personajes
			if (personajes) {
				// Nombre
				opciones.push(...opcsLeyNombrePers.consolidado(nombre, registro));
				// Nombre alternativo - se omite si no existe o si fue 'papa'
				if (nombreAltern && registro.rolIglesia_id != "PP")
					opciones.push(...opcsLeyNombrePers.consolidado(nombreAltern, registro));
			}

			// Opciones para hechos
			else if (registro.hechos) {
				opciones.push(nombre);
				if (nombreAltern) opciones.push(nombreAltern);
			}

			// Ordena las opciones alfabéticamente
			opciones.sort((a, b) => (a < b ? -1 : 1));

			// Fin
			return opciones;
		},
		ayudas: (entidad) => {
			const nombre = ["personajes", "hechos"].includes(entidad)
				? [
						"El nombre <span>formal</span> es su nombre religioso (o civil si no tiene uno), sin títulos ni palabras ajenas a su nombre.",
						"El nombre <span>alternativo</span> es opcional, y se completa sólo si se lo/la conoce de otra manera.",
					]
				: [
						"Si vas a ingresar una Aparición Mariana, necesitamos que lo hagas con el formato: <em><b>Ap. Mar. - Guadalupe</b></em>, donde <em>Guadalupe</em> sería el lugar donde apareció o el nombre de la advocación.",
					];
			const fecha =
				entidad == "personajes"
					? [
							"Para los santos o beatos, se usa la fecha del santoral (Novus Ordo).",
							"Para los demás, suele ser la fecha de su muerte.",
						]
					: ["Si es un hecho sin una fecha definida, se usa aquella en la que comenzó a ocurrir"];
			const omitirEnProds = [
				"Se chequea cuando no se quiere mostrar este registro como opción para vincular a una película",
			];
			const prioridad =
				entidad == "personajes"
					? ["Estándar", "Mayor importancia: Sagrada Familia, San José, María, Jesús"]
					: entidad == "hechos"
						? [
								"VPC: Menor Importancia",
								"CFC: Estándar",
								"Mayor importancia: algunos como Navidad, Bautismo de nuestro Señor, cada día de Semana Santa, Ascensión del Señor, Pentecostés",
							]
						: entidad == "temas"
							? ["Menor Importancia"]
							: entidad == "eventos"
								? ["VPC: Menor Importancia", "CFC: Mayor importancia"]
								: entidad == "epocasDelAno"
									? ["Menor Importancia", "Mayor importancia: algunas cortas como Semana Santa y Adviento"]
									: [""];
			const ano = [
				"Se refiere al año en que " + (entidad == "personajes" ? "nació" : "ocurrió, o comenzó a ocurrir") + ".",
				"Si no lo encontrás, poné un valor estimado.",
			];

			// Fin
			return {nombre, fecha, omitirEnProds, prioridad, ano};
		},
	},
	altaEdicGuardar: {
		procesaLosDatos: (datos) => {
			// Variables
			const {tipoFecha, mes_id, dia, plural_id, entidad} = datos;
			let DE = {};

			// Obtiene los datos que se guardan en la tabla
			const campos = camposRclvs.filter((n) => n.rclvs || n[datos.entidad]).map((n) => n.nombre); // obtiene el nombre de todos los campos a revisar
			for (const campo of campos) DE[campo] = datos[campo] || null;

			// Variables con procesos
			DE.omitirEnProds = !!DE.omitirEnProds || false;
			DE.fechaDelAno_id = tipoFecha == "SF" ? sinFecha_id : fechasDelAno.find((n) => n.mes_id == mes_id && n.dia == dia).id;
			DE.fechaMovil = tipoFecha == "FM";
			if (!DE.fechaMovil) delete DE.comentarioMovil;
			DE.anoFM = DE.fechaMovil ? Number(DE.anoFM) : null;
			if (datos.prioridad_id) DE.prioridad_id = Number(DE.prioridad_id);
			if (datos.genero_id)
				DE.genero_id =
					(typeof datos.genero_id == "string"
						? DE.genero_id
						: Array.isArray(DE.genero_id)
							? DE.genero_id.join("")
							: "") + (plural_id || "S");
			if (DE.leyNombre) DE.leyNombre = (tipoFecha != "SF" && DE.leyNombre) || null;
			if (DE.hoyEstamos_id) DE.hoyEstamos_id = (tipoFecha != "SF" && DE.hoyEstamos_id) || null;

			// Variables con procesos en personajes
			if (entidad == "personajes") {
				// Variables
				const CFC = DE.religion_id == "CFC";
				const {epocaOcurrencia_id, anoNacim, rolIglesia_id, apMar_id} = datos;
				const epocaPosterior = epocaOcurrencia_id == "pst";

				// Variables con procesos
				DE.nombreAltern = DE.nombreAltern || "";
				DE.canon_id = CFC ? DE.canon_id : "NN";
				DE.anoNacim = epocaPosterior ? anoNacim : null;
				DE.rolIglesia_id = CFC ? rolIglesia_id : "NN";
				DE.apMar_id = CFC && epocaPosterior && parseInt(anoNacim) > 1100 ? apMar_id : sinApMar_id;
			}

			// Variables con procesos en hechos
			if (entidad == "hechos") {
				// Variables
				const {epocaOcurrencia_id, anoComienzo, soloCfc, ama} = datos;

				// Variables con procesos
				DE.anoComienzo = epocaOcurrencia_id == "pst" ? anoComienzo : null;
				DE.soloCfc = Number(soloCfc);
				DE.ama = soloCfc == "1" ? Number(ama) : 0;
			}

			// Fin
			return DE;
		},
		guardaLosCambios: async (req, res, DE) => {
			// Variables
			const {tarea, entidad} = comp.partesDelUrl(req);
			const {origen} = req.query;
			let {id} = req.query; // Si es un 'agregar', el 'id' es undefined
			const campo_id = comp.obtieneDesdeEntidad.campo_id(entidad);
			const usuario_id = req.session.usuario.id;
			const codigo = req.baseUrl + req.path;
			let original, edicion, edicN;

			// Tareas para un nuevo registro
			if (tarea == "/agregar") {
				// Guarda el nuevo registro
				DE.creadoPor_id = usuario_id;
				DE.statusSugeridoPor_id = usuario_id;
				original = await baseDatos.agregaRegistroIdCorrel(entidad, DE);
				id = original.id;

				// Les agrega el 'rclv_id' a session de origen
				if (origen == "PDA") {
					req.session.datosAdics = req.session.datosAdics || {};
					req.session.datosAdics[campo_id] = id;
				} else if (origen == "PED") {
					req.session.edicProd = req.session.edicProd || {};
					req.session.edicProd[campo_id] = id;
				}
			}
			// Tareas para edición
			else if (tarea == "/edicion") {
				// Obtiene el registro original
				original = await baseDatos.obtienePorId(entidad, id, ["statusRegistro", "ediciones"]);
				edicion = original.ediciones.find((n) => n[campo_id] == id && n.editadoPor_id == usuario_id);

				// Si es un registro propio y en status creado, actualiza el registro original
				if (original.creadoPor_id == usuario_id && original.statusRegistro_id == creado_id)
					await baseDatos.actualizaPorId(entidad, id, DE);
				// Si no esta en status 'creado', guarda la edición
				else edicN = await procsFM_PRL.guardaActEdic({entidad, original, edicion: {...edicion, ...DE}, usuario_id});
			}

			// Se asegura que la edición sea un objeto
			edicion = edicion || {};

			// Fin
			return {original, edicion, edicN};
		},
	},
};

// Funciones
const opcsLeyNombrePers = {
	consolidado: function (nombre, registro) {
		// Variables
		const {genero_id, rolIglesia_id} = registro;
		const genero = generos.find((n) => n.id == genero_id);
		if (!genero) return [];
		let opciones = [];

		// Canon
		if (rolIglesia_id != "PP") opciones.push(this.canonAlPrinc(nombre, registro, genero));
		opciones.push(...this.canonAlFinal(nombre, registro, genero));

		// Fin
		return opciones;
	},
	canonAlPrinc: function (nombre, registro, genero) {
		// Variables
		const {genero_id, canon_id} = registro;
		let canon = this.obtieneCanon(genero_id, canon_id);

		// Trabajo sobre 'canon'
		if (canon) {
			const primerNombre = nombre.split(" ")[0];
			if (canon == "santo" && !prefijosSanto.includes(primerNombre)) canon = "san"; // si corresponde, lo conmvierte en 'san'
			if (canon_id == "ST") canon = "a " + canon;
			else canon = (genero_id == "MS" ? "al" : "a " + genero.loLa) + " " + canon; // le agrega el artículo antes
			canon += " ";
		} else canon = "";

		// Fin
		return canon + nombre;
	},
	canonAlFinal: function (nombre, registro, genero) {
		// Variables
		const {genero_id, canon_id, rolIglesia_id} = registro;
		const canon = this.obtieneCanon(genero_id, canon_id, nombre);
		let opciones = [];
		let frase = "";

		// Singular
		frase += (rolIglesia_id == "PP" ? "al papa " : "a ") + nombre;
		if (frase.startsWith("a El ")) frase = frase.replace("a El ", "al ");
		if (frase.startsWith("a La ")) frase = frase.replace("a La ", "a la ");
		if (canon) frase += ", " + canon;
		opciones.push(frase);

		// Sacerdote
		if (rolIglesia_id == "SC") {
			frase = "al padre " + nombre;
			if (canon) frase += ", " + canon;
			opciones.push(frase);
		}

		// Apóstol
		if (rolIglesia_id == "AP") {
			frase = (!genero_id.includes("P") ? "al apóstol " : "a los apóstoles ") + nombre;
			if (canon) frase += ", " + canon;
			opciones.push(frase);
		}

		// Plural
		if (genero_id.includes("P")) {
			frase = "a " + genero.loLa + " " + nombre;
			if (canon) frase += ", " + canon;
			opciones.push(frase);
		}

		// Fin
		return opciones;
	},
	obtieneCanon: (genero_id, canon_id) => {
		// Obtiene el avance de su proceso de canonización
		let canon = canon_id && canon_id != "NN" ? canons.find((n) => n.id == canon_id)[genero_id] : null;

		// Pone en minúscula su primera letra
		if (canon) canon = canon.slice(0, 1).toLowerCase() + canon.slice(1);

		// Fin
		return canon;
	},
};
const obtieneProd = async (params, usuario_id) => {
	// Variables
	const {entidad} = params;

	// Obtiene el producto
	const [prodOrig, prodEdic] = await procsFM_PRL.obtieneOriginalEdicion(params);
	let producto = {entidad, ...prodOrig, ...prodEdic, id: prodOrig.id};

	// Elimina los que corresponde
	if (
		!aprobados_ids.includes(producto.statusRegistro_id) && // status aprobados
		(producto.statusSugeridoPor_id != usuario_id || ![creado_id, recuperar_id].includes(producto.statusRegistro_id)) // status creado o recuperar y propio
	)
		producto = null;

	// Fin
	return producto;
};
