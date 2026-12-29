"use strict";

export default {
	lecturasDeBd: async () => {
		// Variables
		const respuesta = {};

		// Obtiene las lecturas de BD
		const lecturas = {
			// Variables de usuario
			statusRegistrosUs: baseDatos.obtieneTodosConOrden("statusRegistrosUs", "orden"),
			rolesUs: baseDatos.obtieneTodosConOrden("rolesUsuarios", "orden"),

			// Variable de entidades
			statusRegistros: baseDatos.obtieneTodosConOrden("statusRegistros", "orden"),
			generos: baseDatos.obtieneTodosConOrden("generos", "orden"),
			statusMotivos: baseDatos
				.obtieneTodosConOrden("statusMotivos", "orden")
				.then((n) => n.sort((a, b) => (a.grupo < b.grupo ? -1 : a.grupo > b.grupo ? 1 : 0))),
			edicsMotivos: baseDatos.obtieneTodosConOrden("edicsMotivos", "orden"),

			// Otros
			meses: baseDatos.obtieneTodos("meses"),
			hoyEstamos: baseDatos.obtieneTodosConOrden("hoyEstamos", "nombre"),
			fechasDelAno: baseDatos.obtieneTodos("fechasDelAno", "epocaDelAno"),
		};
		const valores = await Promise.all(Object.values(lecturas));
		Object.keys(lecturas).forEach((campo, i) => (respuesta[campo] = valores[i]));

		// Fin
		return respuesta;
	},
	datosPartics: () => {
		// Variables
		const creado_id = statusRegistros.find((n) => n.codigo == "creado").id;
		const creadoAprob_id = statusRegistros.find((n) => n.codigo == "creadoAprob").id;
		const aprobado_id = statusRegistros.find((n) => n.codigo == "aprobado").id;
		const inactivar_id = statusRegistros.find((n) => n.codigo == "inactivar").id;
		const recuperar_id = statusRegistros.find((n) => n.codigo == "recuperar").id;
		const inactivo_id = statusRegistros.find((n) => n.codigo == "inactivo").id;

		const respuesta = {
			// 1. Status de registros - simples
			...{creado_id, creadoAprob_id, aprobado_id, inactivar_id, recuperar_id, inactivo_id},

			// 1. Status de registros - combos x 2
			creados_ids: [creado_id, creadoAprob_id],
			aprobados_ids: [creadoAprob_id, aprobado_id],
			inacRecup_ids: [inactivar_id, recuperar_id],
			estables_ids: [aprobado_id, inactivo_id],

			// 1. Status de registros - combos x más de 2
			activos_ids: [creado_id, creadoAprob_id, aprobado_id],
			inactivos_ids: [inactivar_id, inactivo_id, recuperar_id],
			revisar_ids: [creado_id, creadoAprob_id, inactivar_id, recuperar_id],

			// 2. Roles de usuario
			rolConsultas_id: rolesUs.find((n) => n.codigo == "consultas").id,
			rolPermInputs_id: rolesUs.find((n) => n.codigo == "permInputs").id,
			rolOmnipotente_id: rolesUs.find((n) => n.codigo == "omnipotente").id,
			rolesRevPERL_ids: rolesUs.filter((n) => n.revisorPERL).map((n) => n.id),
			rolesRevLinks_ids: rolesUs.filter((n) => n.revisorLinks).map((n) => n.id),

			// 3. Status de usuario
			mailPendValidar_id: statusRegistrosUs.find((n) => n.codigo == "mailPendValidar").id,
			mailValidado_id: statusRegistrosUs.find((n) => n.codigo == "mailValidado").id,
			editable_id: statusRegistrosUs.find((n) => n.codigo == "editables").id,
			perenne_id: statusRegistrosUs.find((n) => n.codigo == "perennes").id,

			// Otros
			mesesAbrev: meses.map((n) => n.abrev),
		};

		// Fin
		return respuesta;
	},
};
