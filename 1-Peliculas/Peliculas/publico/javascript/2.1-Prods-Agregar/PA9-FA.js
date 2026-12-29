"use strict";

window.addEventListener("load", async () => {
	// Variables
	const DOM = {
		form: document.querySelector("#dataEntry"),
		button: document.querySelector("form button[type='submit']"),
		inputs: document.querySelectorAll("#dataEntry .input"),
		mensajesError: document.querySelectorAll(".mensajeError"),
		iconoOK: document.querySelectorAll(".fa-circle-check"),
		iconoError: document.querySelectorAll(".fa-circle-xmark"),
		resultComent: document.querySelector("#resultado"),
	};
	const entidad = document.querySelector("#entidad").innerHTML;
	const entNombre = entidad == "peliculas" ? "película" : entidad == "colecciones" ? "colección" : "capítulo";
	const pre = "/producto/api/pa-";
	const rutas = {
		obtieneFa_id: pre + "obtiene-fa-id/?direccion=",
		averiguaSiExisteEnBd: pre + "averigua-si-fa-ya-existe-en-bd/?",
		valida: pre + "valida-fa/",
	};
	let statusInicial = true;

	// Funciones
	const FN = {
		validaFa_id: async () => {
			// Variables
			const direccion = document.querySelector(".input[name='direccion']").value;
			const FA_id = await fetch(rutas.obtieneFa_id + direccion).then((n) => n.json());
			let url, existe;

			// Averigua si existe el registro
			url = "entidad=" + entidad + "&campo=FA_id&valor=" + FA_id;
			existe = await fetch(rutas.averiguaSiExisteEnBd + url).then((n) => n.json());

			// Si no existe y no es una colección, lo busca en la contraparte
			if (!existe && entidad != "colecciones") {
				url = "entidad=" + (entidad == "peliculas" ? "capitulos" : "peliculas");
				url += "&campo=FA_id&valor=" + FA_id;
				existe = await fetch(rutas.averiguaSiExisteEnBd + url).then((n) => n.json());
			}

			// Fin
			return existe
				? "Esta " +
						"<a " +
						("href='/" + entidad + "/detalle/p/?id=" + existe.id) +
						("' target='_blank'><u><b>" + entNombre + "</b></u></a>") +
						" ya se encuentra en nuestra base de datos"
				: "";
		},
		procesaContenido: (campos, valor) => {
			// Formatos
			DOM.resultComent.classList.remove(...DOM.resultComent.classList);
			if (campos) DOM.resultComent.classList.add("resultadoExitoso");
			else if (valor) DOM.resultComent.classList.add("resultadoInvalido");

			// Mensaje
			DOM.resultComent.innerHTML = campos
				? campos == 1
					? "Se obtuvo 1 solo dato"
					: "Se obtuvieron " + campos + " datos"
				: valor != ""
					? "No se obtuvo ningún dato"
					: "<br>";
		},
		accionesSiErrores: async function (i, errores) {
			// Variables
			const campo = DOM.inputs[i].name;
			const valor = encodeURIComponent(DOM.inputs[i].value);

			// Averigua si hay un error
			let mensaje = errores[campo];
			if (campo == "direccion" && !mensaje) mensaje = await this.validaFa_id();

			// Varios
			if (campo == "contenido") this.procesaContenido(errores.campos, valor);
			DOM.mensajesError[i].innerHTML = mensaje;

			// En caso de error
			if (mensaje) {
				DOM.iconoError[i].classList.remove("ocultar");
				DOM.iconoOK[i].classList.add("ocultar");
				DOM.button.classList.add("inactivo");
			}
			// Si no hay errores
			else {
				// En caso de que no haya error
				DOM.iconoError[i].classList.add("ocultar");
				DOM.iconoOK[i].classList.remove("ocultar");
				let sinErrores = true;
				for (let j = 0; j < DOM.inputs.length; j++) {
					DOM.iconoOK[j].className.includes("ocultar")
						? DOM.inputs[j].name != "en_coleccion"
							? (sinErrores = false)
							: DOM.inputs[0].value == "peliculas"
								? (sinErrores = false)
								: ""
						: "";
				}
				sinErrores ? DOM.button.classList.remove("inactivo") : DOM.button.classList.add("inactivo");
			}

			// Fin
			return;
		},
		validaDataEntry: () => {
			let url = "?";
			for (let i = 0; i < DOM.inputs.length; i++) {
				if (i > 0) url += "&";
				url += DOM.inputs[i].name;
				url += "=";
				url += encodeURIComponent(DOM.inputs[i].value);
			}
			return fetch(rutas.valida + url).then((n) => n.json());
		},
	};

	// Eventos - Revisa un data-entry en particular (el modificado) y comunica si está OK o no
	DOM.inputs.forEach((domInput, i) => {
		domInput.addEventListener("input", async () => {
			errores = await FN.validaDataEntry();
			FN.accionesSiErrores(i, errores);
		});
	});

	// Submit
	DOM.form.addEventListener("submit", async (e) => {
		if (DOM.button.className.includes("inactivo")) {
			e.preventDefault();
			errores = await FN.validaDataEntry();
			for (let i = 0; i < DOM.inputs.length; i++) {
				FN.accionesSiErrores(i, errores);
			}
		}
	});

	// Status inicial
	if (statusInicial) {
		errores = await FN.validaDataEntry();
		DOM.inputs.forEach((domInput, i) => domInput.value && FN.accionesSiErrores(i, errores));
		statusInicial = false;
	}
});
