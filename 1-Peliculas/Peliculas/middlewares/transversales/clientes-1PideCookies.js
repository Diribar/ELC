"use strict";

export default async (req, res, next) => {
	// Si corresponde, interrumpe la función
	if (req.method != "GET") return next();
	if (req.originalUrl.includes("/inactivar-captura/")) return next();
	if (
		req.session.cliente || // Si ya hay una visita previa
		req.session.bienvenido || // Si ya se aceptó el cartel de 'Bienvenido'
		(req.cookies && req.cookies.cliente_id) || // Si ya hay una visita previa
		comp.omitirMiddlewsTransv(req) ||
		false
	)
		return next();

	// Variables
	const {cliente_id, email, sinCookie} = req.query;
	const {limpiezaUrl} = req.cookies || {};

	// Condiciones: no trae cookies en el url y no es limpieza
	if (!cliente_id && !sinCookie && !limpiezaUrl) {
		console.log(22, "Busca cookies en elc", req.originalUrl);
		// Variables
		const url = "https://evangelicemoslacultura";
		const ext = entProd || entPrueba ? ".com" : ":3001";
		const pideCookies = (Object.keys(req.query).length ? "&" : "?") + "pideCookies=true";

		// Guarda la cookie 'limpiezaUrl' y redirige a 'evangelicemoslacultura.com' para conseguir las cookies
		return res.redirect(url + ext + req.originalUrl + pideCookies);
	}

	// Condicion 2: trae las cookies en el url
	if (cliente_id) {
		console.log(34, "Crea cookies propios");
		// Guarda las cookies
		res.cookie("cliente_id", cliente_id, {maxAge: unAno});
		if (email) res.cookie("email", email, {maxAge: unAno});

		// Elimina los datos de session
		delete req.session.usuario;
	}

	// Limpia el url
	if (cliente_id || email || sinCookie) {
		// Si la url no trae query, no limpia
		if (!req.originalUrl.includes("/?")) return next();

		// Crea la cookie
		res.cookie("limpiezaUrl", true, {maxAge: 1000 * 60}); // un minuto

		// Limpia el 'originalUrl'
		let urlFinal = req.originalUrl.split("/?")[0] + "/?";

		// Le agrega el req.query original, quitándole los campos no deseados
		for (const campo in req.query)
			if (!["cliente_id", "email", "sinCookie"].includes(campo)) urlFinal += campo + "=" + req.query[campo] + "&";

		// Quita el sobrante
		urlFinal = urlFinal.slice(0, -1);

		// Redirige a la url limpia
		return res.redirect(urlHost + urlFinal);
	}

	// Fin
	return next();
};
