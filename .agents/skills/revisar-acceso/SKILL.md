---
name: revisar-acceso
description: Revisa que cada cooperativa solo vea y modifique lo suyo. Usar cuando se cree o cambie un endpoint o una consulta.
---

# Revisar acceso

Objetivo: que ningún endpoint nuevo o modificado permita ver o tocar datos de otra cooperativa, y que el intento
responda `404` (no `403`, para no revelar que el recurso existe).

## Procedimiento

1. **Listá los endpoints del diff** contra `main`:

   ```bash
   git diff main --stat
   git diff main -- api/src/rutas
   ```

2. **Ubicá de dónde sale la cooperativa.** Tiene que venir de `usuarioActual(req).cooperativaId`, que se carga desde
   el token en `api/src/auth.ts`. Si aparece en el body, en la query o en un parámetro de ruta, es un problema.

3. **Revisá cada lectura y escritura** de `productos`, `pedidos`, `pedido_items` y `ventas`:
   - Las consultas filtran por `cooperativa_id` (o por `comprador_id` cuando el rol es comprador).
   - Los `UPDATE` y `DELETE` incluyen la cooperativa en el `WHERE`; si `rowCount === 0`, se responde `404`.
   - El `INSERT` toma la cooperativa del usuario, nunca del body.
   - El panel de ventas filtra por la cooperativa del usuario.

4. **Proponé el test de acceso cruzado.** Para cada endpoint sensible, dos cooperativas y un pedido/producto de una:
   - la otra cooperativa recibe `404` al leerlo,
   - la otra cooperativa recibe `404` al modificarlo,
   - el dato original no cambió después del intento.

   El patrón está en `api/tests/permisos.test.ts` y `api/tests/productos.test.ts`.

5. **Verificá con la suite real**, no solo leyendo:

   ```bash
   cd api && npm run typecheck && npm test
   ```

## Formato del informe

| Endpoint | Cooperativa sale de | Filtra en lectura | Filtra en escritura | Test que lo cubre | Problema |
|---|---|---|---|---|---|

Después de la tabla:

- **Problemas encontrados:** archivo y línea de cada uno.
- **Qué no se pudo comprobar:** decilo explícitamente; no lo des por bueno.

## Errores que ya vimos

- Filtrar en el `SELECT` pero no en el `UPDATE`/`DELETE`.
- Tomar `cooperativaId` del body «porque es más cómodo».
- Responder `403` y confirmar que el pedido existe.
- Validar stock solo en la aplicación, sin transacción.

Si no podés comprobar algo, decilo. No inventes pruebas ni resultados.
