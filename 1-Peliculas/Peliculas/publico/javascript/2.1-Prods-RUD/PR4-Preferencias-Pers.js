"use strict";

window.addEventListener("load", async () => {
	// Variables
	const domIconos = document.querySelectorAll(".iconos .ppp"); // son 2: uno para laptop y otro para mobile
	const opciones = await fetch("/producto/api/pr-obtiene-opciones-de-preferencia").then((n) => n.json()); // son las 4 opciones
	const rutaGuardar = "/producto/api/pr-guarda-la-preferencia-del-usuario/?entidad=" + entidad + "&entidad_id=" + id;
	let guardado = true;

	// Eventos
	for (const domIcono of domIconos)
		domIcono.addEventListener("click", async () => {
			// Si no se completó el guardado, termina la función
			if (!guardado) return;

			// Opción actual
			const opcionActual = opciones.find((n) => domIcono.className.endsWith(n.icono));
			const idActual = opcionActual.id;

			// Opción propuesta
			const idPropuesta = idActual > 1 ? idActual - 1 : opciones.length;
			const opcionPropuesta = opciones.find((n) => n.id == idPropuesta);

			// Lo que hace en un ícono, hace también en el otro
			for (const domIcono2 of domIconos) {
				// Actualiza la clase
				domIcono2.classList.remove(...opcionActual.icono.split(" "));
				domIcono2.classList.add(...opcionPropuesta.icono.split(" "));

				// Actualiza el título
				domIcono2.title = opcionPropuesta.nombre;
			}

			// Actualiza la preferencia
			guardado = false;
			await fetch(rutaGuardar + "&ppp_id=" + idPropuesta);
			guardado = true;
		});
});
