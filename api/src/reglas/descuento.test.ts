import { describe, expect, it } from 'vitest';
import { descuentoPorUnidades } from './descuento.js';

describe('descuentoPorUnidades: 5 % desde 10 y 10 % desde 50', () => {
  it.each([
    [0, 0],
    [9, 0],
    [10, 0.05],
    [49, 0.05],
    [50, 0.1],
  ])('%i unidades -> %d', (unidades, esperado) => {
    expect(descuentoPorUnidades(unidades)).toBe(esperado);
  });
});
