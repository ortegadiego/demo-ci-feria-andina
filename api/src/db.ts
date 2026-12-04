import pg from 'pg';
import { configuracion } from './config.js';

export const pool = new pg.Pool({
  host: configuracion.baseDeDatos.host,
  port: configuracion.baseDeDatos.port,
  user: configuracion.baseDeDatos.user,
  password: configuracion.baseDeDatos.password,
  database: configuracion.baseDeDatos.database,
});

/** Un cliente dedicado, para transacciones. Siempre se libera con pool. */
export const conectar = () => pool.connect();
