"use strict";

const procsFM_PR = await importCjs(carpRaiz, "rutasContrs/2.0-Familias/FM-Procs2-PR.js");
const procsFM_Gral = await importCjs(carpRaiz, "rutasContrs/2.0-Familias/FM-Procs9-Gral.js");

export default async (req, res, next) => {
	// Variables
	const {tema, entidad} = comp.partesDelUrl(req);
	const {id} = req.query;
	const entidadNombre = comp.obtieneDesdeEntidad.entidadNombre(entidad).toLowerCase();
	let elLa = comp.obtieneDesdeEntidad.elLa(entidad).trim();
	elLa = comp.letras.inicialMayus(elLa);
	const statusDistinto = tema == "/unificar-status";
	const statusIgual = ["/cambiar-el-motivo", "/historial"].includes(tema);
	let informacion;

	// Compara los status
	const {statusAlineado, prodRclv, ultHist} = await procsFM_PR.statusAlineado({entidad, id});
	if (statusAlineado && statusDistinto) {
		// Variables
		const {urlAnterior} = req.session;
		const nombre = procsFM_Gral.nombresPosibles(prodRclv);

		// Información
		informacion = {
			mensajes: [
				elLa + " " + entidadNombre + " <em><u>" + nombre + "</u></em> no tiene diferencias de status entre sus registros",
			],
			iconos: [variables.vistaAnterior(urlAnterior)],
		};
	} else if (!statusAlineado && statusIgual) {
		// Variables
		const {urlAnterior} = req.session;
		const urlStatus = "/revision/unificar-status/" + entidad + "/?id=" + id;
		const tituloStatus = "Ir a la vista de Cambio de Status";
		const nombre = procsFM_Gral.nombresPosibles(prodRclv);

		// Información
		informacion = {
			mensajes: [
				elLa + " " + entidadNombre + " <em><u>" + nombre + "</u></em> tiene diferencias de status entre sus registros",
				"Podés volver a la vista anterior o ir a la vista para resolverlo",
			],
			iconos: [variables.vistaAnterior(urlAnterior), {...variables.vistaSiguiente(urlStatus), titulo: tituloStatus}],
		};
	}

	// Si hubo errores, lo avisa
	if (informacion) return res.render("CMP-0Estructura", {informacion});
	else req.parametros = {prodRclv, ultHist, statusAlineado};

	// Fin
	return next();
};
