"use strict";

// Imports
import multer from "multer";

// Variables
const storage = multer.diskStorage({
	destination: (req, file, cb) => cb(null, carpProvisorio),
	filename: (req, file, cb) => cb(null, Date.now() + path.extname(file.originalname)),
});

// Si no existe la carpeta 'provisorio', la crea
if (!comp.gestionArchivos.existe(carpProvisorio)) fs.mkdirSync(carpProvisorio);

// Guarda la imagen
export default multer({
	storage,
	fileFilter: (req, file, cb) => {
		// Variables
		const archivoEsImagen = file.mimetype.startsWith("image/");
		const tamArchivo = Number(req.headers["content-length"]);

		// Fin
		return cb(null, archivoEsImagen && tamArchivo <= tamMaxImagen);
	},
});


