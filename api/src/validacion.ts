import { ErrorHttp } from './errores.js';

export const leerTexto = (valor: unknown, campo: string, maximo = 200): string => {
  if (typeof valor !== 'string' || valor.trim() === '') {
    throw new ErrorHttp(400, `El campo "${campo}" es obligatorio.`, 'DATOS_INVALIDOS');
  }
  const texto = valor.trim();
  if (texto.length > maximo) {
    throw new ErrorHttp(400, `El campo "${campo}" supera los ${maximo} caracteres.`, 'DATOS_INVALIDOS');
  }
  return texto;
};

export const leerEntero = (valor: unknown, campo: string, minimo: number): number => {
  if (typeof valor !== 'number' || !Number.isInteger(valor) || valor < minimo) {
    throw new ErrorHttp(400, `El campo "${campo}" debe ser un entero mayor o igual a ${minimo}.`, 'DATOS_INVALIDOS');
  }
  return valor;
};

export const leerPrecio = (valor: unknown, campo = 'precio'): number => {
  if (typeof valor !== 'number' || !Number.isFinite(valor) || valor < 0 || valor > 99_999_999) {
    throw new ErrorHttp(400, `El campo "${campo}" debe ser un número mayor o igual a 0.`, 'DATOS_INVALIDOS');
  }
  return Math.round(valor * 100) / 100;
};

export const leerEmail = (valor: unknown): string => {
  const email = leerTexto(valor, 'email', 200).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new ErrorHttp(400, 'El email no es válido.', 'DATOS_INVALIDOS');
  }
  return email;
};

export const leerId = (valor: string | string[] | undefined, nombre = 'id'): number => {
  const id = typeof valor === 'string' ? Number(valor) : NaN;
  if (!Number.isInteger(id) || id <= 0) {
    throw new ErrorHttp(400, `El ${nombre} no es válido.`, 'DATOS_INVALIDOS');
  }
  return id;
};
