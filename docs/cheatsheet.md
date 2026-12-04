# Cheatsheet del equipo (una página)

## Prompts que funcionaron

| Para qué | Prompt (actor, objetivo, contexto, restricciones, formato) |
|---|---|
| Endpoint nuevo | «Como backend del proyecto Feria Andina, implementá `POST /pedidos` en TypeScript estricto sin agregar dependencias. Tiene que validar stock en una transacción y responder `409 SIN_STOCK` si no alcanza. Entregá el código y los tests de integración con Supertest.» |
| Revisar acceso | «Revisá `api/src/rutas/pedidos.ts`: la cooperativa tiene que salir del token, nunca del body ni de la query. Si el pedido es de otra cooperativa, respondé `404`, no `403`. Mostrame el test que lo prueba con dos cooperativas.» |
| Depurar un test | «Este test falla con esta salida: ⟪pegar salida⟫. Antes de cambiar el test, revisá el código y los datos de la base para encontrar la causa. Explicá qué asumía mal el test.» |
| Documentar | «Escribí el `README.md` para que otra persona pueda correr el proyecto en otra máquina: requisitos, pasos, usuarios de prueba, comandos, variables de entorno y problemas frecuentes. No inventes pasos que no estén en el repo.» |
| Cerrar una tarea | «Resumí qué cambió para el RF⟪n⟫, cómo se verificó y qué decisión quedó. Formato: tres bullets para `docs/bitacora.md` y una entrada para `CHANGELOG.md`.» |

## Comandos

| Comando | Qué hace |
|---|---|
| `docker compose up -d` | Levanta PostgreSQL 17 con esquema y datos de ejemplo |
| `docker compose down -v` | Borra el contenedor y el volumen (base limpia) |
| `cd api && npm install` | Instala dependencias de la API |
| `cd api && npm run db:inicializar` | Aplica esquema y usuarios de prueba (idempotente) |
| `cd api && npm run db:inicializar -- --reiniciar` | Borra y recrea la base `feria` |
| `cd api && npm run dev` | API en `http://localhost:3001` |
| `cd api && npm test` | Tests de reglas e integración (usa la base `feria_test`) |
| `cd api && npm run typecheck` | TypeScript estricto |
| `cd web && npm install` | Instala dependencias de la web |
| `cd web && npm run dev` | Web en `http://localhost:5173` |
| `cd web && npm test` | Tests de componentes |
| `cd web && npm run typecheck` | TypeScript estricto |
| `docker exec feria-andina-db psql -U postgres -d feria -c "SELECT * FROM pedidos;"` | Consultar la base de desarrollo |
| `npm.cmd ...` | En PowerShell, si `npm` no carga por la política de ejecución |

## Reglas de nuestro AGENTS.md

- TypeScript estricto: **no usar `any`**.
- Nombres del dominio en **español** (`producto`, `pedido`, `cooperativa`, `venta`).
- Commits con **Conventional Commits** (`feat:`, `fix:`, `docs:`, `test:`, `chore:`).
- **No agregar dependencias** nuevas sin avisar.
- **No leer ni modificar archivos `.env`**.

Reglas propias que agregamos:

- La cooperativa del usuario sale del token, nunca del body ni de la query.
- Un recurso de otra cooperativa responde `404`.
- El stock se valida y descuenta en una transacción.
- Los tests no tocan la base de desarrollo.

## Errores típicos de la IA que vimos

| Error | Cómo lo detectamos | Cómo lo evitamos |
|---|---|---|
| Test de ventas que mezclaba compras de dos cooperativas | El panel devolvía una fila donde el test esperaba dos; se comparó con la base y la segunda compra era de otra cooperativa | Pedir el escenario (datos y resultado esperado) antes del test y verificar el aislamiento |
| Imports relativos incorrectos al mover archivos | `tsc --noEmit` marcó «Cannot find module» | Correr `typecheck` después de cada movimiento de archivos |
| Usar `403` para datos de otra cooperativa | Revisión de la skill `revisar-acceso` | Convención del proyecto: `404` para no revelar que el recurso existe |
| Confiar el stock solo a la capa de aplicación | Revisión del endpoint de pedidos | Transacción con `SELECT … FOR UPDATE` y test de stock justo |
| Asumir que el test corre contra la base de desarrollo | Se vio que `npm test` recreaba `feria` | Base `feria_test` en `tests/setup-env.ts` y `global-setup.ts` |
| Sugerir dependencias nuevas para algo que ya resuelve Node | Revisión de `package.json` | `node:crypto` para hash y token; avisar antes de instalar |
