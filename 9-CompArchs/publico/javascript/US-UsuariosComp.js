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
	};
	for (const input of DOM.inputs) DOM[input.name] = form.querySelector(".inputError .input[name='" + input.name + "']");
	const inputs = Array.from(DOM.inputs).map((n) => n.name);

	// Eventos input
	form.addEventListener("input", async (e) => {
		// Variables
		const campo = e.target.name;
		let valor = e.target.value;

		// Garantiza que el mail esté en minúsculas
		if (campo == "email") {
			const posicCursor = e.target.selectionStart;
			valor = valor.toLowerCase();
			e.target.value = valor;
			e.target.selectionEnd = posicCursor;
		}

		// Correcciones para el texto
		if (["nombre", "apellido", "apodo"].includes(campo)) basico.input(e);

		// Oculta el error
		const indice = inputs.indexOf(campo);
		DOM.mensajesError[indice].innerHTML = "";
		DOM.iconosError[indice].classList.add("ocultar");
		DOM.iconosOK[indice].classList.add("ocultar");
		if (DOM.mensajeCredencs) DOM.mensajeCredencs.innerHTML = "";

		// Fin
		return;
	});
});

// Variables
const method = "POST";
const headers = {"Content-Type": "application/json"};

// Funciones
const fnComp = {
	// Un campo
	actualizaUnCampo: async (DOM, v, indice) => {
		// Acciones varias
		await fnComp.averiguaUnError(DOM, v, indice);
		fnComp.muestraErrores(DOM, v, indice);
		fnComp.actualizaBotonGuardar(DOM);

		// Fin
		return;
	},
	averiguaUnError: async (DOM, v, indice) => {
		// Variables
		const campo = DOM.inputs[indice].name;
		v.datos = {};

		// Obtiene todos los datos con valor o del campo en cuestión
		DOM.inputs.forEach((input, i) => {
			if (
				input.value || // tiene un valor
				input.name == campo || // es el campo que cambió
				!DOM.iconosError[i].classList.contains("ocultar") // ya fue revisado y tiene un error
			) {
				v.datos[input.name] = input.value;
				if (input.name == "avatar") fnComp.obtieneDatosDelAvatar(DOM, v); // particularidad para 'avatar'
			}
		});

		// Averigua el errores
		v.errores = await fetch(rutas.valida, {method, headers, body: JSON.stringify(v.datos)}).then((n) => n.json());

		// Fin
		return;
	},

	// Todos los campos
	actualizaCampos: async (DOM, v) => {
		// Acciones varias
		await fnComp.averiguaErrores(DOM, v); // acá le mete el 'submit'
		fnComp.muestraErrores(DOM, v);
		fnComp.actualizaBotonGuardar(DOM);

		// Fin
		return;
	},
	averiguaErrores: async (DOM, v) => {
		// Variables
		v.datos = {submit: true};

		// Obtiene todos los valores
		for (const input of DOM.inputs)
			if (input.value) {
				v.datos[input.name] = input.value;
				if (input.name == "avatar") fnComp.obtieneDatosDelAvatar(DOM, v); // particularidad para 'avatar'
			}

		// Averigua si hay errores
		v.errores = await fetch(rutas.valida, {method, headers, body: JSON.stringify(v.datos)}).then((n) => n.json());

		// Fin
		return;
	},

	// Comunes
	muestraErrores: (DOM, v) => {
		// Mensaje por campo
		for (let indice = 0; indice < v.inputs.length; indice++) fnComp.muestraUnError(DOM, v, indice);

		// Credenciales
		if (DOM.mensajeCredencs) DOM.mensajeCredencs.innerHTML = v.errores.credenciales || ""; // es necesario el ""

		// Fin
		return;
	},
	muestraUnError: (DOM, v, indice) => {
		// Variables
		const campo = DOM.inputs[indice].name;
		const mensaje = v.errores[campo];

		// Reemplaza el mensaje, con particularidad para 'avatar'
		DOM.mensajesError[indice].innerHTML = mensaje;

		// Acciones en función de si hay o no mensajes de v.errores
		DOM.iconosError[indice].classList[mensaje ? "remove" : "add"]("ocultar");
		DOM.iconosOK[indice].classList[mensaje ? "add" : "remove"]("ocultar");

		// Fin
		return;
	},
	obtieneDatosDelAvatar: (DOM, v) => {
		// Variables
		v.datos.imgOpcional = "SI";
		if (DOM.inputAvatar.value) {
			v.datos.esImagen = v.esImagen ? "SI" : "NO";
			v.datos.tamano = DOM.inputAvatar.files[0].size;
		}

		// Fin
		return;
	},
	actualizaBotonGuardar: (DOM) => {
		// Variables
		const OK = Array.from(DOM.iconosOK)
			.map((n) => n.className)
			.every((n) => !n.includes("ocultar"));
		const errores = Array.from(DOM.iconosError)
			.map((n) => n.className)
			.every((n) => n.includes("ocultar"));

		// Activa o inactiva el botón de guardar
		DOM.button.classList[OK && errores ? "remove" : "add"]("inactivo");

		// Fin
		return;
	},
};
