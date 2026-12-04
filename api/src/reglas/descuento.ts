/** Descuento por volumen: 0 % hasta 9 unidades, 5 % desde 10 y 10 % desde 50. */
export const descuentoPorUnidades = (unidades: number): number => {
  if (unidades >= 50) return 0.1;
  if (unidades >= 10) return 0.05;
  return 0;
};
