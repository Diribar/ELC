"use strict";

// Variables
import validaFM from "../2.0-Familias/FM-FN-Validar.js";
import procsFM_Gral from "../2.0-Familias/FM-Procs9-Gral.js";

export default {
	consolidado: async function (datos) {
		// Campos comunes a los 3 rclvs
		const errores = {
			nombre: await this.nombre(datos),
			fecha: this.fecha(datos),
			pais: await this.pais(datos),
			genero: this.genero(datos),
			prioridad: this.prioridad(datos),
			leyenda: this.leyenda(datos),
			avatar: this.avatar(datos),
		};

		// Campos de personajes y hechos
		if (["personajes", "hechos"].includes(datos.entidad)) errores.epocaOcurrencia = this.epocaOcurrencia(datos);

		// Campos de todos menos 'epocasDelAno'
		if (datos.entidad != "epocasDelAno") errores.repetidos = this.repetidos(datos);

		// Campos de personajes
		if (datos.entidad == "personajes") errores.RCLIC = this.RCLIC_personajes(datos);

		// Campos de hechos
		if (datos.entidad == "hechos") errores.RCLIC = this.RCLIC_hechos(datos);

		// Épocas del año
		if (datos.entidad == "epocasDelAno") errores.carpetaAvatars = this.carpetaAvatars(datos);

		// ¿Hay errores?
		errores.hay = Object.values(errores).some((n) => !!n);

		// Fin
		return errores;
	},
	// Campos comunes a todos los rclv
	nombre: async (datos) => {
		// Variables
		let mensaje = "";

		// Obtiene los campos a validar
		let campos = Object.keys(datos).filter((n) => ["nombre", "nombreAltern"].includes(n));

		// Validaciones individuales
		for (const campo of campos) {
			if (!mensaje) mensaje = await nombreApodo({datos, campo});
			if (mensaje) break;
		}

		// Revisa si los nombres son iguales
		if (!mensaje && datos.nombre && datos.nombre == datos.nombreAltern)
			mensaje = "El nombre y el nombre alternativo deben ser diferentes";

		// Fin
		return mensaje;
	},
	fecha: (datos) => {
		// Variables
		const {entidad, tipoFecha, anoFM, mes_id, dia, comentarioMovil, comentarioDuracion} = datos;

		// Sin fecha
		if (tipoFecha == "SF") return "";

		// Valida que el mes y el día estén respondidos
		if (!mes_id || !dia) return cartelFaltaElDatoSobre + "el mes y/o el día";

		// Validaciones de mes y día
		if (!Number(mes_id) || Number(mes_id) < 1) return cartelMesDiaIncompatibles;
		if (!Number(dia) || Number(dia) < 1) return cartelMesDiaIncompatibles;
		if ((mes_id == 2 && dia > 29) || ([4, 6, 9, 11].includes(mes_id) && dia > 30)) return cartelMesDiaIncompatibles;

		// Validaciones para Fecha Movil
		if (tipoFecha == "FM") {
			// Valida el añoFM
			if (!anoFM) return "Falta completar el año";
			if (!Number(anoFM)) return "Dato incorrecto para el año";
			if (Number(anoFM) > anoHoy + 1) return "El año no debe ser mayor al próximo";
			if (entidad != "epocasDelAno" && Number(anoFM) < anoHoy) return "El año no debe ser menor que el actual";

			// Valida si existe un comentario adecuado para la fecha móvil
			if (!comentarioMovil) return cartelCriterioSobre + "la Fecha Móvil";
			const aux = comp.validacs.longitud(comentarioMovil, 4, 70);
			if (aux) return aux.replace("contenido", "comentario sobre la Fecha Móvil");

			// Validaciones para 'epocasDelAno'
			if (entidad == "epocasDelAno") {
				// Variables
				const sufijo = "los Días de Duración";
				let {diasDeDuracion} = datos;
				diasDeDuracion = diasDeDuracion && Number(diasDeDuracion);

				// Valida la cantidad de días
				if (!diasDeDuracion) return cartelFaltaElDatoSobre + sufijo;
				if (diasDeDuracion < 2) return "La cantidad de dias debe ser mayor";

				// Valida si termina antes de hoy
				const fechaDelAno_id = fechasDelAno.find((n) => n.dia == dia && n.mes_id == mes_id).id;
				const fechaFin = (Number(anoFM) - anoHoy) * 366 + (fechaDelAno_id + diasDeDuracion - 1); // el '-1' es para sumar bien la duración
				if (fechaFin < fechaDelAnoHoy_id) return "La época del año debe concluir en una fecha futura";

				// Valida el comentario para la cantidad de días
				if (!comentarioDuracion) return cartelCriterioSobre + sufijo;
				const longitud = comp.validacs.longitud(comentarioDuracion, 4, 70);
				if (longitud) return longitud.replace("contenido", "comentario sobre " + sufijo);
			}
			// Validaciones para las demás entidades
			else {
				// Valida si es antes de hoy
				const fechaDelAno_id = fechasDelAno.find((n) => n.dia == dia && n.mes_id == mes_id).id;
				const diasDelAno = (Number(anoFM) - anoHoy) * 366;
				if (fechaDelAno_id + diasDelAno < fechaDelAnoHoy_id) return "La fecha no debe ser en el pasado";
			}
		}

		// Fin
		return "";
	},
	pais: async (datos) => {
		// Variables
		let respuesta = "";

		// Si tiene un valor, valida que sea válido
		if (datos.pais_id && !paises.find((n) => n.id == datos.pais_id)) respuesta = "No reconocemos el país elegido";

		// Valida que el país esté seleccionado
		if (!datos.pais_id && datos.entidad == "personajes") respuesta = selectVacio;

		// Fin
		return respuesta;
	},
	genero: (datos) => (!datos.genero_id ? radioVacio : ""),
	prioridad: (datos) => (!datos.prioridad_id && datos.revisorPERL ? selectVacio : ""),
	avatar: (datos) => comp.validacs.avatar(datos),

	// Entidades distintas a 'epocasDelAno'
	repetidos: (datos) => (datos.repetidos ? cartelRegistroDuplicado : ""),

	// Personajes y Hechos
	epocaOcurrencia: (datos) => {
		// Variables
		let respuesta = "";
		let anoNecesario = false;

		// Averigua si no fue respondido
		if (!datos.epocaOcurrencia_id) respuesta = radioVacio;
		// Averigua si hace falta el año
		else if (datos.epocaOcurrencia_id == "pst") anoNecesario = true;

		// Año
		if (!respuesta && anoNecesario) {
			let ano = datos.anoNacim ? datos.anoNacim : datos.anoComienzo ? datos.anoComienzo : null;
			respuesta =
				ano == 0 || !ano
					? "Necesitamos saber el año"
					: /[^\d]/.test(ano)
						? "No es un número válido"
						: parseInt(ano) > new Date().getFullYear()
							? "El año no debe superar al actual"
							: parseInt(ano) <= 33 && datos.epocaOcurrencia_id == "pst"
								? "Ese año no corresponde a la época 'posterior'"
								: "";
		}
		// Fin
		return respuesta;
	},

	// Personajes
	RCLIC_personajes: (datos) => {
		if (datos.anoNacim) datos.anoNacim = parseInt(datos.anoNacim);
		const respuesta = !datos.religion_id
			? "Necesitamos saber su religión"
			: datos.religion_id == "CFC"
				? !datos.genero_id
					? "Estamos a la espera de que nos informes el genero"
					: !datos.rolIglesia_id
						? "Necesitamos saber el rol de la persona en la Iglesia"
						: !datos.canon_id
							? "Necesitamos saber si está en proceso de canonización, y en caso afirmativo su status actual"
							: datos.epocaOcurrencia_id == "pst" && datos.anoNacim && datos.anoNacim > 1100 && !datos.apMar_id
								? "Necesitamos saber si participó en una Aparición Mariana, y en caso afirmativo en cuál"
								: ""
				: !["MP", "VPC"].includes(datos.religion_id)
					? "No reconocemos la opción elegida"
					: "";
		// Fin
		return respuesta;
	},

	// Hechos
	RCLIC_hechos: (datos) => {
		if (datos.anoComienzo) datos.anoComienzo = parseInt(datos.anoComienzo);
		let respuesta = !datos.soloCfc
			? "Necesitamos saber sobre su relación con la historia de la Iglesia"
			: datos.soloCfc == "1"
				? datos.epocaOcurrencia_id == "pst" && datos.anoComienzo && datos.anoComienzo > 1100 && !datos.ama
					? "Necesitamos saber si es una aparición mariana"
					: ""
				: datos.soloCfc != "0"
					? "No reconocemos la opción elegida"
					: "";
		// Fin
		return respuesta;
	},

	// Leyenda
	leyenda: (datos) => {
		// Variables
		const {entidad, religion_id, tipoFecha} = datos;
		let mensaje = "";

		// Motivos por los cuales interrumpe la función
		if (entidad == "personajes" && religion_id && religion_id != "CFC") return mensaje; // si es un personaje no católico
		if (tipoFecha == "SF") return mensaje; // si es un rclv sin fecha

		// Obtiene los campos a validar
		const campos = camposRclvs
			.filter((n) => n[entidad] && ["leyNombre", "hoyEstamos_id"].includes(n.nombre))
			.map((n) => n.nombre);

		// Validaciones
		for (const campo of campos) if (!datos[campo]) mensaje = selectVacio;

		// Fin
		return mensaje;
	},

	// Épocas del año
	carpetaAvatars: (datos) => (!datos.carpetaAvatars ? selectVacio : ""),
};

