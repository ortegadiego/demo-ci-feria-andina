import type { NextFunction, Request, Response } from 'express';
import { noAutorizado, prohibido } from './errores.js';
import { hashearToken } from './clave.js';
import { pool } from './db.js';

export type Rol = 'cooperativa' | 'comprador';

export interface UsuarioAutenticado {
  id: number;
  nombre: string;
  email: string;
  rol: Rol;
  cooperativaId: number | null;
}

declare module 'express-serve-static-core' {
  interface Request {
    usuario?: UsuarioAutenticado;
  }
}

interface FilaUsuario {
  id: number;
  nombre: string;
  email: string;
  rol: Rol;
  cooperativa_id: number | null;
}

/** Lee el token del header Authorization y carga el usuario de la sesión. */
export const autenticar = async (req: Request, _res: Response, next: NextFunction): Promise<void> => {
  try {
    const header = req.headers.authorization;
    const token = header?.startsWith('Bearer ') ? header.slice('Bearer '.length).trim() : '';
    if (!token) throw noAutorizado();

    const { rows } = await pool.query<FilaUsuario>(
      `SELECT u.id, u.nombre, u.email, u.rol, u.cooperativa_id
         FROM sesiones s
         JOIN usuarios u ON u.id = s.usuario_id
        WHERE s.token_hash = $1 AND s.expira_en > now()`,
      [hashearToken(token)],
    );
    const fila = rows[0];
    if (!fila) throw noAutorizado();

    req.usuario = {
      id: fila.id,
      nombre: fila.nombre,
      email: fila.email,
      rol: fila.rol,
      cooperativaId: fila.cooperativa_id,
    };
    next();
  } catch (error) {
    next(error);
  }
};

/** Después de autenticar: deja pasar solo a los roles indicados. */
export const permitirRoles =
  (...roles: Rol[]) =>
  (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.usuario) return next(noAutorizado());
    if (!roles.includes(req.usuario.rol)) return next(prohibido());
    next();
  };

/** Usuario autenticado, ya validado por el middleware. */
export const usuarioActual = (req: Request): UsuarioAutenticado => {
  if (!req.usuario) throw noAutorizado();
  return req.usuario;
};
