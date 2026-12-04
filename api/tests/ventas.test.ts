import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { pool } from '../src/db.js';
import { app, crearComprador, crearCooperativa, crearProducto } from './ayudantes.js';

interface VentaProducto {
  productoId: number;
  nombre: string;
  unidades: number;
  total: number;
}

describe('RF5 · panel de ventas por producto y por mes', () => {
  it('suma las unidades y el total de cada producto vendido', async () => {
    const cooperativa = await crearCooperativa();
    const comprador = await crearComprador();
    const mantas = await crearProducto(cooperativa.token, { nombre: 'Manta', precio: 1000, stock: 100 });
    const gorros = await crearProducto(cooperativa.token, { nombre: 'Gorro', precio: 500, stock: 100 });

    await request(app)
      .post('/pedidos')
      .set('Authorization', `Bearer ${comprador.token}`)
      .send({ items: [{ productoId: mantas.id, cantidad: 10 }] });
    await request(app)
      .post('/pedidos')
      .set('Authorization', `Bearer ${comprador.token}`)
      .send({ items: [{ productoId: gorros.id, cantidad: 2 }] });

    const respuesta = await request(app).get('/ventas').set('Authorization', `Bearer ${cooperativa.token}`);

    expect(respuesta.status).toBe(200);
    const porProducto = respuesta.body.porProducto as VentaProducto[];
    expect(porProducto).toContainEqual({ productoId: mantas.id, nombre: 'Manta', unidades: 10, total: 9500 });
    expect(porProducto).toContainEqual({ productoId: gorros.id, nombre: 'Gorro', unidades: 2, total: 1000 });
  });

  it('agrupa por mes y no mezcla las ventas de otra cooperativa', async () => {
    const cooperativa = await crearCooperativa('Manos');
    const otra = await crearCooperativa('Tejedoras');
    const comprador = await crearComprador();
    const producto = await crearProducto(cooperativa.token, { precio: 1000, stock: 100 });
    const otroProducto = await crearProducto(cooperativa.token, { nombre: 'Gorro propio', precio: 1000, stock: 100 });
    const productoAjeno = await crearProducto(otra.token, { precio: 1000, stock: 100 });

    // Dos compras a la misma cooperativa, una en cada mes.
    const pedido = await request(app)
      .post('/pedidos')
      .set('Authorization', `Bearer ${comprador.token}`)
      .send({ items: [{ productoId: producto.id, cantidad: 2 }] });
    expect(pedido.status).toBe(201);
    expect(pedido.body.pedido.cooperativaId).toBe(cooperativa.id);

    await request(app)
      .post('/pedidos')
      .set('Authorization', `Bearer ${comprador.token}`)
      .send({ items: [{ productoId: otroProducto.id, cantidad: 3 }] });

    // Una compra a otra cooperativa: no tiene que aparecer en el panel.
    await request(app)
      .post('/pedidos')
      .set('Authorization', `Bearer ${comprador.token}`)
      .send({ items: [{ productoId: productoAjeno.id, cantidad: 7 }] });

    // La primera compra se fecha en el mes anterior para probar la agrupación.
    await pool.query("UPDATE pedidos SET creado_en = now() - INTERVAL '1 month' WHERE id = $1", [
      pedido.body.pedido.id,
    ]);

    const respuesta = await request(app).get('/ventas').set('Authorization', `Bearer ${cooperativa.token}`);

    expect(respuesta.status).toBe(200);
    const porMes = respuesta.body.porMes as Array<{ mes: string; unidades: number; total: number }>;
    expect(porMes).toHaveLength(2);
    expect(porMes.map((fila) => fila.unidades)).toEqual([2, 3]);
    expect(porMes[0]?.mes < porMes[1]?.mes).toBe(true);
    expect(respuesta.body.porProducto).toHaveLength(2);
    expect(respuesta.body.porProducto.every((fila: VentaProducto) => fila.unidades < 7)).toBe(true);
  });

  it('una cooperativa sin ventas ve el panel vacío', async () => {
    const cooperativa = await crearCooperativa();
    const respuesta = await request(app).get('/ventas').set('Authorization', `Bearer ${cooperativa.token}`);

    expect(respuesta.status).toBe(200);
    expect(respuesta.body).toEqual({ porProducto: [], porMes: [] });
  });
});
