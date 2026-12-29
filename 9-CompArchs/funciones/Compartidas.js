"use strict";

// Imports
import nodemailer from "nodemailer";
import {pipeline} from "stream/promises";

// Exportar
export default {
	// Usuarios
	penalizacAcum: (usuario_id, motivo) => {
		// Variables
		const penalizac = motivo.penalizac;

		// Aumenta la penalización acumulada
		baseDatos.variaElValorDeUnCampo("usuarios", usuario_id, "penalizacAcum", penalizac);

		// Si corresponde, se le baja el rol a 'Consultas'
		if (motivo.codigo == "bloqueoInput") baseDatos.actualizaPorId("usuarios", usuario_id, {rolUsuario_id: rolConsultas_id});

		// Fin
		return;
	},
	obtieneUsuarioPorMail: async (email) => {
		const include = ["rol", "statusRegistro", "genero"];
		const usuario = await baseDatos.obtienePorCondicion("usuarios", {email}, include);
		return usuario;
	},
	omitirMiddlewsTransv: (req) => {
		// Si es un url irrelevante
		if (["/favicon.ico", "/cookies", "/session"].includes(req.originalUrl)) return true;
		if (req.originalUrl.includes("/api/")) return true;
		if (req.originalUrl == "/.well-known/appspecific/com.chrome.devtools.json") return true;
		if (req.originalUrl.startsWith("/xmlrpc.php")) return true;
		if (["/imgsPropio/", "/imgsComp/", "/imagenes/"].some((n) => req.originalUrl.startsWith(n))) return true;

		// Si se desconoce el origen
		if (!req.headers["user-agent"]) return true;

		// Si es una aplicación conocida que no es de navegación, pero que muestra datos del url visitado
		if (requestsTriviales.some((n) => req.headers["user-agent"].startsWith(n))) return true;

		// Fin
		return false;
	},

	// Gestión de archivos
	gestionArchivos: {
		existe: (rutaNombre) => rutaNombre && fs.existsSync(rutaNombre),
		elimina: (ruta, archivo, output) => FN.elimina(ruta, archivo, output),
		descarga: async function (url, carpDescarga, nombreArch) {
			// Variables
			const rutaNombre = path.join(carpDescarga, nombreArch);

			// Si no existe la carpeta de descarga, la crea
			if (!this.existe(carpDescarga)) fs.mkdirSync(carpDescarga, {recursive: true});

			// Intenta descargar el archivo
			try {
				// Crea un “stream” de lectura
				const response = await fetch(url);
				if (!response.ok) throw new Error(`Error HTTP: ${response.status}`); // si fue fallida, deriva al catch

				// Crea un “stream” de escritura y le transfiere el de lectura
				const writer = fs.createWriteStream(rutaNombre); // lo crea
				await pipeline(response.body, writer); // lo transfiere

				// Fin
				return "OK";
			} catch (error) {
				// Elimina el archivo incompleto
				this.elimina(carpDescarga, nombreArch);

				// Avisa del error
				console.log("Error en la descarga", error);

				// Fin
				return "Error";
			}
		},
		mueve: function (carpOrigen, carpDestino, nombreArch) {
			// Si no existe el archivo de origen, lo avisa e interrumpe la función
			const rutaNombreOrigen = path.join(carpOrigen, nombreArch);
			if (!this.existe(rutaNombreOrigen)) return console.log("Archivo " + rutaNombreOrigen + " no encontrado para moverlo");

			// Si no existe la carpeta de destino, la crea
			if (!this.existe(carpDestino)) fs.mkdirSync(carpDestino);

			// Lo mueve
			const rutaNombreDestino = path.join(carpDestino, nombreArch);
			fs.renameSync(rutaNombreOrigen, rutaNombreDestino);

			// Fin
			return;
		},
		mueveRenombra: function (carpOrigen, nombreOrigen, carpDestino, nombreDestino) {
			// Si no existe el archivo de origen, lo avisa e interrumpe la función
			const rutaNombreOrigen = path.join(carpOrigen, nombreOrigen);
			if (!this.existe(rutaNombreOrigen))
				return console.log("Archivo " + rutaNombreOrigen + " no encontrado para moverlo y renombrarlo");

			// Si no existe la carpeta de destino, la crea
			if (!this.existe(carpDestino)) fs.mkdirSync(carpDestino);

			// Lo mueve y renombra
			const rutaNombreDestino = path.join(carpDestino, nombreDestino);
			fs.renameSync(rutaNombreOrigen, rutaNombreDestino);

			// Fin
			return;
		},
		copia: function (carpOrigen, carpDestino, nombreArch) {
			// Si no existe el archivo de origen, lo avisa e interrumpe la función
			const rutaNombreOrigen = path.join(carpOrigen, nombreArch);
			if (!this.existe(rutaNombreOrigen))
				return console.log("Archivo " + rutaNombreOrigen + " no encontrado para copiarlo");

			// Si no existe la carpeta de destino, la crea
			if (!this.existe(carpDestino)) fs.mkdirSync(carpDestino);

			// Lo copia
			const rutaNombreDestino = path.join(carpDestino, nombreArch);
			fs.copyFileSync(rutaNombreOrigen, rutaNombreDestino);

			// Fin
			return;
		},
		copiaRenombra: function (carpOrigen, nombreOrigen, carpDestino, nombreDestino) {
			// Si no existe el archivo de origen, lo avisa e interrumpe la función
			const rutaNombreOrigen = path.join(carpOrigen, nombreOrigen);
			if (!this.existe(rutaNombreOrigen))
				return console.log("Archivo " + rutaNombreOrigen + " no encontrado para copiarlo y renombrarlo");

			// Si no existe la carpeta de destino, la crea
			if (!this.existe(carpDestino)) fs.mkdirSync(carpDestino);

			// Lo copia y renombra
			const rutaNombreDestino = path.join(carpDestino, nombreDestino);
			fs.copyFileSync(rutaNombreOrigen, rutaNombreDestino);

			// Fin
			return;
		},
		imagenAlAzar: (carpeta) => {
			// Obtiene el listado de archivos
			const archivos = fs.readdirSync(carpeta);

			// Elije al azar el n° de imagen
			const indice = parseInt(Math.random() * archivos.length);

			// Obtiene el nombre del archivo
			const imagenAlAzar = archivos[indice];

			// Fin
			return imagenAlAzar;
		},
	},
	elimImgsSinRegEnBd: {
		obtieneLosAvatarPorEntEnBd: async ({entidad, status_id}) => {
			// Variables
			const condicion = {avatar: {[Op.and]: [{[Op.ne]: null}, {[Op.notLike]: "%tmdb%"}]}};
			if (status_id) condicion.statusRegistro_id = status_id;

			// Obtiene los registros
			const registros = await baseDatos.obtieneTodosPorCondicion(entidad, condicion).then((n) =>
				n.map((m) => ({
					entidad,
					id: m.id,
					nombreArchivo: m.avatar,
					nombreRegistro: m.nombre || m.nombreCastellano || m.nombreOriginal,
				})),
			);

			// Fin
			return registros;
		},
		eliminaLasImagenes: ({carpeta, nombresArchsEnBd, avatarsEnBd}) => {
			// Obtiene el nombre de todas las imagenes de los archivos de la carpeta
			const nombresArchsEnDisco = fs.readdirSync(carpeta);

			// Rutina para borrar archivos cuyo nombre no está en BD
			for (const nombreArchEnDisco of nombresArchsEnDisco)
				if (!nombresArchsEnBd.includes(nombreArchEnDisco)) FN.elimina(carpeta, nombreArchEnDisco);

			// Rutina para detectar nombres de BD sin archivo
			for (const avatarEnBd of avatarsEnBd)
				if (!nombresArchsEnDisco.includes(avatarEnBd.nombreArchivo)) {
					const mensaje1 = "Archivo no encontrado: " + path.join(carpeta, avatarEnBd.nombreArchivo);
					const mensaje2 = "(" + (avatarEnBd.nombreRegistro || avatarEnBd.id) + " - " + avatarEnBd.entidad + ")";
					console.log(mensaje1, mensaje2);
				}

			// Fin
			return;
		},
	},

	// Varias
	letras: {
		convierteAlIngles: (resultado) =>
			resultado
				.toLowerCase()
				.replace(/-/g, " ")
				.replace(/á/g, "a")
				.replace(/é/g, "e")
				.replace(/í/g, "i")
				.replace(/ó/g, "o")
				.replace(/úü/g, "u")
				.replace(/ñ/g, "n")
				.replace(/:¿![.][?]/g, "")
				.replace(/ +/g, " "),
		convierteAlCastell: function (objeto) {
			// Rutina por campo
			for (const prop in objeto)
				if (typeof objeto[prop] == "string") objeto[prop] = this.convierteAlCastell_campo(objeto[prop]);
				else if (objeto[prop] === undefined) delete objeto[prop];

			// Fin
			return objeto;
		},
		convierteAlCastell_campo: (valor) => {
			return valor
				.replace(/á/g, "á") // letras del castellano mal escritas
				.replace(/é/g, "é")
				.replace(/í/g, "í")
				.replace(/ó/g, "ó")
				.replace(/ñ/g, "ñ")

				.replace(/[ÀÂÃÄÅĀĂĄ]/g, "A") // letras de otros idiomas
				.replace(/[àâãäåāăą]/g, "a")
				.replace(/Æ/g, "Ae")
				.replace(/æ/g, "ae")
				.replace(/ß/g, "b")
				.replace(/[ÇĆĈĊČ]/g, "C")
				.replace(/[çćĉċč]/g, "c")
				.replace(/[ÐĎĐ]/g, "D")
				.replace(/[đď]/g, "d")
				.replace(/[ÈÊËĒĔĖĘĚ]/g, "E")
				.replace(/[èêëēĕėęě]/g, "e")
				.replace(/[ĜĞĠĢ]/g, "G")
				.replace(/[ĝğġģ]/g, "g")
				.replace(/[ĦĤ]/g, "H")
				.replace(/[ħĥ]/g, "h")
				.replace(/[ÌÎÏĨĪĬĮİ]/g, "I")
				.replace(/[ìîïĩīĭįıï]/g, "i")
				.replace(/Ĳ/g, "Ij")
				.replace(/ĳ/g, "ij")
				.replace(/Ĵ/g, "J")
				.replace(/ĵ/g, "j")
				.replace(/Ķ/g, "K")
				.replace(/[ķĸ]/g, "k")
				.replace(/[ĹĻĽĿŁ]/g, "L")
				.replace(/[ĺļľŀł]/g, "l")
				.replace(/м/g, "m")
				.replace(/[ŃŅŇ]/g, "N")
				.replace(/[ńņňŉй]/g, "n")
				.replace(/[ÒÔÕŌŌŎŐ]/g, "O")
				.replace(/[òôõōðōŏőöø]/g, "o")
				.replace(/[ÖŒ]/g, "Oe")
				.replace(/[œ]/g, "oe")
				.replace(/[ŔŖŘ]/g, "R")
				.replace(/[ŕŗřг]/g, "r")
				.replace(/[ŚŜŞŠȘ]/g, "S")
				.replace(/[śŝşšș]/g, "s")
				.replace(/[ŢŤŦȚГ]/g, "T")
				.replace(/[țţťŧ]/g, "t")
				.replace(/[ÙÛŨŪŬŮŰŲ]/g, "U")
				.replace(/[ùûũūŭůűų]/g, "u")
				.replace(/Ŵ/g, "W")
				.replace(/[ŵш]/g, "w")
				.replace(/[ÝŶŸ]/g, "Y")
				.replace(/[ýŷÿ]/g, "y")
				.replace(/[ŽŹŻŽ]/g, "Z")
				.replace(/[žźżž]/g, "z")
				.replace(/[“”«»]/g, '"')
				.replace(/[‘’`]/g, "'")
				.replace(/[º]/g, "°")
				.replace(/[®​​#]/g, "")
				.replace(/–/g, "-")
				.replace("[", "(")
				.replace("]", ")")
				.replace(/[\t\n\r]/g, " ") // previene el uso de 'tab' y 'return'
				.replace(/[  ]/g, " ") // previene el uso de espacios 'raros'
				.replace(/ +/g, " "); // previene el uso de varios espacios
		},
		inicialMayus: (texto) => texto.slice(0, 1).toUpperCase() + texto.slice(1),
		oa: (usuario) => (usuario.genero_id == "F" ? "a " : "o "),
		laLo: (registro) => {
			return !registro.genero_id
				? "lo"
				: (registro.genero_id.startsWith("F") ? "la" : "lo") + (registro.genero_id.endsWith("P") ? "s" : "");
		},
	},
	fechaHora: {
		ahora: () => FN.ahora(),
		nuevoHorario: (delay, horario) => FN.nuevoHorario(delay, horario),
		diaMesUTC: (fecha) => FN.diaMesUTC(fecha),
		diaSemUTC: (fecha) => {
			const numDiaSem = new Date(fecha).getUTCDay();
			const diaSem = diasSem[numDiaSem];
			return diaSem;
		},
		diaMesAnoUTC: function (fecha) {
			// Variables
			fecha = new Date(fecha);
			const diaMes = this.diaMesUTC(fecha);
			const ano = fecha.getUTCFullYear().toString().slice(-2);
			const diaMesAno = diaMes + "/" + ano;

			// Fin
			return diaMesAno;
		},
		anoMesDia: (fecha) => new Date(fecha).toISOString().slice(0, 10),
		horarioUTC: (fecha) => {
			const horario = fecha ? new Date(fecha) : FN.ahora();
			const hora = horario.getUTCHours();
			const minutos = String(horario.getUTCMinutes()).padStart(2, "0");
			const horaResp = hora + ":" + minutos + "hs (UTC)";
			return horaResp;
		},
		fechaDelAno: (fecha) => {
			let datos = {};
			if (fecha.fechaDelAno_id && fecha.fechaDelAno_id <= 366) {
				let fechaDelAno = fechasDelAno.find((n) => n.id == fecha.fechaDelAno_id);
				datos.dia = fechaDelAno.dia;
				datos.mes_id = fechaDelAno.mes_id;
			}
			// Fin
			return datos;
		},
	},
	enviaMail: async ({destinatario: to, asunto: subject, comentario: html}) => {
		// Variables
		const {host, puerto, soloEnvios, contrasena: pass} = credenciales.mail;
		const datosTransporte = {host, port: Number(puerto), auth: {user: soloEnvios, pass}, secure: true}; // secure: true for 465, false for other ports
		const transporte = nodemailer.createTransport(datosTransporte);
		let mailEnviado = false;

		// Envío del mail
		await transporte
			.sendMail({from: "Evangelicemos la Cultura <" + soloEnvios + ">", to, subject, html})
			.then(() => (mailEnviado = true))
			.catch((error) => console.log("Mail no enviado. ", error));

		// Fin
		return mailEnviado;
	},
	rutasSinHistorial: (url) => {
		let aceptado;
		if (!aceptado) if (rutasSinHistorial.includes.some((n) => url.includes(n))) aceptado = true;
		if (!aceptado) if (rutasSinHistorial.startsWith.some((n) => url.startsWith(n))) aceptado = true;
		return aceptado;
	},
	validacs: {
		longitud: (dato, corto, largo) => {
			return dato.length < corto
				? "El contenido debe ser más largo"
				: dato.length > largo
					? "El contenido debe ser más corto"
					: "";
		},
		castellano: {
			basico: (dato) => {
				let formato = /^[a-záéíóúüñ ,.'\-]+$/i;
				return !formato.test(dato) ? "Sólo se admiten letras del abecedario castellano" : "";
			},
			completo: (dato) => {
				let formato = /^[a-záéíóúüñ ,.'&$:;…"°¿?¡!+/()\d\-]+$/i;
				return !formato.test(dato) ? "Sólo se admiten letras del abecedario castellano" : "";
			},
		},
		inicial: {
			basico: (dato) => {
				let formato = /^[A-ZÁÉÍÓÚÜÑ]/;
				return !formato.test(dato) ? "La primera letra debe ser en mayúscula" : "";
			},
			completo: (dato) => {
				let formato = /^[A-ZÁÉÍÓÚÜÑ¡¿"\d]/;
				return !formato.test(dato) ? "La primera letra debe ser en mayúscula" : "";
			},
			sinopsis: (dato) => {
				let formato = /^[A-ZÁÉÍÓÚÜÑ¡¿"\d]/;
				return !formato.test(dato) ? "La primera letra debe ser en mayúscula" : "";
			},
		},
		avatar: (datos) => {
			// Variables
			const {avatar, tamano, esImagen, imgOpcional} = datos;
			const ext = avatar && path.extname(avatar).toLowerCase();

			// Respuesta
			const respuesta = avatar // Mensajes si existe un avatar
				? esImagen == "NO" // Valida si es una imagen
					? "El archivo no es una imagen"
					: !ext // Valida la extensión
						? "El archivo debe tener alguna extensión"
						: ![".jpg", ".png", ".jpeg"].includes(ext)
							? "Usaste un archivo con la extensión '" +
								ext.slice(1).toUpperCase() +
								"'. Las extensiones válidas son JPG, JPEG y PNG"
							: tamano && tamano > tamMaxImagen // Valida el tamaño
								? "El archivo tiene " +
									Math.ceil((tamano / tamMaxImagen) * 100) / 100 +
									" MB. Necesitamos que no supere 1 MB"
								: ""
				: imgOpcional == "NO" || imgOpcional === false // Mensajes si no existe un avatar
					? "Necesitamos que agregues una imagen"
					: "";

			// Fin
			return respuesta;
		},
	},
};

// Funciones
const FN = {
	// Fecha y hora
	ahora: () => new Date(new Date().toUTCString()), // <-- para convertir en horario 'UTC'
	nuevoHorario: function (delay, horario) {
		horario = horario ? horario : this.ahora();
		let nuevoHorario = new Date(horario);
		nuevoHorario.setHours(nuevoHorario.getHours() + delay);
		return nuevoHorario;
	},
	diaMesUTC: (fecha) => {
		fecha = new Date(fecha);
		const dia = fecha.getUTCDate();
		const mes = mesesAbrev[fecha.getUTCMonth()];
		fecha = dia + "/" + mes;
		return fecha;
	},
	elimina: (ruta, archivo) => {
		// Arma el nombre del archivo
		const rutaNombre = path.join(ruta, archivo);

		// Se fija si encuentra la entidad
		if (rutaNombre && fs.existsSync(rutaNombre)) {
			const queEs = fs.statSync(rutaNombre);
			if (queEs.isFile()) {
				fs.unlinkSync(rutaNombre); // Borra el archivo
				console.log("Archivo '" + rutaNombre + "' borrado"); // Avisa que lo borra
			} else if (queEs.isDirectory()) {
				fs.rmdirSync(rutaNombre); // Borra el directorio
				console.log("Carpeta '" + rutaNombre + "' borrada"); // Avisa que lo borra
			}
		}
		// Mensaje si no lo encuentra
		else console.log("Archivo/Carpeta " + rutaNombre + " no encontrado para borrar");

		// Fin
		return;
	},
};
