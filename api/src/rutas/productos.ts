import { Router } from 'express';
import { autenticar, permitirRoles, usuarioActual } from '../auth.js';
import { pool } from '../db.js';
import { ErrorHttp, noEncontrado, prohibido } from '../errores.js';
import { leerEntero, leerId, leerPrecio, leerTexto } from '../validacion.js';

export const rutasDeProductos = Router();
rutasDeProductos.use(autenticar);

interface FilaProducto {
  id: number;
  cooperativa_id: number;
  cooperativa_nombre: string;
  nombre: string;
  descripcion: string;
  precio: string;
  stock: number;
}

export interface Producto {
  id: number;
  cooperativaId: number;
  cooperativaNombre: string;
  nombre: string;
  descripcion: string;
  precio: number;
  stock: number;
}

const aProducto = (fila: FilaProducto): Producto => ({
  id: fila.id,
  cooperativaId: fila.cooperativa_id,
  cooperativaNombre: fila.cooperativa_nombre,
  nombre: fila.nombre,
  descripcion: fila.descripcion,
  precio: Number(fila.precio),
  stock: fila.stock,
});

const CONSULTA = `
  SELECT p.id, p.cooperativa_id, c.nombre AS cooperativa_nombre,
         p.nombre, p.descripcion, p.precio, p.stock
    FROM productos p
    JOIN cooperativas c ON c.id = p.cooperativa_id`;

rutasDeProductos.get('/', async (req, res) => {
  const cooperativaId = req.query.cooperativaId;
  if (cooperativaId !== undefined) {
    const id = leerId(String(cooperativaId), 'cooperativaId');
    const { rows } = await pool.query<FilaProducto>(
      `${CONSULTA} WHERE p.cooperativa_id = $1 ORDER BY p.nombre`,
      [id],
    );
    res.json({ productos: rows.map(aProducto) });
    return;
  }
  const { rows } = await pool.query<FilaProducto>(`${CONSULTA} ORDER BY c.nombre, p.nombre`);
  res.json({ productos: rows.map(aProducto) });
});

rutasDeProductos.post('/', permitirRoles('cooperativa'), async (req, res) => {
  const usuario = usuarioActual(req);
  if (usuario.cooperativaId === null) throw prohibido();

  const body = req.body as Record<string, unknown>;
  const nombre = leerTexto(body.nombre, 'nombre');
  const descripcion = typeof body.descripcion === 'string' ? body.descripcion.trim().slice(0, 500) : '';
  const precio = leerPrecio(body.precio);
  const stock = leerEntero(body.stock, 'stock', 0);

  const { rows } = await pool.query<{ id: number }>(
    `INSERT INTO productos (cooperativa_id, nombre, descripcion, precio, stock)
     VALUES ($1, $2, $3, $4, $5) RETURNING id`,
    [usuario.cooperativaId, nombre, descripcion, precio, stock],
  );
  const { rows: filas } = await pool.query<FilaProducto>(`${CONSULTA} WHERE p.id = $1`, [rows[0]?.id]);
  res.status(201).json({ producto: aProducto(filas[0] as FilaProducto) });
});

rutasDeProductos.put('/:id', permitirRoles('cooperativa'), async (req, res) => {
  const usuario = usuarioActual(req);
  const id = leerId(req.params.id);

  // El UPDATE filtra por la cooperativa del usuario: si es de otra, no hay fila.
  const body = req.body as Record<string, unknown>;
  const nombre = leerTexto(body.nombre, 'nombre');
  const descripcion = typeof body.descripcion === 'string' ? body.descripcion.trim().slice(0, 500) : '';
  const precio = leerPrecio(body.precio);
  const stock = leerEntero(body.stock, 'stock', 0);

  const { rowCount } = await pool.query(
    `UPDATE productos
        SET nombre = $1, descripcion = $2, precio = $3, stock = $4, actualizado_en = now()
      WHERE id = $5 AND cooperativa_id = $6`,
    [nombre, descripcion, precio, stock, id, usuario.cooperativaId],
  );
  if (rowCount === 0) throw noEncontrado('Producto');

  const { rows } = await pool.query<FilaProducto>(`${CONSULTA} WHERE p.id = $1`, [id]);
  res.json({ producto: aProducto(rows[0] as FilaProducto) });
});

rutasDeProductos.delete('/:id', permitirRoles('cooperativa'), async (req, res) => {
  const usuario = usuarioActual(req);
  const id = leerId(req.params.id);

  // Primero se comprueba que el producto sea de la cooperativa del usuario.
  // Si no lo es, responde 404 aunque tenga pedidos: no se filtra que existe.
  const propio = await pool.query('SELECT 1 FROM productos WHERE id = $1 AND cooperativa_id = $2', [
    id,
    usuario.cooperativaId,
  ]);
  if ((propio.rowCount ?? 0) === 0) throw noEncontrado('Producto');

  const enPedidos = await pool.query('SELECT 1 FROM pedido_items WHERE producto_id = $1 LIMIT 1', [id]);
  if ((enPedidos.rowCount ?? 0) > 0) {
    throw new ErrorHttp(
      409,
      'El producto tiene pedidos asociados: no se puede borrar. Dejalo con stock 0.',
      'PRODUCTO_CON_PEDIDOS',
    );
  }

  await pool.query('DELETE FROM productos WHERE id = $1 AND cooperativa_id = $2', [id, usuario.cooperativaId]);
  res.status(204).end();
});
