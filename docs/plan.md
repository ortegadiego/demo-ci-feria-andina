# Plan de trabajo · Feria Andina

## 1. Objetivo

Entregar un MVP que permita a las cooperativas de la feria publicar productos con stock y recibir pedidos, y a los
compradores armar un pedido sin superar el stock disponible. Cada cooperativa solo puede ver y modificar lo suyo.

## 2. Alcance

**Dentro del MVP (RF1–RF5)**

| RF | Historia | Criterio de aceptación |
|---|---|---|
| RF1 | Login con dos roles | Un usuario de cooperativa y uno comprador entran con email y clave; cada uno ve su navegación. Sin token, la API responde `401`. |
| RF2 | ABM de productos con stock | La cooperativa crea, edita y borra sus productos; no puede tocar los de otra (`404`). El stock no puede ser negativo. |
| RF3 | Pedido del comprador | El comprador arma un pedido con uno o más productos de una cooperativa. Si pide más que el stock, `409` y no se descuenta nada. |
| RF4 | Estados del pedido | La cooperativa avanza `recibido → preparado → entregado`; no puede retroceder ni saltear (`409`). Queda fecha y hora del cambio. |
| RF5 | Panel de ventas | La cooperativa ve unidades y total por producto y por mes; nunca aparecen ventas de otra cooperativa. |

**Fuera de alcance**

- Pago, facturación y envío real.
- Registro público y recuperación de clave.
- Notificaciones por email o push.
- Aplicación móvil nativa (la web es responsive).

## 3. Equipo y roles

| Integrante | Usuario de GitHub | Rol principal | Responsabilidades |
|---|---|---|---|
| Diego Ortega | `@diego-ortega` | Tech lead · Backend · DevOps | API, base de datos, CI, revisión de acceso, despliegue |
| Rosa Vilte | `@rosa-vilte` | Frontend · QA · Bitácora | Web, tests de componentes, documentación y bitácora |

Reglas de trabajo:

- Nadie mergea su propio PR sin revisión del otro.
- Cada PR referencia el RF que resuelve y trae sus tests.
- La bitácora y el impacto se actualizan en el mismo PR, no al final.

## 4. Arquitectura

```
Navegador (React + Redux Toolkit)
        │  HTTP/JSON + Bearer token
        ▼
API Express + TypeScript
        │  SQL parametrizado
        ▼
PostgreSQL 17 (Docker)
```

- **`api/`**: rutas por recurso, reglas de negocio puras en `src/reglas/` (con tests unitarios) e integración con
  Supertest contra PostgreSQL real.
- **`web/`**: pantallas por rol, slices de Redux Toolkit para sesión, catálogo y carrito; cliente HTTP tipado.
- **`docs/`**: contrato OpenAPI, plan, bitácora, impacto y cheatsheet.

Decisiones que no se negocian:

- La cooperativa del usuario siempre sale del token, nunca del body ni de la query.
- El stock se valida y descuenta en una transacción con bloqueo de filas.
- Los recursos de otra cooperativa responden `404`.
- Los tests usan una base aparte (`feria_test`) y no tocan la de desarrollo.

## 5. Cronograma

| Día | Hito | Entregable |
|---|---|---|
| Lun 01/12 | Planificación | Este plan, tablero creado, RF acordados |
| Mar 02/12 | Base de datos y RF1–RF2 | Esquema, login, ABM de productos con tests |
| Mié 03/12 | RF3–RF5 | Pedidos con stock, estados, panel de ventas con tests |
| Jue 04/12 (mañana) | Web y CI | Pantallas por rol, pipeline verde, documentación |
| Jue 04/12 23:59 | Entrega | Repositorio con todo mergeado en `main` |

## 6. Tablero (GitHub Projects)

Columnas: **Backlog → Listo → En curso → En revisión → Hecho**.

Cada tarjeta:

- Título con el RF (`RF3 · Confirmar pedido y validar stock`).
- Descripción con criterio de aceptación y link a la sección de `docs/openapi.yaml`.
- Checklist: código, tests, documentación, PR revisado.

## 7. Definición de terminado

Una tarea está terminada cuando:

1. El código está mergeado en `main` y el pipeline de CI está verde.
2. Tiene tests que cubren el camino feliz y al menos un caso de error o de acceso indebido.
3. La API está documentada en `docs/openapi.yaml`.
4. La decisión quedó registrada en `docs/bitacora.md` si cambió el alcance o la arquitectura.
5. Otra persona puede correrlo siguiendo el `README.md` sin preguntar.

## 8. Riesgos y mitigación

| Riesgo | Impacto | Mitigación |
|---|---|---|
| Dos compradores quieren el mismo stock | Pedidos inconsistentes | Transacción + `FOR UPDATE` + test de stock justo |
| Una cooperativa ve datos de otra | Fuga de información | Filtrado por token, `404` en recursos ajenos, tests cruzados |
| Docker no arranca en la máquina de alguien | No puede probar | README con problema frecuente y alternativa de PostgreSQL local |
| El pipeline falla por la base | No se puede mergear | CI con servicio PostgreSQL 17 y base `feria_test` |
| Se acaba el tiempo | Entrega incompleta | Primero RF1–RF5 y pipeline; después estética |
