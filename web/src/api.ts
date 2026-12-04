import type {
  Cooperativa,
  DatosProducto,
  Pedido,
  Producto,
  Sesion,
  Ventas,
} from './tipos';

const BASE = import.meta.env.VITE_API_URL ?? 'http://localhost:3001';

const CLAVE_TOKEN = 'feria-andina.token';

export class ErrorApi extends Error {
  constructor(
    mensaje: string,
    public readonly estado: number,
    public readonly codigo?: string,
  ) {
    super(mensaje);
  }
}

export const guardarToken = (token: string | null): void => {
  if (token) localStorage.setItem(CLAVE_TOKEN, token);
  else localStorage.removeItem(CLAVE_TOKEN);
};

export const leerToken = (): string | null => localStorage.getItem(CLAVE_TOKEN);

interface RespuestaDeError {
  error?: { mensaje?: string; codigo?: string };
}

const pedir = async <T>(ruta: string, opciones: RequestInit = {}): Promise<T> => {
  const token = leerToken();
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;

  let respuesta: Response;
  try {
    respuesta = await fetch(`${BASE}${ruta}`, { ...opciones, headers: { ...headers, ...opciones.headers } });
  } catch {
    throw new ErrorApi('No se pudo conectar con la API. ¿Está corriendo?', 0, 'SIN_CONEXION');
  }

  if (respuesta.status === 204) return undefined as T;

  const cuerpo: unknown = await respuesta.json().catch(() => ({}));
  if (!respuesta.ok) {
    const { error } = cuerpo as RespuestaDeError;
    throw new ErrorApi(error?.mensaje ?? 'Ocurrió un error inesperado.', respuesta.status, error?.codigo);
  }
  return cuerpo as T;
};

export const api = {
  login: (email: string, clave: string) =>
    pedir<Sesion>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email: email.trim().toLowerCase(), clave }),
    }),
  salir: () => pedir<void>('/auth/salir', { method: 'POST' }),
  yo: () => pedir<{ usuario: Sesion['usuario'] }>('/auth/yo'),

  cooperativas: () => pedir<{ cooperativas: Cooperativa[] }>('/cooperativas'),
  productos: (cooperativaId?: number) =>
    pedir<{ productos: Producto[] }>(
      cooperativaId ? `/productos?cooperativaId=${cooperativaId}` : '/productos',
    ),
  crearProducto: (datos: DatosProducto) =>
    pedir<{ producto: Producto }>('/productos', { method: 'POST', body: JSON.stringify(datos) }),
  editarProducto: (id: number, datos: DatosProducto) =>
    pedir<{ producto: Producto }>(`/productos/${id}`, { method: 'PUT', body: JSON.stringify(datos) }),
  borrarProducto: (id: number) => pedir<void>(`/productos/${id}`, { method: 'DELETE' }),

  pedidos: () => pedir<{ pedidos: Pedido[] }>('/pedidos'),
  crearPedido: (items: Array<{ productoId: number; cantidad: number }>) =>
    pedir<{ pedido: Pedido }>('/pedidos', { method: 'POST', body: JSON.stringify({ items }) }),
  cambiarEstado: (id: number, estado: string) =>
    pedir<{ pedido: Pedido }>(`/pedidos/${id}/estado`, { method: 'PATCH', body: JSON.stringify({ estado }) }),

  ventas: () => pedir<Ventas>('/ventas'),
};

export const formatearPesos = (valor: number): string =>
  new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS', maximumFractionDigits: 0 }).format(valor);

export const formatearFecha = (iso: string): string =>
  new Intl.DateTimeFormat('es-AR', { dateStyle: 'short', timeStyle: 'short' }).format(new Date(iso));

export const nombreDeMes = (mes: string): string => {
  const [anio, numero] = mes.split('-');
  const fecha = new Date(Number(anio), Number(numero) - 1, 1);
  return new Intl.DateTimeFormat('es-AR', { month: 'long', year: 'numeric' }).format(fecha);
};
