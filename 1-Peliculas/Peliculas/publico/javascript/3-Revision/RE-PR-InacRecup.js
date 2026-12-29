"use strict";

window.addEventListener("load", async () => {
	// Variables
	const DOM = {
		form: document.querySelector("#datosLargos #recuadroDL form"),
		comentario: document.querySelector("#comentario textarea"),
		contador: document.querySelector("#comentario #contador"),
		desaprueba: document.querySelector("#sectorIconos label[for='desaprueba']"),
	};

	// Activa o desactiva el botón submit
	const botonDesaprobar = () =>
		DOM.comentario.value && DOM.comentario.value.length > 3
			? DOM.desaprueba.classList.remove("inactivo")
			: DOM.desaprueba.classList.add("inactivo");

	// Event listeners
	DOM.comentario.addEventListener("keypress", (e) => {
		// Previene el uso del 'enter'
		if (e.key == "Enter") e.preventDefault();

		// Limita el uso del teclado solamente a los caracteres que nos interesan
		const formato = /^[a-záéíóúüñ ,.'"\d\-]+$/i;
		if (!formato.test(e.key)) e.preventDefault();
	});
	DOM.comentario.addEventListener("input", (e) => {
		// Validaciones estándar
		amplio.input(e);

		// Quita caracteres indeseados
		if (DOM.comentario.value) DOM.comentario.value = DOM.comentario.value.replace(/[^a-záéíóúüñ ,.'"\d\-]+$/gi, "").slice(0, 100);

		// Actualiza el contador
		DOM.contador.innerHTML = 100 - DOM.comentario.value.length;

		// Actualiza el botón desaprobar
		botonDesaprobar();
	});
	DOM.comentario.addEventListener("change", (e) => edicionesChange(e));

	// Previene el submit si el botón está inactivo
	DOM.form.addEventListener("submit", (e) => {
		if (e.submitter.id == "desaprueba" && DOM.desaprueba.className.includes("inactivo")) e.preventDefault();
	});
});
