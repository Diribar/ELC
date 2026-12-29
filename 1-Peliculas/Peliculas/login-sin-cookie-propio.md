En todos los casos, carece de cookies propios

1. No los trae en el url, no trae "sinCookie", y no es "limpiezaUrl"
	- pide los cookies con pideCookies = true
	- redirige a elc

2. Sí los trae en el url
	- copia las cookies en elc2

3. Url "sucio"
	- guarda cookie "limpiezaUrl"
	- cambia los params quitando la suciedad
	- redirige a elc2
