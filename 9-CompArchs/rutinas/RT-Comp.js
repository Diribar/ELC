"use strict";

// Imports
import prettier from "prettier";

// Variables
let opcsPrettier;

export default {
	// Obtiene el archivo 'json'
	lectura: (carpeta) => {
		const rutaNombre = path.join(carpeta, "Rutinas.json");
		const existe = comp.gestionArchivos.existe(rutaNombre);
		const archivo = existe ? fs.readFileSync(rutaNombre, "utf8") : "";
		const info = archivo ? JSON.parse(archivo) : {};

		// Fin
		return info;
	},

	// Interacciones con el archivo Rutinas.json
	actualizaArchJson: async ({datos, carpeta, multilinea}) => {
		// Actualiza la información
		RT_info = {...RT_info, ...datos};

		// Variables
		const rutaNombre = path.join(carpeta, "Rutinas.json");

		// Si se desea forzar la multi-línea
		if (multilinea) return fs.writeFileSync(rutaNombre, JSON.stringify(RT_info, null, "\t") + "\n", "utf8");

		// Formato
		const json = JSON.stringify(RT_info);
		opcsPrettier = opcsPrettier || (await prettier.resolveConfig(rutaNombre)) || {};
		if (!opcsPrettier.parser) opcsPrettier.parser = "json";
		const formato = await prettier.format(json, opcsPrettier);

		// Guarda la información actualizada
		fs.writeFileSync(rutaNombre, formato);

		// Fin
		return;
	},
	borraLosArchsImgDerObs: ({carpeta: carpImgDer, fechas}) => {
		// Variables
		const archivosDeImagen = fs.readdirSync(carpImgDer);

		// Revisa si corresponde borrar los archivos
		for (const archivo of archivosDeImagen) {
			let dot = archivo.lastIndexOf(".");
			if (dot < 0) dot = archivo.length;

			if (!fechas.includes(archivo.slice(0, dot))) comp.gestionArchivos.elimina(carpImgDer, archivo);
		}

		// Fin
		return;
	},
	finRutinasDiariasSemanales: function ({campo, duracion}) {
		// Variables
		duracion = duracion.toLocaleString("pt"); // 'pt' fue la opción encontrada que coloca el separador de miles
		const {fechaLocal, horarioLocal} = this.obtieneFechaHoraLocal();

		// Feedback del proceso
		console.log(fechaLocal, horarioLocal + "hs. -", (duracion + "ms").padStart(7, " "), "-", campo);

		// Fin
		return;
	},

	// Funciones - Otras
	variablesDiarias: () => {
		// Startup
		anoHoy = new Date().getUTCFullYear();
		const dia = new Date().getUTCDate();
		const mes = new Date().getUTCMonth() + 1;
		fechaDelAnoHoy_id = fechasDelAno.find((n) => n.dia == dia && n.mes_id == mes).id;

		// Fin
		return;
	},
	variablesSemanales: function () {
		FN.primerLunesDelAno();

		// Otras variables
		semanaUTC = parseInt((Date.now() - primerLunesDelAno) / unDia / 7) + 1;
		lunesDeEstaSemana = primerLunesDelAno + (semanaUTC - 1) * unaSemana;

		// Fin
		return;
	},
	obtieneFechaHoraUTC: () => {
		// Obtiene la fecha y la hora y las procesa
		const ahora = new Date();
		const FechaUTC = diasSem[ahora.getUTCDay()] + ". " + comp.fechaHora.diaMesUTC(ahora);
		const HoraUTC = ahora.getUTCHours() + ":" + ("0" + ahora.getUTCMinutes()).slice(-2);

		// Fin
		return {FechaUTC, HoraUTC};
	},
	obtieneFechaHoraLocal: () => {
		// Variables
		const ahora = new Date();
		const ayer = new Date(Date.now() - unDia);
		const usoHorario = 3; // uso horario de la Argentina (GMT+3)
		const horaUtc = ahora.getUTCHours();
		const diaAnterior = horaUtc < usoHorario;

		// Variables de hora y minutos
		const minutos = ("0" + ahora.getUTCMinutes()).slice(-2);
		const horaLocal = horaUtc - usoHorario + (diaAnterior ? 24 : 0);

		// Variables de día
		const diaSem = !diaAnterior ? ahora.getUTCDay() : ayer.getUTCDay();
		const diaMes = !diaAnterior ? ahora.getUTCDate() : ayer.getUTCDate();
		const mesNum = !diaAnterior ? ahora.getUTCMonth() : ayer.getUTCMonth();
		const mes = mesesAbrev[mesNum];

		// Resultados
		const fechaLocal = diasSem[diaSem] + ". " + diaMes + "/" + mes;
		const horarioLocal = horaLocal + ":" + minutos;

		// Fin
		return {fechaLocal, horarioLocal};
	},
};

// Funciones
const FN = {
	primerLunesDelAno: function (fecha) {
		// Obtiene el primer día del año
		fecha = fecha ? new Date(fecha) : new Date();
		const diferenciaHoraria = (fecha.getTimezoneOffset() / 60) * unaHora;
		const comienzoAnoUTC = new Date(fecha.getUTCFullYear(), 0, 1).getTime() - diferenciaHoraria;

		// Obtiene el dia de semana del primer día del año (domingo: 0, sábado: 6)
		const diaSemComienzoAnoUTC = new Date(comienzoAnoUTC).getUTCDay();

		// Obtiene el primer lunes del año
		let diasAdicsPorLunes = 1 - diaSemComienzoAnoUTC;
		if (diasAdicsPorLunes < 0) diasAdicsPorLunes += 7;
		primerLunesDelAno = comienzoAnoUTC + diasAdicsPorLunes * unDia;

		// Si el primer lunes del año es posterior al presente, se resta una semana para que tome el primer lunes del año anterior
		if (primerLunesDelAno > fecha.getTime()) this.primerLunesDelAno(fecha.getTime() - unaSemana);

		// Fin
		return;
	},
};


