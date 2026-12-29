"use strict";

// Imports
import {fileURLToPath, pathToFileURL} from "url";

// Variables
const {dirname} = path;
const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const nombreDeEsteArch = path.basename(__filename); // el nombre de este archivo
const nombreDeEstaCarp = path.basename(__dirname);
const rutaComps = path.join(carpArchComp, nombreDeEstaCarp);
const tablas = {};

// Obtiene las carpetas
const obtieneCarps = (carpeta) =>
	["/", ...fs.readdirSync(carpeta)] // obtiene el listado de subcarpetas
		.filter((n) => !n.includes(".")) // descarta los archivos
		.map((n) => path.join(carpeta, n)); // agrega la ruta
const carpetas = [...obtieneCarps(__dirname), ...obtieneCarps(rutaComps)];

// Agrega cada tabla a 'tablas'
for (const carpeta of carpetas) {
	// Obtiene los archivos de la carpeta
	const archivos = fs.readdirSync(carpeta).filter((arch) => arch !== nombreDeEsteArch && path.extname(arch) == ".js"); // archivo distinto a éste y con terminación correcta

	// Agrega cada tabla al objeto tablas
	for (const archivo of archivos) {
		// Obtiene la ruta del archivo en formato 'url' y lo importa
		const rutaArchivo = path.join(carpeta, archivo);
		const rutaArchivoHref = pathToFileURL(rutaArchivo).href;
		const {default: modulo} = await import(rutaArchivoHref);

		// Obtiene la tabla y la agrega al objeto tablas
		const tabla = modulo(sequelize, Sequelize.DataTypes);
		tablas[tabla.name] = tabla;
	}
}

// Agrega las asociaciones
for (const tabla in tablas) if (tablas[tabla].associate) tablas[tabla].associate(tablas);

// Agrega las funciones
tablas.Sequelize = Sequelize;
tablas.sequelize = sequelize;

// Fin
export default tablas;
