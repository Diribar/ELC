"use strict";

export default {
	elimImgsSinRegEnBd_Us: async () => {
		// Variables
		const carpeta = carpCompUs.img;

		// Obtiene los avatars que están en BD
		const avatarsEnBd = await comp.elimImgsSinRegEnBd.obtieneLosAvatarPorEntEnBd({entidad: "usuarios"});
		const nombresArchsEnBd = avatarsEnBd.map((n) => n.nombreArchivo);

		// Elimina los archivos cuyo nombre no está en BD
		comp.elimImgsSinRegEnBd.eliminaLasImagenes({carpeta, nombresArchsEnBd, avatarsEnBd});

		// Fin
		return;
	},
	eliminaImagenesProvisorio: () => {
		// Obtiene el nombre de todas las imagenes de los archivos de la carpeta
		const archivos = fs.readdirSync(carpProvisorio);

		// Rutina para borrar archivos
		for (const archivo of archivos) {
			const archImgProv = path.join(carpProvisorio, archivo);
			const fechaHora = fs.statSync(archImgProv).birthtime;
			if (fechaHora < Date.now() - unDia * 3) comp.gestionArchivos.elimina(carpProvisorio, archivo);
		}

		// Fin
		return;
	},
	clientes: {
		frecPorCliente: (registros, proximaFecha) => {
			// Quita los clientes futuros
			registros = registros.filter((n) => n.visitaCreadaEn <= proximaFecha);

			// Buena noticia - Más de 30
			let inicio = registros;
			let fin = inicio.filter((n) => n.diasNaveg <= 30);
			const masDeTreinta = inicio.length - fin.length;

			// Buena noticia - Más de 10
			inicio = fin;
			fin = inicio.filter((n) => n.diasNaveg <= 10);
			const onceTreinta = inicio.length - fin.length;

			// Problema - tres a diez
			inicio = fin;
			fin = inicio.filter((n) => n.diasNaveg < 3);
			const tresDiez = inicio.length - fin.length;

			// Problema - Uno o dos
			inicio = fin;
			const haceUnMes = comp.fechaHora.anoMesDia(new Date(proximaFecha).getTime() - unMes);
			fin = inicio.filter((n) => n.fechaUltNaveg > haceUnMes);
			const unoDos = fin.length;

			// Fin
			return {masDeTreinta, onceTreinta, tresDiez, unoDos};
		},
		cantNavegsMensual: async () => {
			// Variables
			let revisar = await baseDatos.obtieneTodos("persWebDiaAcum");
			if (!revisar.length) return;
			const anoMesUlt = revisar[revisar.length - 1].anoMes; // obtiene el añoMes del último registro
			let promedios = {};

			// Rutina
			while (true) {
				// Averigua si en el acumulado hay días de meses anteriores y que además tengan fecha
				const hallazgo = revisar.find((n) => n.anoMes < anoMesUlt && n.fecha);

				// Si no los hay, interrumpe la función
				if (!hallazgo) break;

				// Obtiene el año-mes del día más antiguo
				const anoMesAntiguo = hallazgo.anoMes;

				// Obtiene la cantidad de registros de ese año mes
				const regsParaProcesar = revisar.filter((n) => n.fecha && n.fecha.startsWith(anoMesAntiguo));

				// Obtiene los promedios
				const totales = regsParaProcesar.reduce(({logins, usSinLogin, visitas}, reg) => ({
					logins: logins + reg.logins,
					usSinLogin: usSinLogin + reg.usSinLogin,
					visitas: visitas + reg.visitas,
				}));
				const cantRegs = regsParaProcesar.length;
				for (const metodo in totales) promedios[metodo] = Math.round(totales[metodo] / cantRegs);

				// Elimina los registros de ese año-mes
				await baseDatos.eliminaPorCondicion("persWebDiaAcum", {anoMes: anoMesAntiguo});

				// Agrega un registro con los promedios
				await baseDatos.agregaRegistroIdCorrel("persWebDiaAcum", {anoMes: anoMesAntiguo, ...promedios});

				// Fin
				revisar = revisar.filter((n) => n.anoMes != anoMesAntiguo);
			}

			// Fin
			return;
		},
		cantClientesMensual: async () => {
			// Variables
			let revisar = await baseDatos.obtieneTodos("persBdDiaAcum");
			if (!revisar.length) return;
			const anoMesUlt = revisar[revisar.length - 1].anoMes;

			// Rutina
			while (true) {
				// Averigua si en el acumulado hay días de meses anteriores
				const hallazgo = revisar.find((n) => n.anoMes < anoMesUlt && n.fecha);

				// Si no los hay, interrumpe la función
				if (!hallazgo) break;

				// Obtiene el registro del último día
				const anoMesAntiguo = hallazgo.anoMes;
				const regsParaProcesar = revisar.filter((n) => n.anoMes == anoMesAntiguo);
				const regUltimo = regsParaProcesar[regsParaProcesar.length - 1];

				// Convierte el último registro del mes, en el registro a dejar quitándole la fecha
				await baseDatos.actualizaPorId("persBdDiaAcum", regUltimo.id, {fecha: null});

				// Elimina los demás registros de ese mes
				await baseDatos.eliminaPorCondicion("persBdDiaAcum", {fecha: {[Op.ne]: null}, anoMes: anoMesAntiguo});

				// Fin
				revisar = revisar.filter((n) => n.anoMes != anoMesAntiguo);
			}

			// Fin
			return;
		},
	},
	sumaUnDia: (fecha) => comp.fechaHora.anoMesDia(new Date(fecha).getTime() + unDia),
};

