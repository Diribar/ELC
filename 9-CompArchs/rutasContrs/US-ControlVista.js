"use strict";

// Imports
import procesos from "./US-FN-Procesos.js";
import valida from "./US-FN-Validar.js";

export default {
	// Circuito de alta de usuario
	amOC: async (req, res) => {
		// Variables
		const tema = "usuario";
		const {tarea} = comp.partesDelUrl(req);
		const codigo = tarea.includes("alta-mail") ? "altaMail" : "olvidoContr";
		const altaMail = codigo == "altaMail";
		const olvidoContr = codigo == "olvidoContr";

		// Info para la vista
		const titulo = (altaMail && "Alta de Usuario - Mail") || (olvidoContr && "Olvido de Contraseña");
		const {dataEntry, validaDatosPeren} = req.session[codigo];
		const urlSalir = "/usuarios/login";

		// Vista
		return res.render("CMP-0Estructura", {
			...{tema, codigo, titulo, urlSalir, olvidoContr},
			...{dataEntry, validaDatosPeren, perennes, ayuda},
			...{hablaHispana, hablaNoHispana},
		});
	},
	editables: {
		form: async (req, res) => {
			// Variables
			const tema = "usuario";
			const codigo = "editables";
			const usuario = req.session.usuario;
			const titulo = "Alta de Usuario - Datos Editables";

			// Info para la vista
			const {dataEntry, errores} = req.session.editables || {dataEntry: {}};
			const avatar = "/imgsComp/" + (usuario.avatar ? "1-Usuarios/" + usuario.avatar : "9-Varios/Usuario-Generico.jpg");

			// Va a la vista
			return res.render("CMP-0Estructura", {
				...{tema, codigo, titulo},
				...{dataEntry, errores, avatar, hablaHispana, hablaNoHispana},
				urlSalir: req.session.urlSinLogin,
			});
		},
		guardar: async (req, res) => {
			// Variables
			const usuario = req.session.usuario;
			const dataEntry = req.body;
			if (req.file) {
				dataEntry.tamano = req.file.size;
				dataEntry.avatar = req.file.filename;
			}

			// Acciones si hay errores de validación
			const errores = await valida.editables(dataEntry);
			if (errores.hay) {
				if (req.file) comp.gestionArchivos.elimina(req.file.destination, req.file.filename);
				req.session.editables = {dataEntry: req.body, errores};
				return res.redirect("/usuarios/editables");
			}

			// Acciones con el archivo avatar
			if (req.file) {
				// Elimina el archivo 'avatar' anterior, si lo hubiera
				if (usuario.avatar) comp.gestionArchivos.elimina(req.file.destination, usuario.avatar);

				// Mueve el archivo a la carpeta definitiva
				comp.gestionArchivos.mueve(carpProvisorio, carpCompUs.img, req.file.filename);
			}

			// Actualiza el usuario en la base de datos
			delete dataEntry.tamano;
			dataEntry.completadoEn = comp.fechaHora.ahora();
			dataEntry.statusRegistro_id = editable_id;
			await baseDatos.actualizaPorId("usuarios", usuario.id, dataEntry);

			// Actualiza el usuario en session
			req.session.usuario = await comp.obtieneUsuarioPorMail(usuario.email);
			delete req.session.editables;

			// Redirecciona
			return res.redirect("/usuarios/bienvenido-editables");
		},
		bienvenido: (req, res) => {
			// Variables
			const usuario = req.session.usuario;
			const {letraFinal} = usuario.genero;
			const informacion = {
				mensajes: [
					"Estimad" + letraFinal + " " + usuario.apodo + ", completaste el alta satisfactoriamente.",
					"Bienvenid" + letraFinal + " a nuestro sitio como usuari" + letraFinal + ".",
					"Ya podés guardar tus consultas personalizadas.",
				],
				iconos: [variables.vistaEntendido(req.session.urlFueraDeUsuarios)],
				titulo: "Bienvenid" + usuario.genero.letraFinal + " a la familia ELC",
				check: true,
			};

			// Fin
			return res.render("CMP-0Estructura", {informacion});
		},
	},
	perennes: {
		form: async (req, res) => {
			// Variables
			const tema = "usuario";
			const codigo = "perennes";
			const titulo = "Alta de Usuario - Datos Perennes";

			// Genera info para la vista
			const {dataEntry, errores} = req.session.perennes || {dataEntry: {}};
			const urlSalir = req.session.urlSinLogin;

			// Vista
			return res.render("CMP-0Estructura", {
				...{tema, codigo, titulo, urlSalir},
				...{dataEntry, errores, perennes, ayuda},
				...{hablaHispana, hablaNoHispana},
			});
		},
		guardar: async (req, res) => {
			// Variables
			const {usuario} = req.session;
			const dataEntry = req.body;

			// Averigua si hay errores
			const errores = await valida.perennes({req, res, datos: dataEntry, submit: true});

			// Redirecciona si hubo algún error de validación
			if (errores.hay) {
				req.session.perennes = {dataEntry, errores};
				return res.redirect("/usuarios/perennes");
			}

			// Actualiza el usuario en la base de datos
			dataEntry.rolUsuario_id = rolPermInputs_id; // le sube el rol y el status
			dataEntry.statusRegistro_id = perenne_id;
			await baseDatos.actualizaPorId("usuarios", usuario.id, dataEntry);

			// Actualiza session
			req.session.usuario = await comp.obtieneUsuarioPorMail(usuario.email);
			delete req.session.perennes;

			// Redirecciona
			return res.redirect("/usuarios/bienvenido-perennes");
		},
		bienvenido: (req, res) => {
			// Variables
			const usuario = req.session.usuario;
			const letra = comp.letras.oa(usuario);
			const vistaEntendido = variables.vistaEntendido(req.session.urlFueraDeUsuarios);

			// Información
			const informacion = {
				titulo: "Permiso otorgado",
				mensajes: [
					"Estimad" + letra + usuario.apodo + ", gracias por completar tus datos.",
					"Ya podés ingresar información para compartir con el público.",
				],
				iconos: [vistaEntendido],
				check: true,
			};

			// Fin
			return res.render("CMP-0Estructura", {informacion});
		},
	},

	// Varios
	loginCompleto: async (req, res) => {
		// Envía a Login si no está logueado
		if (!req.session.usuario) {
			// Si es un usuario sin login, redirige a login
			if (req.session.cliente.cliente_id.startsWith("U")) return res.redirect("/usuarios/login");

			// Crea sub-mensajes
			let mensajesBeneficiosLogin = "<ul>";
			for (const mensaje of beneficiosLogin) mensajesBeneficiosLogin += "<li>" + mensaje + "</li>";
			mensajesBeneficiosLogin += "</ul>";

			// Muestra cartel de aviso
			const informacion = {
				titulo: "Login necesario",
				mensajes: [
					"Para acceder a esta tarea, necesitamos que estés logueado.",
					"Permisos que te brinda el login:" + mensajesBeneficiosLogin,
				],
				iconos: [
					variables.vistaAnterior(req.session.urlSinLogin), // retroceder
					{clase: iconos.login, link: "/usuarios/login", titulo: "Ir al Login / Alta de usuario"},
				],
				trabajando: true,
			};
			return res.render("CMP-0Estructura", {informacion});
		}

		// Variables
		const {statusRegistro_id: statusUsuario_id} = req.session.usuario;
		const url =
			(statusUsuario_id == mailPendValidar_id && "/usuarios/login") ||
			(statusUsuario_id == mailValidado_id && "/usuarios/editables") ||
			req.session.urlFueraDeUsuarios ||
			"/";

		// Redirecciona
		return res.redirect(url);
	},
	login: {
		form: async (req, res) => {
			// Variables
			const tema = "usuario";
			const codigo = "login";
			const titulo = "Login";
			const {dataEntry, errores} = req.session.login;
			delete req.session.login;

			// Info para la vista
			const campos = [
				{titulo: "E-Mail", type: "text", name: "email", placeholder: "Correo Electrónico"},
				{titulo: "Contraseña", type: "password", name: "contrasena", placeholder: "Contraseña"},
			];
			const urlSalir = req.session.urlSinLogin;

			// Render del formulario
			return res.render("CMP-0Estructura", {
				...{tema, codigo, titulo, urlSalir},
				...{dataEntry, errores, campos},
			});
		},
		guardar: async (req, res) => {
			// Variables
			const {email} = req.body;
			const {cliente} = req.session;
			const {cliente_id} = cliente;
			const esVisita = !cliente_id.startsWith("U");
			let espera = [];

			// Actualiza la cookie - no se actualiza 'session'', para que se ejecute el middleware 'clientesSession'
			res.cookie("email", email, {maxAge: unAno, ...globalThis.dominio});

			// Obtiene el usuario
			const usuario = await comp.obtieneUsuarioPorMail(email);
			const {id: usuario_id} = usuario;

			// Si el usuario está en status 'mailPendValidar', le cambia el status a 'mailValidado'
			if (usuario.statusRegistro_id == mailPendValidar_id)
				espera.push(baseDatos.actualizaPorId("usuarios", usuario.id, {statusRegistro_id: mailValidado_id}));

			// Prepara la info a guardar en usuarios
			const datosUs = {diasSinCartelBenefs: 0};
			if (esVisita) {
				// Actualiza 'fechaUltNaveg'
				datosUs.fechaUltNaveg = cliente.fechaUltNaveg;

				// Actualiza 'diasNaveg'
				if (usuario.fechaUltNaveg < cliente.fechaUltNaveg) {
					const diaInicial = new Date(usuario.fechaUltNaveg).getTime();
					const diaFinal = new Date(cliente.fechaUltNaveg).getTime();
					const diasTransc = (diaFinal - diaInicial) / unDia;
					datosUs.diasNaveg = usuario.diasNaveg + Math.min(cliente.diasNaveg, diasTransc);
				}
			}
			if (!usuario.visitaCreadaEn) datosUs.visitaCreadaEn = cliente.visitaCreadaEn; // si existe la del usuario, se conserva

			// Guarda la info en usuario
			espera.push(baseDatos.actualizaPorId("usuarios", usuario.id, datosUs));
			for (const dato in datosUs) usuario[dato] = datosUs[dato];

			// Actualiza datos en la tabla 'persWebDia'
			const datosND = {
				cliente_id: usuario.cliente_id,
				usuario_id,
				visitaCreadaEn: comp.fechaHora.anoMesDia(usuario.visitaCreadaEn),
				diasNaveg: usuario.diasNaveg,
			};
			espera.push(
				baseDatos
					.actualizaPorCondicion("persWebDia", {cliente_id, fecha: hoy}, datosND) // la variable 'cliente_id' puede diferir del 'usuario.cliente_id'
					.then(() => procesos.eliminaDuplicados(usuario.id)),
			);

			// Acciones si el cliente estaba como visita
			if (esVisita) {
				baseDatos.eliminaPorCondicion("visitas", {cliente_id}); // elimina el registro de la tabla
				res.cookie("cliente_id", usuario.cliente_id, {maxAge: unAno, ...globalThis.dominio}); // actualiza la cookie
				procesos.cambiaVisitaEnNavegsDia({cliente_id: usuario.cliente_id, cliente_idViejo: cliente_id}); // cambia el cliente_id en la tabla de navegsDia
			}

			// Elimina información obsoleta
			res.clearCookie("intentosLogin", {...globalThis.dominio});
			delete req.session.login;
			delete req.session.cliente;

			// Espera a que se cumplan las promesas
			await Promise.all(espera);

			// Redirecciona
			return res.redirect("/usuarios/garantiza-login-y-completo");
		},
		logout: (req, res) => res.redirect("/usuarios/login"),
	},
	edicion: {
		form: async (req, res) => {
			const tema = "usuario";
			const codigo = "edicion";
			return res.render("CMP-0Estructura", {
				tema,
				codigo,
				titulo: "Edición de Usuario",
				usuario: req.session.usuario,
			});
		},
		guardar: (req, res) => {
			return res.send("/edicion/guardar");
		},
	},
	miscelaneas: {
		envioExitoso: (req, res) => {
			// Variables
			const {codigo} = req.query;
			const altaMail = codigo == "alta-mail";
			const olvidoContr = codigo == "olvido-contrasena";
			let prop;

			// Feedback
			const informacion = {
				mensajes: altaMail
					? [
							"Hemos generado tu usuario con tu dirección de mail.",
							"Te hemos enviado por mail la contraseña.",
							"Con el ícono de abajo accedés al Login.",
						]
					: olvidoContr
						? [
								"Hemos generado una nueva contraseña para tu usuario.",
								"Te la hemos enviado por mail.",
								"Con el ícono de abajo accedés al Login.",
							]
						: [],
				iconos: [{...variables.vistaEntendido("/usuarios/login"), titulo: "Entendido e ir al Login"}],
				titulo: altaMail ? "Alta exitosa de Usuario" : olvidoContr ? "Actualización exitosa de Contraseña" : "",
				check: true,
			};

			// Elimina la cookie de intenciones
			prop = (altaMail && "intentosAltaMail") || (olvidoContr && "intentosDatosPerennes");
			res.clearCookie(prop);

			// Elimina la cookie de los datos y errores
			prop = (altaMail && "altaMail") || (olvidoContr && "olvidoContr");
			delete req.session[prop];

			// Vista
			return res.render("CMP-0Estructura", {informacion});
		},
		envioFallido: (req, res) => {
			// Variables
			const {codigo} = req.query;
			const altaMail = codigo == "alta-mail";
			const olvidoContr = codigo == "olvido-contrasena";

			// Feedback
			const informacion = {
				mensajes: [
					"No pudimos enviarte un mail con la contraseña.",
					"Con el ícono de abajo regresás a la vista anterior.",
				],
				iconos: [{...variables.vistaEntendido("/usuarios/alta-mail"), titulo: "Entendido e ir a la vista anterior"}],
				titulo: altaMail ? "Alta de Usuario - Falla" : olvidoContr ? "Actualización de Contraseña fallida" : "",
			};

			// Vista
			return res.render("CMP-0Estructura", {informacion});
		},
	},
};
// Específicos para olvido de contraseña
const ayuda = "Como figura en tu documento";
const perennes = [
	{entidad: "nombre", placeholder: "Nombre Civil"},
	{entidad: "apellido", placeholder: "Apellido"},
];
