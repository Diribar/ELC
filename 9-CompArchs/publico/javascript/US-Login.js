"use strict";

window.addEventListener("load", () => {
	// Variables
	const form = document.querySelector("form");
	const DOM = {
		// OK/Errores
		iconosOK: form.querySelectorAll(".inputError .fa-circle-check"),
		iconosError: form.querySelectorAll(".inputError .fa-circle-xmark"),
		mensajesError: form.querySelectorAll(".inputError .mensajeError"),
		mensajeCredencs: document.querySelector("#credenciales .mensajeError"),

		// Inputs
		inputs: form.querySelectorAll(".inputError .input"),

		// Íconos
		redirige: document.querySelector(".iconos#redirige"),
		button: form.querySelector(".iconos button[type='submit']"),
		olvidoContr: form.querySelector(".iconos #olvidoContr"),
		altaMail: form.querySelector(".iconos #altaMail"),
	};
	const v = {
		inputs: Array.from(DOM.inputs).map((n) => n.name),
		altaMailHref: DOM.altaMail.href,
		olvidoContrHref: DOM.olvidoContr.href,
	};

	// Funciones
	const FN = {
		actualizaHrefs: () => {
			// Variables
			const valor = DOM.inputs[0].value.toLowerCase();

			// Le agrega el mail al href para alta y olvido de contraseña
			DOM.altaMail.href = v.altaMailHref + (valor ? "/?email=" + valor : "");
			DOM.olvidoContr.href = v.olvidoContrHref + (valor ? "/?email=" + valor : "");

			// Fin
			return;
		},
	};

	// Eventos
	DOM.redirige.addEventListener("mousedown", (e) => (v.redirige = ["A", "I"].includes(e.target.tagName))); // tiene que ser 'mousedown' porque ocurre antes  que el 'change'. El 'click' ocurre después.
	form.addEventListener("input", async (e) => e.target.name == "email" && FN.actualizaHrefs());
	form.addEventListener("change", async (e) => {
		// Si redirige, interrumpe la función
		if (v.redirige) return;

		// Variables
		const campo = e.target.name;
		const indice = v.inputs.indexOf(campo);

		// Acciones varias
		await fnComp.actualizaUnCampo(DOM, v, indice);
		return;
	});
	form.addEventListener("submit", async (e) => {
		// Si está activo, permite el envío del formulario
		if (!DOM.button.className.includes("inactivo")) return;

		// Averigua si hay errores
		e.preventDefault();
		await fnComp.actualizaCampos(DOM, v);

		// Fin
		return;
	});

	// Start-up
	FN.actualizaHrefs();

	// Fin
	return;
});

// Variables
const rutas = {valida: "/usuarios/api/us-valida-login/?"};
