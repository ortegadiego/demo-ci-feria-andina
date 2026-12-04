import { Router } from 'express';
import { autenticar, permitirRoles, usuarioActual } from '../auth.js';
import { conectar, pool } from '../db.js';
import { ErrorHttp, conflicto, noEncontrado } from '../errores.js';
import { descuentoPorUnidades } from '../reglas/descuento.js';
import { puedeCambiarA, esEstadoValido, type EstadoPedido } from '../reglas/pedido.js';
import { hayStock } from '../reglas/stock.js';
import { leerEntero, leerId } from '../validacion.js';

export const rutasDePedidos = Router();
rutasDePedidos.use(autenticar);

interface FilaPedido {
  id: number;
  cooperativa_id: number;
  cooperativa_nombre: string;
  comprador_id: number;
  comprador_nombre: string;
  estado: EstadoPedido;
  total: string;
  creado_en: Date;
  actualizado_en: Date;
}

interface FilaItem {
  pedido_id: number;
  producto_id: number;
  nombre_producto: string;
  precio_unitario: string;
  descuento: string;
  cantidad: number;
  subtotal: string;
}

export interface ItemPedido {
  productoId: number;
  nombre: string;
  precioUnitario: number;
  descuento: number;
  cantidad: number;
  subtotal: number;
}

export interface Pedido {
  id: number;
  cooperativaId: number;
  cooperativaNombre: string;
  compradorId: number;
  compradorNombre: string;
  estado: EstadoPedido;
  total: number;
  creadoEn: string;
  actualizadoEn: string;
  items: ItemPedido[];
}

const CONSULTA = `
  SELECT p.id, p.cooperativa_id, c.nombre AS cooperativa_nombre,
         p.comprador_id, u.nombre AS comprador_nombre,
         p.estado, p.total, p.creado_en, p.actualizado_en
    FROM pedidos p
    JOIN cooperativas c ON c.id = p.cooperativa_id
    JOIN usuarios u ON u.id = p.comprador_id`;

const armarPedidos = async (filas: FilaPedido[]): Promise<Pedido[]> => {
  if (filas.length === 0) return [];
  const { rows: items } = await pool.query<FilaItem>(
    `SELECT pedido_id, producto_id, nombre_producto, precio_unitario, descuento, cantidad, subtotal
       FROM pedido_items
      WHERE pedido_id = ANY($1::int[])
      ORDER BY id`,
    [filas.map((fila) => fila.id)],
  );
  return filas.map((fila) => ({
    id: fila.id,
    cooperativaId: fila.cooperativa_id,
    cooperativaNombre: fila.cooperativa_nombre,
    compradorId: fila.comprador_id,
    compradorNombre: fila.comprador_nombre,
    estado: fila.estado,
    total: Number(fila.total),
    creadoEn: fila.creado_en.toISOString(),
    actualizadoEn: fila.actualizado_en.toISOString(),
    items: items
      .filter((item) => item.pedido_id === fila.id)
      .map((item) => ({
        productoId: item.producto_id,
        nombre: item.nombre_producto,
        precioUnitario: Number(item.precio_unitario),
        descuento: Number(item.descuento),
        cantidad: item.cantidad,
        subtotal: Number(item.subtotal),
      })),
  }));
};

const traerPedido = async (id: number): Promise<Pedido> => {
  const { rows } = await pool.query<FilaPedido>(`${CONSULTA} WHERE p.id = $1`, [id]);
  const [pedido] = await armarPedidos(rows);
  if (!pedido) throw noEncontrado('Pedido');
  return pedido;
};

rutasDePedidos.get('/', async (req, res) => {
  const usuario = usuarioActual(req);

  if (usuario.rol === 'comprador') {
    const { rows } = await pool.query<FilaPedido>(
      `${CONSULTA} WHERE p.comprador_id = $1 ORDER BY p.creado_en DESC`,
      [usuario.id],
    );
    res.json({ pedidos: await armarPedidos(rows) });
    return;
  }

  // Una cooperativa ve solo los pedidos que le hicieron a ella.
  const { rows } = await pool.query<FilaPedido>(
    `${CONSULTA} WHERE p.cooperativa_id = $1 ORDER BY p.creado_en DESC`,
    [usuario.cooperativaId],
  );
  res.json({ pedidos: await armarPedidos(rows) });
});

rutasDePedidos.get('/:id', async (req, res) => {
  const usuario = usuarioActual(req);
  const pedido = await traerPedido(leerId(req.params.id));

  // El comprador solo ve sus propios pedidos; la cooperativa, los suyos.
  const permitido =
    usuario.rol === 'comprador' ? pedido.compradorId === usuario.id : pedido.cooperativaId === usuario.cooperativaId;
  if (!permitido) throw noEncontrado('Pedido');

  res.json({ pedido });
});

interface ItemSolicitado {
  productoId: number;
  cantidad: number;
}

