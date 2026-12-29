"use strict";

// Variables
const unaHora = 60 * 60 * 1000;
const unDia = unaHora * 24;
const unaSemana = unDia * 7;
const unMes = unDia * 30;
const unAno = unDia * 365;
const iconos = {
	...{faSolid: "fa-solid", inicio: "fa-home", ayuda: "fa-circle-question"}, // Uso general
	...{triangulo: "fa-triangle-exclamation", entendido: "fa-thumbs-up"}, // Carteles
	...{izquierda: "fa-circle-left", derecha: "fa-circle-right", check: "fa-circle-check", xMark: "fa-circle-xmark"}, // Formularios

	// Ocasionales
	...{agregar: "fa-circle-plus", califica: "fa-chart-simple", eliminar: "fa-trash-can"},
	...{izqDer: "fa-arrow-right-arrow-left", arrAbajo: "fa-arrow-right-arrow-left girar90"},
	...{detalle: "fa-circle-info", edicion: "fa-pen", edicionCambiada: "fa-arrow-right-long", rotar: "fa-rotate-90"},
	...{graficos: "fa-chart-line", chart: "fa-chart-pie", columnas: "fa-chart-simple", area: "fa-chart-area"},
	...{prod: "fa-video", rclv: "fa-child", link: "fa-link", instituc: "fa-building-columns", mail: "fa-envelope"},
	...{login: "fa-circle-user", altaUser: "fa-user-plus", revision: "fa-user-graduate", mantenim: "fa-tools"},
};

