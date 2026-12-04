import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import pg from 'pg';
import { hashearClave } from '../src/clave.js';
import { configuracion } from '../src/config.js';

const ACA = dirname(fileURLToPath(import.meta.url));
const RAIZ_API = join(ACA, '..');

/**
 * Aplica el esquema y carga los datos de prueba.
 * Uso: npm run db:inicializar [-- --reiniciar]
 * --reiniciar   borra y vuelve a crear la base (sirve para tests).
 * No usa .env: toma PGHOST, PGPORT, PGUSER, PGPASSWORD, PGDATABASE del entorno.
 */
const main = async (): Promise<void> => {
  const reiniciar = process.argv.includes('--reiniciar');
  const { host, port, user, password, database } = configuracion.baseDeDatos;

  if (reiniciar) {
    const admin = new pg.Client({ host, port, user, password, database: 'postgres' });
    await admin.connect();
    await admin.query(`DROP DATABASE IF EXISTS ${identificador(database)} WITH (FORCE)`);
    await admin.query(`CREATE DATABASE ${identificador(database)}`);
    await admin.end();
    console.log(`Base "${database}" recreada.`);
  }

  const cliente = new pg.Client({ host, port, user, password, database });
  await cliente.connect();
  try {
    await cliente.query('BEGIN');
    await cliente.query(await readFile(join(RAIZ_API, 'sql', '01-esquema.sql'), 'utf8'));
    await cliente.query(await readFile(join(RAIZ_API, 'sql', '02-datos-prueba.sql'), 'utf8'));

    // Los usuarios de prueba se cargan con la clave hasheada en el momento.
    // La clave "feria1234" es solo para desarrollo local y CI.
    const claveHash = await hashearClave('feria1234');
    const usuarios: Array<[string, string, string, string | null]> = [
      ['Rosa Vilte', 'rosa@manosdelaquebrada.test', 'cooperativa', 'Manos de la Quebrada'],
      ['Elena Mamani', 'elena@tejedorasdetilcara.test', 'cooperativa', 'Tejedoras de Tilcara'],
      ['Diego Ortega', 'comprador@feria.test', 'comprador', null],
    ];
    for (const [nombre, email, rol, cooperativa] of usuarios) {
      const cooperativaId = cooperativa
        ? (await cliente.query<{ id: number }>('SELECT id FROM cooperativas WHERE nombre = $1', [cooperativa])).rows[0]?.id
        : null;
      await cliente.query(
        `INSERT INTO usuarios (nombre, email, clave_hash, rol, cooperativa_id)
         VALUES ($1, $2, $3, $4, $5)
         ON CONFLICT (email) DO UPDATE
           SET nombre = EXCLUDED.nombre,
               clave_hash = EXCLUDED.clave_hash,
               rol = EXCLUDED.rol,
               cooperativa_id = EXCLUDED.cooperativa_id`,
        [nombre, email, claveHash, rol, cooperativaId ?? null],
      );
    }
    await cliente.query('COMMIT');
    console.log(`Base "${database}" lista: esquema aplicado y datos de prueba cargados.`);
  } catch (error) {
    await cliente.query('ROLLBACK');
    throw error;
  } finally {
    await cliente.end();
  }
};

/** Solo se interpola un nombre de base que ya validamos como identificador simple. */
const identificador = (nombre: string): string => {
  if (!/^[a-z_][a-z0-9_]*$/.test(nombre)) {
    throw new Error(`Nombre de base inválido: ${nombre}`);
  }
  return `"${nombre}"`;
};

main().catch((error: unknown) => {
  console.error('No se pudo inicializar la base:', error);
  process.exitCode = 1;
});
