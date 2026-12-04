import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

/** Los tests usan su propia base para no borrar la de desarrollo. */
process.env.PGDATABASE ??= 'feria_test';

/** Antes de los tests: recrea la base de prueba desde cero, con sus datos iniciales. */
export default function setup(): void {
  const raiz = join(dirname(fileURLToPath(import.meta.url)), '..');
  const tsx = join(raiz, 'node_modules', 'tsx', 'dist', 'cli.mjs');
  execFileSync(process.execPath, [tsx, join(raiz, 'scripts', 'inicializar-base.ts'), '--reiniciar'], {
    cwd: raiz,
    stdio: 'inherit',
  });
}
