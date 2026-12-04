import type { NextFunction, Request, Response } from 'express';
import { ErrorHttp } from './errores.js';

/** Respuesta uniforme de error: { error: { mensaje, codigo } }. */
export const manejadorDeErrores = (
  error: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction,
): void => {
  if (error instanceof ErrorHttp) {
    res.status(error.estado).json({ error: { mensaje: error.message, codigo: error.codigo } });
    return;
  }
  if (error instanceof SyntaxError && 'body' in error) {
    res.status(400).json({ error: { mensaje: 'El cuerpo del pedido no es JSON válido.', codigo: 'JSON_INVALIDO' } });
    return;
  }
  console.error('Error no manejado:', error);
  res.status(500).json({ error: { mensaje: 'Error interno del servidor.', codigo: 'ERROR_INTERNO' } });
};
