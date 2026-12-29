CRITERIOS
- Al confirmar el producto, tiene que estar descargado para prevenir que se pierda
- Carpetas:
	- Provisorio: sólo si se lo carga en DD
	- Revisar:
		- Cuando se confirma el producto
		- Sólo para status creado y ediciones
	- Final: el producto fue revisado (status distinto de creado)
- Campo avatar: en original y edicion

PROCESOS AGREGAR
- Solo puede haber un valor de avatar en original o edicion; no puede haber en ninguno ni en ambos
- CON url (TMDB):
	- En Desambiguar, se guarda el url en el campo avatar de original y de consolidado
	- Confirmar post:
		- Se descarga el archivo en la carpeta Revisar
		- En original se reemplaza el url del campo avatar por el nombre del archivo ---> NUEVO
		- Tabla edicion: el campo avatar se comporta como uno más (quedará vacío)
- SIN url (IM, FA y TMDB s/url):
	- Tabla original: el campo avatar queda vacío en todo momento
	- En DD:
		- Se descarga el archivo en la carpeta Provisorio
		- Se guarda el nombre del archivo en el campo avatar del consolidado (no del original)
	- Confirmar post:
		- Tabla original: el campo avatar se comporta como uno más, quedará vacío
		- Se mueve el archivo a la carpeta Revisar
		- El avatar quedará guardado solamente en la tabla edicion
