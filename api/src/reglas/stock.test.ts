import { describe, expect, it } from 'vitest';
import { hayStock } from './stock.js';

describe('hayStock: no se vende más de lo que hay', () => {
  it.each([
    [5, 5, true],
    [5, 6, false],
    [0, 1, false],
    [0, 0, true],
    [1, 0, true],
  ])('hay %i y piden %i -> %s', (disponible, pedido, esperado) => {
    expect(hayStock(disponible, pedido)).toBe(esperado);
  });
});
