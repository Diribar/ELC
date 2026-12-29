"use strict";

window.addEventListener("load", () => {
	// Variables
	const DOM = {
		imgDerecha: document.querySelector("#imgDerecha"),
	};
	DOM.imgDerecha.addEventListener("click", () => DOM.imgDerecha.classList.toggle("imgOnTop"));

	// Fin
	return;
});
