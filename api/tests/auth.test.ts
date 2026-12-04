import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { app, CLAVE_DE_PRUEBA, crearComprador, crearCooperativa } from './ayudantes.js';

describe('RF1 · login simple con dos roles', () => {
  it('un usuario de prueba de la cooperativa entra y recibe su token', async () => {
    const respuesta = await request(app)
      .post('/auth/login')
      .send({ email: 'rosa@manosdelaquebrada.test', clave: CLAVE_DE_PRUEBA });

    expect(respuesta.status).toBe(200);
    expect(respuesta.body.token).toEqual(expect.any(String));
    expect(respuesta.body.usuario).toMatchObject({ rol: 'cooperativa', nombre: 'Rosa Vilte' });
  });

  it('un comprador de prueba entra y no pertenece a ninguna cooperativa', async () => {
    const respuesta = await request(app)
      .post('/auth/login')
      .send({ email: 'comprador@feria.test', clave: CLAVE_DE_PRUEBA });

    expect(respuesta.status).toBe(200);
    expect(respuesta.body.usuario.rol).toBe('comprador');
    expect(respuesta.body.usuario.cooperativaId).toBeNull();
  });

  it('rechaza una clave incorrecta con el mismo error que un email inexistente', async () => {
    const claveMala = await request(app)
      .post('/auth/login')
      .send({ email: 'rosa@manosdelaquebrada.test', clave: 'no-es-la-clave' });
    const sinUsuario = await request(app)
      .post('/auth/login')
      .send({ email: 'nadie@feria.test', clave: CLAVE_DE_PRUEBA });

    expect(claveMala.status).toBe(401);
    expect(sinUsuario.status).toBe(401);
    expect(claveMala.body).toEqual(sinUsuario.body);
  });

  it('valida los datos del login', async () => {
    const respuesta = await request(app).post('/auth/login').send({ email: 'no-es-un-email' });
    expect(respuesta.status).toBe(400);
  });

  it('sin token no se puede consultar el usuario', async () => {
    expect((await request(app).get('/auth/yo')).status).toBe(401);
    expect((await request(app).get('/auth/yo').set('Authorization', 'Bearer inventado')).status).toBe(401);
  });

  it('con token se obtiene el usuario de la sesión', async () => {
    const cooperativa = await crearCooperativa('Sesión');
    const respuesta = await request(app).get('/auth/yo').set('Authorization', `Bearer ${cooperativa.token}`);

    expect(respuesta.status).toBe(200);
    expect(respuesta.body.usuario).toMatchObject({
      email: cooperativa.email,
      rol: 'cooperativa',
      cooperativaId: cooperativa.id,
    });
  });

  it('al salir, el token deja de servir', async () => {
    const comprador = await crearComprador();
    expect((await request(app).post('/auth/salir').set('Authorization', `Bearer ${comprador.token}`)).status).toBe(204);
    expect((await request(app).get('/auth/yo').set('Authorization', `Bearer ${comprador.token}`)).status).toBe(401);
  });
});
