"use strict";

window.addEventListener("load", async () => {
	// Variables
	const form = document.querySelector("form");
	const DOM = {
		// General
		submit: form.querySelector("button[type='submit']"),
		inputs: form.querySelectorAll(".inputError .input"),

		// Errores
		iconosError: form.querySelectorAll(".errores .fa-circle-xmark"),
		iconosOK: form.querySelectorAll(".errores .fa-circle-check"),
		mensajesError: form.querySelectorAll(".errores .mensajeError"),
		mensajeCredencs: form.querySelector("#credenciales .mensajeError"),

		// Cartel progreso
		cartelProgreso: form.querySelector("#cartelProgreso"),
		progreso: form.querySelector("#cartelProgreso #progreso"),

		// Varios
		button: form.querySelector("button[type='submit']"),
	};
	for (const input of DOM.inputs) DOM[input.name] = form.querySelector(".inputError .input[name='" + input.name + "']");

	// Variables globales
	const v = {inputs: Array.from(DOM.inputs).map((n) => n.name)};

	// Funciones
	const fnSubmit = async () => {
		// Genera los datos para el envío del mail
		const APIs = [{ruta: v.datos.email, duracion: 9000}];

		// Envío de mail más cartel de progreso
		DOM.submit.classList.add("inactivo");
		const mailEnviado = await barraProgreso(rutas.envia, APIs);

		// Redirige
		location.href = mailEnviado ? urlExitoso : urlFallido;

		// Fin
		return;
	};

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
		// Averigua si hay errores
		e.preventDefault();
		await fnComp.actualizaCampos(DOM, v);

		// Si se requieren datos perennes y no los tiene, recarga la vista
		if (v.errores.faltanCampos && DOM.inputs.length == 1) return location.reload(true);

		// Si el submit está inactivo o hay errores, interrumpe la función
		if (DOM.submit.className.includes("inactivo") || v.errores.hay) return;
		DOM.submit.classList.add("inactivo");

		// Envía el mail
		await fnSubmit();

		// Fin
		return;
	});

	// Start-up con submit
	if (
		DOM.inputs[0].value && // el mail tiene valor
		(!olvidoContr || // es altaMail
			(olvidoContr && DOM.inputs.length == 1)) // es olvidoContr y es sólo mail
	)
		form.dispatchEvent(new Event("submit", {cancelable: true})); // el 'cancelable' hace que e.preventDefault() tenga efecto
});

// Variables
const indiceSlash = 1 + pathname.slice(1).indexOf("/");
const codigo = pathname.slice(indiceSlash + 1) == "alta-mail" ? "alta-mail" : "olvido-contrasena";
const urlExitoso = pathname.slice(0, indiceSlash) + "/envio-exitoso-de-mail/?codigo=" + codigo;
const urlFallido = pathname.slice(0, indiceSlash) + "/envio-fallido-de-mail/?codigo=" + codigo;
const olvidoContr = codigo == "olvido-contrasena";
const rutaInicio = "/usuarios/api/us-" + codigo;
const rutas = {
	valida: rutaInicio + "/valida/?datos=",
	envia: rutaInicio + "/envio-de-mail/?email=",
};
