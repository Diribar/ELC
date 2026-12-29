"use strict";

// Start-up - última carpeta git subida: 4.87
console.clear();

// Imports
import dotenv from "dotenv";
import path from "path";
import fs from "fs";
import express from "express";
import cookies from "cookie-parser";
import {Sequelize, Op} from "sequelize";
import mysql from "mysql2";
import session from "express-session";
import expressMysqlSession from "express-mysql-session";
import https from "https";
import {fileURLToPath, pathToFileURL} from "url";

// Funciones
globalThis.importCjs = (carpeta, archivo) => import(pathToFileURL(path.join(carpeta, archivo)).href).then((n) => n.default);

// Variables
globalThis.horarioStartUp = Date.now();
globalThis.path = path;
globalThis.fs = fs;

// Aplicaciones
dotenv.config({quiet: true});
globalThis.express = express;
const app = express();
app.use(express.urlencoded({extended: false})); // Para usar el método post y req.body
app.use(express.json()); // Para convertir el json recibido por POST en req.body
app.use(cookies());// Para usar cookies

// Entorno
globalThis.carpRaiz = path.dirname(fileURLToPath(import.meta.url));
globalThis.entProd = path.basename(carpRaiz) == "1-Actual";
globalThis.entPrueba = path.basename(carpRaiz) == "2-Prueba";
globalThis.entDesarr = !entProd && !entPrueba;

// Variables que dependen del entorno
const subCarpComps = !entDesarr ? "1-Actual" : "";
const entornoBd = !entDesarr ? "produccion" : "desarrollo";
globalThis.urlHost =
	(entProd && "https://peliculasconvalorescatolicos.com") ||
	(entPrueba && "https://prueba.evangelicemoslacultura.com") ||
	"https://peliculasconvalorescatolicos:3001";

// Servidor
const puerto = entProd ? 4201 : entPrueba ? 4203 : 3001;
const leyenda = "\nELC Películas - Servidor funcionando...";
if (entDesarr) {
	const opciones = {cert: fs.readFileSync("./variables/https-cert.pem"), key: fs.readFileSync("./variables/https-clave.pem")};
	https.createServer(opciones, app).listen(puerto, () => console.log(leyenda)); // Para conectarse con el servidor
} else app.listen(puerto, () => console.log(leyenda)); // Para conectarse con el servidor

// Carpetas a usar en toda la aplicación
globalThis.carpImgsProp = path.join(carpRaiz, "..", "Imagenes");
globalThis.carpElc = path.join(carpRaiz, "..", "..");
globalThis.carpImgsComp = path.join(carpElc, "9-CompImgs"); // otros dominios
globalThis.carpArchComp = path.join(carpElc, "9-CompArchs", subCarpComps); // otros dominios

// Crea carpetas públicas - propias
app.use("/publico", express.static("./publico"));
app.use("/imgsPropio", express.static(carpImgsProp));
app.use("/formsPropio", express.static("./publico/formatos"));
app.use("/jsPropio", express.static("./publico/javascript"));

// Crea carpetas públicas - compartidas
app.use("/imgsComp", express.static(carpImgsComp));
app.use("/formsComp", express.static(path.join(carpArchComp, "publico/formatos")));
app.use("/jsComp", express.static(path.join(carpArchComp, "publico/javascript")));

// Variables globales
const constComps = await importCjs(carpArchComp, "variables/Constantes.js"); // primero van éstas, que son compartidas
for (const metodo in constComps) globalThis[metodo] = constComps[metodo];
const constProps = (await import("./variables/Constantes.js")).default; // luego van estas, que son de uso particular en esta aplicación
for (const metodo in constProps) globalThis[metodo] = constProps[metodo];
if (!entDesarr) globalThis.dominio = {domain: "peliculasconvalorescatolicos.com"};

// Base de datos
globalThis.Sequelize = Sequelize;
globalThis.credenciales = await importCjs(carpArchComp, "variables/Credenciales.js"); // primero van éstas, que son compartidas
const credencsBD = credenciales.bd[entornoBd];
const {database, username, password} = credencsBD;
globalThis.bdNombre = credencsBD.database;
globalThis.sequelize = new Sequelize(database, username, password, credencsBD);
globalThis.bd = (await import("./baseDatos/index.js")).default; // tiene que ir después de 'fs', porque el archivo 'index' usa 'fs'
globalThis.Op = Op;

// Para usar la propiedad "session"
const connection = mysql.createConnection(credenciales.session[entornoBd]);
const MySQLStore = expressMysqlSession(session);
const sessionStore = new MySQLStore(
	{
		expiration: unDia / 1000,
		clearExpired: true,
		checkExpirationInterval: unaHora / 1000,
		useUnixTimestamp: true, // importante para segundos
	},
	connection,
); // la sesión se borra automáticamente un día después de la última novedad del usuario
sessionStore.clearExpiredSessions(); // Elimina sesiones antiguas
app.use(
	session({
		key: "session_id", // nombre de cookie
		secret: "elc-peliculas", // ídem original
		resave: false, // ídem original - no reescribe la sesión en la base de datos si no hubo cambios en los datos de sesión
		saveUninitialized: false, // ídem original
		store: sessionStore, // nuevo
		rolling: true, // reinicia la vida útil con cada novedad en la session
		cookie: {maxAge: unDia}, // la sesión expira automáticamente un día después de la última novedad del usuario
	}),
);

