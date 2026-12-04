import { randomBytes, scrypt, timingSafeEqual, createHash } from 'node:crypto';
import { promisify } from 'node:util';

const scryptAsync = promisify(scrypt) as (
  clave: string,
  sal: Buffer,
  largo: number,
) => Promise<Buffer>;

const LARGO = 64;

/** Devuelve "sal:hash" listo para guardar en la base. */
export const hashearClave = async (clave: string): Promise<string> => {
  const sal = randomBytes(16);
  const hash = await scryptAsync(clave, sal, LARGO);
  return `${sal.toString('hex')}:${hash.toString('hex')}`;
};

export const verificarClave = async (clave: string, guardada: string): Promise<boolean> => {
  const [salHex, hashHex] = guardada.split(':');
  if (!salHex || !hashHex) return false;
  const hashEsperado = Buffer.from(hashHex, 'hex');
  const hash = await scryptAsync(clave, Buffer.from(salHex, 'hex'), LARGO);
  return hash.length === hashEsperado.length && timingSafeEqual(hash, hashEsperado);
};

/** El token que ve el cliente es aleatorio; en la base guardamos solo su hash. */
export const generarToken = (): string => randomBytes(32).toString('base64url');
export const hashearToken = (token: string): string =>
  createHash('sha256').update(token).digest('hex');
