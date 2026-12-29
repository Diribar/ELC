"use strict";

export default (sequelize, dt) => {
	const alias = "linksProvs";
	const columns = {
		orden: {type: dt.INTEGER},
		nombre: {type: dt.STRING(20)},
		avatar: {type: dt.STRING(20)},

		siemprePago: {type: dt.BOOLEAN},
		siempreGratuito: {type: dt.BOOLEAN},
		siempreCompleta: {type: dt.BOOLEAN},
		trailer: {type: dt.BOOLEAN},
		pelicula: {type: dt.BOOLEAN},
		generico: {type: dt.BOOLEAN},
		mostrarSiempre: {type: dt.BOOLEAN},
		validacAutom: {type: dt.BOOLEAN},
		calidad: {type: dt.INTEGER},

		urlBuscarPre: {type: dt.STRING(25)},
		urlBuscarPost: {type: dt.STRING(20)},
		urlDistintivo: {type: dt.STRING(20)},
		embededQuitar: {type: dt.STRING(20)},
		embededAgregar: {type: dt.STRING(20)},
		urlCopyright: {type: dt.STRING(70)},

		cantLinks: {type: dt.INTEGER},
	};
	const config = {
		tableName: "links_provs",
		timestamps: false,
	};
	const entidad = sequelize.define(alias, columns, config);
	return entidad;
};
