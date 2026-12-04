/** Configuración por variables de entorno, con valores por defecto para el entorno local. */
export const configuracion = {
  puerto: Number(process.env.PORT ?? 3001),
  baseDeDatos: {
    host: process.env.PGHOST ?? 'localhost',
    port: Number(process.env.PGPORT ?? 5432),
    user: process.env.PGUSER ?? 'postgres',
    password: process.env.PGPASSWORD ?? 'solo-local',
    database: process.env.PGDATABASE ?? 'feria',
  },
  // Acepta localhost y 127.0.0.1: la web puede abrirse con cualquiera de los dos.
  origenesPermitidos: (
    process.env.CORS_ORIGEN ?? 'http://localhost:5173,http://127.0.0.1:5173'
  ).split(','),
};
