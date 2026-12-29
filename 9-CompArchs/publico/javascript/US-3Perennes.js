"use strict";

window.addEventListener("load", () => {
	// Variables
	const form = document.querySelector("form");
	const DOM = {
		// OK/Errores
		iconosOK: form.querySelectorAll(".inputError .fa-circle-check"),
		iconosError: form.querySelectorAll(".inputError .fa-circle-xmark"),
		mensajesError: form.querySelectorAll(".inputError .mensajeError"),
		mensajeCredencs: form.querySelector("#credenciales .mensajeError"),

		// Varios
		button: form.querySelector("button[type='submit']"),
		inputs: form.querySelectorAll(".inputError .input"),
	};
	const v = {inputs: Array.from(DOM.inputs).map((n) => n.name)};

	// Eventos
	form.addEventListener("change", async (e) => {
		// Variables
		const campo = e.target.name;
		const indice = v.inputs.indexOf(campo);

		// Correcciones para el texto
		if (["nombre", "apellido"].includes(campo)) edicionesChange(e);

		// Acciones varias
		await fnComp.actualizaUnCampo(DOM, v, indice);

		// Fin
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
});

const rutas = {valida: "/usuarios/api/us-valida-perennes/?"};