export default {
	// Rclv
	prefijosSanto: ["Domingo", "Tomás", "Tomas", "Tomé", "Toribio"], // ponemos 'Tomas' sin acento, por si alguien lo escribe mal
	...{ninguno_id: 1, varios_id: 2, sinApMar_id: 2, idsReserv: 10, sinFecha_id: 400},
	prioridadesRclv: [
		{id: 1, nombre: "Menor", codigo: "menor"},
		{id: 2, nombre: "Estándar", codigo: "estandar"},
		{id: 3, nombre: "Mayor", codigo: "mayor"},
	],
	prefijos: [
		...["Ven", "Venerable"],
		...["Beata", "Beato"],
		...["San", "Santo", "Santa"],
		...["Padre", "Obispo", "Cardenal", "Papa", "Don"],
		...["Madre", "Hna", "Sor"],
	],

	// Usuario
	...{maxIntentosCookies: 30, usAutom_id: 2, usDataEntry_id: 1},

	// Tiempo
	...{unaHora, unDia, unaSemana, unMes, unAno},
	diasSem: ["Dom", "Lun", "Mar", "Mié", "Jue", "Vie", "Sáb"],
	hoy: new Date().toISOString().slice(0, 10),
	...{primerLunesDelAno: null, semanaUTC: null, lunesDeEstaSemana: null, fechaDelAnoHoy_id: null, anoHoy: null},

	// Mensajes
	inputVacio: "Necesitamos que completes este campo",
	selectVacio: "Necesitamos que elijas una opción",
	radioVacio: "Necesitamos que elijas una opción",

	// Otras
	tamMaxImagen: 1024000, // 1Mb
	largoComentario: 150,
	iconos,
	requestsTriviales: ["WhatsApp", "Postman", "TelegramBot", "TwitterBot", "Zabbix"], // evita que se cuenten como visitas
	requestsClientes: {
		"MB-Ch125":
			"Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) SamsungBrowser/27.0 Chrome/125.0.0.0 Mobile Safari/537.36",
		"PC-Ch120":
			"Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
		"PC-Ch124":
			"Mozilla/5.0 (Windows NT 10.0.0; Win64; x64; ) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.6367.93 Chrome/124.0.6367.93 Not-A.Brand/99  Safari/537.36",
		"PC-Ch131":
			"Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
		"PC-Fx": "Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:133.0) Gecko/20100101 Firefox/133.0",
	},
	ImagenesDerecha: null,

	// Carpetas
	carpProvisorio: path.join(carpImgsComp, "9-Provisorio"),
	carpCompUs: {
		contr: path.join(carpArchComp, "rutasContrs"),
		mdw: path.join(carpArchComp, "middlewares/porUsuario"),
		img: path.join(carpImgsComp, "1-Usuarios"),
	},

	// Movimientos de navegación de usuarios
	rutasConHistorial: {
		iguales: [
			// Varios
			["/", "consultas", iconos.inicio],
			["busqueda-rapida", "busquedaRapida", "fa-magnifying-glass"],
			["/usuarios/login", "login", iconos.login],
			["stop", "stop", "fa-ban"],
		],
		startsWith: [
			// Institucional
			["/institucional/contactanos", "contactanos", iconos.mail],
			["/institucional", "institucional", iconos.instituc],

			// Familia
			["/revision/inactivar", "revisionInactivar", iconos.revision, iconos.xMark],
			["/revision/recuperar", "revisionRecuperar", iconos.revision, iconos.check],
			["/revision/", "revision", iconos.revision],

			// Alta de Usuarios
			["/usuarios/alta-mail", "altaDeMail", iconos.altaUser, "fa-caret-up"],
			["/usuarios/envio-exitoso-de-mail", "mailBienvenido", iconos.altaUser, iconos.mail],
			["/usuarios/editables", "altaEditables", iconos.altaUser, "fa-caret-right"], // usuario con edición
			["/usuarios/bienvenido-editables", "editablesBienvenido", iconos.altaUser, "fa-user-check"], // usuario con check
			["/usuarios/perennes", "altaPerennes", iconos.altaUser, "fa-caret-down"], // candado
			["/usuarios/bienvenido-perennes", "perennesBienvenido", iconos.altaUser, "fa-user-check"], // rueda de configuración

			// Otros
			["/mantenimiento", "mantenimiento", iconos.mantenim],
			["/graficos", "graficos", iconos.graficos],
		],
		includes: [
			// Familia "Productos"
			["/detalle/p", "detalleProd", iconos.prod, iconos.detalle],
			["/edicion/p", "edicionProd", iconos.prod, iconos.edicion],
			["/ordena-capitulos/p", "ordenarCaps", iconos.prod, iconos.izqDer],
			["/califica/p", "calificaProd", iconos.prod, iconos.califica],
			["/links/mirar/l", "mirarLink", iconos.prod, "fa-couch"],
			["/abm-links/p", "abmLinks", iconos.prod, iconos.link],
			["/historial/p", "historial", iconos.prod, iconos.izqDer],
			["/inactivar/p", "inactivar", iconos.prod, iconos.xMark],
			["/recuperar/p", "recuperar", iconos.prod, iconos.check],

			// Agregar productos
			["/agregar-pc", "agregarProd-pc", iconos.agregar, "fa-caret-up"],
			["/agregar-im", "agregarProd-im", iconos.agregar, "fa-square-caret-up"],
			["/agregar-ds", "agregarProd-ds", iconos.agregar, "fa-caret-right"],
			["/agregar-fa", "agregarProd-fa", iconos.agregar, "fa-square-caret-right"],
			["/agregar-dd", "agregarProd-dd", iconos.agregar, "fa-caret-down"],
			["/agregar-da", "agregarProd-da", iconos.agregar, "fa-caret-left"],
			["/agregar-cn", "agregarProd-cn", iconos.agregar, iconos.ayuda],
			["/agregar-tr", "agregarProd-tr", iconos.agregar, iconos.check],

			// Familia "Rclvs"
			["/detalle/r", "detalleRclv", iconos.rclv, iconos.detalle],
			["/edicion/r", "edicionRclv", iconos.rclv, iconos.edicion],
			["/agregar/r", "agregarRclv", iconos.rclv, iconos.agregar],
			["/historial/r", "historial", iconos.rclv, iconos.izqDer],
			["/inactivar/r", "inactivar", iconos.rclv, iconos.xMark],
			["/recuperar/r", "recuperar", iconos.rclv, iconos.check],

			// Familia
			["/correccion-del-", "correccion", iconos.revision],
		],
		disconts: [
			["/producto", "antiguaProd", "fa-down-long", iconos.prod],
			["/rclv", "antiguaRclv", "fa-down-long", iconos.rclv],
			["/links", "antiguaLinks", "fa-down-long", iconos.link],
		],
	},
	rutasSinHistorial: {
		includes: ["/eliminado"],
		startsWith: [
			...["/cookies", "/session", "/movimientos-del-dia"], // Miscelaneas
			...["/productos-por-registro/r", "/listados"], // Familias
			"/usuarios",
		],
	},
	familiasRutasTitulo: {
		[iconos.instituc]: "institucional", // fa-building-columns
		[iconos.prod]: "producto", // fa-video
		[iconos.rclv]: "rclv", // fa-child
		[iconos.agregar]: "agregar", // fa-circle-plus
		[iconos.altaUser]: "agregarUsuario", // fa-user-plus
		[iconos.revisar]: "revisión", // fa-user-graduate
		"fa-down-long": "rutaAntigua",
	},
};
