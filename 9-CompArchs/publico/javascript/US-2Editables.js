"use strict";

window.addEventListener("load", () => {
	// Variables
	const form = document.querySelector("form");
	const DOM = {
		// OK/Errores
		iconosOK: form.querySelectorAll(".inputError .fa-circle-check"),
		iconosError: form.querySelectorAll(".inputError .fa-circle-xmark"),
		mensajesError: form.querySelectorAll(".inputError .mensajeError"),

		// Temas de avatar
		imgAvatar: form.querySelector(".inputError label#preview img"),
		inputAvatar: form.querySelector(".inputError input[name='avatar']#inputImagen"),

		// Varios
		button: form.querySelector("button[type='submit']"),
		inputs: form.querySelectorAll(".inputError .input"),
	};
	const v = {
		inputs: Array.from(DOM.inputs).map((n) => n.name),
		avatarInicial: DOM.imgAvatar ? DOM.imgAvatar.src : "",
	};
	// Funciones
	const FN = {
		actualizaVarios: async () => {
			const indice = v.inputs.indexOf("avatar");
			await fnComp.actualizaUnCampo(DOM, v, indice);
			return;
		},
	};

	// Eventos
	form.addEventListener("change", async (e) => {
		// Variables
		const campo = e.target.name;
		const indice = v.inputs.indexOf(campo);

		// Correcciones particulares
		if (["apodo"].includes(campo)) edicionesChange(e);
		if (campo == "avatar") await revisaAvatar({DOM, v, FN});
		else await fnComp.actualizaUnCampo(DOM, v, indice);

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

	// Start-up - si el "avatar error" está oculto, se le quita la clase ocultar al OK
	if (DOM.iconosError[3].className.includes("ocultar")) DOM.iconosOK[3].classList.remove("ocultar");
});

// Variables
const rutas = {valida: "/usuarios/api/us-valida-editables/?"};
