"use strict";

// Variables
import procsFM_PR from "../2.0-Familias/FM-Procs2-PR.js";
import procsProds_PR from "../2.1-Prods-RUD/PR-FN-Procesos.js";
import procsRclvs from "../2.2-RCLVs/RCLV-FN-Procesos.js";
import validaRclvs from "../2.2-RCLVs/RCLV-FN-Validar.js";
import procesos from "./RE-Procesos.js";

export default async (req, res) => {
	// Variables
	let datos = await procesos.cambioStatus.obtieneDatos(req);
	const {entidad, id, original, statusOriginal_id, statusFinal_id, origen} = datos;
	const {codigo, producto, rclv, motivo_id, comentario, aprobado} = datos;
	const {revId, ahora, revisorPERL, petitFams, usuario_id, campoDecision} = datos;
	const nuevoAvatar = req.file && req.file.filename;
	datos = {}; // limpia la variable 'datos'
	let penalizac;

	// DATOS - sólo si es un alta de rclv
	if (rclv && codigo == "alta") {
		// Obtiene los datos
		datos = {entidad, ...req.body, ...req.query, revisorPERL, imgOpcional: true};
		if (req.file) datos.avatar = nuevoAvatar;
		if (req.file) datos.tamano = req.file.size;

		// Averigua si hay errores de validación y toma acciones
		const errores = await validaRclvs.consolidado({...datos});
		if (errores.hay) {
			// Si se agregó un archivo avatar, lo elimina
			if (req.file) comp.gestionArchivos.elimina(carpProvisorio, nuevoAvatar);

			// Guarda session
			delete datos.avatar;
			delete datos.tamano;
			req.session[entidad] = datos;

			// Fin
			return res.redirect(req.originalUrl);
		}

		// Procesa los 'datos'
		datos.avatar = nuevoAvatar || original.avatar;
		datos = procsRclvs.altaEdicGuardar.procesaLosDatos(datos);
	}

	// DATOS - se necesitan con seguridad
	datos = {
		...datos,
		// Altas
		altaRevisadaEn: original.altaRevisadaEn || ahora,
		altaRevisadaPor_id: original.altaRevisadaPor_id || revId,
		// Status
		statusRegistro_id: statusFinal_id,
		statusSugeridoPor_id: revId,
		statusSugeridoEn: ahora,
	};
	if (motivo_id) datos.motivo_id = motivo_id;
	if (rclv && !original.leadTimeCreacion)
		datos.leadTimeCreacion = procsProds_PR.obtieneLeadTime(original.creadoEn, datos.altaRevisadaEn);

	// CONSECUENCIAS SIEMPRE - Si existe session de la entidad, la elimina
	if (req.session[entidad]) delete req.session[entidad];

	// CONSECUENCIAS SIEMPRE - Actualiza el registro en la BD --> es crítico el uso del 'await'
	await baseDatos.actualizaPorId(entidad, id, datos);

	// CONSECUENCIAS SI ES PRODUCTO
	if (producto) {
		// Si corresponde, mueve el avatar a la carpeta final
		if (original.avatar && statusOriginal_id == creado_id) {
			const carpRaiz = procesos.carpRaiz(entidad);
			comp.gestionArchivos.mueve(globalThis[carpRaiz].revisar, globalThis[carpRaiz].final, original.avatar);
		}

		// Otros impactos
		await procesos.cambioStatus.producto({entidad, id, registro: original, datos, statusFinal_id});
	}

	// CONSECUENCIAS SI ES RCLV
	if (rclv) {
		// Avatar
		procesos.cambioStatus.avatarRclv(req.file, original);

		// Acciones si es un alta
		if (codigo == "alta") {
			// Impacto en 'edicsHistorial' y 'usuario'
			procesos.cambioStatus.edicRclvAprobRech(entidad, original, revId);

			// 'EPOCAS DEL AÑO' Y APROBADO - si tiene imagen, la copia en su carpeta
			if (entidad == "epocasDelAno" && statusFinal_id == aprobado_id) {
				const algunAvatar = nuevoAvatar || original.avatar;
				if (algunAvatar) {
					const {carpetaAvatars} = req.body;
					const carpDestino = path.join(carpImgsComp, "3-EpocasDelAno", carpetaAvatars);
					comp.gestionArchivos.copia(carpRclvs.final, carpDestino, algunAvatar);
				}
			}
		}

		// Otros
		await procesos.cambioStatus.rclv({entidad, id, original, statusFinal_id});
	}

	// CONSECUENCIAS SIEMPRE
	if (true) {
		// statusHistorial - Elimina el registro con statusFinal 'inactivar_id' o 'recuperar_id'
		const condicion = {entidad, entidad_id: id, statusFinal_id: [inactivar_id, recuperar_id]};
		baseDatos.eliminaPorCondicion("statusHistorial", condicion);

		// statusHistorial - Agrega un registro
		const datosHist = {
			...{entidad, entidad_id: id, aprobado}, // entidad
			...{statusOriginalPor_id: usuario_id, statusFinalPor_id: revId}, // personas
			...{statusOriginal_id: statusOriginal_id, statusFinal_id}, // status
			...{statusOriginalEn: original.statusSugeridoEn}, // fecha
			...{motivo_id, comentario},
		};
		const motivo = motivo_id && statusMotivos.find((n) => n.id == motivo_id);
		if (motivo && motivo.penalizac) {
			penalizac = Number(motivo.penalizac);
			datosHist.penalizac = penalizac; // Agrega una 'duración' sólo si el usuario intentó un status "aprobado"
		}
		await baseDatos.agregaRegistro("statusHistorial", datosHist); // es crítico el uso del await, para actualizar la variable 'statusErrores'

		// statusErrores - Debe estar posterior a 'statusHistorial'
		statusErrores = statusErrores.filter((n) => n.entidad_id != id || n.entidad != entidad); // quita el registro reciente
		procsFM_PR.actualizaStatusErrores.consolidado();

		// usuario - Aumenta el valor de aprob/rech, en el campo 'original'
		baseDatos.variaElValorDeUnCampo("usuarios", usuario_id, campoDecision);
		if (penalizac) comp.penalizacAcum(usuario_id, motivo, petitFams); // Lo penaliza si corresponde
	}

	// Opciones de redireccionamiento
	const destino = await procesos.destinos.cambioStatus({entidad, id, statusFinal_id, origen});

	// Fin
	return res.redirect(destino);
};
