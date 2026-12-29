"use strict";

export default {
	canonNombre: (rclv) => {
		// Variables
		let canonNombre = "";

		// Averigua si el rclv tiene algún "proceso de canonización"
		if (rclv.canon_id && rclv.canon_id != "NN") {
			// Obtiene los procesos de canonización
			const proceso = canons.find((m) => m.id == rclv.canon_id);

			// Asigna el nombre del proceso
			canonNombre = proceso[rclv.genero_id] + " ";

			// Verificación si el nombre del proceso es "Santo" (varón)
			if (rclv.canon_id == "ST" && rclv.genero_id == "MS") {
				// Obtiene el primer nombre del rclv
				const primerNombre = rclv.nombre.split(" ")[0];

				// Si el primer nombre no es "especial", cambia el prefijo por "San"
				if (!prefijosSanto.includes(primerNombre)) canonNombre = "San ";
			}
		}

		// Fin
		return canonNombre;
	},
};
