"use strict";

window.addEventListener("load", async () => {
	// Campos en común
	DOM = {
		// Variables generales
		form: document.querySelector("form"),
		botonSubmit: document.querySelector(".iconos button[type=submit]"),

		// Variables de errores
		iconosOK: document.querySelectorAll("form .OK .fa-circle-check"),
		iconosError: document.querySelectorAll("form .OK .fa-circle-xmark"),
		mensajesError: document.querySelectorAll("form .OK .mensajeError"),

		// Primera columna - Nombre
		camposNombre: document.querySelectorAll("form #sectorNombre .input"),
		nombre: document.querySelector("form .input[name=nombre]"),
		nombreAltern: document.querySelector("form input[name=nombreAltern]"),

		// Primera columna - Fecha
		camposFecha: document.querySelectorAll("form #sectorFecha .input"),
		tipoFecha: document.querySelector("form .input[name=tipoFecha]"),
		mesDia: document.querySelector("form #sectorFecha #mesDia"),
		mes_id: document.querySelector("form .input[name='mes_id']"),
		dia: document.querySelector("form .input[name='dia']"),
		anoFM: document.querySelector("form .input[name='anoFM']"),
		linksClick: document.querySelectorAll("form #sectorFecha .links"),
		diasDeDuracion: document.querySelector("form .input[name='diasDeDuracion']"),

		// Primera columna - Fecha comentarios móvil
		sectorContadorMovil: document.querySelector("form #dataEntry #sectorFecha .caracteres"),
		contadorMovil: document.querySelector("form #dataEntry #sectorFecha .caracteres span"),
		comentarioMovil: document.querySelector("form .input[name='comentarioMovil']"),

		// Primera columna - Fecha comentarios duración
		contadorDuracion: document.querySelector("form #dataEntry #diasDeDuracion .caracteres span"),
		comentarioDuracion: document.querySelector("form .input[name='comentarioDuracion']"),

		// Primera columna - País
		pais_id: document.querySelector("form .input[name=pais_id]"),

		// Segunda columna
		posiblesRepetidos: document.querySelector("form #posiblesRepetidos"),
		generos_id: document.querySelectorAll("form input[name=genero_id]"),
		plural_id: document.querySelector("form input[name=plural_id]"),
		carpetaAvatars: document.querySelector("form .input[name=carpetaAvatars]"),
		prioridad_id: document.querySelector("form .input[name=prioridad_id]"),

		// Avatar
		imgAvatar: document.querySelector("form #imgDerecha img#imgAvatar"),
		inputAvatar: document.querySelector("form #imgDerecha .input[name=avatar]"),
		buscaImgsGoogle: document.querySelector("form #imgDerecha .agregados a"),
	};
	// Época de ocurrencia
	DOM = {
		...DOM,
		camposEpoca: document.querySelectorAll("form #sectorEpoca .input"),
		ano: document.querySelector("form input[name=" + anoTipo + "]"),
	};
	// Sector Leyenda
	DOM = {
		...DOM,
		sectorLeyenda: document.querySelector("form #sectorLeyenda"),

		// hoyEstamos_id
		hoyEstamos_id: document.querySelector("form select.input[name=hoyEstamos_id]"),
		hoyEstamos_idDefault: document.querySelector("form select.input[name=hoyEstamos_id] option"), // elige la primera

		// leyNombre
		leyNombre: document.querySelector("form select.input[name=leyNombre]"),
		leyNombreDefault: document.querySelector("form select.input[name=leyNombre] option"),
		leyNombreFijo: document.querySelector("form #leyNombre"),
	};
	v = {
		// Campos por sector
		camposNombre: Array.from(DOM.camposNombre).map((n) => n.name),
		camposFecha: Array.from(DOM.camposFecha).map((n) => n.name),
		camposEpoca: Array.from(DOM.camposEpoca).map((n) => n.name),

		// Otros
		camposError: Array.from(DOM.iconosError).map((n) => n.parentElement.id),
		avatarInicial: document.querySelector("#imgDerecha #imgAvatar").src,
		genero_id: FN_aux.opcElegida(DOM.generos_id),
		...(await fetch(rutas.datosIniciales).then((n) => n.json())),
	};
	v.camposConImpactoEnLeyenda = [
		...v.camposNombre,
		...["tipoFecha", "genero_id", "plural_id", "canon_id", "rolIglesia_id", "religion_id"],
	];
	v.hoyEstamos = v.hoyEstamos.filter((n) => !n.entidad || n.entidad == entidad);
	linksUrl.push(v.buscaImgsGoogle.pre);
	if (personajes || hechos) {
		// sectorRCLIC
		DOM = {
			...DOM,
			epocasOcurrencia_id: document.querySelectorAll("form input[name=epocaOcurrencia_id]"),
			inputsRCLIC: document.querySelectorAll("form #sectorRCLIC .input"),
			religion_ids: document.querySelectorAll("form #sectorRCLIC input[name=religion_id]"), // sólo para personajes
			religionCar: document.querySelector("form #sectorRCLIC input[name='religion_id'][value='CFC']"), // sólo para personajes
			soloCfc: document.querySelectorAll("form #sectorRCLIC input[name=soloCfc]"), // sólo para hechos
			preguntasRCLIC: document.querySelector("form #sectorRCLIC #preguntasRCLIC"),
		};
		// preguntasRCLIC
		DOM = {
			...DOM,
			preguntasInputs: DOM.preguntasRCLIC.querySelectorAll(".input"),
			ama: DOM.preguntasRCLIC.querySelectorAll("input[name=ama]"), // equivalente a 'preguntasInputs'

			// Sector Rol en la Iglesia
			sectorRolIgl: DOM.preguntasRCLIC.querySelector("#sectorRolIgl"),
			rolIglesia_id: DOM.preguntasRCLIC.querySelector("#sectorRolIgl select[name=rolIglesia_id]"),
			rolIglesiaDefault: DOM.preguntasRCLIC.querySelector("#sectorRolIgl select[name=rolIglesia_id] option"),

			// Sector Proceso de Canonización
			sectorCanon: DOM.preguntasRCLIC.querySelector("#sectorCanon"),
			canon_id: DOM.preguntasRCLIC.querySelector("#sectorCanon select[name=canon_id]"),
			canonDefault: DOM.preguntasRCLIC.querySelector("#sectorCanon select[name=canon_id] option"),

			// Sector Aparición Mariana
			sectorApMar: DOM.preguntasRCLIC.querySelector("#sectorApMar"),
			apMar_id: DOM.preguntasRCLIC.querySelector("#sectorApMar select[name=apMar_id]"),
		};
		// Variables compartidas
		v.camposRCLIC = Array.from(DOM.inputsRCLIC).map((n) => n.name);

		// Variables para personajes
		if (personajes) v.prefijos = await fetch(rutas.prefijos).then((n) => n.json());
	}
	if (epocasDelAno) {
		DOM.dias_del_ano_Fila = document.querySelectorAll("form #calendario tr");
		DOM.dias_del_ano_Dia = document.querySelectorAll("form #calendario tr td:first-child");
		DOM.dias_del_ano_Rclv = document.querySelectorAll("form #calendario tr td:nth-child(2)");
		DOM.marcoCalendario = document.querySelector("form #calendario");
		DOM.tablaCalendario = document.querySelector("form #calendario table");
		v.fechasDelAno = Array.from(DOM.dias_del_ano_Dia).map((n) => n.innerHTML);
	}

	// Funciones
	const FN = {
		startUp: async function (muestraErrores) {
			// Valida Nombre
			if (DOM.nombre.value || (muestraErrores && errores.nombre === undefined)) await this.validacs.nombre();

			// Valida Fechas
			if (
				DOM.tipoFecha.value == "SF" ||
				(DOM.mes_id.value && DOM.dia.value) ||
				(muestraErrores && errores.fecha === undefined)
			)
				await this.validacs.fecha(); // Valida el sector Fechas

			// Valida país
			if ((personajes || hechos) && (DOM.pais_id.value || (muestraErrores && errores.pais_id === undefined)))
				await this.validacs.pais();

			// Valida repetido
			if (OK.fecha) await this.impactos[epocasDelAno ? "enEpocaDelAno" : "enPosiblesRepetidos"]();
			FN.validacs.repetido();

			// Valida Genero
			if (FN_aux.opcElegida(DOM.generos_id) || (muestraErrores && errores.genero_id === undefined))
				await this.validacs.genero();

			// Valida Carpeta Avatars
			if (DOM.carpetaAvatars && (DOM.carpetaAvatars.value || (muestraErrores && errores.carpetaAvatars === undefined)))
				await this.validacs.carpetaAvatars();

			// Valida Prioridad
			if (DOM.prioridad_id && (DOM.prioridad_id.value || (muestraErrores && errores.prioridad_id === undefined)))
				await this.validacs.prioridad();

			// Valida época de ocurrencia
			if (
				DOM.epocasOcurrencia_id &&
				(FN_aux.opcElegida(DOM.epocasOcurrencia_id) || (muestraErrores && errores.epocaOcurrencia === undefined))
			)
				await this.validacs.epocaOcurrencia();

			// Valida RCLIC
			if (
				(personajes && FN_aux.opcElegida(DOM.religion_ids)) ||
				(hechos && FN_aux.opcElegida(DOM.soloCfc)) ||
				(muestraErrores && (personajes || hechos) && errores.RCLIC === undefined)
			)
				await this.validacs.RCLIC[entidad]();

			// Valida SectorLeyenda
			if (
				(DOM.hoyEstamos_id && (muestraErrores || DOM.hoyEstamos_id.value)) ||
				(DOM.leyNombre && (muestraErrores || DOM.leyNombre.value))
			)
				await this.validacs.leyenda();

			// Valida Avatar
			errores.avatar = errores.avatar || false;
			OK.avatar = !errores.avatar;
			if (muestraErrores) DOM.iconosOK[0].classList.remove("ocultaAvatar");

			// Impactos
			if (DOM.nombre.value && OK.nombre) this.impactos.enLogos();
			if (DOM.nombre.value && OK.nombre) this.impactos.enHrefAvatar();
			if (DOM.tipoFecha.value && DOM.tipoFecha.value != "SF" && DOM.mes_id.value) this.impactos.enDiasDelMes();
			// if (FN_aux.opcElegida(DOM.generos_id)) await this.impactos.provocadosPorGenero();
			if (DOM.epocasOcurrencia_id && FN_aux.opcElegida(DOM.epocasOcurrencia_id)) await this.impactos.enApMar();
			if (DOM.hoyEstamos_id && DOM.hoyEstamos_id.value) await this.impactos.enAnchoLeyenda("hoyEstamos_id");
			if (DOM.leyNombre && DOM.leyNombre.value) await this.impactos.enAnchoLeyenda("leyNombre");

			// Acciones finales
			this.validacs.muestraErroresOK();
			this.validacs.botonSubmit();

			// Fin
			return;
		},
		impactos: {
			enLogos: () => {
				if (OK.nombre) DOM.linksClick.forEach((link, i) => (link.href = linksUrl[i] + DOM.nombre.value));
				else for (const link of DOM.linksClick) link.href = "";
				return;
			},
			enHrefAvatar: () => {
				if (OK.nombre) DOM.buscaImgsGoogle.href = v.buscaImgsGoogle.pre + DOM.nombre.value + v.buscaImgsGoogle.post;
				else DOM.buscaImgsGoogle.href = "";
				return;
			},
			enDiasDelMes: () => {
				// Aplica cambios en los días 30 y 31
				const mes = DOM.mes_id.value;
				const dia30 = document.querySelector("select[name=dia] option[value='30']");
				const dia31 = document.querySelector("select[name=dia] option[value='31']");

				// Revisar para febrero
				if (mes == 2) {
					dia30.classList.add("ocultar");
					dia31.classList.add("ocultar");
					if (DOM.dia.value > 29) DOM.dia.value = "";
				} else {
					// Revisar para los demás meses de 30 días
					dia30.classList.remove("ocultar");
					if (mes == 4 || mes == 6 || mes == 9 || mes == 11) {
						dia31.classList.add("ocultar");
						if (DOM.dia.value > 30) DOM.dia.value = "";
					} else dia31.classList.remove("ocultar");
				}

				// Fin
				return;
			},
			enPosiblesRepetidos: async () => {
				// Si no existe el sector, interrumpe la función
				if (!DOM.posiblesRepetidos) return;

				// Variables
				let casos = [];

				if (DOM.tipoFecha.value != "SF") {
					// Obtiene los casos con esa fecha
					// 1. Obtiene los parámetros
					let params = "?entidad=" + entidad;
					if (id) params += "&id=" + id;
					params += "&mes_id=" + DOM.mes_id.value + "&dia=" + DOM.dia.value;
					// 2. Busca otros casos con esa fecha
					casos = await fetch(rutas.registrosConEsaFecha + params).then((n) => n.json());
				}

				// Si no hay otros casos, mensaje de "No hay otros casos"
				if (!casos.length) {
					DOM.posiblesRepetidos.innerHTML = "¡No hay otros casos!";
					DOM.posiblesRepetidos.classList.add("sinCasos");
				}
				// Si hay otros casos, los muestra
				else {
					DOM.posiblesRepetidos.innerHTML = "";
					DOM.posiblesRepetidos.classList.remove("sinCasos");
					casos.forEach((caso, i) => {
						// Crear el input
						let input = document.createElement("input");
						input.id = "caso" + i;
						input.type = "checkbox";
						input.name = "repetido";
						input.checked = true;
						// Crear la label
						let texto = document.createTextNode(caso);
						let label = document.createElement("label");
						label.appendChild(texto);
						label.htmlFor = "caso" + i;
						// Crear el 'li'
						let li = document.createElement("li");
						li.appendChild(input);
						li.appendChild(label);
						DOM.posiblesRepetidos.appendChild(li);
					});
				}

				// Fin
				return;
			},
			enEpocaDelAno: () => {
				// Variables
				const dia = DOM.dia.value;
				const mes_id = DOM.mes_id.value;
				const diasDeDuracion = parseInt(DOM.diasDeDuracion.value);

				// Si la información está incompleta/incorrecta, sale de la función
				if (!mes_id || !dia) return;
				if (mes_id < 1 || mes_id > 12) return;
				if (!diasDeDuracion || diasDeDuracion < 2 || diasDeDuracion > 366) return;

				// Obtiene la fecha de inicio
				const mes = mesesAbrev[mes_id - 1];
				const fechaInicio = dia + "/" + mes;

				// Obtiene los ID de inicio y de fin
				const idInicio = v.fechasDelAno.indexOf(fechaInicio);
				if (idInicio < 0) return;
				let idFin = idInicio + diasDeDuracion - 1; // resta uno para contar bien
				if (idFin > 365) idFin -= 366;

				// Actualiza el color de todos los días del año
				for (let i = 0; i < DOM.dias_del_ano_Fila.length; i++) {
					let ninguno = DOM.dias_del_ano_Rclv[i].innerHTML == "Ninguno";
					let siMismo = DOM.dias_del_ano_Rclv[i].innerHTML == DOM.nombre.value;
					let color =
						(idInicio < idFin && (i < idInicio || i > idFin)) || // el evento ocurre todo en el mismo año, e 'i' está fuera del rango
						(idFin < i && i < idInicio) // ocurre en más de un año, e 'i' está fuera del rango
							? "white"
							: "var(--" + (ninguno || siMismo ? "verde" : "rojo") + "-claro)";
					DOM.dias_del_ano_Fila[i].style = "background:" + color;
				}

				// Centra el día 'desde'
				const porcentajeCalendario = idInicio / 365;
				const alturaMarco = DOM.marcoCalendario.offsetHeight;
				const alturaCalendario = DOM.tablaCalendario.offsetHeight;
				const traslado = alturaCalendario * porcentajeCalendario - alturaMarco / 2;
				DOM.marcoCalendario.scrollTop = traslado + DOM.dias_del_ano_Fila[0].offsetHeight * 1.5;

				// Fin
				return;
			},
			provocadosPorGenero: async function () {
				// Obtiene el genero_id
				FN_aux.obtieneGenero_id();
				if (!v.genero_id) return;

				// Impactos en campos RCLIC exclusivos de personajes
				if (personajes) {
					this.enRolIglesiaProcCanon(DOM.rolIglesia_id, v.rolesIglesia, DOM.rolIglesiaDefault);
					this.enRolIglesiaProcCanon(DOM.canon_id, v.canons, DOM.canonDefault);
					this.enOpcsLeyenda("leyNombre");
				}

				// Impactos en 'hoyEstamos'
				await this.enOpcsLeyenda("hoyEstamos_id");

				// Fin
				return;
			},
			enRolIglesiaProcCanon: (select, opciones, opcionDefault) => {
				// Variables
				opciones = opciones.filter((n) => n[v.genero_id]);

				// Limpia el select
				const selectedValue_id = select.value;
				select.innerHTML = "";
				select.appendChild(opcionDefault);

				// Agrega las opciones válidas para el género
				for (const opcion of opciones) {
					// Crea la opción
					const option = document.createElement("option");
					option.value = opcion.id;
					option.selected = opcion.id == selectedValue_id;
					option.innerText = opcion[v.genero_id];

					// Agrega la opción
					select.appendChild(option);
				}

				// Fin
				return;
			},
			enApMar: async () => {
				// Variables
				const epocaOcurrencia_id = FN_aux.opcElegida(DOM.epocasOcurrencia_id);
				const ano = FN_aux.ano(DOM.ano.value);
				const ocultar = entidad == "personajes" ? "invisible" : "ocultar";

				// Muestra/oculta sectorApMar, dependiendo de la 'epocaOcurrencia_id' y el 'año'
				DOM.sectorApMar.classList[epocaOcurrencia_id == "pst" && ano > 1100 ? "remove" : "add"](ocultar);

				// Fin
				return;
			},
			enOpcsLeyenda: async function (sector) {
				// Si no existe el sector, interrumpe la función
				if (!DOM[sector]) return; // hoyEstamos, leyNombre

				// Variables
				const opcionElegidaValor = document.querySelector("form .input[name=" + sector + "] option:checked").value;
				let opciones = [];

				// Opciones para hoyEstamos
				if (sector == "hoyEstamos_id")
					opciones = v.hoyEstamos.filter((n) => !n.genero_id || (v.genero_id && n.genero_id == v.genero_id));
				// Opciones para leyNombre
				else if (sector == "leyNombre" && DOM.nombre.value) {
					// Acciones que frenan la función
					FN_aux.obtieneGenero_id();
					if (!DOM.nombre.value || !v.genero_id) return;

					// Obtiene la info - nombre, genero_id, canon_id
					let info = "&nombre=" + DOM.nombre.value + "&genero_id=" + v.genero_id;
					if (DOM.nombreAltern) info += "&nombreAltern=" + DOM.nombreAltern.value;
					if (DOM.religionCar && DOM.religionCar.checked) {
						if (DOM.rolIglesia_id) info += "&rolIglesia_id=" + DOM.rolIglesia_id.value;
						if (DOM.canon_id) info += "&canon_id=" + DOM.canon_id.value;
					}

					// Obtiene la opciones
					opciones = await fetch(rutas.obtieneLeyNombre + info).then((n) => n.json());
				}

				// Reinicia el select
				DOM[sector].innerHTML = "";
				DOM[sector].appendChild(DOM[sector + "Default"]);

				// Agrega las opciones
				for (const opcion of opciones) {
					// Crea la opción
					const option = document.createElement("option");
					option.value = typeof opcion == "string" ? opcion : opcion.id;
					option.innerText = typeof opcion == "string" ? opcion : opcion.nombre;

					// Agrega la opción
					DOM[sector].appendChild(option);
				}

				// Selecciona la opción original
				const opcionesValor = Array.from(DOM[sector]).map((n) => n.value);
				const indice = opcionesValor.indexOf(opcionElegidaValor);
				if (indice == -1) return;
				DOM[sector].selectedIndex = indice;

				// Corrige el ancho
				this.enAnchoLeyenda(sector);

				// Fin
				return;
			},
			enAnchoLeyenda: (sector) => {
				// Variables
				const opcElegida = document.querySelector("form .input[name=" + sector + "] option:checked");
				const ancho = opcElegida.innerText.length;

				// Ajusta el ancho del select
				DOM[sector].style.width = 1 * 2 + ancho * 7 + "px";

				// Fin
				return;
			},
		},
		validacs: {
			nombre: async () => {
				// Variables
				let params = "nombre";
				params += "&nombre=" + encodeURIComponent(DOM.nombre.value);
				if (DOM.nombreAltern && DOM.nombreAltern.value)
					params += "&nombreAltern=" + encodeURIComponent(DOM.nombreAltern.value);
				params += "&entidad=" + entidad;
				if (id) params += "&id=" + id;

				// Le agrega lo referido a la aparición mariana
				if (hechos) {
					const soloCfc = FN_aux.opcElegida(DOM.soloCfc);
					const epocaOcurrencia_id = FN_aux.opcElegida(DOM.epocasOcurrencia_id);
					const ano = FN_aux.ano(DOM.ano.value);
					const ama = FN_aux.opcElegida(DOM.ama);
					if (soloCfc == 1 && epocaOcurrencia_id == "pst" && ano > 1100 && ama == 1) params += "&ama=1";
				}

				// Averigua los errores
				errores.nombre = await fetch(rutas.validacion + params).then((n) => n.json());
				OK.nombre = !errores.nombre;

				// Fin
				return;
			},
			fecha: async () => {
				// Sin fecha
				if (DOM.tipoFecha.value == "SF") {
					// Validación de fecha
					errores.fecha = false;

					// Validación de leyenda
					errores.leyenda = false;
					OK.leyenda = true;
				}
				// Si se conoce la fecha...
				else {
					// Obtiene los datos de los campos
					let params = "fecha";
					params += "&entidad=" + entidad;
					for (const campoFecha of DOM.camposFecha) params += "&" + campoFecha.name + "=" + campoFecha.value;

					// Averigua si hay un error con la fecha
					errores.fecha = await fetch(rutas.validacion + params).then((n) => n.json());
				}

				// OK vigencia
				OK.fecha = !errores.fecha;

				// Fin
				return;
			},
			pais: async () => {
				// Variables
				let params = "pais";
				params += "&pais_id=" + DOM.pais_id.value;
				params += "&entidad=" + entidad;

				// OK y Errores
				errores.pais_id = await fetch(rutas.validacion + params).then((n) => n.json());
				OK.pais_id = !errores.pais_id;

				// Fin
				return;
			},
			repetido: () => {
				// Criterios para no analizar repetidos
				if (!DOM.posiblesRepetidos) return;
				else if (errores.fecha || DOM.tipoFecha.value == "SF") errores.repetidos = false;
				else {
					const casos = document.querySelectorAll("#posiblesRepetidos li input");
					errores.repetidos = Array.from(casos).some((n) => n.checked) ? cartelDuplicado : "";
				}

				// OK
				OK.repetidos = !errores.repetidos;

				// Fin
				return;
			},
			genero: async () => {
				// Variables
				let params = "genero";
				params += "&genero_id=" + (v.genero_id || ""); // tiene que ser escrito así, para que no quede el texto 'undefined'

				// OK y Errores
				errores.genero_id = await fetch(rutas.validacion + params).then((n) => n.json());
				OK.genero_id = !errores.genero_id;

				// Fin
				return;
			},
			carpetaAvatars: async () => {
				// Variables
				let params = "carpetaAvatars";
				params += "&carpetaAvatars=" + DOM.carpetaAvatars.value;

				// OK y Errores
				errores.carpetaAvatars = await fetch(rutas.validacion + params).then((n) => n.json());
				OK.carpetaAvatars = !errores.carpetaAvatars;

				// Fin
				return;
			},
			prioridad: async () => {
				// Variables
				let params = "prioridad";
				params += "&prioridad_id=" + DOM.prioridad_id.value;

				// OK y Errores
				errores.prioridad_id = await fetch(rutas.validacion + params).then((n) => n.json());
				OK.prioridad_id = !errores.prioridad_id;

				// Fin
				return;
			},
			epocaOcurrencia: async () => {
				// Variables
				const epocaOcurrencia_id = FN_aux.opcElegida(DOM.epocasOcurrencia_id);
				let params = "epocaOcurrencia";
				params += "&entidad=" + entidad;
				params += "&epocaOcurrencia_id=" + epocaOcurrencia_id;

				// Agrega los demás parámetros
				if (epocaOcurrencia_id == "pst") params += "&" + anoTipo + "=" + FN_aux.ano(DOM.ano.value);

				// OK y Errores
				errores.epocaOcurrencia = await fetch(rutas.validacion + params).then((n) => n.json());
				OK.epocaOcurrencia = !errores.epocaOcurrencia;

				// Fin
				return;
			},
			RCLIC: {
				personajes: async () => {
					// Variables
					const religion_id = FN_aux.opcElegida(DOM.religion_ids);
					let params = "RCLIC_personajes";
					params += "&religion_id=" + religion_id;

					// Validaciones particulares de CFC
					if (religion_id == "CFC") {
						// Obtiene los valores de los preguntasInputs
						params += "&genero_id=" + v.genero_id;
						if (v.genero_id) {
							// Agrega los datos de CFC
							for (const campo of DOM.preguntasInputs)
								if (campo.value) params += "&" + campo.name + "=" + campo.value;

							// Agrega la epocaOcurrencia_id
							const epocaOcurrencia_id = FN_aux.opcElegida(DOM.epocasOcurrencia_id);
							params += "&epocaOcurrencia_id=" + epocaOcurrencia_id;

							// Acciones si la epocaOcurrencia_id es 'pst'
							if (epocaOcurrencia_id == "pst") {
								// Agrega el año
								const ano = FN_aux.ano(DOM.ano.value);
								params += "&anoNacim=" + ano;

								// Agrega lo referido a la aparición mariana
								if (ano > 1100) params += "&apMar_id=" + FN_aux.opcElegida(DOM.apMar_id);
							}
						}
					}

					// OK y Errores
					errores.RCLIC = await fetch(rutas.validacion + params).then((n) => n.json());
					OK.RCLIC = !errores.RCLIC;

					// Fin
					return;
				},
				hechos: async () => {
					// Variables
					const soloCfc = FN_aux.opcElegida(DOM.soloCfc);
					let params = "RCLIC_hechos";

					// Obtiene el 'soloCfc'
					params += "&soloCfc=" + soloCfc;

					if (soloCfc == 1) {
						// Agrega los datos de epocaOcurrencia_id y año
						const epocaOcurrencia_id = FN_aux.opcElegida(DOM.epocasOcurrencia_id);
						params += "&epocaOcurrencia_id=" + epocaOcurrencia_id;

						if (epocaOcurrencia_id == "pst") {
							// Agrega el año
							const ano = FN_aux.ano(DOM.ano.value);
							params += "&anoComienzo=" + ano;

							// Agrega lo referido a la aparición mariana
							if (ano > 1100) params += "&ama=" + FN_aux.opcElegida(DOM.ama);
						}
					}

					// OK y Errores
					errores.RCLIC = await fetch(rutas.validacion + params).then((n) => n.json());
					OK.RCLIC = !errores.RCLIC;

					// Fin
					return;
				},
			},
			leyenda: async () => {
				// No corresponde validar
				const display = DOM.sectorLeyenda ? window.getComputedStyle(DOM.sectorLeyenda).display : "none";
				if (display == "none") {
					errores.leyenda = "";
					OK.leyenda = true;
					return;
				}

				// Arma los parámetros
				let params = "leyenda";
				params += "&entidad=" + entidad;
				if (DOM.hoyEstamos_id) params += "&hoyEstamos_id=" + DOM.hoyEstamos_id.value;
				if (DOM.leyNombre) params += "&leyNombre=" + DOM.leyNombre.value;

				// Errores
				errores.leyenda = await fetch(rutas.validacion + params).then((n) => n.json());

				// OK
				OK.leyenda = !errores.leyenda;

				// Fin
				return;
			},
			avatar: async () => {
				// Variables
				let params = "&avatar=" + encodeURIComponent(DOM.inputAvatar.value);
				params += "&imgOpcional=SI";
				if (DOM.inputAvatar.value) {
					params += "&esImagen=" + (v.esImagen ? "SI" : "NO");
					params += "&tamano=" + DOM.inputAvatar.files[0].size;
				}

				// Averigua los errores
				errores.avatar = await fetch(rutas.validacion + "avatar" + params).then((n) => n.json());
				OK.avatar = !errores.avatar;

				// Fin
				return;
			},
			muestraErroresOK: () => {
				v.camposError.forEach((campoError, i) => {
					DOM.iconosOK[i].classList[OK[campoError] ? "remove" : "add"]("ocultar");
					DOM.iconosError[i].classList[errores[campoError] ? "remove" : "add"]("ocultar");
					DOM.mensajesError[i].innerHTML = errores[campoError] || "";
				});
				return;
			},
			botonSubmit: () => {
				// Variables
				const resultado = Object.values(OK);
				const resultadosTrue = resultado.length && resultado.every((n) => !!n);
				const activa = resultadosTrue && resultado.length == v.camposError.length;

				// Activa/Inactiva
				DOM.botonSubmit.classList[activa ? "remove" : "add"]("inactivo");

				// Fin
				return;
			},
		},
		actualizaVarios: async function () {
			await this.validacs.avatar();
			this.validacs.muestraErroresOK();
			this.validacs.botonSubmit();
		},
	};

	// Eventos
	DOM.form.addEventListener("input", async (e) => {
		// Variables
		const campo = e.target.name;
		if (!DOM[campo]) return;
		const escritura = campo == "nombre" || campo == "nombreAltern" || campo.startsWith("comentario");

		// Validaciones estándar y obtiene el valor
		amplio.input(e);
		let valor = e.target.value;

		// Acciones si se cambia un texto
		if (escritura) {
			// Variables
			const largoMaximo =
				((campo == "nombreAltern" || (campo == "nombre" && !hechos && !eventos)) && 35) ||
				(campo == "nombre" && 45) ||
				(campo.startsWith("comentario") && 70);

			// Si se cambia el nombre, quita el prefijo 'San'
			if (campo == "nombre" && personajes)
				for (const prefijo of v.prefijos)
					if (valor.startsWith(prefijo + " ")) {
						valor = valor.slice(prefijo.length + 1);
						break;
					}

			// Quita los caracteres que exceden el largo permitido
			if (largoMaximo && valor.length > largoMaximo) valor = valor.slice(0, largoMaximo);

			// Si se cambia un 'textarea', actualiza el contador
			if (campo == "comentarioMovil") DOM.contadorMovil.innerHTML = largoMaximo - valor.length;
			if (campo == "comentarioDuracion") DOM.contadorDuracion.innerHTML = largoMaximo - valor.length;

			// Limpia el ícono de error/OK
			const indice = campo.startsWith("comentario") ? 2 : 1; // 2 para fecha, 1 para nombre
			DOM.mensajesError[indice].innerHTML = "";
			DOM.iconosError[indice].classList.add("ocultar");
			DOM.iconosOK[indice].classList.add("ocultar");
		}
		// Acciones si se cambia el año
		if (campo == anoTipo) {
			// Sólo números en el año
			valor = valor.replace(/[^\d]/g, "");

			// Menor o igual que el año actual
			if (valor) {
				const anoIngresado = parseInt(valor);
				valor = Math.min(anoIngresado, anoHoy);
			}

			// Limpia el ícono de error/OK
			const indice = v.camposError.indexOf("epocaOcurrencia");
			DOM.mensajesError[indice].innerHTML = "";
			DOM.iconosError[indice].classList.add("ocultar");
			DOM.iconosOK[indice].classList.add("ocultar");
		}
		// Reemplaza el valor del DOM
		if (escritura || campo == anoTipo) {
			const posicCursor = e.target.selectionStart;
			e.target.value = valor;
			e.target.selectionEnd = posicCursor;
		}
		// Actualiza los datos de 'leyNombre'
		if (["nombre", "nombreAltern"].includes(campo) && DOM.leyNombreFijo) DOM.leyNombreFijo.innerHTML = valor;

		// Fin
		return;
	});
	DOM.form.addEventListener("change", async (e) => {
		// Ediciones por desvíos del estándar
		edicionesChange(e);

		// Variables
		const campo = e.target.name;

		// sector Nombre
		if (v.camposNombre.includes(campo)) {
			await FN.validacs.nombre();
			FN.impactos.enLogos();
			FN.impactos.enHrefAvatar();
		}

		// sector Fecha
		if (v.camposFecha.includes(campo)) {
			// Corrige en caso de error
			if (campo == "diasDeDuracion") e.target.value = Math.max(2, Math.min(e.target.value, 366));

			// Impactos
			if (campo == "tipoFecha") FN.impactos.enOpcsLeyenda("hoyEstamos_id");
			if (campo == "mes_id") FN.impactos.enDiasDelMes();
			if (epocasDelAno && ["mes_id", "dia", "diasDeDuracion"].includes(campo)) FN.impactos.enEpocaDelAno(campo);

			// Valida las fechas
			await FN.validacs.fecha();

			// Valida si está repetido
			if (OK.fecha) await FN.impactos.enPosiblesRepetidos();
			await FN.validacs.repetido();
		}

		// sector País
		if (campo == "pais_id") await FN.validacs.pais();

		// sector Repetido
		if (campo == "repetido") FN.validacs.repetido();

		// sector 'Genero'
		if (["genero_id", "plural_id"].includes(campo)) {
			await FN.impactos.provocadosPorGenero();
			await FN.validacs.genero();
		}

		// sector Carpeta Avatars
		if (campo == "carpetaAvatars") await FN.validacs.carpetaAvatars();

		// sector Prioridad
		if (campo == "prioridad_id") await FN.validacs.prioridad();

		// sector Época
		if (v.camposEpoca.includes(campo)) {
			// Impacto y Validaciones
			if (e.target.value == "pst") DOM.ano.focus();
			await FN.validacs.epocaOcurrencia();
			await FN.impactos.enApMar();
		}

		// sector RCLIC
		if (v.camposRCLIC && v.camposRCLIC.includes(campo)) {
			await FN.validacs.RCLIC[entidad]();
			if (hechos) await FN.validacs.nombre(); // Si es una aparición mariana, debe tener el prefijo correspondiente
		}

		// sector leyenda
		if ([...v.camposConImpactoEnLeyenda, "hoyEstamos_id", "leyNombre"].includes(campo)) {
			// Muestra/oculta el sector leyenda
			if (v.camposConImpactoEnLeyenda.includes(campo)) await FN.impactos.enOpcsLeyenda("leyNombre");

			// Valida
			await FN.validacs.leyenda();

			// Adecua el ancho
			if (["hoyEstamos_id", "leyNombre"].includes(campo)) FN.impactos.enAnchoLeyenda(campo);
		}

		// avatar
		if (campo == "avatar") {
			// Muestra los resultados
			DOM.iconosOK[0].classList.remove("ocultaAvatar");

			// Revisar el input
			await revisaAvatar({DOM, v, FN});
			return;
		}

		// Final de la rutina
		FN.validacs.muestraErroresOK();
		FN.validacs.botonSubmit();
	});
	DOM.botonSubmit.addEventListener("click", async (e) => {
		if (DOM.botonSubmit.className.includes("inactivo")) {
			e.preventDefault();
			await FN.startUp(true);
		}
	});

	// Status inicial
	DOM.iconosOK[0].classList.add("ocultaAvatar");
	const esAgregar = pathname.includes("/agregar/");
	await FN.startUp(!esAgregar);
});

