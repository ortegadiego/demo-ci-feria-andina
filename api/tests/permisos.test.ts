import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { app, crearComprador, crearCooperativa, crearProducto } from './ayudantes.js';

describe('Separación por cooperativa y permisos por rol', () => {
  it('rechaza pedidos sin sesión', async () => {
    expect((await request(app).get('/productos')).status).toBe(401);
    expect((await request(app).get('/ventas')).status).toBe(401);
  });

  it('un comprador no puede publicar, editar ni borrar productos', async () => {
    const comprador = await crearComprador();
    const cooperativa = await crearCooperativa();
    const producto = await crearProducto(cooperativa.token);

    const publicar = await request(app)
      .post('/productos')
      .set('Authorization', `Bearer ${comprador.token}`)
      .send({ nombre: 'Manta', precio: 100, stock: 1 });
    const editar = await request(app)
      .put(`/productos/${producto.id}`)
      .set('Authorization', `Bearer ${comprador.token}`)
      .send({ nombre: 'Manta', precio: 100, stock: 1 });
    const borrar = await request(app)
      .delete(`/productos/${producto.id}`)
      .set('Authorization', `Bearer ${comprador.token}`);

    expect(publicar.status).toBe(403);
    expect(editar.status).toBe(403);
    expect(borrar.status).toBe(403);
  });

  it('un comprador no puede cambiar el estado de un pedido', async () => {
    const comprador = await crearComprador();
    const cooperativa = await crearCooperativa();
    const producto = await crearProducto(cooperativa.token);

    const pedido = await request(app)
      .post('/pedidos')
      .set('Authorization', `Bearer ${comprador.token}`)
      .send({ items: [{ productoId: producto.id, cantidad: 1 }] });

    const cambio = await request(app)
      .patch(`/pedidos/${pedido.body.pedido.id}/estado`)
      .set('Authorization', `Bearer ${comprador.token}`)
      .send({ estado: 'preparado' });

    expect(cambio.status).toBe(403);
  });

  it('un comprador no ve el panel de ventas', async () => {
    const comprador = await crearComprador();
    expect((await request(app).get('/ventas').set('Authorization', `Bearer ${comprador.token}`)).status).toBe(403);
  });

  it('el comprador solo ve sus pedidos y la cooperativa solo los suyos', async () => {
    const cooperativaA = await crearCooperativa('Manos');
    const cooperativaB = await crearCooperativa('Tejedoras');
    const comprador = await crearComprador();
    const productoB = await crearProducto(cooperativaB.token);

    const pedido = await request(app)
      .post('/pedidos')
      .set('Authorization', `Bearer ${comprador.token}`)
      .send({ items: [{ productoId: productoB.id, cantidad: 1 }] });
    const idPedido = pedido.body.pedido.id as number;

    const pedidosDelComprador = await request(app).get('/pedidos').set('Authorization', `Bearer ${comprador.token}`);
    const pedidosDeA = await request(app).get('/pedidos').set('Authorization', `Bearer ${cooperativaA.token}`);
    const pedidosDeB = await request(app).get('/pedidos').set('Authorization', `Bearer ${cooperativaB.token}`);

    expect(pedidosDelComprador.body.pedidos.map((p: { id: number }) => p.id)).toContain(idPedido);
    expect(pedidosDeA.body.pedidos).toEqual([]);
    expect(pedidosDeB.body.pedidos.map((p: { id: number }) => p.id)).toContain(idPedido);
  });

  it('un pedido de otra cooperativa responde 404, no 403: no se filtra que existe', async () => {
    const cooperativaA = await crearCooperativa('Manos');
    const cooperativaB = await crearCooperativa('Tejedoras');
    const comprador = await crearComprador();
    const productoB = await crearProducto(cooperativaB.token);

    const pedido = await request(app)
      .post('/pedidos')
      .set('Authorization', `Bearer ${comprador.token}`)
      .send({ items: [{ productoId: productoB.id, cantidad: 1 }] });
    const idPedido = pedido.body.pedido.id as number;

    const ver = await request(app).get(`/pedidos/${idPedido}`).set('Authorization', `Bearer ${cooperativaA.token}`);
    const cambiarEstado = await request(app)
      .patch(`/pedidos/${idPedido}/estado`)
      .set('Authorization', `Bearer ${cooperativaA.token}`)
      .send({ estado: 'preparado' });

    expect(ver.status).toBe(404);
    expect(cambiarEstado.status).toBe(404);
  });
});
