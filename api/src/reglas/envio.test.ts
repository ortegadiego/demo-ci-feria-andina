import { describe, expect, it } from 'vitest';
import { envioGratis } from './envio.js';

describe('envioGratis: desde $50.000', () => {
  it.each([
    [0, false],
    [49999.99, false],
    [50000, true],
    [80000, true],
  ])('%d -> %s', (total, esperado) => {
    expect(envioGratis(total)).toBe(esperado);
  });
});
