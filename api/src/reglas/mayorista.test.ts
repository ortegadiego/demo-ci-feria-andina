import { describe, expect, it } from 'vitest';
import { esMayorista } from './mayorista.js';

describe('esMayorista: desde 10 unidades', () => {
  it.each([
    [9, false],
    [10, true],
    [11, true],
  ])('%i unidades -> %s', (unidades, esperado) => {
    expect(esMayorista(unidades)).toBe(esperado);
  });
});
