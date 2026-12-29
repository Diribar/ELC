"use strict";

export default {
	azar: () => parseInt(Math.random() * Math.pow(10, 6)), // Le asigna un n° entero al azar, donde 10^6 es el máximo posible
	ordenaCaps: (capitulos) => capitulos.sort((a, b) => a.numCap - b.numCap).sort((a, b) => a.numTemp - b.numTemp),
};
