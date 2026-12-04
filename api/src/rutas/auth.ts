import { Router } from 'express';
import { autenticar, usuarioActual } from '../auth.js';
import { generarToken, hashearToken, verificarClave } from '../clave.js';
import { pool } from '../db.js';
import { noAutorizado } from '../errores.js';
import { leerEmail, leerTexto } from '../validacion.js';

export const rutasDeAuth = Router();

interface FilaLogin {
  id: number;
  nombre: string;
  email: string;
  clave_hash: string;
  rol: 'cooperativa' | 'comprador';
  cooperativa_id: number | null;
}

rutasDeAuth.post('/login', async (req, res) => {
  const body = req.body as Record<string, unknown>;
  const email = leerEmail(body.email);
  const clave = leerTexto(body.clave, 'clave', 100);

  const { rows } = await pool.query<FilaLogin>(
    'SELECT id, nombre, email, clave_hash, rol, cooperativa_id FROM usuarios WHERE email = $1',
    [email],
  );
  const usuario = rows[0];
  // Mismo error para email inexistente y clave incorrecta: no se filtra qué falló.
  if (!usuario || !(await verificarClave(clave, usuario.clave_hash))) {
    throw noAutorizado();
  }

  const token = generarToken();
  await pool.query('INSERT INTO sesiones (usuario_id, token_hash) VALUES ($1, $2)', [
    usuario.id,
    hashearToken(token),
  ]);

  res.json({
    token,
    usuario: {
      id: usuario.id,
      nombre: usuario.nombre,
      email: usuario.email,
      rol: usuario.rol,
      cooperativaId: usuario.cooperativa_id,
    },
  });
});

rutasDeAuth.post('/salir', autenticar, async (req, res) => {
  const header = req.headers.authorization ?? '';
  const token = header.replace(/^Bearer\s+/i, '').trim();
  if (token) {
    await pool.query('DELETE FROM sesiones WHERE token_hash = $1', [hashearToken(token)]);
  }
  res.status(204).end();
});

rutasDeAuth.get('/yo', autenticar, (req, res) => {
  res.json({ usuario: usuarioActual(req) });
});
