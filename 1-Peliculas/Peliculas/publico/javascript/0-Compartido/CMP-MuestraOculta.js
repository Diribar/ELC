"use strict";

window.addEventListener("load", () => {
	// DOM
	const DOM = {
		// Todos los lugares donde hacer click y qué mostrar
		clicks: document.querySelectorAll(".clickIcono"),
		vista: document.querySelectorAll(".clickVista"),

		// Relacionado con búsqueda rápida
		brIcono: document.querySelector("header #busquedaRapida .clickIcono"),
		brMostrar: document.querySelector("header #busquedaRapida .clickVista"), // es el contenedor del input
		brInput: document.querySelector("header #busquedaRapida .clickVista input"), // es el input

		// Varios
		menuMobile: document.querySelector("header #menuMobile"),
	};

	// Funciones
	const fnBusquedaRapida = () => {
		// Coloca el foco en el input
		DOM.brInput.focus();

		// Si el input ya tiene contenido, interrumpe la función
		if (DOM.brInput.value) return;

		// Obtiene el valor de la cookie, y si no tiene interrumpe la función
		const valor = cookie("busquedaRapida");
		if (!valor) return;

		// Acciones finales
		DOM.brInput.value = valor; // le actualiza el valor
		DOM.brInput.select(); // selecciona todo el valor
		DOM.brInput.dispatchEvent(new Event("input")); // dispara el evento para que busque los resultados

		// Fin
		return;
	};

	// Mensajes de ayuda
	window.addEventListener("click", (e) => {
		// Acciones que interrumpen la función
		if (
			(typeof e.target.className == "string" && e.target.className.includes("mmSG")) || // Si el click fue en el sector del Select de Gráficos - debe compararse con string, porque hay otros tipos que darían error
			e.target == DOM.brInput // Si el click es en el input de Búsqueda Rápida
		)
			return;

		// Rutina por cada dupla
		for (let i = 0; i < DOM.clicks.length; i++) {
			// Si el 'click' fue en lo que se quiere mostrar, saltea la rutina
			if (e.target.parentElement == DOM.vista[i]) continue;

			// Se fija si el 'click' fue en el ícono y si está activo
			e.target == DOM.clicks[i] && !DOM.clicks[i].className.includes("inactivo")
				? DOM.vista[i].classList.toggle("ocultar") // caso exitoso, toggle de la vista
				: DOM.vista[i].classList.add("ocultar"); // caso fallido, oculta la vista
		}

		// Si el click fue 'menú Mobile búsqueda rápida', muestra/oculta el input
		const condicionMobile = typeof e.target.className == "string" && e.target.className.includes("mmBR");
		if (condicionMobile) DOM.brMostrar.classList.toggle("ocultar");

		// Foco en búsqueda rápida
		const condicionLaptop = e.target == DOM.brIcono;
		if ((condicionLaptop || condicionMobile) && !DOM.brMostrar.className.includes("ocultar")) fnBusquedaRapida();
	});
});