const leerItems = (valor: unknown): ItemSolicitado[] => {
  if (!Array.isArray(valor) || valor.length === 0) {
    throw new ErrorHttp(400, 'El pedido necesita al menos un producto.', 'DATOS_INVALIDOS');
  }
  const items = valor.map((item: unknown) => {
    if (typeof item !== 'object' || item === null) {
      throw new ErrorHttp(400, 'Cada ítem debe tener productoId y cantidad.', 'DATOS_INVALIDOS');
    }
    const { productoId, cantidad } = item as Record<string, unknown>;
    return {
      productoId: leerEntero(productoId, 'productoId', 1),
      cantidad: leerEntero(cantidad, 'cantidad', 1),
    };
  });
  if (new Set(items.map((item) => item.productoId)).size !== items.length) {
    throw new ErrorHttp(400, 'Hay productos repetidos en el pedido.', 'DATOS_INVALIDOS');
  }
  return items;
};

interface FilaProductoPedido {
  id: number;
  cooperativa_id: number;
  nombre: string;
  precio: string;
  stock: number;
}

rutasDePedidos.post('/', permitirRoles('comprador'), async (req, res) => {
  const usuario = usuarioActual(req);
  const items = leerItems((req.body as Record<string, unknown>).items);
  const cliente = await conectar();
  let pedidoId: number;
  try {
    await cliente.query('BEGIN');

    // Se bloquean las filas de los productos para que dos compradores
    // no puedan quedarse con el mismo stock al mismo tiempo.
    const { rows: productos } = await cliente.query<FilaProductoPedido>(
      `SELECT id, cooperativa_id, nombre, precio, stock
         FROM productos
        WHERE id = ANY($1::int[])
        ORDER BY id
        FOR UPDATE`,
      [items.map((item) => item.productoId)],
    );

    for (const item of items) {
      const producto = productos.find((p) => p.id === item.productoId);
      if (!producto) throw noEncontrado(`Producto ${item.productoId}`);
    }
    const cooperativaId = productos[0]?.cooperativa_id;
    if (cooperativaId === undefined || productos.some((p) => p.cooperativa_id !== cooperativaId)) {
      throw new ErrorHttp(400, 'Todos los productos del pedido deben ser de la misma cooperativa.', 'DATOS_INVALIDOS');
    }

    // Se calcula todo antes de escribir: si falta stock no se toca nada.
    const lineas = items.map((item) => {
      const producto = productos.find((p) => p.id === item.productoId) as FilaProductoPedido;
      if (!hayStock(producto.stock, item.cantidad)) {
        throw conflicto(`No hay stock suficiente de "${producto.nombre}".`, 'SIN_STOCK');
      }
      const precioUnitario = Number(producto.precio);
      const descuento = descuentoPorUnidades(item.cantidad);
      const subtotal = Math.round(precioUnitario * 100 * item.cantidad * (1 - descuento)) / 100;
      return { ...item, producto, precioUnitario, descuento, subtotal };
    });
    const total = Math.round(lineas.reduce((suma, linea) => suma + linea.subtotal, 0) * 100) / 100;

    const { rows: creado } = await cliente.query<{ id: number }>(
      `INSERT INTO pedidos (cooperativa_id, comprador_id, total)
       VALUES ($1, $2, $3) RETURNING id`,
      [cooperativaId, usuario.id, total],
    );
    pedidoId = creado[0]?.id as number;

    for (const linea of lineas) {
      await cliente.query(
        `INSERT INTO pedido_items
           (pedido_id, producto_id, nombre_producto, precio_unitario, descuento, cantidad, subtotal)
         VALUES ($1, $2, $3, $4, $5, $6, $7)`,
        [
          pedidoId,
          linea.productoId,
          linea.producto.nombre,
          linea.precioUnitario,
          linea.descuento,
          linea.cantidad,
          linea.subtotal,
        ],
      );
      await cliente.query('UPDATE productos SET stock = stock - $1 WHERE id = $2', [
        linea.cantidad,
        linea.productoId,
      ]);
    }

    await cliente.query('COMMIT');
  } catch (error) {
    await cliente.query('ROLLBACK');
    throw error;
  } finally {
    cliente.release();
  }

  res.status(201).json({ pedido: await traerPedido(pedidoId) });
});

rutasDePedidos.patch('/:id/estado', permitirRoles('cooperativa'), async (req, res) => {
  const usuario = usuarioActual(req);
  const id = leerId(req.params.id);
  const nuevo = (req.body as Record<string, unknown>).estado;
  if (typeof nuevo !== 'string' || !esEstadoValido(nuevo)) {
    throw new ErrorHttp(400, 'El estado debe ser recibido, preparado o entregado.', 'DATOS_INVALIDOS');
  }

  const cliente = await conectar();
  try {
    await cliente.query('BEGIN');
    const { rows } = await cliente.query<FilaPedido>(`${CONSULTA} WHERE p.id = $1 FOR UPDATE OF p`, [id]);
    const pedido = rows[0];
    // Un pedido de otra cooperativa responde 404, igual que uno inexistente.
    if (!pedido || pedido.cooperativa_id !== usuario.cooperativaId) throw noEncontrado('Pedido');

    if (!puedeCambiarA(pedido.estado, nuevo)) {
      throw conflicto(`No se puede pasar de "${pedido.estado}" a "${nuevo}".`, 'TRANSICION_INVALIDA');
    }

    await cliente.query('UPDATE pedidos SET estado = $1, actualizado_en = now() WHERE id = $2', [nuevo, id]);
    await cliente.query('COMMIT');
  } catch (error) {
    await cliente.query('ROLLBACK');
    throw error;
  } finally {
    cliente.release();
  }

  res.json({ pedido: await traerPedido(id) });
});
