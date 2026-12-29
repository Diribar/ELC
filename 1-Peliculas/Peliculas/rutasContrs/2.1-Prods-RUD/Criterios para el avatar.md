CRITERIOS
- Carpetas:
	- Provisorio: donde se descarga la imagen mediante multer
	- Revisar: se mueve allí mediante la controladora post

PROCESOS
- Se descarga el archivo en la carpeta Provisorio
- Se mueve a la carpeta Revisar mediante la controladora post
- Si había un valor anterior en el campo avatar de edición, se elimina el archivo
- Se guarda el nombre del archivo en el campo avatar de la tabla edicion
