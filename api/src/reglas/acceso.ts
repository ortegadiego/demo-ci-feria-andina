export interface Usuario {
  id: number;
  cooperativaId: number | null;
}

export interface Pedido {
  id: number;
  cooperativaId: number;
}

/** Una cooperativa solo puede ver los pedidos de su propia cooperativa. */
export const puedeVerPedido = (usuario: Usuario, pedido: Pedido): boolean =>
  usuario.cooperativaId !== null && usuario.cooperativaId === pedido.cooperativaId;
