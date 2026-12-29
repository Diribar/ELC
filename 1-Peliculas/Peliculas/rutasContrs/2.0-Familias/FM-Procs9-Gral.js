"use strict";

export default {
	// FM-PRL, FM-PR, Revisión
	obtieneTodosLosCamposInclude: (entidad) => {
		// Obtiene todos los campos de la familia
		const familias = comp.obtieneDesdeEntidad.familias(entidad);
		const camposFamilia = [...variables.camposRevisar[familias]];

		// Obtiene los campos include
		const camposInclude = camposFamilia.filter((n) => n.relacInclude);
		const camposEntidad = familias == "links" ? camposInclude : camposInclude.filter((n) => n[entidad] || n[familias]);

		// Genera un array con las asociaciones
		const asociaciones = camposEntidad.map((n) => n.relacInclude);

		// Fin
		return asociaciones;
	},

	// FM-PR, Prods-Agregar, Prods-RUD. RCLVs, Links, RE-Ents
	obtieneAvatar: (original, edicion) => {
		// Variables
		const carpeta = original.fuente ? "/imgsPropio/1-Productos" : "/imgsComp/2-Rclvs"; // los registros de producto tienen el campo 'fuente'
		const final = {fs: original.fuente ? carpProds.final : carpRclvs.final, src: carpeta + "/Final/"};
		const revisar = {fs: original.fuente ? carpProds.revisar : carpRclvs.revisar, src: carpeta + "/Revisar/"};
		const sinAvatar = "/imgsPropio/Avatar/Sin-Avatar.jpg";
		const {avatar} = original;

		// Obtiene el avatar original
		const orig =
			(avatar &&
				((avatar.includes("/") && avatar) || // capítulos TMDB
					(comp.gestionArchivos.existe(path.join(final.fs, avatar)) && final.src + avatar) ||
					(comp.gestionArchivos.existe(path.join(revisar.fs, avatar)) && revisar.src + avatar) ||
					sinAvatar)) ||
			sinAvatar;

		// Obtiene el avatar de la edición
		const edic =
			edicion && edicion.avatar && comp.gestionArchivos.existe(path.join(revisar.fs, edicion.avatar))
				? revisar.src + edicion.avatar
				: orig;

		// Fin
		return {orig, edic};
	},

	// FM-PR, RE-Ents
	comentario: async function (datos) {
		// Stoppers
		if (datos.codigo == "recuperar") return datos.comentario;
		if (!datos.motivo_id) return null;

		// Variables
		let comentario = datos.comentario;

		// Si el motivo es 'duplicado', genera el comentario
		if (
			datos.motivo_id == motivoDupl_id &&
			((datos.tema != "revision" && datos.codigo == "inactivar") || datos.codigo == "rechazar") // crud de inactivar, o rechazar
		) {
			const {entDupl, idDupl} = datos;
			const elLa = comp.obtieneDesdeEntidad.elLa(entDupl);
			const entidadNombre = comp.obtieneDesdeEntidad.entidadNombre(entDupl).toLowerCase();
			comentario = "con" + elLa + entidadNombre + " id " + idDupl;
		}

		// Si corresponde, lo obtiene del movimiento anterior
		if (!comentario && datos.tema == "revision" && [inactivar_id, recuperar_id].includes(datos.statusOriginal_id)) {
			const ultHist = await this.historialDeStatus.ultimoRegistro(datos.entidad, datos.id);
			if (ultHist && ultHist.comentario) comentario = ultHist.comentario;
		}

		// Quita el punto final
		if (comentario && comentario.endsWith(".")) comentario = comentario.slice(0, -1);

		// Fin
		return comentario;
	},
	// FM Vista, FM-PR, RE-Ents, this
	historialDeStatus: {
		obtiene: async function (prodRclv) {
			// Variables
			const {entidad, id: entidad_id} = prodRclv;
			const condicion = {entidad, entidad_id};
			const include = ["statusOriginal", "statusFinal", "motivo"];

			// Obtiene el historial de status
			let historialStatus = await baseDatos
				.obtieneTodosPorCondicion("statusHistorial", condicion, include)
				.then((n) => n.sort((a, b) => a.statusFinalEn - b.statusFinalEn));

			// Agrega los registros anteriores al historial
			historialStatus = this.movimsAntsAlHist({prodRclv, historialStatus});

			// Completa el historial
			historialStatus = this.revisaElHist(historialStatus);

			// Procesa los comentarios
			historialStatus = historialStatus.map((n) => {
				const llevaComentario = [inactivar_id, inactivo_id].includes(n.statusFinal_id); // sólo esos status llevan ña descripción del motivo
				const motivo = llevaComentario && n.motivo && !n.motivo.general ? n.motivo.descripcion : "";
				const comentario = motivo + (n.comentario ? (motivo ? ": " : "") + n.comentario : "");
				return {...n, comentario};
			});

			// Fin
			return this.formato(historialStatus);
		},
		movimsAntsAlHist: ({prodRclv, historialStatus}) => {
			// Variables
			const {entidad, id: entidad_id} = prodRclv;
			const {creadoPor_id, creadoEn, altaRevisadaEn, altaTermEn, statusSugeridoEn, statusRegistro_id} = prodRclv;
			const familia = comp.obtieneDesdeEntidad.familia(entidad);
			let statusOriginal_id, statusFinal_id, statusFinal, statusFinalPor_id, statusFinalEn, regHistorial;

			// 1. Agrega el primer registro con status 'creado_id'
			statusFinal_id = creado_id;
			statusFinal = FN.statusFinal(statusFinal_id);
			statusFinalPor_id = creadoPor_id;
			statusFinalEn = creadoEn;
			historialStatus.unshift({statusFinal_id, statusFinal, statusFinalPor_id, statusFinalEn});

			// 2. Acciones para el status posterior a 'creado_id'
			if (
				statusRegistro_id > creado_id &&
				(historialStatus.length == 1 || // no hay registro siguiente, porque no hay historial en BD
					historialStatus[1].statusOriginal_id != creado_id) // existe registro siguiente y comienza con un status distinto a como termina el anterior
			) {
				statusOriginal_id = creado_id;
				statusFinal_id =
					historialStatus.length > 1 // hay historial en BD
						? historialStatus[1].statusOriginal_id != creado_id || // hubo un movimiento intermedio
							historialStatus[1].statusFinal_id != inactivo_id // no se rechazó de entrada
							? familia == "producto" // no se rechazó de entrada
								? creadoAprob_id
								: aprobado_id
							: null // se rechazó de entrada
						: // cuando no hay historial en BD
							aprobados_ids.includes(statusRegistro_id)
							? // cuando el statusRegistro_id es aprobados_ids
								familia == "producto"
								? creadoAprob_id
								: aprobado_id
							: // cuando el statusRegistro_id es mayor a aprobado_id
								null;

				// Si el statusFinal_id es null, interrumpe la función
				if (!statusFinal_id) return historialStatus;
				// Si el siguiente registro en el historial no continúa del anterior, agrega el movimiento
				else {
					statusFinalEn = altaRevisadaEn;
					statusFinal = FN.statusFinal(statusFinal_id);
					regHistorial = {entidad, entidad_id, statusOriginal_id, statusFinal_id, statusFinalEn, statusFinal};
					historialStatus.splice(1, 0, regHistorial);
				}
			}

			// 3. Acciones para el status posterior a 'creadoAprob_id'
			if (
				statusRegistro_id > creadoAprob_id &&
				historialStatus[1].statusFinal_id == creadoAprob_id // el registro anterior terminó en 'creadoAprob_id'
			) {
				// Si no se completó el alta, interrumpe la función
				if (!altaTermEn) return historialStatus;

				// Averigua el 'statusFinalEn'
				statusFinalEn = altaTermEn
					? altaTermEn // si se completó el alta, esa fecha
					: historialStatus.length > 2
						? historialStatus[2].statusOriginalEn // si el historial tiene un registro siguiente, ese registro
						: statusSugeridoEn; // de lo contrario, el status del producto

				// Agrega el registro al historial
				statusOriginal_id = creadoAprob_id;
				statusFinal_id = aprobado_id;
				statusFinal = FN.statusFinal(statusFinal_id);
				regHistorial = {entidad, entidad_id, statusOriginal_id, statusFinal_id, statusFinalEn, statusFinal};
				historialStatus.splice(2, 0, regHistorial);
			}

			// Fin
			return historialStatus;
		},
		revisaElHist: (historialStatus) => {
			// Variables

			// Revisa de a uno el historial, asumiendo que no hay errores
			let contador = 1;
			while (contador <= historialStatus.length - 1) {
				// Variables
				const anterior = historialStatus[contador - 1];
				const siguiente = historialStatus[contador];

				// Si en el historial se omite un movimiento, lo agrega
				if (anterior.statusFinal_id != siguiente.statusOriginal_id) {
					const regAgregar = {
						statusOriginal_id: anterior.statusFinal_id,
						statusFinal_id: siguiente.statusOriginal_id,
						statusFinalEn: siguiente.statusOriginalEn,
						statusFinal: FN.statusFinal(siguiente.statusOriginal_id),
					};
					historialStatus.splice(contador, 0, regAgregar);
				}

				// Fin de la rutina
				contador++;
				if (contador == 10) break; // en caso que el historial sea demasiado extenso
			}

			// Fin
			return historialStatus;
		},
		formato: (historialStatus) => {
			historialStatus.forEach((reg, i) => {
				// Variables
				const {statusFinalEn} = reg;
				let fecha;
				if (statusFinalEn) {
					const dia = statusFinalEn.getDate();
					const mes = statusFinalEn.getMonth() + 1;
					const ano = String(statusFinalEn.getFullYear()).slice(-2);
					const fechaDelAno = fechasDelAno.find((n) => n.dia == dia && n.mes_id == mes);
					const fechaNombre = fechaDelAno.nombre;
					fecha = fechaNombre + "/" + ano;
				}
				const statusCodigo = reg.statusFinal.codigo;
				const statusNombre = reg.statusFinal.nombre;
				const {comentario} = reg;
				historialStatus[i] = {statusCodigo, statusNombre, fecha, comentario};
			});

			// Fin
			return historialStatus;
		},
		ultimoRegistro: async (entidad, entidad_id) => {
			// Obtiene el 'ultHist'
			const condicion = {
				entidad,
				entidad_id,
				[Op.or]: {statusOriginal_id: {[Op.gt]: aprobado_id}, statusFinal_id: {[Op.gt]: aprobado_id}},
			};
			const ultHist = await baseDatos.obtienePorCondicionElUltimo("statusHistorial", condicion, "statusFinalEn");

			// Fin
			return ultHist;
		},
	},

	// FM-PR, RE-Ents
	obtieneRegsSinProblsDeCaptura: async function (campos) {
		// Variables
		const {entidades} = campos;
		let resultados = [];

		// Obtiene los resultados
		for (const entidad of entidades) resultados.push(this.lecturaBD({entidad, ...campos}));

		// Consolida y completa la información
		resultados = await Promise.all(resultados).then((n) => n.flat());

		// Quita los comprometidos por capturas
		resultados = await this.sinProblemasDeCaptura(resultados, campos.revId);

		// Fin
		return resultados;
	},
	// this
	lecturaBD: async ({entidad, status_id, include}) => {
		// Condiciones
		const condicion = {statusRegistro_id: status_id}; // Con status según parámetro
		if (entRclvs.includes(entidad)) condicion.id = {[Op.gt]: varios_id}; // que no sea ninguno ni varios

		// Resultado
		const resultados = await baseDatos
			.obtieneTodosPorCondicion(entidad, condicion, include)
			.then((n) => n.map((m) => ({...m, entidad})));

		// Fin
		return resultados;
	},
	// this, RE, Miscelaneas
	sinProblemasDeCaptura: async function (prodsRclvs, revId) {
		// Variables
		const haceUnaHora = comp.fechaHora.nuevoHorario(-1);
		const haceDosHoras = comp.fechaHora.nuevoHorario(-2);

		// Obtiene las capturas ordenadas por fecha decreciente
		const capturas = await baseDatos.obtieneTodosConOrden("capturas", "capturadoEn", true);

		// Flitra según los criterios de captura
		prodsRclvs = prodsRclvs.filter((prodRclv) => {
			// Restricciones si está recién creado
			if (
				prodRclv.statusRegistro_id == creado_id && // está en status 'creado'
				![revId, usAutom_id].includes(prodRclv.creadoPor_id) && // no fue creado por el usuario ni en forma automática
				prodRclv.statusSugeridoEn > haceUnaHora // fue creado hace menos de una hora
			)
				return false;

			// Sin captura vigente
			const capturaProdRclv = capturas.filter((m) => m.entidad == prodRclv.entidad && m.entidad_id == prodRclv.id);
			if (
				!capturaProdRclv.length || // no está capturado
				capturaProdRclv[0].capturadoEn < haceDosHoras // la captura más reciente fue hace más de dos horas
			)
				return true;

			// Con captura activa
			const activa = capturaProdRclv.find((m) => m.activa);
			if (
				activa && // existe una captura activa
				((activa.capturadoPor_id == revId && activa.capturadoEn > haceUnaHora) || // fue hecha por este usuario, hace menos de una hora
					(activa.capturadoPor_id != revId && activa.capturadoEn < haceUnaHora)) // fue hecha por otro usuario, hace más de una hora
			)
				return true;

			// Sin captura activa
			const esteUsuario = capturaProdRclv.find((m) => m.capturadoPor_id == revId);
			if (
				!activa && // sin captura activa
				(!esteUsuario || // sin captura por este usuario
					esteUsuario.capturadoEn > haceUnaHora) // con captura de este usuario hace menos de una hora
			)
				return true;

			// Fin
			return false;
		});

		// Fin
		return prodsRclvs;
	},

	actualizaSolapam: async () => {
		// Variables
		const espera = [];

		// Actualiza tablas
		espera.push(baseDatos.actualizaTodos("epocasDelAno", {solapamiento: false}));
		espera.push(baseDatos.actualizaTodos("fechasDelAno", {epocaDelAno_id: 1}));
		await Promise.all(espera);

		// Obtiene tablas
		let epocasDelAno = baseDatos.obtieneTodosPorCondicion("epocasDelAno", {diasDeDuracion: {[Op.ne]: null}});
		let fechasDelAnoSolap = baseDatos.obtieneTodos("fechasDelAno");
		[epocasDelAno, fechasDelAnoSolap] = await Promise.all([epocasDelAno, fechasDelAnoSolap]);

		// Rutina para cada registro de epocaDelAno
		for (const epocaDelAno of epocasDelAno) {
			// Variables
			const {id: epocaDelAno_id, anoFM} = epocaDelAno;
			let restar = 0;
			let solapamiento;

			// Revisa si en algún día hay solapamiento
			for (let i = 0; i < epocaDelAno.diasDeDuracion; i++) {
				// Si se completó el año, lo resta
				if (!restar && epocaDelAno.fechaDelAno_id + i > 366) restar = 366;

				// Se fija si la 'fechaDelAno' tiene un valor trivial para 'epocaDelAno_id'
				const indice = epocaDelAno.fechaDelAno_id - 1 + i - restar; // se resta '1' porque el id tiene esa diferencia con el índice del array
				const fechaDelAno = fechasDelAnoSolap[indice];
				fechaDelAno.epocaDelAno_id == ninguno_id
					? (fechasDelAnoSolap[indice] = {...fechaDelAno, epocaDelAno_id: epocaDelAno.id}) // en caso positivo le asigna el id de la epocaDelAno
					: (solapamiento = true); // en caso negativo no lo completa, y le asigna 'true' a 'solapamiento de 'epocaDelAno'
			}

			// Si corresponde, actualiza el solapamiento en la tabla - es crítico su 'await'
			if (solapamiento) espera.push(baseDatos.actualizaPorId("epocasDelAno", epocaDelAno.id, {solapamiento: true}));

			// Actualiza la tabla 'fechasDelAno'
			const IDs = fechasDelAnoSolap.filter((n) => n.epocaDelAno_id == epocaDelAno.id).map((n) => n.id); // obtiene los IDs de las fechas de la epocaDelAno
			if (IDs.length) espera.push(baseDatos.actualizaPorId("fechasDelAno", IDs, {epocaDelAno_id, anoFM})); // actualiza los registros de esos IDs
		}
		await Promise.all(espera);

		// Actualiza la variable 'fechasDelAno'
		fechasDelAno = await baseDatos.obtieneTodos("fechasDelAno", "epocaDelAno");

		// Fin
		return;
	},

	// FM-Validar, RCLV-Validar, LK-Validar
	cartelRepetido: function (datos) {
		// Variables
		const {entidad, id} = datos;
		const entidadNombre = (datos.entidadNombre || comp.obtieneDesdeEntidad.entidadNombre(entidad)).toLowerCase(); // la primera opción es para links
		const siglaFam = comp.obtieneDesdeEntidad.siglaFam(entidad);

		// 1. Inicio
		const ea = ["capitulos", "links"].includes(entidad) ? "e" : "a";
		const inicio = "Est" + ea + " ";

		// 2. Anchor
		const link = "/" + entidad + "/detalle/" + siglaFam + "/?id=" + id;
		const entidadHTML = "<u><b>" + entidadNombre + "</b></u>";
		const anchor = " <a href='" + link + "' target='_blank' tabindex='-1'> " + entidadHTML + "</a>";

		// 3. Final
		const final = " ya se encuentra en nuestra base de datos";

		// Fin
		return inicio + anchor + final;
	},

	// Middlewares, FM-Crud, FM-PR, Rutinas
	nombresPosibles: (registro) => registro.nombreCastellano || registro.nombreOriginal || registro.nombre || null,
};

// Funciones
const FN = {
	statusFinal: (statusFinal_id) => {
		const {nombre} = statusRegistros.find((n) => n.id == statusFinal_id);
		const {codigo} = statusRegistros.find((n) => n.id == statusFinal_id);
		return {nombre, codigo};
	},
};
