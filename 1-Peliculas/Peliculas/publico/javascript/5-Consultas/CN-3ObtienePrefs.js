"use strict";

const obtienePrefsDelFe = {
	// General
	consolidado: function () {
		// Borra la información anterior
		prefs = {};

		// Obtiene el layout y muestra/oculta campos
		this.layout();

		// Muestra/Oculta los bloques de filtros
		this.muestraOcultaBloques();

		// Recorre las siguientes instancias
		if (v.layout_id)
			for (const metodo of Object.keys(this)) {
				if (["consolidado", "layout", "muestraOcultaBloques"].includes(metodo)) continue;
				this[metodo]();
			}

		// Muestra filtros dependiendo de si tienen un valor o si está oculto el botón "mostrar filtros"
		actualiza.toggleBotonFiltros();

		// Pule la variable 'prefs'
		for (const prop in prefs) if (prefs[prop] == "sinFiltro") delete prefs[prop];

		// Fin
		return;
	},
	layout: function () {
		// Variables
		v.layout_id = DOM.layout_id.value;

		// Obtiene los valores completos de la opción elegida
		if (v.layout_id) {
			v.layoutBD = v.layoutsBD.find((n) => n.id == v.layout_id);
			if (!v.layoutBD) v.layout_id = null;
			else {
				prefs.layout_id = v.layout_id;
				prefs.familia = v.layoutBD.familia;
			}
		}

		// Fin
		return;
	},
	muestraOcultaBloques: () => {
		// Acciones si existe un 'layout_id'
		if (v.layout_id) {
			// Muestra sectores
			DOM.nav.classList.remove("ocultar");
			DOM.toggleFiltros.classList.remove("ocultar"); // muestra el botón "mostrar/ocultar filtros"
		}
		// Acciones si no existe
		else {
			// Variables
			v.mostrarResultados = false;
			DOM.listado.innerHTML = "";

			// Oculta sectores
			DOM.nav.classList.add("ocultar");
			DOM.toggleFiltros.classList.add("ocultar"); // oculta el botón "mostrar/ocultar filtros"
		}

		// Fin
		return;
	},

	// Ejecutados con rutina - FILTROS QUE NO DEPENDEN DE OTROS
	presenciaEstable: () => {
		// Impacto en prefs: todos los campos con presencia estable y que tengan un valor, impactan en el resultado
		for (const filtro of DOM.presenciaEstable) if (filtro.value) prefs[filtro.name] = filtro.value;

		// Actualiza el valor de 'palabrasClave'
		if (
			DOM.palClaveIcono.className.includes("fa-circle-xmark") && // se confirmaron las palabras clave
			DOM.palClaveInput.value // tienen algún valor
		)
			prefs.palabrasClave = DOM.palClaveInput.value;

		// Fin
		return;
	},

	// Ejecutados con rutina - FILTROS DEPENDIENTES DE OTROS - RELIGIÓN
	religion: () => {
		// Obtiene las religiones elegidas
		prefs.religiones = obtieneReligs(); // obtiene las opciones elegidas
		if (!prefs.religiones.length) {
			for (const opcion of DOM.religsInput) opcion.checked = true;
			prefs.religiones = obtieneReligs(); // obtiene las opciones elegidas
		}

		// Actualiza si se muestran las consultas referidas a la Iglesia Católica
		muestraConsCats = prefs.religiones.includes("CFC"); // se eligió 'con relación con la Iglesia Católica'

		// Fin
		return;
	},
	canons: () => muestraOcultaActualizaPref(muestraConsCats, "canons"),
	rolesIgl: () => muestraOcultaActualizaPref(muestraConsCats, "rolesIgl"),
	apMar: () => {
		// Sólo se muestra el sector si se cumplen ciertas condiciones
		const muestraApMar =
			muestraConsCats && // se deben mostrar las consultas católicas
			(!DOM.epocasOcurrencia.value || DOM.epocasOcurrencia.value == "pst"); // la época no es 'bíblica'

		// Muestra/Oculta el sector y actualiza el valor del filtro
		muestraOcultaActualizaPref(muestraApMar, "apMar");

		// Si se elige una 'Aparición Mariana', oculta el sector de 'Época de Ocurrencia'
		if (prefs.apMar == "SI") {
			delete prefs.epocasOcurrencia;
			DOM.epocasOcurrencia.parentNode.classList.add("ocultar");
		} else DOM.epocasOcurrencia.parentNode.classList.remove("ocultar");

		// Fin
		return;
	},
	bhr: () => {
		// Sólo se muestra si se cumplen ciertas condiciones
		const muestra =
			!prefs.canons && // el 'procCanon' no está contestado
			!prefs.rolesIgl && // el 'rolIglesia' no está contestado
			!prefs.apMar; // la 'apMar' no está contestado

		// Muestra/Oculta el sector y actualiza el valor del filtro
		muestraOcultaActualizaPref(muestra, "bhr");

		// Fin
		return;
	},
	epocasOcurrencia: () => {
		// Sólo se muestra si se cumplen ciertas condiciones
		const muestra =
			prefs.canons || // el 'procCanon' está contestado
			prefs.rolesIgl || // el 'rolIglesia' está contestado
			prefs.apMar || // la 'apMar' está contestado
			prefs.bhr == "1" ||
			false;

		// Muestra/Oculta el sector y actualiza el valor del filtro
		muestraOcultaActualizaPref(muestra, "epocasOcurrencia");

		// Si se muestra este filtro, oculta el de bhr
		if (prefs.epocasOcurrencia) muestraOcultaActualizaPref(false, "bhr");

		// Fin
		return;
	},
	paisesRclv: () => {
		// Sólo se muestra si se cumplen ciertas condiciones
		const muestra =
			prefs.canons || // el 'procCanon' está contestado
			prefs.rolesIgl || // el 'rolIglesia' está contestado
			prefs.apMar || // la 'apMar' está contestado
			prefs.bhr == "1" ||
			false;

		// Muestra/Oculta el sector y actualiza el valor del filtro
		muestraOcultaActualizaPref(muestra, "paisesRclv");

		// Si se muestra este filtro, oculta el de bhr
		if (prefs.paisesRclv) muestraOcultaActualizaPref(false, "bhr");

		// Fin
		return;
	},

	// Ejecutados con rutina - FILTROS DEPENDIENTES DE OTROS - VARIOS
	pppOpciones: () => {
		// Si el usuario no está logueado, interrumpe la función
		if (!DOM.pppOpciones) return;

		// Si la opción elegida es "Mis preferencias" o "Mis calificaciones", oculta el sector
		if (["misPrefs", "misCalificadas"].includes(v.layoutBD.codigo)) {
			muestraOcultaActualizaPref(false, "pppOpciones");
			if (v.layoutBD.codigo == "misCalificadas")
				return; // interrumpe la función
			else prefs.pppOpciones = v.pppOpcsObj.misPreferencias.combo.split(","); // procesa la preferencia
		}

		// Acciones si la opción elegida es otra
		else {
			// Muestra/Oculta el sector y actualiza el valor del filtro
			muestraOcultaActualizaPref(true, "pppOpciones");

			// Si 'pppOpciones' tiene el valor de un combo, lo convierte en array
			if (prefs.pppOpciones && prefs.pppOpciones != "todos") {
				const id = prefs.pppOpciones;
				const pppOpcion = v.pppOpcsArray.find((n) => n.id == id);
				if (pppOpcion.combo) prefs.pppOpciones = pppOpcion.combo.split(",");
			}
		}

		// Fin
		return;
	},
	idiomas: () => {
		// Averigua si el campo se debe mostrar
		const muestraIdiomas = DOM.tiposLink.value != "todos"; // 'tiposLink' está contestado

		// Muestra/Oculta el sector y actualiza el valor del filtro
		muestraOcultaActualizaPref(muestraIdiomas, "idiomas");

		// Fin
		return;
	},
};

const muestraOcultaActualizaPref = (muestra, elemento) => {
	// Muestra
	muestra
		? v.muestraFiltros
			? DOM[elemento].parentNode.classList.remove("ocultar")
			: DOM[elemento].parentNode.classList.replace("ocultar", "ocultaFiltro")
		: DOM[elemento].parentNode.classList.add("ocultar");

	// Actualiza el valor de 'prefs'
	if (muestra && DOM[elemento].value) prefs[elemento] = DOM[elemento].value;

	// Fin
	return;
};
const obtieneReligs = () =>
	Array.from(DOM.religsInput)
		.filter((n) => n.checked)
		.map((n) => n.value);
