import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import { api } from '../api';
import type { Cooperativa, Producto } from '../tipos';

interface EstadoCatalogo {
  productos: Producto[];
  cooperativas: Cooperativa[];
  cargando: boolean;
  error: string | null;
}

export const cargarCatalogo = createAsyncThunk<{ productos: Producto[]; cooperativas: Cooperativa[] }>(
  'catalogo/cargar',
  async () => {
    const [{ productos }, { cooperativas }] = await Promise.all([api.productos(), api.cooperativas()]);
    return { productos, cooperativas };
  },
);

const catalogoSlice = createSlice({
  name: 'catalogo',
  initialState: { productos: [], cooperativas: [], cargando: false, error: null } as EstadoCatalogo,
  reducers: {},
  extraReducers: (constructor) => {
    constructor
      .addCase(cargarCatalogo.pending, (estado) => {
        estado.cargando = true;
        estado.error = null;
      })
      .addCase(cargarCatalogo.fulfilled, (estado, accion) => {
        estado.cargando = false;
        estado.productos = accion.payload.productos;
        estado.cooperativas = accion.payload.cooperativas;
      })
      .addCase(cargarCatalogo.rejected, (estado, accion) => {
        estado.cargando = false;
        estado.error = accion.error.message ?? 'No se pudo cargar el catálogo.';
      });
  },
});

export const catalogoReducer = catalogoSlice.reducer;
