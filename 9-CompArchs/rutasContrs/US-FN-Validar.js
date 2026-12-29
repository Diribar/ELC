"use strict";

// Imports
import bcryptjs from "bcryptjs";

export default {
	// Validaciones generales
	altaMail: async ({req, res, email, submit}) => {
		// Variables
		const errores = FN.formatoMail(email);
		if (errores.hay) return errores;

		// Credenciales - el mail ya existe en la base de datos
		if (submit && (await baseDatos.obtienePorCondicion("usuarios", {email}))) {
			errores.credenciales = mensajes.credsInvalidas.altaMail + FN.intentosDisponibles(req, res, "intentosAltaMail");
			errores.hay = true;
		}

		// Fin
		return errores;
	},
	editables: (datos) => {
		// Variables
		const campos = Object.keys(datos);
		const errores = {};

		// Validaciones
		if (campos.includes("apodo")) {
			const dato = datos.apodo;
			errores.apodo =
				(!dato && inputVacio) ||
				comp.validacs.castellano.basico(dato) ||
				comp.validacs.inicial.basico(dato) ||
				comp.validacs.longitud(dato, 2, 30) ||
				"";

			// Fin
		}
		if (campos.includes("genero_id")) errores.genero_id = !datos.genero_id ? selectVacio : "";
		if (campos.includes("pais_id")) errores.pais_id = !datos.pais_id ? selectVacio : "";
		if (campos.includes("avatar")) errores.avatar = comp.validacs.avatar(datos);
		errores.hay = Object.values(errores).some((n) => !!n);

		// Fin
		return errores;
	},
	perennes: async ({req, res, datos, submit}) => {
		// Variables
		let errores;

		// Validaciones - errores superficiales
		errores = datosPerennes.erroresSuperficiales(datos);
		if (errores.hay) return errores;

		// Validaciones - falta algún campo
		errores = datosPerennes.camposVacios(datos);
		if (errores.hay) return errores;

		// Credenciales - ya existe un usuario
		if (submit) {
			const condicion = {};
			for (const campo of camposPerennes) condicion[campo] = datos[campo];
			errores.credenciales =
				!!(await baseDatos.obtienePorCondicion("usuarios", condicion)) &&
				mensajes.credsInvalidas.datosPerennes + FN.intentosDisponibles(req, res, "intentosPerennes");
			errores.hay = !!errores.credenciales;
		}

		// Fin
		return errores;
	},
	login: async ({req, res, datos, submit}) => {
		// Variables
		const {email, contrasena} = datos;

		// Verifica errores
		const errores = FN.formatoMail(email);
		errores.contrasena =
			(!contrasena && mensajes.contrVacia) ||
			((contrasena.length < 6 || contrasena.length > 12) && mensajes.largoContrasena);
		errores.hay = !!errores.email || !!errores.contrasena;
		if (errores.hay) return errores;

		// Credenciales - combinación de mail con contraseña
		if (submit) {
			const usuario = await comp.obtieneUsuarioPorMail(email);
			const email_BD = !usuario;
			const contr_BD = usuario && !bcryptjs.compareSync(datos.contrasena, usuario.contrasena);
			errores.credenciales =
				(email_BD || contr_BD) && mensajes.credsInvalidas.login + FN.intentosDisponibles(req, res, "intentosLogin");
			errores.hay = !!errores.credenciales;
		}

		// Fin
		return errores;
	},
	olvidoContr: {
		mail: async ({req, res, email, submit}) => {
			// 1. Formato del mail
			const errores = FN.formatoMail(email);
			if (errores.hay) return {errores};

			// 2. Mail con contraseña ya enviada en las últimas 24hs
			const usuario = await comp.obtieneUsuarioPorMail(email);
			if (usuario) {
				const ahora = comp.fechaHora.ahora();
				const {fechaContrasena} = usuario;
				const diferencia = fechaContrasena && (ahora.getTime() - fechaContrasena.getTime()) / unaHora;
				if (diferencia && diferencia < 24) {
					// Actualiza los errores
					errores.email = mensajes.mailYaEnviado;
					errores.hay = true;

					// Fin
					return {errores, usuario};
				}
			}

			// Credenciales inválidas - usuario inexistente
			if (submit && !usuario) {
				errores.credenciales =
					mensajes.credsInvalidas.olvidoContr1 + FN.intentosDisponibles(req, res, "intentosOlvidoContr");
				errores.hay = true;

				// Fin
				return {errores};
			}

			// Fin
			return {errores, usuario};
		},
		datosPerennes: ({req, res, datos, usuario, submit}) => {
			// Variables
			let errores;

			// Errores superficiales
			errores = datosPerennes.erroresSuperficiales(datos);
			if (errores.hay) return errores;

			// Falta algún campo
			errores = datosPerennes.camposVacios(datos);
			if (errores.hay) return errores;

			// Credenciales - las credenciales difieren
			if (submit) {
				errores.credenciales =
					(camposPerennes.some((n) => usuario[n] != datos[n]) &&
						mensajes.credsInvalidas.olvidoContr2 + FN.intentosDisponibles(req, res, "intentosOlvidoContr")) ||
					""; // si algún campo no coincide, es 'true'
				errores.hay = !!errores.credenciales;
			}

			// Fin
			return errores;
		},
	},

	// Funciones particulares
	accesoSuspendido: (tema) => {
		// Variables
		const texto1 = "Superaste los intentos permitidos para " + tema + ".";
		const texto2 = FN.deNuevo(true);

		// Fin
		return [texto1, texto2];
	},
};

