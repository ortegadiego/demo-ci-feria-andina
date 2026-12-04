import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { app, crearComprador, crearCooperativa, crearProducto, stockDe } from './ayudantes.js';

interface PedidoCreado {
  id: number;
  estado: string;
  total: number;
  actualizadoEn: string;
}

const crearPedido = async (token: string, items: unknown) => {
  const respuesta = await request(app).post('/pedidos').set('Authorization', `Bearer ${token}`).send({ items });
  return respuesta;
};

describe('RF3 · el comprador arma un pedido y no puede pedir más que el stock', () => {
  it('crea el pedido, descuenta el stock y queda en estado recibido', async () => {
    const cooperativa = await crearCooperativa('Manos');
    const comprador = await crearComprador();
    const producto = await crearProducto(cooperativa.token, { nombre: 'Manta', precio: 45000, stock: 5 });

    const respuesta = await crearPedido(comprador.token, [{ productoId: producto.id, cantidad: 3 }]);

    expect(respuesta.status).toBe(201);
    expect(respuesta.body.pedido).toMatchObject({
      cooperativaId: cooperativa.id,
      compradorId: comprador.id,
      estado: 'recibido',
      total: 135000,
    });
    expect(respuesta.body.pedido.items[0]).toMatchObject({
      productoId: producto.id,
      nombre: 'Manta',
      cantidad: 3,
      subtotal: 135000,
    });
    expect(await stockDe(producto.id)).toBe(2);

    const vistoPorLaCooperativa = await request(app)
      .get('/pedidos')
      .set('Authorization', `Bearer ${cooperativa.token}`);
    expect(vistoPorLaCooperativa.body.pedidos.map((p: PedidoCreado) => p.id)).toContain(respuesta.body.pedido.id);
  });

  it('aplica el descuento por volumen en la línea', async () => {
    const cooperativa = await crearCooperativa();
    const comprador = await crearComprador();
    const producto = await crearProducto(cooperativa.token, { precio: 1000, stock: 100 });

    const respuesta = await crearPedido(comprador.token, [{ productoId: producto.id, cantidad: 10 }]);

    expect(respuesta.status).toBe(201);
    expect(respuesta.body.pedido.items[0]).toMatchObject({ descuento: 0.05, subtotal: 9500 });
    expect(respuesta.body.pedido.total).toBe(9500);
  });

  it('responde 409 si se pide más que el stock y no toca nada', async () => {
    const cooperativa = await crearCooperativa();
    const comprador = await crearComprador();
    const producto = await crearProducto(cooperativa.token, { nombre: 'Gorro', stock: 3 });

    const respuesta = await crearPedido(comprador.token, [{ productoId: producto.id, cantidad: 4 }]);

    expect(respuesta.status).toBe(409);
    expect(respuesta.body.error.codigo).toBe('SIN_STOCK');
    expect(await stockDe(producto.id)).toBe(3);

    const pedidos = await request(app).get('/pedidos').set('Authorization', `Bearer ${comprador.token}`);
    expect(pedidos.body.pedidos).toEqual([]);
  });

  it('si una línea no tiene stock, no se crea ninguna línea del pedido', async () => {
    const cooperativa = await crearCooperativa();
    const comprador = await crearComprador();
    const conStock = await crearProducto(cooperativa.token, { nombre: 'Manta', stock: 5 });
    const sinStock = await crearProducto(cooperativa.token, { nombre: 'Camino', stock: 0 });

    const respuesta = await crearPedido(comprador.token, [
      { productoId: conStock.id, cantidad: 1 },
      { productoId: sinStock.id, cantidad: 1 },
    ]);

    expect(respuesta.status).toBe(409);
    expect(await stockDe(conStock.id)).toBe(5);
    expect(await stockDe(sinStock.id)).toBe(0);
  });

  it('vender justo todo el stock está permitido', async () => {
    const cooperativa = await crearCooperativa();
    const comprador = await crearComprador();
    const producto = await crearProducto(cooperativa.token, { stock: 2 });

    const respuesta = await crearPedido(comprador.token, [{ productoId: producto.id, cantidad: 2 }]);

    expect(respuesta.status).toBe(201);
    expect(await stockDe(producto.id)).toBe(0);
  });

  it('valida items vacíos, repetidos o con cantidades raras', async () => {
    const cooperativa = await crearCooperativa();
    const comprador = await crearComprador();
    const producto = await crearProducto(cooperativa.token);

    expect((await crearPedido(comprador.token, [])).status).toBe(400);
    expect(
      (await crearPedido(comprador.token, [
        { productoId: producto.id, cantidad: 1 },
        { productoId: producto.id, cantidad: 2 },
      ])).status,
    ).toBe(400);
    expect((await crearPedido(comprador.token, [{ productoId: producto.id, cantidad: 0 }])).status).toBe(400);
    expect((await crearPedido(comprador.token, [{ productoId: 'abc', cantidad: 1 }])).status).toBe(400);
  });

  it('un producto inexistente responde 404', async () => {
    const comprador = await crearComprador();
    expect((await crearPedido(comprador.token, [{ productoId: 999999, cantidad: 1 }])).status).toBe(404);
  });

  it('no mezcla productos de dos cooperativas en un mismo pedido', async () => {
    const cooperativaA = await crearCooperativa('Manos');
    const cooperativaB = await crearCooperativa('Tejedoras');
    const comprador = await crearComprador();
    const productoA = await crearProducto(cooperativaA.token);
    const productoB = await crearProducto(cooperativaB.token);

    const respuesta = await crearPedido(comprador.token, [
      { productoId: productoA.id, cantidad: 1 },
      { productoId: productoB.id, cantidad: 1 },
    ]);

    expect(respuesta.status).toBe(400);
    expect(await stockDe(productoA.id)).toBe(10);
    expect(await stockDe(productoB.id)).toBe(10);
  });

  it('una cooperativa no puede hacer pedidos', async () => {
    const cooperativa = await crearCooperativa();
    const producto = await crearProducto(cooperativa.token);

    const respuesta = await crearPedido(cooperativa.token, [{ productoId: producto.id, cantidad: 1 }]);
    expect(respuesta.status).toBe(403);
  });

  it('un comprador no ve un pedido de otro comprador', async () => {
    const cooperativa = await crearCooperativa();
    const comprador = await crearComprador();
    const otro = await crearComprador();
    const producto = await crearProducto(cooperativa.token);
    const pedido = await crearPedido(comprador.token, [{ productoId: producto.id, cantidad: 1 }]);

    const respuesta = await request(app)
      .get(`/pedidos/${pedido.body.pedido.id}`)
      .set('Authorization', `Bearer ${otro.token}`);

    expect(respuesta.status).toBe(404);
  });
});