// Todas las carpetas donde se almacenan vistas
const obtieneLasCarpsDeVista = (carpetaVistas) => {
	const subCarpetas = fs.readdirSync(carpetaVistas, {withFileTypes: true});
	const todasLasCarps = [carpetaVistas];

	// Recorre las carpetas
	for (const subCarpeta of subCarpetas)
		if (subCarpeta.isDirectory()) todasLasCarps.push(...obtieneLasCarpsDeVista(carpetaVistas + "/" + subCarpeta.name));

	// Fin
	return todasLasCarps;
};
app.set("view engine", "ejs"); // Terminación de los archivos de vista
const vistas = obtieneLasCarpsDeVista("./vistas");
for (const vista of ["", "Includes"])
	vistas.push("../../9-CompArchs/" + subCarpComps + (subCarpComps ? "/" : "") + "vistas/" + vista);
app.set("views", vistas);

// Variables que dependen de las lecturas de BD
globalThis.baseDatos = await importCjs(carpArchComp, "funciones/BaseDatos.js");
const varsBdComp = await importCjs(carpArchComp, "variables/BaseDatos.js");
const varsBdPartic = (await import("./variables/BaseDatos.js")).default;
const lecturasDeBd = {...(await varsBdComp.lecturasDeBd()), ...(await varsBdPartic.lecturasDeBd())};
for (const campo in lecturasDeBd) globalThis[campo] = lecturasDeBd[campo]; // asigna una variable a cada lectura
const datosPartics = {...varsBdComp.datosPartics(), ...varsBdPartic.datosPartics()};
for (const campo in datosPartics) globalThis[campo] = datosPartics[campo]; // asigna una variable a valores específicos
globalThis.version = novsPeliculas.at(-1).version;

// Variables que requieren 'imports'
globalThis.variables = {
	...(await importCjs(carpArchComp, "variables/Depends.js")),
	...(await import("./variables/Depends.js")).default,
};
globalThis.familiaRutas = variables.familiaRutas();
globalThis.comp = {
	...(await importCjs(carpArchComp, "./funciones/Compartidas.js")),
	...(await import("./rutasContrs/2.0-Familias/FM-ProcsAux.js")).default,
}; // tiene que ir antes que las BD
globalThis.carpRutsComp = path.join(carpArchComp, "rutinas");
globalThis.RT_comp = await importCjs(carpRutsComp, "RT-Comp.js");
globalThis.RT_info = RT_comp.lectura(path.join(carpRaiz, "rutinas"));

// Filtros con 'default'
globalThis.filtrosConsConDefault = {};
for (const prop in variables.filtrosCons)
	if (variables.filtrosCons[prop].default) filtrosConsConDefault[prop] = variables.filtrosCons[prop].default;

// Procesos que dependen de la variable 'globalThis'
const rutinas = (await import("./rutinas/RT-Control.js")).default;
await rutinas.startupMasConfiguracion();

// Vistas - Antiguas
app.use("/producto", (await import("./rutasContrs/Rutas-Anteriores/PR-RutasAnt.js")).default);
app.use("/rclv", (await import("./rutasContrs/Rutas-Anteriores/RCLV-RutasAnt.js")).default);
app.use("/links", (await import("./rutasContrs/Rutas-Anteriores/LK-RutasAnt.js")).default);
app.use("/consultas", (await import("./rutasContrs/Rutas-Anteriores/CN-RutasAnt.js")).default);

// Middlewares transversales
if (entProd) app.use((await import("./middlewares/transversales/clientes-1PideCookies.js")).default);
app.use((await import("./middlewares/transversales/clientes-2Bienvenido.js")).default);
app.use((await import("./middlewares/transversales/urlsUsadas-Session.js")).default);
app.use(await importCjs(carpArchComp, "./middlewares/transversales/clientes-ClienteId.js")); // para obtener el cliente y usuario
app.use(await importCjs(carpArchComp, "./middlewares/transversales/clientes-ContVisitas.js")); // para contar la cantidad de días de navegación
app.use((await import("./middlewares/transversales/clientes-NovsSitio.js")).default); // en función de las novedades, revisa si se debe mostrar algún cartel
app.use(await importCjs(carpArchComp, "./middlewares/transversales/clientes-BenefsLogin.js"));
app.use((await import("./middlewares/transversales/urlsUsadas-BD.js")).default); // para guardar los url navegados

// Vistas - Con base definida
app.use("/revision", (await import("./rutasContrs/3-Revision/RE-Rutas.js")).default);
app.use("/graficos", (await import("./rutasContrs/6-Graficos/GR-Rutas.js")).default);
app.use("/institucional", (await import("./rutasContrs/7-Institucional/IN-Rutas.js")).default);
app.use("/", (await import("./rutasContrs/5-Consultas/CN-Rutas.js")).default);

// Vistas - Por entidad
app.use("/usuarios", await importCjs(carpArchComp, "rutasContrs/US-Rutas.js"));
app.use("/:entidad", (await import("./rutasContrs/2.0-Familias/FM-Rutas.js")).default); // incluye algunas de 'revisión' y corrección
app.use("/:entidad", (await import("./rutasContrs/2.1-Prods-Agregar/PA-Rutas.js")).default); // producto
app.use("/:entidad", (await import("./rutasContrs/2.1-Prods-RUD/PR-Rutas.js")).default); // producto
app.use("/:entidad", (await import("./rutasContrs/2.2-RCLVs/RCLV-Rutas.js")).default); // rclv
app.use("/:entidad", (await import("./rutasContrs/2.3-Links/LK-Rutas.js")).default); // producto y link
app.use("/", (await import("./rutasContrs/9-Miscelaneas/MS-Rutas.js")).default);

// Middlewares transversales
app.use(await importCjs(carpArchComp, "middlewares/transversales/urlDesconocida.js")); // Si no se reconoce el url - se debe informar después de los urls anteriores
