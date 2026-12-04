# Changelog

Todos los cambios importantes de este proyecto se documentan acá.
El formato sigue [Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/) y el versionado
[SemVer](https://semver.org/lang/es/).

## [0.1.0] - 2026-12-04

Primera versión del MVP de Feria Andina.

### Agregado

- **RF1 · Login con dos roles.** Ingreso con email y clave para cooperativas y compradores. La clave se guarda con
  `scrypt` y sal; el token de sesión se guarda hasheado en la base y vence a los 30 días.
- **RF2 · ABM de productos.** La cooperativa publica, edita y borra sus productos con precio y stock. No se puede
  borrar un producto que ya está en un pedido (`409`).
- **RF3 · Pedido del comprador.** Carrito por cooperativa y confirmación transaccional: el stock se bloquea con
  `FOR UPDATE` y, si no alcanza, responde `409 SIN_STOCK` sin dejar datos a medias.
- **RF4 · Estados del pedido.** Avance `recibido → preparado → entregado`, sin retrocesos ni saltos, con fecha y hora
  del último cambio. Repetir el estado actual es idempotente.
- **RF5 · Panel de ventas.** Unidades y total por producto y por mes, siempre acotado a la cooperativa del usuario.
- Reglas de negocio reutilizadas del repo original: stock disponible, descuento por volumen (5 % desde 10 unidades,
  10 % desde 50), mayorista desde 10 unidades y envío gratis desde $50.000.
- Web mobile-first en React + Redux Toolkit: login, catálogo, carrito, mis pedidos, productos y panel de ventas.
- Aislamiento por cooperativa: cada endpoint filtra por la cooperativa del token y los recursos ajenos responden
  `404` para no revelar que existen.
- Tests: 65 en la API (reglas + integración con PostgreSQL real) y 9 en la web (Testing Library).
  Incluye una prueba del acceso rápido con un clic.
- Documentación: `README.md`, `docs/openapi.yaml`, `docs/plan.md`, `docs/bitacora.md`, `docs/impacto.md` y
  `docs/cheatsheet.md`.
- Base de datos reproducible con `docker-compose.yml`, esquema, datos de ejemplo y usuarios de prueba.

### Cambiado

- Las reglas de negocio que vivían en `src/` pasaron a `api/src/reglas/`, con sus tests, para que la API y los tests
  compartan una única implementación.
- `package.json` de la raíz quedó como orquestador de `api/` y `web/`.
- La integración continua ahora usa una matriz `api`/`web` con PostgreSQL 17 y corre `typecheck` y `test` en cada
  carpeta.

### Corregido

- La prueba del panel de ventas mezclaba compras de dos cooperativas; se rearmó con dos productos de la misma
  cooperativa y se verificó el aislamiento.
- Los tests de la API usan la base `feria_test`, separada de la base de desarrollo `feria`.
- La pantalla de ingreso ahora tiene botones **“Entrar como…”** y un botón para mostrar la clave. El email se
  normaliza (sin espacios y en minúsculas) antes de enviarlo, para evitar errores de tipeo en la demo.
- CORS acepta tanto `http://localhost:5173` como `http://127.0.0.1:5173`.
- Borrar un producto de otra cooperativa que tenía pedidos respondía `409` y filtraba que existía. Ahora se valida
  primero la cooperativa y responde `404`, con un test de regresión.

### Seguridad

- Sin dependencias nuevas para autenticación: `node:crypto` (`scrypt`, `timingSafeEqual`, `randomBytes`).
- Consultas SQL siempre parametrizadas.
- Los errores no exponen detalles internos y el login no revela si el email existe.
