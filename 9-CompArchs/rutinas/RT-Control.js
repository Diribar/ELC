"use strict";

// Imports
import cron from "node-cron";
import procesos from "./RT-Procesos.js";
import procImgDer from "./RT-ProcImgDer.js";

// Exportar
export default {
	// Start-up y Configuración de Rutinas
	startupMasConfiguracion: async function () {
		// Variables
		RT_comp.variablesDiarias();
		RT_comp.variablesSemanales();
		await this.gestionRutinasDiarias();

		// Rutinas programadas
		cron.schedule("0 0 * * *", () => this.gestionRutinasDiarias(), {timezone: "Etc/Greenwich"}); // Rutinas diarias (a las 0:00hs)

		// Fin
		const tiempoTranscurrido = (Date.now() - horarioStartUp).toLocaleString("pt"); // 'es' no coloca el separador de miles
		console.log("\n✅ Rutinas de inicio terminadas en " + tiempoTranscurrido + " mseg., el " + new Date().toLocaleString());
		return;
	},

	// Consolidados
	gestionRutinasDiarias: async function () {
		// Variables
		hoy = comp.fechaHora.anoMesDia(new Date());
		RT_comp.variablesDiarias();

		// Si la 'FechaUTC' actual es igual a la del archivo JSON, interrumpe la función
		const {FechaUTC} = RT_comp.obtieneFechaHoraUTC();
		if (RT_info && RT_info.FechaUTC == FechaUTC) return;

		// Actualiza todas las rutinas diarias
		console.log("\nRutinas diarias:");
		for (const rutina in this.rutinasDiarias) {
			// No aplica para el entorno de pruebas
			if (entPrueba && rutina != "imagenDerecha") continue; // en el entorno de pruebas, sólo se debe ejecutar la rutina 'imagenDerecha'

			// Realiza la rutina
			const comienzo = Date.now();
			await this.rutinasDiarias[rutina](); // ejecuta la rutina
			const duracion = Date.now() - comienzo;
			RT_comp.finRutinasDiariasSemanales({campo: rutina, duracion}); // actualiza el archivo JSON
		}
		console.log("✅ Fin de rutinas diarias");

		// Ejecuta las rutinas semanales
		await this.gestionRutinasSemanales();

		// Fin
		return;
	},
	gestionRutinasSemanales: async function () {
		// Variables
		RT_comp.variablesSemanales();

		// Si la 'semanaUTC' actual es igual a la del archivo JSON, interrumpe la función
		if (RT_info && RT_info.semanaUTC == semanaUTC) return;

		// No aplica para el entorno de pruebas
		if (entPrueba) return;

		// Actualiza las rutinasSemanales
		console.log("\nRutinas semanales:");
		for (const rutina in this.rutinasSemanales) {
			const comienzo = Date.now();
			await this.rutinasSemanales[rutina]();
			const duracion = Date.now() - comienzo;
			RT_comp.finRutinasDiariasSemanales({campo: rutina, duracion});
		}
		console.log("✅ Fin de rutinas semanales");

		// Fin
		return;
	},

	// Rutinas
	rutinasDiarias: {
		// Gestiones diarias
		imagenDerecha: async () => {
			// Variables
			const {ImagenesDerecha: imgsYaProcs} = RT_info;
			const fechaHoy = Date.now();
			const carpImgDer = path.join(carpImgsComp, "4-ImagenDerecha");
			let fechas = [];
			let tituloNuevo;

			// Limpia el historial de ImagenesDerecha en 'globalThis'
			ImagenesDerecha = {};

			// Actualiza los títulos de la imagen derecha para cada fecha y guarda las imágenes nuevas - arranca desde 2 días atrás hasta 2 días para adelante
			for (let i = -2; i <= 2; i++) {
				// Variables
				const fechaNum = fechaHoy + unDia * i;
				const fechaArchivo = procImgDer.diaMesAnoUTC(fechaNum);

				// Arma el array de fechas
				fechas.push(fechaArchivo);

				// Obtiene los títulos ya vigentes de las 'ImagenesDerecha'
				if (imgsYaProcs && imgsYaProcs[fechaArchivo]) ImagenesDerecha[fechaArchivo] = imgsYaProcs[fechaArchivo];
				// Obtiene los títulos nuevos de las 'ImagenesDerecha' y descarga los archivos
				else {
					// Variables
					const {leyenda, entidad, id, carpeta, nombreArchivo} = await procImgDer.obtieneLaImagen(fechaNum);
					tituloNuevo = true;

					// Actualiza los datos para esa fecha
					ImagenesDerecha[fechaArchivo] = entidad && id ? {leyenda, entidad, id} : {leyenda};

					// Guarda el archivo de imagen para esa fecha
					if (carpeta) procImgDer.guardaLaImagen({carpeta, nombreArchivo, fechaArchivo});
				}
			}

			// Guarda los títulos de las imágenes nuevas
			if (tituloNuevo) await RT_comp.actualizaArchJson({datos: {ImagenesDerecha}, carpeta: carpRutsComp});

			// Borra los archivos de imagen que no se corresponden con los títulos
			RT_comp.borraLosArchsImgDerObs({carpeta: carpImgDer, fechas});

			// Fin
			return;
		},
		eliminaUsuariosSinConfirmarContrasena: async () => {
			// Variables
			const fechaDeCorte = new Date(new Date().getTime() - unDia);
			const condicion = {statusRegistro_id: mailPendValidar_id, fechaContrasena: {[Op.lt]: fechaDeCorte}};
			await baseDatos.eliminaPorCondicion("usuarios", condicion);

			// Fin
			return;
		},
		// Gestiones diarias - indicadores
		eliminaVisitasAntiguas: async () => {
			const haceUnAno = comp.fechaHora.anoMesDia(Date.now() - unAno); // tiene que ser la vida útil de los cookies
			const condicion = {fechaUltNaveg: {[Op.lt]: haceUnAno}, diasNaveg: 1};
			await baseDatos.eliminaPorCondicion("visitas", condicion);

			// Fin
			return;
		},
		cantNavegs: async () => {
			// Navegantes diarios, quitando los duplicados
			const persWebDia = await baseDatos
				.obtieneTodosPorCondicion("persWebDia", {fecha: {[Op.lt]: hoy}})
				.then((n) => n.sort((a, b) => (a.fecha < b.fecha ? -1 : 1)));
			if (!persWebDia.length) return;

			// Variables
			const primFechaDiarioNavegs = persWebDia[0].fecha;
			const ultRegHistNavegs = await baseDatos.obtienePorCondicionElUltimo("persWebDiaAcum");
			const ultFechaHistNavegs = ultRegHistNavegs && ultRegHistNavegs.fecha;

			// Si hay una inconsistencia, termina
			if (ultFechaHistNavegs && primFechaDiarioNavegs <= ultFechaHistNavegs) {
				const mensaje = primFechaDiarioNavegs == ultFechaHistNavegs ? "IGUAL" : "MENOR";
				console.log("Inconsistencia: Fecha Diaria", mensaje, "a Fecha Acumulada");
				return;
			}

			// Obtiene la fecha inicial para acumulados
			let fechaSig = ultFechaHistNavegs // condición si hay logins acums
				? procesos.sumaUnDia(ultFechaHistNavegs) // le suma un día al último registro
				: primFechaDiarioNavegs; // la fecha del primer registro

			// Loop mientras el día sea menor al actual
			while (fechaSig < hoy) {
				// Variables
				const anoMes = fechaSig.slice(0, 7);
				const navegantes = persWebDia.filter((n) => n.fecha == fechaSig);

				// Cantidad y fidelidad de navegantes
				const logins = navegantes.filter((n) => n.usuario_id).length;
				const usSinLogin = navegantes.filter((n) => !n.usuario_id && n.cliente_id.startsWith("U")).length;
				const visitas = navegantes.filter((n) => !n.usuario_id && n.cliente_id.startsWith("V")).length;

				// Guarda el resultado
				await baseDatos.agregaRegistro("persWebDiaAcum", {
					...{fecha: fechaSig, anoMes},
					...{logins, usSinLogin, visitas},
				});

				// Obtiene la fecha siguiente
				fechaSig = procesos.sumaUnDia(fechaSig);
			}

			// Elimina las 'persWebDia' anteriores
			baseDatos.eliminaPorCondicion("persWebDia", {fecha: {[Op.lt]: hoy}});

			// Fin
			return;
		},
		cantClientes: async () => {
			// Obtiene la última fecha del historial
			const ultRegHistClientes = await baseDatos.obtienePorCondicionElUltimo("persBdDiaAcum");
			const ultFechaHistClientes = ultRegHistClientes ? ultRegHistClientes.fecha : "2024-10-03";
			let fechaSig = procesos.sumaUnDia(ultFechaHistClientes); // le suma un día al último registro
			if (fechaSig >= hoy) return;

			// Obtiene los clientes
			const usuarios = baseDatos.obtieneTodos("usuarios");
			const visitas = baseDatos.obtieneTodos("visitas");
			const clientes = await Promise.all([usuarios, visitas])
				.then((n) => n.flat())
				.then((n) => n.filter((m) => m.diasNaveg))
				.then((n) => n.map((m) => ({...m, visitaCreadaEn: comp.fechaHora.anoMesDia(m.visitaCreadaEn)})));

			// Loop mientras el día sea menor al actual
			while (fechaSig < hoy) {
				// Obtiene los tipos de cliente según el día
				const anoMes = fechaSig.slice(0, 7);
				const frecPorCliente = procesos.clientes.frecPorCliente(clientes, fechaSig);

				// Guarda el resultado
				await baseDatos.agregaRegistro("persBdDiaAcum", {fecha: fechaSig, anoMes, ...frecPorCliente});

				// Obtiene la fecha siguiente
				fechaSig = procesos.sumaUnDia(fechaSig);
			}

			// Fin
			return;
		},
		clientesMensualidad: async () => {
			// Ejecuta las funciones de cada indicador
			await procesos.clientes.cantNavegsMensual();
			await procesos.clientes.cantClientesMensual();

			// Fin
			return;
		},
		// Va al final, para asegurarse que se ejecutaron todas las rutinas diarias
		actualizaFechaHoraUTCenJson: () =>
			RT_comp.actualizaArchJson({datos: RT_comp.obtieneFechaHoraUTC(), carpeta: carpRutsComp}),
	},
	rutinasSemanales: {
		actualizaSemanaUTCenJson: async () => {
			// Variables
			const {FechaUTC, HoraUTC} = RT_comp.obtieneFechaHoraUTC();
			const datos = {FechaSemUTC: FechaUTC, HoraSemUTC: HoraUTC, semanaUTC};

			// Actualiza la semana
			await RT_comp.actualizaArchJson({datos, carpeta: carpRutsComp});

			// Fin
			return;
		},
		// Rutinas semanales - Desvíos del estándar
		revisaCorrigeRclvsSinEpocaPSTyConAno: async () => {
			// Variables
			const entidades = ["personajes", "hechos"];
			const condicion = {statusRegistro_id: aprobado_id, epocaOcurrencia_id: {[Op.ne]: "pst"}};

			// Busca
			for (const entidad of entidades) {
				const ano = entidad == "personajes" ? "anoNacim" : "anoComienzo";
				await baseDatos.actualizaPorCondicion(entidad, {...condicion, [ano]: {[Op.ne]: null}}, {[ano]: null});
			}

			// Fin
			return;
		},

		// Rutinas semanales - Eliminaciones de mantenimiento
		elimImgsSinRegEnBd_Us: async () => {
			// Elimina las imágenes de "Usuarios"
			await procesos.elimImgsSinRegEnBd_Us();

			// Elimina las imágenes de "Provisorio"
			procesos.eliminaImagenesProvisorio();

			// Fin
			return;
		},
		idDeTablas: async () => {
			// Variables
			const tablas = [
				...["persWebDiaAcum", "persWebDia", "persBdDiaAcum"],
				...["navegsDia", "navegsDiaHoraAcum", "navegsDiaProdAcum", "navegsDiaRutaAcum"],
			];

			// Actualiza los valores de ID
			for (const tabla of tablas) {
				// Variables
				const registros = await baseDatos.obtieneTodos(tabla);
				let id = 1;

				// Actualiza los IDs - es crítico que sea un 'for', porque el 'forEach' no respeta el 'await'
				for (const registro of registros) {
					if (registro.id != id) await baseDatos.actualizaPorId(tabla, registro.id, {id}); // tiene que ser 'await' para no duplicar ids
					id++;
				}

				// Actualiza el próximo valor de ID
				const texto = bdNombre + "." + bd[tabla].tableName;
				await sequelize.query("ALTER TABLE " + texto + " AUTO_INCREMENT = 1;");
			}

			// Fin
			return;
		},
	},
};



