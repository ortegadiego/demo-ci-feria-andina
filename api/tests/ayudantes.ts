import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { crearApp } from '../src/app.js';
import { hashearClave } from '../src/clave.js';
import { pool } from '../src/db.js';

export const app = crearApp();
export const CLAVE_DE_PRUEBA = 'feria1234';

let contador = 0;
/** Email único por prueba: cada archivo levanta su propia copia del contador. */
const emailUnico = (base: string): string => `${base}-${randomUUID().slice(0, 8)}-${++contador}@prueba.test`;

export interface CooperativaDePrueba {
  id: number;
  nombre: string;
  email: string;
  token: string;
}

export const crearCooperativa = async (nombreBase = 'Cooperativa de prueba'): Promise<CooperativaDePrueba> => {
  const nombre = `${nombreBase} ${contador + 1}`;
  const email = emailUnico('cooperativa');
  const { rows } = await pool.query<{ id: number }>(
    'INSERT INTO cooperativas (nombre) VALUES ($1) RETURNING id',
    [nombre],
  );
  const id = rows[0]?.id as number;
  await pool.query(
    `INSERT INTO usuarios (nombre, email, clave_hash, rol, cooperativa_id)
     VALUES ($1, $2, $3, 'cooperativa', $4)`,
    [nombre, email, await hashearClave(CLAVE_DE_PRUEBA), id],
  );
  const token = await iniciarSesion(email);
  return { id, nombre, email, token };
};

export const crearComprador = async (): Promise<{ id: number; email: string; token: string }> => {
  const email = emailUnico('comprador');
  const { rows } = await pool.query<{ id: number }>(
    `INSERT INTO usuarios (nombre, email, clave_hash, rol)
     VALUES ('Comprador de prueba', $1, $2, 'comprador') RETURNING id`,
    [email, await hashearClave(CLAVE_DE_PRUEBA)],
  );
  const token = await iniciarSesion(email);
  return { id: rows[0]?.id as number, email, token };
};

const iniciarSesion = async (email: string): Promise<string> => {
  const respuesta = await request(app).post('/auth/login').send({ email, clave: CLAVE_DE_PRUEBA });
  if (respuesta.status !== 200) {
    throw new Error(`No se pudo iniciar sesión (${respuesta.status}): ${JSON.stringify(respuesta.body)}`);
  }
  return respuesta.body.token as string;
};

export interface ProductoDePrueba {
  id: number;
  nombre: string;
  precio: number;
  stock: number;
}

export const crearProducto = async (
  token: string,
  datos: Partial<{ nombre: string; precio: number; stock: number }> = {},
): Promise<ProductoDePrueba> => {
  const respuesta = await request(app)
    .post('/productos')
    .set('Authorization', `Bearer ${token}`)
    .send({ nombre: `Producto ${randomUUID().slice(0, 6)}`, precio: 1000, stock: 10, ...datos });
  if (respuesta.status !== 201) {
    throw new Error(`No se pudo crear el producto (${respuesta.status}): ${JSON.stringify(respuesta.body)}`);
  }
  return respuesta.body.producto as ProductoDePrueba;
};

export const stockDe = async (productoId: number): Promise<number> => {
  const { rows } = await pool.query<{ stock: number }>('SELECT stock FROM productos WHERE id = $1', [productoId]);
  return rows[0]?.stock as number;
};
