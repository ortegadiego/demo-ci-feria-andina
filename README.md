# Feria Andina

MVP de una feria de cooperativas: cada cooperativa publica sus productos y gestiona los pedidos, y cada comprador
arma un pedido desde el catálogo. La app está pensada primero para el teléfono.

- **API**: Node.js + Express + TypeScript + PostgreSQL.
- **Web**: React + Redux Toolkit + Vite.
- **Tests**: Vitest + Supertest (API) y Testing Library (Web).

## Requisitos

| Herramienta | Versión usada | Para qué |
|---|---|---|
| Node.js | 22 o superior (CI usa 24) | Correr la API, la web y los tests |
| npm | 10 o superior | Instalar dependencias |
| Docker Desktop | cualquiera reciente | Levantar PostgreSQL sin instalarlo |

No hace falta instalar PostgreSQL ni crear un archivo `.env`: los valores por defecto coinciden con
`docker-compose.yml`. Si necesitás otros, se pasan por variables de entorno (ver más abajo).

## Puesta en marcha (5 pasos)

Desde la raíz del repositorio:

```bash
# 1. Base de datos: crea el contenedor, el esquema y los datos de ejemplo.
docker compose up -d

# 2. Dependencias de la API.
cd api
npm install

# 3. Datos de prueba (usuarios con clave). Es idempotente: se puede repetir.
npm run db:inicializar

# 4. API en http://localhost:3001
npm run dev
```

En **otra terminal**:

```bash
cd web
npm install
npm run dev
```

Abrí **http://localhost:5173** (tiene que ser esa URL, no `http://localhost:3001`, que es la API) y entrá con
alguno de los usuarios de prueba. En la pantalla de ingreso también hay botones **“Entrar como…”** que completan
el email y la clave con un clic.

> Si el contenedor ya existía de una corrida anterior, el esquema no se vuelve a aplicar.
> Para empezar de cero: `docker compose down -v && docker compose up -d` y repetir los pasos.

### Usuarios de prueba

La clave de los tres es **`feria1234`** (solo para desarrollo local y CI). Copiala sin espacios extra y respetá
minúsculas. Si no querés escribirla, usá los botones de acceso rápido de la pantalla de ingreso.

| Email | Rol | Cooperativa |
|---|---|---|
| `rosa@manosdelaquebrada.test` | cooperativa | Manos de la Quebrada |
| `elena@tejedorasdetilcara.test` | cooperativa | Tejedoras de Tilcara |
| `comprador@feria.test` | comprador | — |

## Qué se puede hacer (RF1–RF5)

| RF | Historia | Dónde |
|---|---|---|
| RF1 | Login con dos roles: cooperativa y comprador. | `POST /auth/login`, pantalla de ingreso |
| RF2 | La cooperativa publica, edita y borra productos con stock. | `GET/POST/PUT/DELETE /productos`, pestaña *Mis productos* |
| RF3 | El comprador arma un pedido; si pide más que el stock, recibe `409`. | `POST /pedidos`, pestaña *Catálogo* + *Mi pedido* |
| RF4 | La cooperativa avanza el pedido: recibido → preparado → entregado. | `PATCH /pedidos/:id/estado`, pestaña *Pedidos* |
| RF5 | Panel de ventas por producto y por mes. | `GET /ventas`, pestaña *Ventas* |

Reglas que ya existían en el repo y se conservaron:

- No se vende más que el stock disponible (`api/src/reglas/stock.ts`).
- Descuento por volumen: 5 % desde 10 unidades y 10 % desde 50 (`api/src/reglas/descuento.ts`).
- Mayorista desde 10 unidades y envío gratis desde $50.000 (reglas disponibles, sin pantalla propia).
- Cada cooperativa solo ve y modifica lo suyo; los pedidos ajenos responden `404`.

## Comandos

Todos se corren dentro de `api/` o `web/`.

| Comando | Dónde | Qué hace |
|---|---|---|
| `npm run dev` | api | API con recarga automática en `http://localhost:3001` |
| `npm run dev` | web | Web con recarga automática en `http://localhost:5173` |
| `npm test` | api | 65 tests (reglas + integración con PostgreSQL) |
| `npm test` | web | 9 tests de componentes con Testing Library |
| `npm run typecheck` | api / web | TypeScript estricto, sin emitir |
| `npm run build` | api | Compila a `api/dist` |
| `npm run build` | web | Compila la web a `web/dist` |
| `npm run db:inicializar` | api | Aplica esquema y datos de prueba |
| `npm run db:inicializar -- --reiniciar` | api | Borra y recrea la base `feria` (¡pierde datos!) |

Los tests de la API usan una base aparte, `feria_test`, y la recrean en cada corrida: **no tocan** la base de
desarrollo. En CI se usa la base `feria_test` del servicio de PostgreSQL.

Desde la raíz también están `npm run typecheck`, `npm test` y `npm run lint`, que delegan en `api/` y `web/`.

## Variables de entorno

Todas son opcionales; estos son los valores por defecto.

