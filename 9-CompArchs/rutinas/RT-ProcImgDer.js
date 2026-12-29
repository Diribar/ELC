"use strict";

export default {
	diaMesAnoUTC: (fecha) => {
		fecha = new Date(fecha);
		const dia = ("0" + fecha.getUTCDate()).slice(-2);
		const mes = mesesAbrev[fecha.getUTCMonth()];
		const ano = fecha.getUTCFullYear().toString().slice(-2);
		fecha = dia + "-" + mes + "-" + ano;
		return fecha;
	},
	obtieneLaImagen: async function (fechaNum) {
		// Variables
		const fecha = new Date(fechaNum);

		// Obtiene la 'fechaDelAno_id'
		const dia = fecha.getUTCDate();
		const mes_id = fecha.getUTCMonth() + 1;
		const fechaDelAno = fechasDelAno.find((n) => n.dia == dia && n.mes_id == mes_id);
		delete fechaDelAno.epocaDelAno; // quita el include

		// Obtiene los rclvs
		const rclvs = await this.obtieneLosRclvs(fechaDelAno);

		// Acciones si se encontraron varios rclvs
		const resultado = this.reduceRclvs(rclvs);

		// Obtiene los datos de la imgDerecha
		const imgDerecha = resultado ? this.datosDelReg(resultado) : {};

		// Fin
		return imgDerecha;
	},
	guardaLaImagen: ({carpeta, nombreArchivo: nombreOrigen, fechaArchivo}) => {
		// Obtiene los parámetros del archivo
		const carpOrigen = path.join(carpImgsComp, carpeta);
		const carpDestino = path.join(carpImgsComp, "4-ImagenDerecha");
		const nombreDestino = fechaArchivo + ".jpg";

		// Guarda el archivo
		comp.gestionArchivos.copiaRenombra(carpOrigen, nombreOrigen, carpDestino, nombreDestino);

		// Fin
		return;
	},

	// Soporte de 'obtiene'
	obtieneLosRclvs: async (fechaDelAno) => {
		// Variables
		let rclvs = [];

		// Obtiene los rclvs
		for (const entidad of variables.entsRclv) {
			// Si la 'epocaDelAno' tiene el valor trivial, saltea la rutina
			if (entidad == "epocasDelAno" && fechaDelAno.epocaDelAno_id == ninguno_id) continue;

			// Condicion genérica
			const condicion = {
				statusRegistro_id: aprobado_id,
				avatar: {[Op.ne]: null},
				anoFM: {[Op.or]: [{[Op.is]: null}, {[Op.lte]: anoHoy}]}, // el año no sea del futuro
			};

			// Condiciones particulares
			entidad != "epocasDelAno" ? (condicion.fechaDelAno_id = fechaDelAno.id) : (condicion.id = fechaDelAno.epocaDelAno_id);
			if (entidad == "personajes") condicion.religion_id = "CFC"; // para personajes, sólo los relacionados con nuestra Iglesia

			// Obtiene los rclvs
			const registros = baseDatos.obtieneTodosPorCondicion(entidad, condicion).then((n) => n.map((m) => ({...m, entidad})));
			rclvs.push(registros);
		}
		rclvs = await Promise.all(rclvs).then((n) => n.flat());

		// Fin
		return rclvs;
	},
	reduceRclvs: (rclvs) => {
		// Variables
		let resultado;

		// Acciones si hay más de un resultado en una fecha
		if (rclvs.length > 1) {
			// Obtiene la máxima prioridad
			const prioridades_id = rclvs.map((n) => n.prioridad_id);
			const prioridad_id = Math.max(...prioridades_id);

			// Filtra por los que tienen la máxima prioridad_id
			rclvs = rclvs.filter((n) => n.prioridad_id == prioridad_id);

			// Prioriza por los de mayor avance de proceso de canonización
			if (rclvs.length > 1)
				rclvs = rclvs.find((n) => n.canon_id && n.canon_id.startsWith("ST"))
					? rclvs.filter((n) => n.canon_id && n.canon_id.startsWith("ST"))
					: rclvs.find((n) => n.canon_id && n.canon_id.startsWith("BT"))
						? rclvs.filter((n) => n.canon_id && n.canon_id.startsWith("BT"))
						: rclvs.find((n) => n.canon_id && n.canon_id.startsWith("VN"))
							? rclvs.filter((n) => n.canon_id && n.canon_id.startsWith("VN"))
							: rclvs.find((n) => n.canon_id && n.canon_id.startsWith("SD"))
								? rclvs.filter((n) => n.canon_id && n.canon_id.startsWith("SD"))
								: rclvs;

			// Elige al azar de entre los que tienen la máxima prioridad
			const indice = rclvs.length > 1 ? parseInt(Math.random() * rclvs.length) : 0;
			resultado = rclvs[indice];
		}

		// Si se encontró un solo resultado, lo asigna
		else if (rclvs.length == 1) resultado = rclvs[0];

		// Fin
		return resultado;
	},
	datosDelReg: (resultado) => {
		// Datos iniciales
		const {entidad, id, hoyEstamos_id, leyNombre, nombre} = resultado;
		const imgDerecha = {entidad, id};

		// hoyEstamos
		const hoyEstamosFinal = hoyEstamos_id
			? hoyEstamos.find((n) => n.id == hoyEstamos_id).nombre
			: hoyEstamos.find((n) => n.entidad == entidad || !n.entidad).nombre;

		// leyNombre
		const leyNombreFinal = leyNombre ? leyNombre : nombre;

		// Nombre de la imagen
		imgDerecha.leyenda = hoyEstamosFinal + " " + leyNombreFinal;

		// Si es una época del año
		if (resultado.carpetaAvatars) {
			imgDerecha.carpeta = path.join("3-EpocasDelAno", resultado.carpetaAvatars);
			const carpetaAvatars = path.join(carpImgsComp, imgDerecha.carpeta);
			imgDerecha.nombreArchivo = comp.gestionArchivos.imagenAlAzar(carpetaAvatars);
		}

		// De lo contrario, se usa la carpeta rclv
		else {
			imgDerecha.carpeta = "2-Rclvs/Final";
			imgDerecha.nombreArchivo = resultado.avatar;
		}

		// Fin
		return imgDerecha;
	},
};

