# Impacto de la IA

Medición de la sesión de trabajo del 04/12. Todos los tiempos son **medidos** con el registro de la sesión
(horas de los comandos y del historial) e incluyen revisar y corregir lo que propuso la IA.

| # | Tarea | Tiempo con IA (medido) | Calidad (tests, errores encontrados) | Retrabajo (qué hubo que rehacer) |
|---|---|---|---|---|
| 1 | Entorno: Docker Desktop, PostgreSQL y esquema | ~11 min | Docker no estaba corriendo; se inició y se verificó con `pg_isready` | Esperar el arranque del motor y reintentar |
| 2 | API: esquema, reglas y endpoints RF1–RF5 | ~35 min | 65 tests; se detectaron y corrigieron 3 errores de tipos y varios casos borde | Ajustar la validación de `req.params` en Express 5 |
| 3 | Tests de integración con PostgreSQL real | ~30 min | 65 tests en verde; cubren stock, permisos, estados y ventas | Depurar 2 fallos: emails duplicados entre archivos y el test de ventas mal armado; la revisión final detectó un `409` que filtraba la existencia de un producto ajeno |
| 4 | Depuración del panel de ventas | ~20 min | Se encontró que el test mezclaba compras de dos cooperativas | Reescribir el escenario con dos productos de la misma cooperativa |
| 5 | Web: React + Redux Toolkit, 6 pantallas | ~40 min | 9 tests de componentes; mobile-first con CSS propio | Corregir imports relativos, un matcher de precio y el acceso rápido de la demo |
| 6 | Integración continua (matriz `api`/`web` + PostgreSQL) | ~10 min | `typecheck` y `test` reproducidos en local para ambas carpetas | Ajustar los scripts de la raíz para delegar en cada carpeta |
| 7 | Documentación: README, OpenAPI, plan, bitácora, impacto y cheatsheet | ~30 min | Contrato OpenAPI con 14 operaciones y códigos de error | Completar el README con los problemas frecuentes reales de la sesión |

## Conclusión

- **Donde más tiempo ahorró:** escribir la API y sus tests de integración de una vez. Tener el esquema, las reglas y
  sesenta y pico de tests en una sola pasada es lo que más se aleja del trabajo manual.
- **Donde nos hizo perderlo:** en los tests. La IA escribió un test del panel de ventas que mezclaba cooperativas y
  parecía correcto; encontrar el error llevó más tiempo que escribirlo. También hubo que corregir imports y tipos que
  el compilador marcó.
- **Qué vamos a hacer distinto:** pedir primero el escenario del test (datos de entrada y resultado esperado) y
  recién después el código; y revisar cada respuesta de la IA contra una prueba real antes de darla por buena.
