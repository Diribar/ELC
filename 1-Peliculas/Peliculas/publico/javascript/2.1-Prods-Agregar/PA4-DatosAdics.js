"use strict";

window.addEventListener("load", async () => {
	// Variables
	const DOM = {
		// Variables generales
		form: document.querySelector("#dataEntry"),
		submit: document.querySelector("#dataEntry #submit"),
		inputs: document.querySelectorAll(".inputError .input"),

		// 1a columna - religion_id y bhr
		religion_id: document.querySelector("select[name='religion_id']"),
		bhr: document.querySelectorAll("input[name='bhr']"),

		// Rclv
		checkRclv: document.querySelector("#segundaColumna #checkBox input"),
		selectsRclv: document.querySelector("#segundaColumna #selectsRclv"),
		errorRclv: document.querySelector(".inputError #errorRclv"),
		inputsRclv: document.querySelectorAll("#segundaColumna .inputError .input"),

		// Rclv - Selects y Opciones
		selectPers: document.querySelector("select[name='personaje_id']"),
		selectHecho: document.querySelector("select[name='hecho_id']"),
		optgroupPers: document.querySelectorAll("select[name='personaje_id'] optgroup"),
		optgroupHecho: document.querySelectorAll("select[name='hecho_id'] optgroup"),

		// Rclv - Varios
		ayudaRclv: document.querySelectorAll("#segundaColumna .ayudaRclv"),
		iconosOK_Rclv: document.querySelectorAll("#segundaColumna .inputError .fa-circle-check"),
		iconosError_Rclv: document.querySelectorAll("#segundaColumna .inputError .fa-circle-xmark"),

		// Rclv - Links
		linksRclv_Alta: document.querySelectorAll("#segundaColumna .inputError .linkRclv.alta"),
		linksRclv_Edic: document.querySelectorAll("#segundaColumna .inputError .linkRclv.edicion"),

		// OK/Errores
		iconosError: document.querySelectorAll(".inputError .fa-circle-xmark"),
		iconosOK: document.querySelectorAll(".inputError .fa-circle-check"),
		mensajesError: document.querySelectorAll(".inputError .mensajeError"),
	};

	// Otras variables
	const camposError = ["religion_id", "bhr", "tipoActuacion_id", "rclv"];
	DOM.opcionesPers = [];
	for (const grupo of DOM.optgroupPers) DOM.opcionesPers.push([...grupo.children]);
	DOM.opcionesHechos = [];
	for (const grupo of DOM.optgroupHecho) DOM.opcionesHechos.push([...grupo.children]);
	let bhr = Array.from(DOM.bhr).find((n) => n.checked)?.value || "";

	// Comunes a todos los campos
	const FN = {
		obtieneLosDatos: () => {
			// Variables
			let datosUrl = "bhr=" + bhr + "&";

			// Busca el checkbox de rclv
			if (DOM.checkRclv.checked) datosUrl += "sinRclv=on&";

			// Agrega el campo y el valor
			for (const input of DOM.inputs)
				if (camposRclv.includes(input.name) && DOM.checkRclv.checked) continue;
				else datosUrl += input.name + "=" + encodeURIComponent(input.value) + "&";
			datosUrl = datosUrl.slice(0, -1); // Quita el último '&'

			// Fin
			return datosUrl;
		},
		muestraLosErrores: async (datos, mostrarIconoError) => {
			errores = await fetch(rutas.validar + datos).then((n) => n.json());
			// return;
			camposError.forEach((campo, indice) => {
				if (errores[campo] !== undefined) {
					DOM.mensajesError[indice].innerHTML = errores[campo];
					// Acciones en función de si hay o no mensajes de error
					errores[campo]
						? DOM.iconosError[indice].classList.add("error")
						: DOM.iconosError[indice].classList.remove("error");
					errores[campo] && mostrarIconoError
						? DOM.iconosError[indice].classList.remove("ocultar")
						: DOM.iconosError[indice].classList.add("ocultar");
					errores[campo]
						? DOM.iconosOK[indice].classList.add("ocultar")
						: DOM.iconosOK[indice].classList.remove("ocultar");
				}
			});
			// Fin
			return;
		},
		actualizaBotonSubmit: () => {
			// Detectar la cantidad de 'errores' ocultos
			let hayErrores = Array.from(DOM.iconosError)
				.map((n) => n.className)
				.some((n) => n.includes("error"));
			// Consecuencias
			hayErrores ? DOM.submit.classList.add("inactivo") : DOM.submit.classList.remove("inactivo");
		},
		statusInicial: async function (mostrarIconoError) {
			// Variables
			const datosUrl = this.obtieneLosDatos();

			// Consecuencias de la validación de errores
			await this.muestraLosErrores(datosUrl, mostrarIconoError);
			this.actualizaBotonSubmit();

			// Impactos en rclv
			for (const metodo in impactoVisualEnRclv) impactoVisualEnRclv[metodo]();

			// Fin
			return;
		},
		submitForm: async function (e) {
			e.preventDefault();
			if (DOM.submit.className.includes("inactivo")) this.statusInicial(true);
			else DOM.form.submit();
		},
		urlRclv: (campo) => {
			// Variables
			const checkRclv = DOM.checkRclv.checked;

			// Agrega el valor del campo 'sin' o de los demás campos
			let url = "";
			checkRclv
				? (url += campo + "=on" + "&")
				: camposRclv.forEach((n, i) => {
						if (bhr == "1" || n == "tema_id") url += n + "=" + DOM.inputsRclv[i].value + "&";
					});

			// Fin
			return url;
		},
		guardaLosValoresEnSession: function () {
			let params = this.obtieneLosDatos();
			if (params.length) fetch(rutas.guardaDatosAdics + params); // Guarda los valores en session
			return;
		},
	};
	// Rclv
	const impactoVisualEnRclv = {
		religion_id: () => {
			// Variables
			const {value: religion_id} = DOM.religion_id;

			// Función
			const actualizaOpcs = (select, grupoOpciones, opcsPersHechos) => {
				// Obtiene el valor de la opción actual y las borra todas
				const opcion_id = DOM[select].value;
				DOM[select].innerHTML = "";

				// Agrega las opciones que van
				DOM[grupoOpciones].forEach((grupo, i) => {
					// Si el grupo no pertenece a la religión, saltea la rutina
					if (!grupo.dataset.categ.includes(religion_id)) return;

					// Borra todas las opciones
					grupo.innerHTML = "";

					// Agrega las opciones que van
					const opciones = DOM[opcsPersHechos][i].filter((opcion) => opcion.dataset.categ.includes(religion_id));
					for (const opcion of opciones) grupo.appendChild(opcion);

					// Si el grupo tiene opciones, lo agrega al select
					if (grupo.childElementCount) DOM[select].appendChild(grupo); // si tiene opciones, agrega el grupo

					// Mantiene la opción seleccionada
					DOM[select].value = opcion_id;
					if (!DOM[select].value) DOM[select].value = 1;
				});
			};

			// Borra todas las opciones y agrega las que van
			actualizaOpcs("selectPers", "optgroupPers", "opcionesPers"); // Personajes
			actualizaOpcs("selectHecho", "optgroupHecho", "opcionesHechos"); // Hechos

			// Fin
			return;
		},
		edicJesusNinguno: () => {
			// Acciones si el valor es 'Ninguno' o 'Jesús'
			DOM.inputsRclv.forEach((inputRclv, indice) => {
				inputRclv.value == "1" || (indice == 0 && inputRclv.value == "11")
					? DOM.linksRclv_Edic[indice].classList.add("ocultar")
					: DOM.linksRclv_Edic[indice].classList.remove("ocultar");
			});
			// Fin
			return;
		},
	};

	// Eventos - Averigua si hubieron cambios
	DOM.form.addEventListener("change", async (e) => {
		// Define los valores para 'campo' y 'valor'
		const campo = e.target.name;
		const valor = encodeURIComponent(e.target.value);
		let datosUrl = "";

		// Particularidades
		if (campo == "bhr") bhr = Array.from(DOM.bhr).find((n) => n.checked).value;

		// 1. Para campos 'religion_id'
		if (campo == "religion_id") impactoVisualEnRclv[campo]();

		// 2. Para campos 'rclv'
		if (camposRclv.includes(campo)) impactoVisualEnRclv.edicJesusNinguno();
		if (campo == "sinRclv" || camposRclv.includes(campo)) DOM.errorRclv.classList.remove("ocultar");

		// Prepara los datos a validar
		if ([...camposRclv, "sinRclv", "bhr"].includes(campo)) datosUrl += FN.urlRclv(campo);
		else datosUrl += campo + "=" + valor;

		// Valida errores
		await FN.muestraLosErrores(datosUrl, true);

		// Actualiza botón Submit
		FN.actualizaBotonSubmit();
	});

	// Links a rclv - Alta
	DOM.linksRclv_Alta.forEach((link) => {
		link.addEventListener("click", () => {
			// Guardar los valores en session
			FN.guardaLosValoresEnSession();

			// Obtiene la rclvEnt
			const rclvEnt = obtieneRclvEnt(link);

			// Para ir a la vista rclv
			location.href = "/" + rclvEnt + "/agregar/r/?prodEnt=" + entidad + "&origen=PDA";
		});
	});
	// Links a rclv - Edición
	DOM.linksRclv_Edic.forEach((link, i) => {
		link.addEventListener("click", () => {
			// Guardar los valores en Session
			FN.guardaLosValoresEnSession();

			// Redirige a la vista rclv
			const rclvEnt = obtieneRclvEnt(link);
			const id = DOM.inputsRclv[i].value;
			location.href = "/" + rclvEnt + "/edicion/r/?id=" + id + "&prodEnt=" + entidad + "&origen=PDA";
		});
	});

	// Previene el submit
	DOM.form.addEventListener("submit", async (e) => FN.submitForm(e));
	DOM.submit.addEventListener("click", async (e) => FN.submitForm(e));
	DOM.submit.addEventListener("keydown", async (e) => (e.key == "Enter" || e.key == "Space") && FN.submitForm(e));

	// STATUS INICIAL
	FN.statusInicial();
});

// Variables
const rutas = {
	validar: "/producto/api/pa-valida-da/?",
	guardaDatosAdics: "/producto/api/pa-guarda-datos-adicionales/?",
};
const camposRclv = ["personaje_id", "hecho_id", "tema_id"];

// Funciones
const obtieneRclvEnt = (link) =>
	link.className.includes("personaje") ? "personajes" : link.className.includes("hecho") ? "hechos" : "temas";
