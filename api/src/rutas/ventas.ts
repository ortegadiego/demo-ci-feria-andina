import { Router } from 'express';
import { autenticar, permitirRoles, usuarioActual } from '../auth.js';
import { pool } from '../db.js';
import { prohibido } from '../errores.js';

export const rutasDeVentas = Router();
rutasDeVentas.use(autenticar, permitirRoles('cooperativa'));

interface FilaVentaProducto {
  producto_id: number;
  nombre: string;
  unidades: string;
  total: string;
}

interface FilaVentaMes {
  mes: string;
  unidades: string;
  total: string;
}

/** RF5: panel de ventas de la cooperativa, por producto y por mes. */
rutasDeVentas.get('/', async (req, res) => {
  const usuario = usuarioActual(req);
  if (usuario.cooperativaId === null) throw prohibido();

  const [porProducto, porMes] = await Promise.all([
    pool.query<FilaVentaProducto>(
      `SELECT i.producto_id,
              i.nombre_producto AS nombre,
              SUM(i.cantidad)::text AS unidades,
              SUM(i.subtotal)::text AS total
         FROM pedido_items i
         JOIN pedidos p ON p.id = i.pedido_id
        WHERE p.cooperativa_id = $1
        GROUP BY i.producto_id, i.nombre_producto
        ORDER BY SUM(i.subtotal) DESC`,
      [usuario.cooperativaId],
    ),
    pool.query<FilaVentaMes>(
      `SELECT to_char(date_trunc('month', p.creado_en), 'YYYY-MM') AS mes,
              SUM(i.cantidad)::text AS unidades,
              SUM(i.subtotal)::text AS total
         FROM pedido_items i
         JOIN pedidos p ON p.id = i.pedido_id
        WHERE p.cooperativa_id = $1
        GROUP BY 1
        ORDER BY 1`,
      [usuario.cooperativaId],
    ),
  ]);

  res.json({
    porProducto: porProducto.rows.map((fila) => ({
      productoId: fila.producto_id,
      nombre: fila.nombre,
      unidades: Number(fila.unidades),
      total: Number(fila.total),
    })),
    porMes: porMes.rows.map((fila) => ({
      mes: fila.mes,
      unidades: Number(fila.unidades),
      total: Number(fila.total),
    })),
  });
});