// Carteles
const cartelFaltaElDatoSobre = "Falta el dato sobre ";
const cartelMesDiaIncompatibles = "El número de día y el mes elegidos son incompatibles";
const cartelCriterioSobre = "Necesitamos saber el criterio sobre ";
const cartelRegistroDuplicado = "Por favor asegurate de que no coincida con ningún otro registro, y destildalos.";

// Funciones
const nombreApodo = async ({datos, campo}) => {
	// Variables
	const {entidad, ama} = datos;
	const dato = datos[campo];
	const apMar = "Ap. Mar. - ";
	let mensaje = "";

	// Validación solamente para 'nombre'
	if (!dato && campo == "nombre") mensaje = inputVacio;

	// Validaciones cuando existe un dato
	if (!mensaje && dato) {
		// Idioma castellano
		if (!mensaje) mensaje = comp.validacs.castellano.completo(dato);
		if (!mensaje) mensaje = comp.validacs.inicial.basico(dato);
		if (mensaje && campo == "nombreAltern") mensaje += " (nombre alternativo)";

		// Prefijo y longitud
		if (!mensaje && entidad == "personajes" && campo == "nombre") mensaje = prefijo(dato, campo);
		if (!mensaje) mensaje = comp.validacs.longitud(dato, 3, ["hechos", "eventos"].includes(entidad) ? 45 : 35);

		// Revisa si es una aparición mariana
		if (!mensaje && campo == "nombre" && ama == 1 && !dato.startsWith(apMar))
			mensaje = "El nombre debe comenzar con '" + apMar + "'";

		// Nombre repetido
		if (!mensaje) {
			let id = await validaFM.repetidos([campo], datos);
			if (id) mensaje = procsFM_Gral.cartelRepetido({...datos, id});
		}
	}

	// Fin
	return mensaje;
};
const prefijo = (nombre, campo) => {
	// Variables
	const campoNombre = campo == "nombre" ? campo : "nombre alternativo";
	let respuesta = "";

	// Verificación
	for (const prefijo of prefijos)
		if (nombre.startsWith(prefijo + " ")) {
			respuesta = "El " + campoNombre + " no debe tener ningún prefijo (ej: " + prefijo + ").";
			break;
		}

	// Fin
	return respuesta;
};
