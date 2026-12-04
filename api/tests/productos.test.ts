import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { app, crearComprador, crearCooperativa, crearProducto } from './ayudantes.js';

describe('RF2 · ABM de productos con stock', () => {
  it('la cooperativa publica un producto y queda con su cooperativa y su stock', async () => {
    const cooperativa = await crearCooperativa('Manos');

    const respuesta = await request(app)
      .post('/productos')
      .set('Authorization', `Bearer ${cooperativa.token}`)
      .send({ nombre: 'Manta de lana', descripcion: 'Tejida a telar', precio: 45000, stock: 8 });

    expect(respuesta.status).toBe(201);
    expect(respuesta.body.producto).toMatchObject({
      cooperativaId: cooperativa.id,
      nombre: 'Manta de lana',
      precio: 45000,
      stock: 8,
    });
  });

  it('valida nombre, precio y stock', async () => {
    const cooperativa = await crearCooperativa();

    const sinNombre = await request(app)
      .post('/productos')
      .set('Authorization', `Bearer ${cooperativa.token}`)
      .send({ nombre: '', precio: 100, stock: 1 });
    const precioNegativo = await request(app)
      .post('/productos')
      .set('Authorization', `Bearer ${cooperativa.token}`)
      .send({ nombre: 'Gorro', precio: -1, stock: 1 });
    const stockNegativo = await request(app)
      .post('/productos')
      .set('Authorization', `Bearer ${cooperativa.token}`)
      .send({ nombre: 'Gorro', precio: 100, stock: -1 });
    const stockDecimal = await request(app)
      .post('/productos')
      .set('Authorization', `Bearer ${cooperativa.token}`)
      .send({ nombre: 'Gorro', precio: 100, stock: 1.5 });

    expect(sinNombre.status).toBe(400);
    expect(precioNegativo.status).toBe(400);
    expect(stockNegativo.status).toBe(400);
    expect(stockDecimal.status).toBe(400);
  });

  it('acepta stock 0: hay productos agotados que no se borran', async () => {
    const cooperativa = await crearCooperativa();
    const respuesta = await request(app)
      .post('/productos')
      .set('Authorization', `Bearer ${cooperativa.token}`)
      .send({ nombre: 'Camino de mesa', precio: 18000, stock: 0 });

    expect(respuesta.status).toBe(201);
    expect(respuesta.body.producto.stock).toBe(0);
  });

  it('el comprador ve el catálogo filtrado por cooperativa', async () => {
    const cooperativaA = await crearCooperativa('Manos');
    const cooperativaB = await crearCooperativa('Tejedoras');
    const comprador = await crearComprador();
    await crearProducto(cooperativaA.token, { nombre: 'Manta' });
    await crearProducto(cooperativaB.token, { nombre: 'Bufanda' });

    const soloB = await request(app)
      .get(`/productos?cooperativaId=${cooperativaB.id}`)
      .set('Authorization', `Bearer ${comprador.token}`);

    expect(soloB.status).toBe(200);
    expect(soloB.body.productos).toHaveLength(1);
    expect(soloB.body.productos[0]).toMatchObject({ nombre: 'Bufanda', cooperativaId: cooperativaB.id });
  });

  it('la cooperativa edita lo suyo y no puede tocar lo de otra', async () => {
    const cooperativaA = await crearCooperativa('Manos');
    const cooperativaB = await crearCooperativa('Tejedoras');
    const producto = await crearProducto(cooperativaA.token, { nombre: 'Manta', precio: 1000, stock: 5 });

    const propia = await request(app)
      .put(`/productos/${producto.id}`)
      .set('Authorization', `Bearer ${cooperativaA.token}`)
      .send({ nombre: 'Manta grande', precio: 2000, stock: 3 });
    const ajena = await request(app)
      .put(`/productos/${producto.id}`)
      .set('Authorization', `Bearer ${cooperativaB.token}`)
      .send({ nombre: 'Manta robada', precio: 1, stock: 99 });

    expect(propia.status).toBe(200);
    expect(propia.body.producto).toMatchObject({ nombre: 'Manta grande', precio: 2000, stock: 3 });
    expect(ajena.status).toBe(404);

    const sigueIgual = await request(app)
      .get(`/productos?cooperativaId=${cooperativaA.id}`)
      .set('Authorization', `Bearer ${cooperativaA.token}`);
    expect(sigueIgual.body.productos[0]).toMatchObject({ nombre: 'Manta grande', stock: 3 });
  });

  it('la cooperativa borra lo suyo y no lo de otra', async () => {
    const cooperativaA = await crearCooperativa('Manos');
    const cooperativaB = await crearCooperativa('Tejedoras');
    const producto = await crearProducto(cooperativaA.token);

    const ajena = await request(app)
      .delete(`/productos/${producto.id}`)
      .set('Authorization', `Bearer ${cooperativaB.token}`);
    const propia = await request(app)
      .delete(`/productos/${producto.id}`)
      .set('Authorization', `Bearer ${cooperativaA.token}`);

    expect(ajena.status).toBe(404);
    expect(propia.status).toBe(204);
  });

  it('un producto ajeno con pedidos responde 404 al intentar borrarlo', async () => {
    const cooperativaA = await crearCooperativa('Manos');
    const cooperativaB = await crearCooperativa('Tejedoras');
    const comprador = await crearComprador();
    const productoB = await crearProducto(cooperativaB.token);

    await request(app)
      .post('/pedidos')
      .set('Authorization', `Bearer ${comprador.token}`)
      .send({ items: [{ productoId: productoB.id, cantidad: 1 }] });

    const respuesta = await request(app)
      .delete(`/productos/${productoB.id}`)
      .set('Authorization', `Bearer ${cooperativaA.token}`);

    expect(respuesta.status).toBe(404);
    expect(respuesta.body.error.codigo).toBe('NO_ENCONTRADO');
  });

  it('no deja borrar un producto que ya está en un pedido', async () => {
    const cooperativa = await crearCooperativa();
    const comprador = await crearComprador();
    const producto = await crearProducto(cooperativa.token);

    await request(app)
      .post('/pedidos')
      .set('Authorization', `Bearer ${comprador.token}`)
      .send({ items: [{ productoId: producto.id, cantidad: 1 }] });

    const respuesta = await request(app)
      .delete(`/productos/${producto.id}`)
      .set('Authorization', `Bearer ${cooperativa.token}`);

    expect(respuesta.status).toBe(409);
    expect(respuesta.body.error.codigo).toBe('PRODUCTO_CON_PEDIDOS');
  });
});
