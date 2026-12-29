"use strict";

// Start-up - última carpeta git subida: 2.65
console.clear();
globalThis.horarioStartUp = Date.now();

// Imports
import path from "path";
import fs from "fs";
import {fileURLToPath} from "url";
import {Sequelize, Op} from "sequelize";
import express from "express";
import credenciales from "./variables/Credenciales.js";
import baseDatos from "./funciones/BaseDatos.js";
import varsBD from "./variables/BaseDatos.js";
import comp from "./funciones/Compartidas.js";
import RT_comp from "./rutinas/RT-Comp.js";
import rutinas from "./rutinas/RT-Control.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// Variables globales
globalThis.path = path;
globalThis.fs = fs;

// Variables que toman valores de 'path'
globalThis.entProd = globalThis.path.basename(__dirname) == "1-Actual";
globalThis.entPrueba = globalThis.path.basename(__dirname) == "2-Prueba";
globalThis.entDesarr = !entProd && !entPrueba;
console.log(30, entDesarr);


// Variables que dependen del entorno
const entornoBd = !entDesarr ? "produccion" : "desarrollo";

// Carpetas a usar en toda la aplicación - este dominio
globalThis.carpElc = path.join(__dirname, "..", !entDesarr ? ".." : "");
globalThis.carpImgsComp = path.join(carpElc, "9-CompImgs");
globalThis.carpArchComp = path.join(__dirname);

// Variables globales
const {default: constantes} = await import("./variables/Constantes.js");
for (const metodo in constantes) globalThis[metodo] = constantes[metodo];

// Base de datos
globalThis.Sequelize = Sequelize;
const credencsBD = credenciales.bd[entornoBd];
const {database, username, password} = credencsBD;
globalThis.bdNombre = credencsBD.database;
globalThis.sequelize = new Sequelize(database, username, password, credencsBD);
globalThis.bd = await import("./baseDatos/index.js").then((n) => n.default);
globalThis.Op = Op;

// Para conectarse con el servidor
const app = express();
const puerto = entProd ? 4202 : entPrueba ? 4203 : 80;
app.listen(puerto, () => console.log("\nCompArchs - Servidor funcionando...")); // Para conectarse con el servidor

// Variables que dependen de las lecturas de BD
globalThis.baseDatos = baseDatos;
const lecturasDeBd = await varsBD.lecturasDeBd();
for (const campo in lecturasDeBd) globalThis[campo] = lecturasDeBd[campo]; // asigna una variable a cada lectura
const datosPartics = varsBD.datosPartics();
for (const campo in datosPartics) globalThis[campo] = datosPartics[campo]; // asigna una variable a valores específicos

// Variables que requieren 'require'
globalThis.variables = await import("./variables/Depends.js").then((n) => n.default);
globalThis.comp = comp; // tiene que ir antes que las BD

// Rutinas
globalThis.carpRutsComp = path.join(carpArchComp, "rutinas");
globalThis.RT_comp = RT_comp;
globalThis.RT_info = RT_comp.lectura(carpRutsComp);
await rutinas.startupMasConfiguracion();
