import { describe, expect, it } from 'vitest';
import { esEstadoValido, puedeCambiarA, siguienteEstado } from './pedido.js';

describe('estados del pedido: recibido → preparado → entregado', () => {
  it('avanza un estado por vez', () => {
    expect(siguienteEstado('recibido')).toBe('preparado');
    expect(siguienteEstado('preparado')).toBe('entregado');
    expect(siguienteEstado('entregado')).toBeNull();
  });

  it('acepta el avance en orden', () => {
    expect(puedeCambiarA('recibido', 'preparado')).toBe(true);
    expect(puedeCambiarA('preparado', 'entregado')).toBe(true);
  });

  it('no permite retroceder', () => {
    expect(puedeCambiarA('preparado', 'recibido')).toBe(false);
    expect(puedeCambiarA('entregado', 'preparado')).toBe(false);
    expect(puedeCambiarA('entregado', 'recibido')).toBe(false);
  });

  it('no permite saltear estados', () => {
    expect(puedeCambiarA('recibido', 'entregado')).toBe(false);
  });

  it('repetir el mismo estado no cambia nada', () => {
    expect(puedeCambiarA('recibido', 'recibido')).toBe(true);
    expect(puedeCambiarA('entregado', 'entregado')).toBe(true);
  });

  it('rechaza estados inventados', () => {
    expect(esEstadoValido('recibido')).toBe(true);
    expect(esEstadoValido('cancelado')).toBe(false);
    expect(esEstadoValido('')).toBe(false);
  });
});
