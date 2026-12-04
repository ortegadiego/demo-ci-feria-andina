/** Se puede vender mientras lo pedido no supere lo disponible. */
export const hayStock = (disponible: number, pedido: number): boolean => pedido <= disponible;
