import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type { Producto } from '../tipos';

export interface LineaCarrito {
  productoId: number;
  nombre: string;
  precio: number;
  stock: number;
  cantidad: number;
}

interface EstadoCarrito {
  cooperativaId: number | null;
  cooperativaNombre: string;
  lineas: LineaCarrito[];
}

const inicial: EstadoCarrito = { cooperativaId: null, cooperativaNombre: '', lineas: [] };

const carritoSlice = createSlice({
  name: 'carrito',
  initialState: inicial,
  reducers: {
    agregarLinea: (estado, accion: PayloadAction<Producto>) => {
      // Un pedido es de una sola cooperativa: si cambia, se vacía el carrito.
      if (estado.cooperativaId !== null && estado.cooperativaId !== accion.payload.cooperativaId) {
        estado.lineas = [];
      }
      estado.cooperativaId = accion.payload.cooperativaId;
      estado.cooperativaNombre = accion.payload.cooperativaNombre;

      const linea = estado.lineas.find((l) => l.productoId === accion.payload.id);
      if (linea) {
        if (linea.cantidad < accion.payload.stock) linea.cantidad += 1;
      } else {
        estado.lineas.push({
          productoId: accion.payload.id,
          nombre: accion.payload.nombre,
          precio: accion.payload.precio,
          stock: accion.payload.stock,
          cantidad: 1,
        });
      }
    },
    quitarLinea: (estado, accion: PayloadAction<number>) => {
      estado.lineas = estado.lineas.filter((l) => l.productoId !== accion.payload);
      if (estado.lineas.length === 0) {
        estado.cooperativaId = null;
        estado.cooperativaNombre = '';
      }
    },
    cambiarCantidad: (estado, accion: PayloadAction<{ productoId: number; cantidad: number }>) => {
      const linea = estado.lineas.find((l) => l.productoId === accion.payload.productoId);
      if (!linea) return;
      const cantidad = Math.round(accion.payload.cantidad);
      if (!Number.isFinite(cantidad) || cantidad < 1) return;
      linea.cantidad = Math.min(cantidad, linea.stock);
    },
    vaciarCarrito: () => inicial,
  },
});

/** Misma regla que el backend: 5 % desde 10 unidades y 10 % desde 50. */
export const descuentoDeLinea = (cantidad: number): number => {
  if (cantidad >= 50) return 0.1;
  if (cantidad >= 10) return 0.05;
  return 0;
};

export const { agregarLinea, quitarLinea, cambiarCantidad, vaciarCarrito } = carritoSlice.actions;
export const carritoReducer = carritoSlice.reducer;
