# Bitácora de decisiones

Una fila por decisión importante. Veredicto: **aceptado**, **ajustado** o **descartado**.
Las fechas corresponden a la sesión de trabajo del 04/12.

| Fecha | Tarea | Qué le pedimos a la IA | Qué propuso | Veredicto | Por qué | Cómo lo verificamos |
|---|---|---|---|---|---|---|
| 04/12 | Alcance del MVP | Convertir la consigna en RF verificables | Cinco RF: login con dos roles, ABM de productos con stock, pedido con control de stock, estados del pedido y panel de ventas | aceptado | Cubre la consigna sin sumar pago ni envío | Se contrastó cada RF con la página de la cursada y quedó en `docs/plan.md` |
| 04/12 | Autenticación | Implementar login sin agregar dependencias | `scrypt` + sal para la clave y token aleatorio guardado hasheado en `sesiones` | aceptado | Menos dependencias y menos superficie de ataque que `jsonwebtoken`/`bcrypt` | Tests de login válido, clave incorrecta, token inventado y logout |
| 04/12 | Revisión de acceso previa a la entrega | Pasar la skill `revisar-acceso` sobre todos los endpoints antes de cerrar | El `DELETE /productos/:id` comprobaba los pedidos antes que la cooperativa: un producto ajeno con pedidos respondía `409` y revelaba que existía | ajustado | La regla del proyecto es `404` para recursos ajenos, sin excepciones | La skill llevó a revisar el orden de las consultas; se agregó un test con dos cooperativas y un producto ajeno con pedidos, y ahora responde `404` |
| 04/12 | Ingreso a la demo | Que probar el login no dependa de tipear bien el email y la clave | Botones "Entrar como…" y botón para mostrar la clave en la pantalla de ingreso | aceptado | La demo se prueba en el momento y un error de tipeo se confunde con un error de la app | Se automatizó el login con Chrome contra la web y la API reales; el token quedó en `localStorage` y se vio la pantalla de la cooperativa |
| 04/12 | Acceso por cooperativa | Que cada cooperativa solo vea y modifique lo suyo | Filtrar por la cooperativa del token y responder `404` en recursos ajenos | ajustado | Un `403` revelaría que el pedido existe | Test con dos cooperativas: `GET` y `PATCH` ajenos dan `404` |
| 04/12 | Control de stock | Evitar sobreventa si dos compradores piden a la vez | Transacción con `SELECT … FOR UPDATE` y validación antes de escribir | aceptado | Evita la condición de carrera entre lectura y escritura | Test de `409` que verifica que el stock no cambió y test de venta de todo el stock |
| 04/12 | Estados del pedido | Modelar el ciclo del pedido | Máquina de estados: recibido → preparado → entregado | ajustado | Faltaba definir qué pasa si se repite el estado; se resolvió como idempotente | Tests unitarios de transiciones y de integración con retroceso y salto (`409`) |
| 04/12 | Test del panel de ventas | Escribir el test de agrupación por mes | Un test que compraba a dos cooperativas distintas y esperaba dos meses en el panel | descartado | El test estaba mal armado: mezclaba cooperativas y el aislamiento lo hacía fallar | Al ver una sola fila en la respuesta se revisó la base, se detectó el error y se rearmó con dos productos de la misma cooperativa |
| 04/12 | Tests y base de desarrollo | Evitar que `npm test` borre los datos de la demo | `PGDATABASE=feria_test` por defecto en la configuración de Vitest | aceptado | La suite recrea la base en cada corrida; no debe tocar `feria` | Se corrió la suite completa y la base `feria` conservó sus 3 usuarios |
| 04/12 | Integración continua | Pipeline para `api` y `web` con PostgreSQL | Matriz `api`/`web` con servicio `postgres:17`, `npm ci`, `typecheck` y `test` | aceptado | Valida las dos carpetas por separado | Se replicó el pipeline en local: `typecheck` y `test` en verde en ambas carpetas |
| 04/12 | Entorno local | Levantar PostgreSQL para probar | `docker compose` con el esquema y los datos montados | ajustado | Docker Desktop no estaba corriendo y hubo que iniciarlo y esperar | `pg_isready` y prueba de humo contra la API real |

## Reflexión del equipo

> Borrador escrito a partir de la sesión. El equipo debe revisarlo y ajustarlo con su propia voz antes de entregar.

- **Decisión técnica que volveríamos a tomar:** validar el stock dentro de la transacción con `FOR UPDATE`. Es poco
  código y elimina el error más caro del negocio: vender lo que no hay.
- **Decisión que cambiaríamos:** escribir primero el test del panel de ventas sin pensar el escenario. Un test mal
  armado da falsa confianza; conviene acordar el caso (dos compras, misma cooperativa, dos meses) antes de escribirlo.
- **Qué llevaríamos a un equipo real:** la regla de que la cooperativa siempre sale del token y de que un recurso
  ajeno responde `404`. Es una convención simple que se puede revisar en cada PR y que los tests hacen cumplir.
