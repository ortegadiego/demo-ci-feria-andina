import express, { type Request, type Response } from 'express';
import { configuracion } from './config.js';
import { pool } from './db.js';
import { manejadorDeErrores } from './errores-middleware.js';
import { rutasDeAuth } from './rutas/auth.js';
import { rutasDeCooperativas } from './rutas/cooperativas.js';
import { rutasDePedidos } from './rutas/pedidos.js';
import { rutasDeProductos } from './rutas/productos.js';
import { rutasDeVentas } from './rutas/ventas.js';

export const crearApp = () => {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '100kb' }));

  // CORS para la web en desarrollo; los orígenes se configuran por entorno.
  app.use((req, res, next) => {
    const origen = req.headers.origin;
    if (origen && configuracion.origenesPermitidos.includes(origen)) {
      res.setHeader('Access-Control-Allow-Origin', origen);
      res.setHeader('Vary', 'Origin');
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
      res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, PATCH, DELETE, OPTIONS');
    }
    if (req.method === 'OPTIONS') {
      res.sendStatus(204);
      return;
    }
    next();
  });

  app.get('/salud', async (_req: Request, res: Response) => {
    await pool.query('SELECT 1');
    res.json({ estado: 'ok' });
  });

  app.use('/auth', rutasDeAuth);
  app.use('/cooperativas', rutasDeCooperativas);
  app.use('/productos', rutasDeProductos);
  app.use('/pedidos', rutasDePedidos);
  app.use('/ventas', rutasDeVentas);

  app.use((_req, res) => {
    res.status(404).json({ error: { mensaje: 'Ruta no encontrada.', codigo: 'NO_ENCONTRADO' } });
  });
  app.use(manejadorDeErrores);

  return app;
};
