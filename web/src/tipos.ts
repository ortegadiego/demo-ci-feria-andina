export type Rol = 'cooperativa' | 'comprador';
export type EstadoPedido = 'recibido' | 'preparado' | 'entregado';

export interface Usuario {
  id: number;
  nombre: string;
  email: string;
  rol: Rol;
  cooperativaId: number | null;
}

export interface Cooperativa {
  id: number;
  nombre: string;
  descripcion: string;
}

export interface Producto {
  id: number;
  cooperativaId: number;
  cooperativaNombre: string;
  nombre: string;
  descripcion: string;
  precio: number;
  stock: number;
}

export interface ItemPedido {
  productoId: number;
  nombre: string;
  precioUnitario: number;
  descuento: number;
  cantidad: number;
  subtotal: number;
}

export interface Pedido {
  id: number;
  cooperativaId: number;
  cooperativaNombre: string;
  compradorId: number;
  compradorNombre: string;
  estado: EstadoPedido;
  total: number;
  creadoEn: string;
  actualizadoEn: string;
  items: ItemPedido[];
}

export interface VentaProducto {
  productoId: number;
  nombre: string;
  unidades: number;
  total: number;
}

export interface VentaMes {
  mes: string;
  unidades: number;
  total: number;
}

export interface Ventas {
  porProducto: VentaProducto[];
  porMes: VentaMes[];
}

export interface DatosProducto {
  nombre: string;
  descripcion: string;
  precio: number;
  stock: number;
}

export interface Sesion {
  token: string;
  usuario: Usuario;
}
