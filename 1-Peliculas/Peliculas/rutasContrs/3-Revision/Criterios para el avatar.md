CRITERIOS
- Carpetas:
	- Provisorio: sólo si se lo carga en el paso de Revisión de alta de Rclv
	- Revisar: si se agregó una imagen de Rclv en la revisión del alta, se la mueve allí mediante la controladora post
	- Final: cuando se revisa el alta (status distinto de creado)

PROCESOS
- Revisión cambio de status:
	- Alta / Rechazo: mueve el archivo de la carpeta Revisar a Final ---> NUEVO
	- Reenvíos:
		- Si tiene un valor en el campo avatar de edicion: a Revisión de Avatar ---> NUEVO
		- Status final creadoAprob o aprob+edicion: a Revisión de Edición
		- Else: al Tablero de Revisión
- Revisión de Avatar:
	- El original está siempre en la carpeta Final ---> NUEVO
	- En edición, elimina el valor del campo avatar
	- Cambio aprobado:
		- Elimina el archivo original
		- Mueve el archivo de edición, de la carpeta Revisar a Final
		- En original, reemplaza el valor del campo avatar con el de la edición
	- Cambio rechazado: elimina el archivo de edición
	- Reenvíos:
		- Status creadoAprob, o aprobado con edición: a Revisión de Edición
		- Else: al Tablero de Revisión
