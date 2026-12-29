"use strict";

export default {
	// Entidades
	entsRclv:["personajes", "hechos", "temas", "eventos", "epocasDelAno"],

	// Links a vistas
	vistaConsultas: {clase: iconos.inicio, link: "/", titulo: "Ir a 'Consultas'"},
	vistaAnterior: (url) => ({clase: iconos.izquierda, link: url || "/", titulo: "Volver a la vista anterior"}),
	vistaSiguiente: (url) => ({clase: iconos.derecha, link: url || "/", titulo: "Ir a la vista siguiente"}),
	vistaEntendido: (url) => ({clase: iconos.entendido, link: url || "/", titulo: "Entendido"}),

	// Otros
	familiaRutas: () => {
		// Variables
		let familias = [];

		// Obtiene las rutas con más de un ícono
		for (const metodo in rutasConHistorial)
			for (const ruta of rutasConHistorial[metodo]) if (ruta.length > 3) familias.push(ruta[2]);

		// Descarta los casos repetidos
		if (familias.length) familias = [...new Set(familias)];

		// Fin
		return familias;
	},
};
