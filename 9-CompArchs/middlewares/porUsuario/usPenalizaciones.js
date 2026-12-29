"use strict";

export default async (req, res, next) => {
	// Variables
	const vistaAnterior = variables.vistaAnterior(req.session.urlSinLogin);
	const vistaEntendido = variables.vistaEntendido(req.session.urlActual);
	let {usuario} = req.session;
	let informacion;

	// Si no tiene una penalización, interrumpe la función
	if (
		(!usuario.penalizadoHasta || usuario.penalizadoHasta < comp.fechaHora.ahora()) && // no está penalizado
		usuario.penalizacAcum < 1 // no amerita que se lo penalice
	)
		return next();

	// Convierte una penalidad acumulada en penalidad con fecha
	if (usuario.penalizacAcum >= 1) {
		// Averigua si se le puede quitar la penalidad
		usuario = FN.averiguaSiSeLePerdonaLaPenalidad(usuario);
		req.session.usuario = usuario;
		if (usuario.penalizacAcum < 1) return next();

		// Actualiza la penalidad
		usuario = FN.actualizaPenalidad(usuario);
		req.session.usuario = usuario;
	}

	// VERIFICACIÓN 1: Se fija si el usuario está penalizado
	if (!informacion && usuario.penalizadoHasta && usuario.penalizadoHasta > comp.fechaHora.ahora()) {
		const fecha = comp.fechaHora.diaMesAnoUTC(usuario.penalizadoHasta);
		informacion = {
			mensajes: [
				"Hemos procesado la información que nos fuiste brindando.",
				"Le hemos hecho observaciones, que te comunicamos por mail.",
				"Podrás volver a ingresar información el día " + fecha + ".",
			],
			iconos: [vistaAnterior],
		};
	}

	// VERIFICACIÓN 2: Se fija si se tiene que mostrar el cartel de "Fin de la Penalización"
	if (!informacion && usuario.cartelFinPenaliz) {
		// Actualiza el usuario
		const datos = {cartelFinPenaliz: false};
		await baseDatos.actualizaPorId("usuarios", usuario.id, datos);
		usuario = {...usuario, ...datos};
		req.session.usuario = usuario;

		// Cartel de "Fin de la Penalización"
		const fecha = comp.fechaHora.diaMesAnoUTC(usuario.penalizadoHasta);
		informacion = {
			mensajes: ["La penalización concluyó el día " + fecha + ".", "Ya podés ingresar información en nuestro sistema."],
			iconos: [vistaEntendido],
			check: true,
		};
	}

	// Si corresponde, muestra el mensaje
	if (informacion) return res.render("CMP-0Estructura", {informacion});

	// Fin
	return next();
};

const FN = {
	averiguaSiSeLePerdonaLaPenalidad: (usuario) => {
		// Averigua el nivel de precisión del usuario
		const {prodsAprob, prodsRech, rclvsAprob, rclvsRech, linksAprob, linksRech, edicsAprob, edicsRech} = usuario;
		const aciertos = prodsAprob + rclvsAprob + linksAprob + edicsAprob;
		const fallos = prodsRech + rclvsRech + linksRech + edicsRech;
		const precision = aciertos / (aciertos + fallos);

		// Si la precision es mayor a 95%, se le quita un dia de penalizacion
		if (precision > 0.95) {
			usuario.penalizacAcum--;
			baseDatos.variaElValorDeUnCampo("usuarios", usuario.id, "penalizacAcum", -1);
		}

		// Fin
		return usuario;
	},
	actualizaPenalidad: (usuario) => {
		// Si no tiene días, interrumpe la función
		const diasPenalizacion = parseInt(usuario.penalizacAcum);
		if (!diasPenalizacion) return usuario;

		// Variables
		const datos = {penalizacAcum: usuario.penalizacAcum - diasPenalizacion};
		const ahora = comp.fechaHora.ahora().setHours(0, 0, 0);

		// Agrega valores en datos
		const penalizadoDesde = Math.max(ahora, usuario.penalizadoHasta); // el mayor entre ahora y su final anterior
		datos.penalizadoHasta = penalizadoDesde + diasPenalizacion * unDia;

		// Si el usuario no tenía una penalización vigente, se actualiza la fecha 'penalizadoEn'
		if (!usuario.penalizadoHasta || usuario.penalizadoHasta <= ahora) datos.penalizadoEn = ahora;

		// Activa el cartel de "Fin de la Penalización", para cuando ésta termine
		datos.cartelFinPenaliz = true;

		// Actualiza el usuario
		baseDatos.actualizaPorId("usuarios", usuario.id, datos); // parece no ser crítico el await
		usuario = {...usuario, ...datos};

		// Fin
		return usuario;
	},
};