describe('RF4 · la cooperativa cambia el estado del pedido', () => {
  const armarPedido = async () => {
    const cooperativa = await crearCooperativa();
    const comprador = await crearComprador();
    const producto = await crearProducto(cooperativa.token);
    const respuesta = await crearPedido(comprador.token, [{ productoId: producto.id, cantidad: 1 }]);
    return { cooperativa, pedido: respuesta.body.pedido as PedidoCreado };
  };

  const cambiar = (token: string, id: number, estado: string) =>
    request(app).patch(`/pedidos/${id}/estado`).set('Authorization', `Bearer ${token}`).send({ estado });

  it('recorre recibido → preparado → entregado y registra la fecha del cambio', async () => {
    const { cooperativa, pedido } = await armarPedido();

    const preparado = await cambiar(cooperativa.token, pedido.id, 'preparado');
    expect(preparado.status).toBe(200);
    expect(preparado.body.pedido.estado).toBe('preparado');
    expect(new Date(preparado.body.pedido.actualizadoEn).getTime()).toBeGreaterThanOrEqual(
      new Date(pedido.actualizadoEn).getTime(),
    );

    const entregado = await cambiar(cooperativa.token, pedido.id, 'entregado');
    expect(entregado.status).toBe(200);
    expect(entregado.body.pedido.estado).toBe('entregado');
  });

  it('no permite retroceder un estado', async () => {
    const { cooperativa, pedido } = await armarPedido();
    await cambiar(cooperativa.token, pedido.id, 'preparado');

    const respuesta = await cambiar(cooperativa.token, pedido.id, 'recibido');

    expect(respuesta.status).toBe(409);
    expect(respuesta.body.error.codigo).toBe('TRANSICION_INVALIDA');
  });

  it('no permite saltear de recibido a entregado', async () => {
    const { cooperativa, pedido } = await armarPedido();
    expect((await cambiar(cooperativa.token, pedido.id, 'entregado')).status).toBe(409);
  });

  it('un pedido entregado ya no cambia', async () => {
    const { cooperativa, pedido } = await armarPedido();
    await cambiar(cooperativa.token, pedido.id, 'preparado');
    await cambiar(cooperativa.token, pedido.id, 'entregado');

    expect((await cambiar(cooperativa.token, pedido.id, 'entregado')).status).toBe(200);
    expect((await cambiar(cooperativa.token, pedido.id, 'preparado')).status).toBe(409);
  });

  it('rechaza estados que no existen y pedidos inexistentes', async () => {
    const { cooperativa, pedido } = await armarPedido();

    expect((await cambiar(cooperativa.token, pedido.id, 'cancelado')).status).toBe(400);
    expect((await cambiar(cooperativa.token, 999999, 'preparado')).status).toBe(404);
  });
});
