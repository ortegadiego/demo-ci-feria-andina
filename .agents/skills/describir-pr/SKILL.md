---
name: describir-pr
description: Escribe la descripción de un pull request a partir del diff contra main. Usar cuando se pida describir un PR.
---

# Describir PR

Objetivo: una descripción que el revisor pueda entender y probar sin preguntar nada.

## Procedimiento

1. **Leé el diff real** contra `main`:

   ```bash
   git fetch origin main
   git diff origin/main --stat
   git diff origin/main
   ```

2. **Identificá el RF** que toca (RF1 login, RF2 productos, RF3 pedidos, RF4 estados, RF5 ventas) y los archivos
   principales.

3. **Título** con Conventional Commits, en español y en imperativo:

   - `feat: agrega panel de ventas por producto y por mes`
   - `fix: evita sobreventa con bloqueo de stock`
   - `docs: completa la bitácora del 04/12`

4. **Cuerpo** con estas secciones:

   ```markdown
   ## Qué cambia
   - ...

   ## Por qué
   - ...

   ## Cómo probarlo
   1. ...

   ## Verificación
   - [ ] `cd api && npm run typecheck && npm test`
   - [ ] `cd web && npm run typecheck && npm test`

   Closes #<número de la tarjeta>
   ```

## Reglas

- **No inventes motivos ni pruebas.** Si no se deducen del diff, preguntá.
- Mencioná el RF y el endpoint de `docs/openapi.yaml` si cambió el contrato.
- Si el PR cambia una decisión de arquitectura, agregá una fila a `docs/bitacora.md` y actualizá `CHANGELOG.md`.
- Si el diff toca permisos, pedí que se aplique la skill `revisar-acceso`.
- Si el diff toca la base, aclará si hace falta `npm run db:inicializar`.
