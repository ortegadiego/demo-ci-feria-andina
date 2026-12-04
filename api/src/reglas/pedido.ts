/** Los estados del pedido, en el orden en que avanzan. */
export const ESTADOS = ['recibido', 'preparado', 'entregado'] as const;
export type EstadoPedido = (typeof ESTADOS)[number];

const SIGUIENTE: Record<EstadoPedido, EstadoPedido | null> = {
  recibido: 'preparado',
  preparado: 'entregado',
  entregado: null,
};

/** Solo se avanza un estado por vez: recibido → preparado → entregado. */
export const siguienteEstado = (actual: EstadoPedido): EstadoPedido | null => SIGUIENTE[actual];

/**
 * Un pedido puede pasar de recibido a preparado, de preparado a entregado,
 * o quedarse donde está (repetir el mismo estado no cambia nada).
 * Retroceder o saltear estados no está permitido.
 */
export const puedeCambiarA = (actual: EstadoPedido, nuevo: EstadoPedido): boolean =>
  nuevo === actual || siguienteEstado(actual) === nuevo;

export const esEstadoValido = (valor: string): valor is EstadoPedido =>
  (ESTADOS as readonly string[]).includes(valor);
