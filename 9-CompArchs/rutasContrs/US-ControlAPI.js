"use strict";

// Imports
import valida from "./US-FN-Validar.js";
import procesos from "./US-FN-Procesos.js";

export default {
	altaMail: {
		valida: async (req, res) => {
			// Variables
			const {submit, email} = req.body;
			req.session.altaMail.dataEntry = {email};

			// Averigua si hay errores
			const errores = await valida.altaMail({req, res, email, submit});

			// Devuelve la info
			return res.json(errores);
		},
		enviaMail: async (req, res) => {
			// Variables
			const {email} = req.query;
			const {cliente} = req.session;
			const {cliente_id: cliente_idViejo} = cliente;

			// Envía el mail con la contraseña
			const {contrasena, mailEnviado} = await procesos.envioDeMailConContrasena({email, altaMail: true});

			// Si hubo errores con el envío del mensaje, interrumpe la función
			if (!mailEnviado) return res.json(false);

			// Crea el usuario
			const cliente_id = await procesos.creaElUsuario({cliente, email, contrasena});
			res.cookie("cliente_id", cliente_id, {maxAge: unAno, ...globalThis.dominio});

			// Elimina el registro de visita y su session
			baseDatos.eliminaPorCondicion("visitas", {cliente_id: cliente_idViejo});

			// Actualiza session
			delete req.session.cliente;
			delete req.session.altaMail;
			req.session.login = {dataEntry: {email}};

			// Reemplaza el cliente_id en la tabla de navegsDia por el nuevo
			procesos.cambiaVisitaEnNavegsDia({cliente_id, cliente_idViejo});

			// Devuelve la info
			return res.json(true);
		},
	},
	valida: {
		login: async (req, res) => {
			const {submit, ...datos} = req.body;
			const errores = await valida.login({req, res, datos, submit});
			return res.json(errores);
		},
		editables: async (req, res) => {
			const {submit, ...datos} = req.body;
			const errores = await valida.editables(datos); // no se revisan credenciales
			return res.json(errores);
		},
		perennes: async (req, res) => {
			const {submit, ...datos} = req.body;
			const errores = await valida.perennes({req, res, datos, submit});
			return res.json(errores);
		},
	},
	olvidoContr: {
		valida: async (req, res) => {
			// Variables
			const {submit, email, ...datos} = req.body;
			req.session.olvidoContr.dataEntry = {email, ...datos};

			// Si hay un error, interrumpe la función
			let {errores, usuario} = await valida.olvidoContr.mail({req, res, email, submit});
			if (errores.hay) return res.json(errores);

			// Si el usuario es 'perenne', averigua si hay errores y guarda la info en session
			errores = valida.olvidoContr.datosPerennes({req, res, datos, usuario, submit});
			if (usuario && usuario.statusRegistro_id == perenne_id) req.session.olvidoContr.validaDatosPeren = true;

			// Fin
			return res.json(errores);
		},
		enviaMail: async (req, res) => {
			// Variables
			const {email} = req.query;

			// Envía el mensaje con la contraseña
			const {contrasena, mailEnviado} = await procesos.envioDeMailConContrasena({email});

			// Si se envió el email, actualiza la contraseña del usuario
			if (mailEnviado) {
				const fechaContrasena = new Date().toISOString();
				await baseDatos.actualizaPorCondicion("usuarios", {email}, {contrasena, fechaContrasena});

				// Actualiza session
				delete req.session.olvidoContr;
				req.session.login = {dataEntry: {email}}; // limpia la contraseña
			}

			// Fin
			return res.json(mailEnviado);
		},
	},
	videoConsVisto: async (req, res) => {
		// Variables
		const usuario = req.session.usuario;
		const usuario_id = usuario ? usuario.id : null;

		// Si está logueado, actualiza el usuario
		if (usuario_id && !usuario.videoConsVisto) {
			baseDatos.actualizaPorId("usuarios", usuario_id, {videoConsVisto: true});
			req.session.usuario.videoConsVisto = true;
		}

		// Fin
		return res.json();
	},
};