// Variables
const mensajes = {
	mailVacio: "Necesitamos que escribas un correo electrónico",
	contrVacia: "Necesitamos que escribas una contraseña",
	mailYaEnviado:
		"Ya enviamos recientemente un mail con la contraseña. Para evitar <em>spam</em>, esperamos 24hs antes de enviar una nueva contraseña.",
	largoContrasena: "La contraseña debe tener entre 6 y 12 caracteres",
	credsInvalidas: {
		altaMail: "Esa dirección de email ya existe en nuestra base de datos.",
		datosPerennes: "Ya existe un usuario con esas credenciales.",
		login: "Credenciales inválidas.",
		olvidoContr1: "Esta dirección de email no existe en nuestra base de datos.",
		olvidoContr2: "Las credenciales difieren de las de la base de datos.",
	},
};
const camposPerennes = ["nombre", "apellido", "fechaNacim", "paisNacim_id"];

// Funciones
const FN = {
	formatoMail: (email) => {
		// Mail vacío
		if (!email) return {email: mensajes.mailVacio, hay: true};

		// Formato global del mail
		const partes = email.split("@");
		const [nombre, dominio] = partes;
		const camposSinValor = !nombre || !dominio;
		const sinDosPartes = partes.length != 2;
		const dosPuntosSeguidos = email.includes("..");
		const mailMuyLargo = email.length > 100;
		if (camposSinValor || sinDosPartes || dosPuntosSeguidos || mailMuyLargo)
			return {email: "Formato inválido de mail", hay: true};

		// Formato del nombre
		const formatoNombreInconsistente = !/^[a-z0-9]+([._+-]?[a-z0-9]+)*$/.test(nombre); // empiece con letra o número, termine con letra o número, pueda tener en el medio: . _ + -, esos símbolos no estén seguidos ni al final
		if (formatoNombreInconsistente) return {email: "Formato inválido del usuario del mail", hay: true};

		// Formato del dominio
		const partesDominio = dominio.split(".");
		const dominioSinDosPartes = partesDominio.length < 2;
		const formatoDominioInconsistente = partesDominio.some((n) => !/^[a-z0-9]+(-?[a-z0-9]+)*$/.test(n)); // letras minúsculas (a-z), números (0-9), guiones - solo en el medio
		if (dominioSinDosPartes || formatoDominioInconsistente)
			return {email: "Formato inválido del dominio del mail", hay: true};

		// Fin
		return {};
	},
	intentosDisponibles: function (req, res, intentos) {
		// Guarda cookie
		const intentosHechos = Number((req.cookies && req.cookies[intentos]) || 0) + 1;
		if (intentosHechos <= maxIntentosCookies) res.cookie(intentos, intentosHechos, {maxAge: unDia, ...globalThis.dominio});

		// Mensaje
		const intentosDisp = Math.max(0, maxIntentosCookies - intentosHechos);
		const hasta = intentosHechos > maxIntentosCookies;
		const mensaje = (intentosDisp && "\nIntentos disponibles: " + intentosDisp) || this.deNuevo(hasta);

		// Fin
		return mensaje;
	},
	deNuevo: (hasta) => {
		// Variables
		hasta = (hasta && "hasta ") || "";

		// Fin
		return "Podrás intentarlo de nuevo dentro de " + hasta + "24hs.";
	},
};
const datosPerennes = {
	erroresSuperficiales: (datos) => {
		// Variables
		const errores = {};
		const campos = Object.keys(datos);

		// Validaciones
		if (campos.includes("nombre")) {
			const dato = datos.nombre;
			errores.nombre =
				(!dato && inputVacio) ||
				comp.validacs.castellano.basico(dato) ||
				comp.validacs.inicial.basico(dato) ||
				comp.validacs.longitud(dato, 2, 30);
		}
		if (campos.includes("apellido")) {
			const dato = datos.apellido;
			errores.apellido =
				(!dato && inputVacio) ||
				comp.validacs.castellano.basico(dato) ||
				comp.validacs.inicial.basico(dato) ||
				comp.validacs.longitud(dato, 2, 30);
		}
		if (campos.includes("fechaNacim")) {
			const dato = datos.fechaNacim;
			errores.fechaNacim =
				(!dato && inputVacio) ||
				(datosPerennes.fechaDudosa(dato) && "¿Estás seguro de que introdujiste la fecha correcta?");
		}
		if (campos.includes("paisNacim_id")) errores.paisNacim_id = !datos.paisNacim_id ? selectVacio : "";

		// Consolidado
		errores.hay = Object.values(errores).some((n) => !!n);

		// Fin
		return errores;
	},
	camposVacios: (datos) => {
		// Variables
		const campos = Object.keys(datos);

		// Revisa si los datos tienen la info de los campos perennes o si alguno está vacío
		for (const campo of camposPerennes) if (!campos.includes(campo) || !datos[campo]) return {faltanCampos: true, hay: true};

		// Fin
		return {hay: false};
	},
	fechaDudosa: (dato) => {
		// Verificar que la fecha sea razonable
		const fecha = new Date(dato);
		const max = comp.fechaHora.ahora();
		const min = comp.fechaHora.ahora();
		max.setFullYear(max.getFullYear() - 10);
		min.setFullYear(min.getFullYear() - 110);
		return fecha > max || fecha < min;
	},
};
