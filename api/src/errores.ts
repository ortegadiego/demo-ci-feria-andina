/** Error con código HTTP, para responder sin filtrar detalles internos. */
export class ErrorHttp extends Error {
  constructor(
    public readonly estado: number,
    mensaje: string,
    public readonly codigo?: string,
  ) {
    super(mensaje);
  }
}

export const noAutorizado = () => new ErrorHttp(401, 'Credenciales inválidas.', 'NO_AUTENTICADO');
export const prohibido = () => new ErrorHttp(403, 'No tenés permiso para esta acción.', 'SIN_PERMISO');
export const noEncontrado = (que: string) => new ErrorHttp(404, `${que} no encontrado.`, 'NO_ENCONTRADO');
export const conflicto = (mensaje: string, codigo: string) => new ErrorHttp(409, mensaje, codigo);