// Variables
const personajes = entidad == "personajes";
const hechos = entidad == "hechos";
const eventos = entidad == "eventos";
const epocasDelAno = entidad == "epocasDelAno";
const anoTipo = personajes ? "anoNacim" : "anoComienzo";
const rutas = {
	datosIniciales: "/rclv/api/rc-datos-iniciales-edicion",
	validacion: "/rclv/api/rc-valida-sector-edicion/?funcion=",
	registrosConEsaFecha: "/rclv/api/rc-registros-con-esa-fecha/",
	prefijos: "/rclv/api/rc-prefijos",
	obtieneLeyNombre: "/rclv/api/rc-obtiene-leyenda-nombre/?" + entidad + "=true",
};
const linksUrl = ["//es.wikipedia.org/wiki/"];
const cartelDuplicado = "Por favor asegurate de que no coincida con ningún otro registro, y destildalos.";
const OK = {};
errores = {};
let DOM, v;

// Funciones
const FN_aux = {
	obtieneGenero_id: function () {
		// Obtiene el genero_id
		v.genero_id = this.opcElegida(DOM.generos_id);
		if (!v.genero_id) return;

		// Averigua si es plural
		DOM.plural_id.checked = DOM.plural_id.checked || v.genero_id == "MF"; // si se eligieron ambos, se activa 'plural'
		v.genero_id += DOM.plural_id.checked ? "P" : "S"; // se agrega si plural o singular

		// Fin
		return;
	},
	opcElegida: (opciones) => {
		// Si no hay opciones, interrumpe la función
		if (!opciones.length) return;

		// Radio
		if (opciones[0].type == "radio") return Array.from(opciones).find((opcion) => opcion.checked)?.value || "";
		// Check
		else {
			let valor = "";
			for (var opcion of opciones) if (opcion.checked) valor += opcion.value;
			return valor;
		}
	},
	ano: (ano) => (ano ? parseInt(ano) : 0),
};
