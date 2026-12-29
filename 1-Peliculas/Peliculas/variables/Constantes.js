"use strict";

// Variables
const linksSems = 8;

export default {
	// Institucional
	vistasInstitucs: {
		bienvenida: {titulo: "Bienvenida", codigo: "bienvenida", icono: iconos.inicio}, // 'hr' significa que pone una línea divisoria en el menú del header
		"quienes-somos": {titulo: "Quiénes somos", codigo: "quienesSomos", icono: "fa-people-group"},
		"en-que-consiste-este-sitio": {
			titulo: "En qué consiste este sitio",
			codigo: "enQueConsiste",
			icono: "fa-question",
			hr: true,
		},
		"creacion-de-usuario": {titulo: "Creación de un Usuario", codigo: "creacUsuario", icono: "fa-user"},
		"derechos-de-autor": {titulo: "Derechos de Autor", codigo: "derechosAutor", icono: "fa-copyright"},
		// "mision-y-vision": {titulo: "Nuestra Misión y Visión", codigo: "misionVision", icono: "fa-heart"},
		// "nuestro-perfil-de-peliculas": {titulo: "Nuestro Perfil de Películas", codigo: "perfilPelis", icono: "fa-cross"},
		// "peliculas-no-catolicas": {titulo: "Películas no Católicas", codigo: "pelisNoCatolicas", icono: "fa-person-praying"},
	},
	menuUsuario: [
		{titulo: "Mi interés por películas", icono: "fa-heart", href: "/?layout_id=7"},
		{titulo: "Logout", icono: "fa-right-from-bracket", href: "/usuarios/logout"},
	],

	// Gráficos
	graficos: {
		// Clientes
		clientesBD: {
			rubro: "clientes",
			titulo: "Cant. de Clientes en BD",
			url: "cantidad-de-clientes",
			icono: iconos.area,
			resaltar: true,
		},

		// Navegaciones
		navegsDia: {
			rubro: "navegantes",
			titulo: "Navegantes por día",
			url: "navegantes-por-dia",
			icono: iconos.columnas,
			resaltar: true,
		},
		// navegsPorHora: {
		// 	rubro: "navegantes",
		// 	titulo: "Navegantes por hora",
		// 	url: "navegantes-por-hora",
		// 	icono: iconos.columnas,
		// 	select: true,
		// },
		// navegsPorProd: {
		// 	rubro: "navegantes",
		// 	titulo: "Navegantes por producto",
		// 	url: "navegantes-por-producto",
		// 	icono: iconos.columnas,
		// 	select: true,
		// },
		// navegsPorRuta: {
		// 	rubro: "navegantes",
		// 	titulo: "Navegantes por ruta",
		// 	url: "navegantes-por-ruta",
		// 	icono: iconos.columnas,
		// 	select: true,
		// },

		// Productos
		prodsCfcVpc: {
			rubro: "prods",
			titulo: "Películas - CFC / VPC",
			url: "peliculas-cfc-vpc",
			icono: iconos.chart,
		},
		prodsPorPublico: {
			rubro: "prods",
			titulo: "Películas - Público recomendado",
			url: "peliculas-por-publico",
			icono: iconos.chart,
		},
		prodsPorEpocaEstr: {
			rubro: "prods",
			titulo: "Películas - Época de estreno",
			url: "peliculas-por-epoca-de-estreno",
			icono: iconos.columnas,
		},

		// Rclvs
		rclvsRangosSinEfems: {
			rubro: "rclvs",
			titulo: "Rclvs - Rangos sin Efemérides",
			url: "rclvs-rangos-sin-efemerides",
			icono: iconos.columnas,
		},

		// Links
		linksVencim: {
			rubro: "links",
			titulo: "Links - Vencimiento Semanal",
			url: "vencimiento-de-links",
			icono: iconos.columnas,
			resaltar: true,
		},
		linksPorProv: {
			rubro: "links",
			titulo: "Links - Proveedores",
			url: "links-por-proveedor",
			icono: iconos.chart,
		},
	},

	// Productos
	entProds: ["peliculas", "colecciones", "capitulos"],
	entProdsNombre: ["Película", "Colección", "Capítulo"],
	entProdsAsocs: ["pelicula", "coleccion", "capitulo"],
	entProdsCampos_id: ["pelicula_id", "coleccion_id", "capitulo_id"],
	camposProdsDD: [
		{titulo: "Título en castellano", nombre: "nombreCastellano", productos: true, campoInput: 1},
		{titulo: "Título original", nombre: "nombreOriginal", productos: true, campoInput: 1},
		{titulo: "Año de estreno", nombre: "anoEstreno", numero: true, productos: true, campoInput: 1, angosto: true},
		{titulo: "Año de finalización", nombre: "anoFin", numero: true, colecciones: true, campoInput: 1, angosto: true}, // Colecciones
		{
			titulo: "Duración (min)",
			nombre: "duracion",
			numero: true,
			peliculas: true,
			capitulos: true,
			campoInput: 1,
			angosto: true,
		}, // Películas y Capítulos
		{titulo: "País/es", nombre: "paises_id", productos: true},
		{titulo: "Idioma Original", nombre: "idiomaOriginal_id", productos: true, relacInclude: "idioma_original"},
		{titulo: "Dirección", nombre: "direccion", productos: true, campoInput: 2},
		{titulo: "Guión", nombre: "guion", productos: true, campoInput: 2},
		{titulo: "Música", nombre: "musica", productos: true, campoInput: 2},
		{titulo: "Actuación", nombre: "actores", productos: true, campoInput: 2},
		{titulo: "Producción", nombre: "produccion", productos: true, campoInput: 2},
		{titulo: "Sinopsis", nombre: "sinopsis", productos: true, campoInput: 3},
		{titulo: "Avatar", nombre: "avatar", productos: true},
	],
	camposProdsDA: [
		{titulo: "Religión", nombre: "religion_id", relacInclude: "religion"},
		{titulo: "Basada en Hechos Reales", nombre: "bhr", radioBtn: true},
		{titulo: "Es a color", nombre: "color", chkBox: true},
		{titulo: "Es un musical", nombre: "musical", chkBox: true},
		{titulo: "Tiene deporte", nombre: "deporte", chkBox: true},
		{titulo: "Crueldad sensible y explícita", nombre: "crueldad", chkBox: true, exclusivo: ["peliculas", "colecciones"]},
		{titulo: "Mostrar capítulos en consultas", nombre: "capEnCons", chkBox: true, exclusivo: ["colecciones"]},
		{titulo: "Tipo de Actuación", nombre: "tipoActuacion_id", relacInclude: "tipoActuacion"},
		{titulo: "Público sugerido", nombre: "publico_id", relacInclude: "publico"},
		{titulo: "Personaje histórico", nombre: "personaje_id", relacInclude: "personaje", rclv: true},
		{titulo: "Hecho histórico", nombre: "hecho_id", relacInclude: "hecho", rclv: true},
		{titulo: "Tema principal", nombre: "tema_id", relacInclude: "tema", rclv: true},
		{titulo: "Evento en el año", nombre: "evento_id", relacInclude: "evento", rclv: true},
		{titulo: "Época del año", nombre: "epocaDelAno_id", relacInclude: "epocaDelAno", rclv: true},
		{titulo: "Época respecto a Cristo", nombre: "epocaOcurrencia_id", relacInclude: "epocaOcurrencia"},
	],
	dibujosAnimados: "Dibujos Animados",
	documental: "Documental",

	// Rclvs
	entRclvs: ["personajes", "hechos", "temas", "eventos", "epocasDelAno"],
	entRclvsNombre: ["Personaje", "Hecho", "Tema", "Evento en el Año", "Época del Año"],
	entRclvsAsocs: ["personaje", "hecho", "tema", "evento", "epocaDelAno"],
	entRclvsCampos_id: ["personaje_id", "hecho_id", "tema_id", "evento_id", "epocaDelAno_id"],
	camposRclvs: [
		// Todos
		{titulo: "Nombre", nombre: "nombre", rclvs: true},
		{titulo: "Omitir en productos", nombre: "omitirEnProds", rclvs: true, siNo: true},
		{titulo: "Día del Año", nombre: "fechaDelAno_id", rclvs: true, relacInclude: "fechaDelAno"},
		{titulo: "Fecha Móvil", nombre: "fechaMovil", rclvs: true, siNo: true},
		{titulo: "Año Fecha Móvil", nombre: "anoFM", rclvs: true},
		{titulo: "Comentario Móvil", nombre: "comentarioMovil", rclvs: true},
		{titulo: "Prioridad", nombre: "prioridad_id", rclvs: true},
		{titulo: "Avatar", nombre: "avatar", rclvs: true},

		// Personajes y Hechos
		{titulo: "País de referencia", nombre: "pais_id", personajes: true, hechos: true, relacInclude: "pais"},
		{
			...{titulo: "Época", nombre: "epocaOcurrencia_id", personajes: true},
			...{hechos: true, relacInclude: "epocaOcurrencia"},
		},
		{titulo: "Alternativo", nombre: "nombreAltern", personajes: true, hechos: true},
		{titulo: "Nombre en la frase", nombre: "leyNombre", personajes: true, hechos: true},

		// Personajes
		{titulo: "Sexo", nombre: "genero_id", personajes: true, relacInclude: "genero"},
		{titulo: "Año de Nacim.", nombre: "anoNacim", personajes: true},
		{titulo: "Religión", nombre: "religion_id", personajes: true, relacInclude: "religion"},
		{titulo: "Rol en la Iglesia", nombre: "rolIglesia_id", personajes: true, relacInclude: "rolIglesia"},
		{titulo: "Proceso de Canonizac.", nombre: "canon_id", personajes: true, relacInclude: "canon"},
		{titulo: "Aparición Mariana", nombre: "apMar_id", personajes: true, relacInclude: "apMar"},

		// Hechos y Eventos
		{titulo: "Hoy estamos", nombre: "hoyEstamos_id", hechos: true, eventos: true, relacInclude: "hoyEstamos"},

		// Hechos
		{titulo: "Año de Comienzo", nombre: "anoComienzo", hechos: true},
		{titulo: "Hecho de la Iglesia", nombre: "soloCfc", hechos: true, siNo: true},
		{titulo: "Es una aparición mariana", nombre: "ama", hechos: true, siNo: true},

		// Epocas del año
		{titulo: "Días de Duración", nombre: "diasDeDuracion", epocasDelAno: true},
		{titulo: "Comentario Duración", nombre: "comentarioDuracion", epocasDelAno: true},
		{titulo: "Carpeta de Imágenes", nombre: "carpetaAvatars", epocasDelAno: true},

		// Todas salvo personajes
		{
			...{titulo: "Genero", nombre: "genero_id", relacInclude: "genero"},
			...{hechos: true, temas: true, eventos: true, epocasDelAno: true},
		},
	],

	// Links
	camposLinks: [
		{titulo: "Calidad", nombre: "calidad"},
		{titulo: "En castellano", nombre: "castellano", siNo: true},
		{titulo: "Subtítulos", nombre: "subtitulos", siNo: true},
		{titulo: "Gratuito", nombre: "gratuito", siNo: true},
		{titulo: "Tipo", nombre: "tipo_id", relacInclude: "tipo"},
		{titulo: "Completo", nombre: "completo"},
		{titulo: "Parte", nombre: "parte"},
	],
	linkSemInicial: 1,
	linksSems,
	linksVU_estandar: unaSemana * linksSems,
	...{sinLinks: 0, linksTalVez: 1, conLinks: 2},
	cantLinksVencPorSem: null,
	provsListaNegra: ["gloria.tv"],
	provsQueNoRespetanCopyright: [
		{nombre: "Cuevana", url: "cuevana"},
		{nombre: "Google Drive", url: "drive.google.com/"},
	],
	calidadesDeLink: [240, 360, 480, 720, 1080],

	// Mensajes
	rclvSinElegir: "Necesitamos que respondas alguna de las opciones",
	ayudaLinks: {
		parrafo: "<em>Color de los bordes (simil semáforo):</em>",
		mensajes: [
			"<i class='" + iconos.faSolid + " fa-circle enCast'></i> hablada en <b>castellano</b>",
			"<i class='" + iconos.faSolid + " fa-circle subtCast'></i> <b>subtitulos</b> en castellano",
			"<i class='" + iconos.faSolid + " fa-circle otroIdioma'></i> hablada en <b>otro</b> idioma",
			"<i class='" + iconos.faSolid + " fa-circle elegi'></i> <b>elegí</b> el idioma",
		],
	},
	beneficiosLogin: [
		"Influir en el contenido de nuestro sitio.",
		"Marcar tus preferencias por película.",
		"Ver tu historial de películas consultadas.",
	],
	mensajesProds: {
		publico: [
			"Mayores solamente: escenas que pueden dañar la sensibilidad de un menor.",
			"Mayores (apto familia): de poco interés para un menor de 12-14 años.",
			"Familia: ideal para compartir en familia y que todos la disfruten.",
			"Menores (apto familia): de poco interés para un adulto.",
			"Menores solamente: apuntado a un público infantil.",
		],
		epocaOcurrencia: ["Varias: si el nudo de la trama ocurre en más de una época."],
		personaje: ["Si son varias las personas, podés poner la más representativa, o un nombre que las englobe a todas."],
		hecho: ["Si son varios los hechos, podés poner el más representativo, o uno genérico que los englobe a todos."],
		tema: ["Poné el más representativo."],
		evento: ["Poné el más representativo."],
		epocaDelAno: ["Poné la fecha en la que comienza."],
	},

	// Consultas
	cnCabeceraDefault_id: 4, // El 'default' es "Clásico"
	layoutDefault_id: 2, // El default es "Elegidas al azar"
	religionesDefault: "CFC,MP,VPC",

	// Otras
	eliminarCuandoSinEntidadId: ["statusHistorial", "edicsHistorial", "misConsultas", "pppRegistros", "calRegistros", "capturas"],
	setTimeOutStd: 2000,
	imgInstitucional: "/imgsPropio/Varios/Institucional.jpg",
	statusErrores: [],
	asuntosContactanos: [
		{descripcion: "Comentario sobre nuestro sitio", codigo: "sitio"},
		{descripcion: "Comentario sobre una película", codigo: "producto"},
		{descripcion: "Otro motivo", codigo: "varios"},
	],
	campoVersion: "versPeliculas",
	buscaImgsGoogle: {pre: "//google.com/search?q=", post: "&tbm=isch&tbs=isz:l&hl=es-419&imgar=t%7Cxt"},
	continentes: ["América", "Europa", "Africa", "Asia", "Oceanía"],
	sinFecha_id: 400,

	// Carpetas
	carpProds: {
		revisar: path.join(carpImgsProp, "1-Productos", "Revisar"),
		final: path.join(carpImgsProp, "1-Productos", "Final"),
	},
	carpRclvs: {
		revisar: path.join(carpImgsComp, "2-Rclvs", "Revisar"),
		final: path.join(carpImgsComp, "2-Rclvs", "Final"),
	},
	rutaNombreMulter: path.join(carpArchComp, "middlewares/varios/multer.js"),
};
