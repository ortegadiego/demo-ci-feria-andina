import { Router } from 'express';
import { autenticar } from '../auth.js';
import { pool } from '../db.js';

export const rutasDeCooperativas = Router();

interface FilaCooperativa {
  id: number;
  nombre: string;
  descripcion: string;
}

rutasDeCooperativas.get('/', autenticar, async (_req, res) => {
  const { rows } = await pool.query<FilaCooperativa>(
    'SELECT id, nombre, descripcion FROM cooperativas ORDER BY nombre',
  );
  res.json({ cooperativas: rows });
});
