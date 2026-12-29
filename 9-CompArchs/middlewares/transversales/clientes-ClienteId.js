"use strict"; // Obtiene 'usuario' y 'cliente'

export default async (req, res, next) => {
	// Si es una de las aplicaciones triviales, avanza
	if (comp.omitirMiddlewsTransv(req)) return next();

	// Variables
	let {usuario, cliente} = req.session;

	// Si el 'cliente_id' tiene un valor y coincide en ambas variables, interrumpe la función
	if (usuario && cliente && usuario.cliente_id && usuario.cliente_id == cliente.cliente_id) {
		res.locals.usuario = usuario;
		return next();
	}

	// Usuario: lo obtiene  de su cookie 'email'
	if (!usuario && req.cookies && req.cookies.email) {
		// Obtiene el usuario
		const {email} = req.cookies;
		usuario = await comp.obtieneUsuarioPorMail(email);

		// Si existe el usuario, lleva a cero el campo 'diasSinCartelBenefs'
		if (usuario) {
			baseDatos.actualizaPorId("usuarios", usuario.id, {diasSinCartelBenefs: 0});
			usuario.diasSinCartelBenefs = 0;
		}
		// De lo contrario, borra esa cookie
		else res.clearCookie("email", {...globalThis.dominio});
	}

	// Cliente: 1. Lo obtiene del usuario
	if (usuario) {
		cliente = obtieneCamposNecesarios(usuario);
		res.cookie("cliente_id", cliente.cliente_id, {maxAge: unAno, ...globalThis.dominio});
	}

	// Cliente: 2. Lo obtiene de la cookie 'cliente_id'
	if (!cliente && req.cookies && req.cookies.cliente_id) {
		// Variables
		const {cliente_id} = req.cookies;
		const esUsuario = cliente_id.startsWith("U");

		// Obtiene el cliente
		const tabla = esUsuario ? "usuarios" : "visitas";
		cliente = await baseDatos
			.obtienePorCondicion(tabla, {cliente_id}, "rol")
			.then((n) => (n ? obtieneCamposNecesarios(n) : null));
	}

	// Cliente: 3. No existe: lo crea
	if (!cliente) {
		// Variables
		const datos = {[campoVersion]: version};
		req.session.recienCreado = true;

		// Crea el cliente en la BD
		cliente = await baseDatos.agregaRegistroIdCorrel("visitas", datos);
		const cliente_id = "V" + String(cliente.id).padStart(10, "0");
		await baseDatos.actualizaPorId("visitas", cliente.id, {cliente_id}); // es crítico el 'await'
		cliente = await baseDatos.obtienePorId("visitas", cliente.id, "rol").then((n) => obtieneCamposNecesarios(n));

		// Actualiza o crea la cookie
		res.cookie("cliente_id", cliente_id, {maxAge: unAno, ...globalThis.dominio});
	}

	// Actualiza usuario y cliente
	req.session.cliente = cliente;
	if (usuario) {
		req.session.usuario = usuario;
		res.locals.usuario = usuario;
	}

	// Fin
	return next();
};

// Funciones
const obtieneCamposNecesarios = (usuario) => {
	// Variables
	const camposNecesarios = [
		...["id", "cliente_id"], // identificación
		"fechaUltNaveg", // para el 'contador de navegaciones'
		...["diasNaveg", "visitaCreadaEn"], // para la tabla 'persWebDiaAcum'
		...[campoVersion, "diasSinCartelBenefs"], // para mostrar carteles
		"rol", // para mostrar carteles
	];

	// Obtiene los datos para la variable cliente
	const cliente = {};
	for (const campo of camposNecesarios) cliente[campo] = usuario[campo];

	// Adecua el campo 'visitaCreadaEn'
	cliente.visitaCreadaEn = comp.fechaHora.anoMesDia(cliente.visitaCreadaEn);

	// Fin
	return cliente;
};
