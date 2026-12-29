"use strict";

window.addEventListener("load", async () => {
	// Variables
	const DOM = {
		// Generales
		todoElMain: document.querySelector("main #todoElMain"),
		tapaElFondo: document.querySelector("#todoElMain #tapaElFondo"),
		datos: document.querySelector("#cuerpo #datos"),

		// Motivos para borrar
		aprobar: document.querySelectorAll("#contenido .aprobar"),
		rechazar: document.querySelectorAll("#contenido .rechazar"),
		motivosRechazo: document.querySelectorAll("#contenido select.motivosRechazo"),

		// Bloque Ingresos
		bloqueIngrs: document.querySelector("#contenido #ingrs"),
		filasIngrs: document.querySelectorAll("#contenido #ingrs .fila"),

		// Bloque Reemplazos
		bloqueReemps: document.querySelector("#contenido #reemps"),
		filasReemps: document.querySelectorAll("#contenido #reemps .fila"),

		// Cartel genérico
		cartelGenerico: document.querySelector("#cartelGenerico"),
		alerta: document.querySelector("#cartelGenerico #alerta"),
		check: document.querySelector("#cartelGenerico #check"),
		contenedorMensajes: document.querySelector("#cartelGenerico #contenedorMensajes"),

		// Otras variables
		filas: document.querySelectorAll("#contenido .fila"),
	};
	const v = {
		sinMotivo: DOM.rechazar.length - DOM.motivosRechazo.length, // son los reemplazos sin motivo
		motivoGenerico_id: await fetch("/revision/api/re-motivo-generico").then((n) => n.json()),
		campoNombres: Array.from(DOM.filas).map((n) => n.dataset.campo),
		casos: DOM.aprobar.length == DOM.rechazar.length ? DOM.aprobar.length : 0,
	};

	// Funciones
	const FN = {
		// Aprueba / Rechaza el cambio
		enviaDecisionAlBe: async function ({indice, motivo_id}) {
			// Variables
			const campo = v.campoNombres[indice];

			// Oculta la fila
			DOM.filas[indice].classList.add("ocultar");
			this.ocultaBloques();

			// Aprueba/Rechaza el cambio
			const ruta = rutaEdicion + campo + (motivo_id ? "&motivo_id=" + motivo_id : "&aprob=true");
			resultado = await fetch(ruta).then((n) => n.json());

			// Acciones si se terminó la revisión
			this.accionesSiSeTermino();

			// Fin
			return;
		},
		accionesSiSeTermino: function () {
			// Si corresponde, interrumpe la función
			if (!resultado.OK || !todoProcesado) return;

			// Acciones si quedan campos
			if (resultado.quedanCampos) this.cartelHayInconsistencias();
			else {
				// Muestra el cartel
				this.todoProcesado();

				// Redirige
				const tarea = resultado.statusAprob ? "inactivar-captura" : "edicion/" + siglaFam;
				location.href = "/" + entidad + "/" + tarea + cola;
			}

			// Fin
			return;
		},
		cartelHayInconsistencias: () => {
			// Crea el mensaje
			const mensajes = [
				"Se encontró una inconsistencia en el registro de edición.",
				"Figura que está todo procesado, y a la vez quedan campos por procesar",
			];
			const link = "/" + entidad + "/edicion/" + siglaFam + cola;
			const vistaEntendido = {clase: "fa-thumbs-up", link, titulo: "Entendido"};
			contenidoDelCartelGenerico({DOM, mensajes, ...vistaEntendido});

			// Formatos
			DOM.cartelGenerico.classList.remove("check");
			DOM.alerta.classList.remove("ocultar");
			DOM.check.classList.add("ocultar");

			// Muestra el cartel
			DOM.todoElMain.classList.remove("ocultar");
			DOM.tapaElFondo.classList.remove("ocultar");
			DOM.cartelGenerico.classList.remove("ocultar");

			// Fin
			return;
		},

		// Oculta bloques
		ocultaBloques: function () {
			// Si corresponde, oculta un bloque
			if (this.averiguaSiHayQueOcultarElBloque(DOM.bloqueIngrs, DOM.filasIngrs)) DOM.bloqueIngrs.classList.add("ocultar");
			if (this.averiguaSiHayQueOcultarElBloque(DOM.bloqueReemps, DOM.filasReemps))
				DOM.bloqueReemps.classList.add("ocultar");

			// Averigua si está todo procesado
			const bloqueIngrsOculto = !DOM.bloqueIngrs || DOM.bloqueIngrs.className.includes("ocultar");
			const bloqueReempsOculto = !DOM.bloqueReemps || DOM.bloqueReemps.className.includes("ocultar");
			todoProcesado = bloqueIngrsOculto && bloqueReempsOculto;

			// Acciones si está todo procesado
			if (todoProcesado) this.todoProcesado();

			// Fin
			return;
		},
		averiguaSiHayQueOcultarElBloque: (bloque, filas) => {
			return (
				bloque &&
				!bloque.className.includes("ocultar") &&
				filas.length &&
				Array.from(filas)
					.map((n) => n.className)
					.every((n) => n.includes("ocultar"))
			);
		},
		todoProcesado: () => {
			// Oculta el cartel de datos
			DOM.datos.classList.add("ocultar");

			// Se asegura de tener vacío el 'contenedorMensajes'
			DOM.contenedorMensajes.innerHTML = "";

			// Formatos
			DOM.cartelGenerico.classList.add("check");
			DOM.check.classList.remove("ocultar");
			DOM.alerta.classList.add("ocultar");

			// Muestra el cartel
			DOM.todoElMain.classList.remove("ocultar");
			DOM.tapaElFondo.classList.remove("ocultar");
			DOM.cartelGenerico.classList.remove("ocultar");

			// Fin
			return;
		},
	};

	// Evento - Aprobación/Rechazo
	for (let indice = 0; indice < v.casos; indice++) {
		// Aprueba el cambio
		DOM.aprobar[indice].addEventListener("click", async () => FN.enviaDecisionAlBe({indice}));

		// Rechaza el cambio
		DOM.rechazar[indice].addEventListener("click", async () => {
			// Acciones si tiene 'muestraMotivos'
			if (DOM.rechazar[indice].classList.contains("muestraMotivos")) {
				const indiceMotivo = indice - v.sinMotivo;
				DOM.motivosRechazo[indiceMotivo].classList.toggle("ocultar");
				return;
			}

			// Acciones si no tiene 'muestraMotivos'
			else FN.enviaDecisionAlBe({indice, motivo_id: v.motivoGenerico_id});

			// Fin
			return;
		});
	}

	// Evento - Motivo de rechazo
	DOM.motivosRechazo.forEach((select, i) =>
		select.addEventListener("change", () => FN.enviaDecisionAlBe({indice: i + v.sinMotivo, motivo_id: select.value})),
	);
});

// Rutas
const rutaEdicion = "/revision/api/re-edicion-aprob-rech/?entidad=" + entidad + "&id=" + id + "&edicId=" + edicId + "&campo=";
const cola = "/?id=" + id + "&origen=" + (origen ? origen : "TE");

// Otras variables
let resultado, todoProcesado;