| Variable | Por defecto | Uso |
|---|---|---|
| `PORT` | `3001` | Puerto de la API |
| `PGHOST` | `localhost` | Host de PostgreSQL |
| `PGPORT` | `5432` | Puerto de PostgreSQL |
| `PGUSER` | `postgres` | Usuario |
| `PGPASSWORD` | `solo-local` | Clave local (definida en `docker-compose.yml`) |
| `PGDATABASE` | `feria` | Base de desarrollo |
| `CORS_ORIGEN` | `http://localhost:5173,http://127.0.0.1:5173` | Orígenes permitidos, separados por coma |
| `VITE_API_URL` | `http://localhost:3001` | URL de la API que usa la web |

> El repositorio no incluye archivos `.env`. Si los usás, no se versionan (están en `.gitignore`).

## API

La especificación completa está en [`docs/openapi.yaml`](docs/openapi.yaml).

| Método | Ruta | Rol | Descripción |
|---|---|---|---|
| `POST` | `/auth/login` | público | Devuelve `token` y `usuario` |
| `POST` | `/auth/salir` | autenticado | Cierra la sesión |
| `GET` | `/auth/yo` | autenticado | Usuario de la sesión |
| `GET` | `/cooperativas` | autenticado | Lista de cooperativas |
| `GET` | `/productos?cooperativaId=` | autenticado | Catálogo (filtro opcional) |
| `POST` | `/productos` | cooperativa | Publica un producto |
| `PUT` | `/productos/:id` | cooperativa | Edita un producto propio |
| `DELETE` | `/productos/:id` | cooperativa | Borra un producto propio sin pedidos |
| `GET` | `/pedidos` | autenticado | Comprador: sus pedidos. Cooperativa: los recibidos |
| `POST` | `/pedidos` | comprador | Crea el pedido en una transacción |
| `GET` | `/pedidos/:id` | autenticado | Detalle, si es propio |
| `PATCH` | `/pedidos/:id/estado` | cooperativa | Avanza el estado |
| `GET` | `/ventas` | cooperativa | Ventas por producto y por mes |
| `GET` | `/salud` | público | Estado del servicio |

Errores uniformes: `{ "error": { "mensaje": "...", "codigo": "..." } }`.
Códigos usados: `DATOS_INVALIDOS` (400), `NO_AUTENTICADO` (401), `SIN_PERMISO` (403), `NO_ENCONTRADO` (404),
`SIN_STOCK` y `TRANSICION_INVALIDA` (409).

### Autenticación

El login devuelve un token aleatorio. Se envía en cada request:

```
Authorization: Bearer <token>
```

En la base solo se guarda el hash SHA-256 del token, y la clave se guarda con `scrypt` y sal por usuario.
Las sesiones vencen a los 30 días.

## Estructura del repositorio

```
api/
  sql/                  esquema y datos de ejemplo
  scripts/              inicialización de la base
  src/
    reglas/             reglas de negocio con sus tests unitarios
    rutas/              endpoints por recurso
    app.ts, server.ts   aplicación Express
  tests/                tests de integración con Supertest
web/
  src/
    componentes/        pantallas (login, catálogo, carrito, pedidos, productos, ventas)
    estado/             slices de Redux Toolkit
    api.ts              cliente HTTP tipado
docs/
  openapi.yaml          contrato de la API
  bitacora.md           decisiones y cómo se verificaron
  impacto.md            medición del uso de IA
  plan.md               plan de trabajo y equipo
  cheatsheet.md         prompts y comandos del equipo
```

## Integración continua

`.github/workflows/ci.yml` corre en cada push y pull request a `main`, con una matriz `api` y `web`:
`npm ci` → `npm run typecheck` → `npm test`. El job levanta PostgreSQL 17 como servicio y lo usa la API.
En GitHub, `main` se protege exigiendo que el job `test` pase antes de mergear (se configura en
*Settings → Branches*; no se puede versionar).

## Problemas frecuentes

| Síntoma | Causa y solución |
|---|---|
| `failed to connect to the docker API` | Docker Desktop no está abierto. Abrilo y esperá a que inicie. |
| `No se pudo conectar con la API` en la web | La API no está corriendo en `3001`, o `VITE_API_URL` apunta a otro lado. |
| No puedo entrar con el email y la clave | Usá los botones **“Entrar como…”** de la pantalla de ingreso. Si sigue, verificá que estés en `http://localhost:5173` (no en `:3001`) y refrescá con `Ctrl+F5`. La clave es `feria1234`, en minúsculas y sin espacios. |
| Entré pero no veo los datos | Corré `npm run db:inicializar` dentro de `api/` para recrear los usuarios y productos de prueba. |
| `EADDRINUSE` | Ya hay algo en el puerto `3001` o `5173`. Cerrá el proceso anterior. |
| `password authentication failed` | El contenedor se creó con otra clave. `docker compose down -v` y volver a levantar. |
| Los datos de ejemplo no aparecen | La carpeta `api/sql` solo se aplica al crear el volumen. Corré `npm run db:inicializar`. |
| `npm` no carga en PowerShell | Usá `npm.cmd` o ajustá la política de ejecución de PowerShell. |

## Limitaciones conocidas

- Un pedido es de una sola cooperativa (el carrito se vacía al cambiar de cooperativa).
- El pago y el envío no están implementados; el total es informativo.
- Los usuarios se crean por script; no hay registro público ni recuperación de clave.
- No hay paginación: el catálogo y los pedidos se listan completos (suficiente para el MVP).
