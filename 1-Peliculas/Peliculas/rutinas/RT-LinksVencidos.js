"use strict";

// Variables
import puppeteer from "puppeteer";
import procsFM_PRL from "../rutasContrs/2.0-Familias/FM-Procs1-PRL.js";
const apiKey = process.env.API_KEY_GOOGLE;
const motivoVideoNoDisp_id = 31;

export default {
	validaLinksPorProv: async function ({links, prov}) {
		// Variables - portales de videos
		const YT = prov == "youTube";
		const OK = prov == "okRu";
		const DM = prov == "dm";
		if ((!OK && !YT && !DM) || !links.length) return;

		// Variables - generales
		const inicio = Date.now();
		const cantLinks = links.length;
		const espera = [];
		let cantLinksOk = 0;
		let cantLinksNo = 0;
		let browser, page, anterior;

		// Configuración inicial para ok.ru y dailymotion
		if (OK) {
			// Crea los datos del browser
			const datosDelBrowser = {headless: "new", args: ["--no-sandbox", "--disable-setuid-sandbox"]};
			if (!entDesarr) datosDelBrowser.executablePath = "/usr/bin/google-chrome";

			// Abre el browser
			browser = await puppeteer.launch(datosDelBrowser);

			// Abre una página en el browser
			const userAgent = await browser.userAgent().then((n) => n.replace("HeadlessChrome", "Chrome"));
			page = await browser.newPage();
			if (entDesarr) await page.setUserAgent({userAgent}); // platform: "Windows"
			await page.setViewport({width: 1280, height: 720});
		}

		// Rutina
		let contador = 0;
		for (const link of links) {
			// Obtiene el código necesario para validar
			const codigo =
				(YT && link.url.split("v=")[1]) || (OK && "https://" + link.url) || (DM && link.url.split("/video/")[1]);

			// Obtiene el resultado de la validación
			const respuesta =
				(YT &&
					this.validaLink_YT(codigo).then(async (res) => {
						if (res.linkOk) cantLinksOk++;
						else cantLinksNo++;
						await this.actualizaStatusLink(link, res.linkOk);
					})) ||
				(OK &&
					(await this.validaLink_OK(codigo, page).then((res) => {
						if (res.linkOk) cantLinksOk++;
						else cantLinksNo++;
						this.actualizaStatusLink(link, res.linkOk); // no se necesita el 'await', porque el proveedor va más lento
					}))) ||
				(DM &&
					(await this.validaLink_DM(codigo).then((res) => {
						if (res.linkOk) cantLinksOk++;
						else cantLinksNo++;
						this.actualizaStatusLink(link, res.linkOk); // no se necesita el 'await', porque el proveedor va más lento
					})));
			espera.push(respuesta);

			// Progreso
			contador++;
			if (!(contador % 5)) {
				// Completa los procesos
				await Promise.all(espera);
				if (espera.includes("break")) break;
				espera.length = 0;

				// Progreso
				const ahora = Date.now();
				console.log(
					prov.toUpperCase(), // portal
					Math.round((contador / links.length) * 100) + "%", // avance
					Math.round((ahora - (anterior || inicio)) / 5) + "ms", // velocidad
					"✅ " + cantLinksOk,
					"- ❌ " + (contador - cantLinksOk),
					"- " + Math.round((cantLinksOk / contador) * 100) + "%",
				);
				anterior = ahora;
			}

			// Si se alcanzó el límite de links fallidos, interrumpe la secuencia
			if (cantLinksNo >= 5) {
				console.log("Se alcanzó el límite de links fallidos");
				break;
			}
		}
		await Promise.all(espera);
		if (OK) await browser.close();

		// Estadísticas
		const fin = Date.now();
		const duracion = fin - inicio;
		const promedio = Math.round(duracion / cantLinks);
		const cantNoVigentes = cantLinks - cantLinksOk;
		const porcVigentes = Math.round((cantLinksOk / cantLinks) * 100);
		const plural = cantNoVigentes != 1 ? "s" : "";
		console.log(
			prov.toUpperCase() + ":",
			promedio + "ms en promedio -",
			cantNoVigentes + " link" + plural + " no vigente" + plural + " -",
			"precisión " + porcVigentes + "%\n",
		);

		// Fin
		return;
	},
	validaLink_YT: async (videoId) => {
		// Variables
		const url = `https://www.googleapis.com/youtube/v3/videos?part=status,contentDetails&id=${videoId}&key=${apiKey}`;

		// Validaciones
		try {
			// Lectura del link
			const response = await fetch(url);
			if (!response.ok) {
				console.log("Sin acceso al sitio YT - !response.ok - " + videoId);
				return {sinAccesoAlSitio: true};
			}

			// Verifica si es una lectura con el formato esperado
			const data = await response.json();
			const {items} = data;
			if (!items.length) return {linkOk: false}; // video no disponible

			// Bloqueado por países
			const blockedRegions = data.items[0].contentDetails.regionRestriction?.blocked;
			if (blockedRegions && blockedRegions.find((n) => n == "AR")) return {linkOk: false}; // bloqueado por regiones

			// Permitido a otros países
			const allowedRegions = data.items[0].contentDetails.regionRestriction?.allowed;
			if (allowedRegions && !allowedRegions.find((n) => n == "AR")) return {linkOk: false}; // permitido a otros regiones

			// Verifica el status
			const status = items[0].status;
			const linkOk = status.uploadStatus == "processed" && status.privacyStatus != "private";
			if (!linkOk) console.log(status.uploadStatus, status.privacyStatus);

			// Fin
			return {linkOk};
		} catch (error) {
			console.log("Sin acceso al sitio - timeout - " + videoId);
			return {sinAccesoAlSitio: true};
		}
	},
	validaLink_OK: async (url, page) => {
		// Variables
		const inicio = Date.now();

		// Averigua si existe el link
		try {
			// Obtiene el resultado de la lectura
			const response = await page.goto(url, {waitUntil: "domcontentloaded", timeout: 20000}); // 20segs.

			// Verifica el acceso al sitio/video
			if (response.status() != 200) {
				console.log("Sin acceso al sitio/video - status != 200 - " + url);
				return {sinAccesoAlSitio: true};
			}

			// Verifica el reproductor
			try {
				await page.waitForSelector("div.vp-layer", {timeout: 10000});
				return {linkOk: true};
			} catch {
				console.log("Sin acceso al link - " + url);
				return {linkOk: false};
			}
		} catch (error) {
			console.log("Sin acceso al sitio - timeout - " + (Date.now() - inicio) + " - " + url);
			return {sinAccesoAlSitio: true};
		}
	},
	validaLink_DM: async (videoId) => {
		// Variables
		const inicio = Date.now();

		try {
			// Obtiene el resultado de la lectura
			const response = await fetch("https://www.dailymotion.com/player/metadata/video/" + videoId, {
				signal: AbortSignal.timeout(8000),
				headers: {"user-agent": "Mozilla/5.0"},
			});

			// Verifica el acceso al sitio
			if (!response.ok) {
				console.log("Sin acceso al sitio - " + videoId, "-", response.status);
				return {sinAccesoAlSitio: true};
			}

			// Revisa que la respuesta tenga el formato json
			const contentType = response.headers.get("content-type") || "";
			if (!contentType.includes("application/json")) {
				console.log("Respuesta inesperada - " + videoId);
				return {linkOk: false};
			}

			// Valida el video
			const data = await response.json();
			if (!data || !data.qualities || !Object.keys(data.qualities).length) {
				console.log("Sin acceso al video - " + videoId);
				return {linkOk: false};
			}

			// Fin
			return {linkOk: true};
		} catch (error) {
			console.log("Error de red - " + error.name + " - " + (Date.now() - inicio) + " - " + videoId);
			return {sinAccesoAlSitio: true};
		}
	},
	actualizaStatusLink: async (link, vigente) => {
		// Actualiza en la BD
		if (!link.anoEstreno) {
			const prodAsoc = comp.obtieneDesdeCampo_id.prodAsoc(link);
			baseDatos
				.obtienePorId("links", link.id, entProdsAsocs)
				.then((n) => n[prodAsoc] && n[prodAsoc].anoEstreno)
				.then((anoEstreno) => anoEstreno && baseDatos.actualizaPorId("links", link.id, {anoEstreno}));
		}

		// CONSECUENCIAS - Actualiza el registro del link
		const statusRegistro_id = vigente ? aprobado_id : inactivar_id;
		const datosLink = {
			statusSugeridoPor_id: usAutom_id,
			statusSugeridoEn: new Date(),
			statusRegistro_id,
			motivo_id: vigente ? null : motivoVideoNoDisp_id,
			fechaVencim: null,
		};
		await baseDatos.actualizaPorId("links", link.id, datosLink);

		// CONSECUENCIAS - Actualiza los productos en los campos de 'links' y la variable de links vencidos
		await procsFM_PRL.accsEnDependsPorCambioDeStatus("links", {...link, statusRegistro_id}, true); // el true es para que no actualice la cantidad de links por semana, porque ya se actualiza al finalizar la rutina globalThis

		// Fin
		return;
	},
};
