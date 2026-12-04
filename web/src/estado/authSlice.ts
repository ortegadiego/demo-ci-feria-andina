import { createAsyncThunk, createSlice, type PayloadAction } from '@reduxjs/toolkit';
import { api, guardarToken, leerToken } from '../api';
import type { Sesion } from '../tipos';

interface EstadoAuth {
  sesion: Sesion | null;
  cargando: boolean;
  error: string | null;
}

const guardada = leerToken();

export const iniciarSesion = createAsyncThunk<Sesion, { email: string; clave: string }, { rejectValue: string }>(
  'auth/iniciarSesion',
  async ({ email, clave }, { rejectWithValue }) => {
    try {
      return await api.login(email, clave);
    } catch (error) {
      return rejectWithValue(error instanceof Error ? error.message : 'No se pudo iniciar sesión.');
    }
  },
);

export const recuperarSesion = createAsyncThunk<Sesion | null>('auth/recuperarSesion', async () => {
  if (!leerToken()) return null;
  try {
    const { usuario } = await api.yo();
    return { token: leerToken() as string, usuario };
  } catch {
    guardarToken(null);
    return null;
  }
});

export const cerrarSesion = createAsyncThunk<void>('auth/cerrarSesion', async () => {
  try {
    await api.salir();
  } finally {
    guardarToken(null);
  }
});

const inicial: EstadoAuth = { sesion: null, cargando: Boolean(guardada), error: null };

const authSlice = createSlice({
  name: 'auth',
  initialState: inicial,
  reducers: {
    limpiarError: (estado) => {
      estado.error = null;
    },
  },
  extraReducers: (constructor) => {
    constructor
      .addCase(iniciarSesion.pending, (estado) => {
        estado.cargando = true;
        estado.error = null;
      })
      .addCase(iniciarSesion.fulfilled, (estado, accion: PayloadAction<Sesion>) => {
        estado.cargando = false;
        estado.sesion = accion.payload;
        guardarToken(accion.payload.token);
      })
      .addCase(iniciarSesion.rejected, (estado, accion) => {
        estado.cargando = false;
        estado.error = accion.payload ?? 'No se pudo iniciar sesión.';
      })
      .addCase(recuperarSesion.fulfilled, (estado, accion) => {
        estado.cargando = false;
        estado.sesion = accion.payload;
      })
      .addCase(cerrarSesion.fulfilled, (estado) => {
        estado.sesion = null;
      });
  },
});

export const { limpiarError } = authSlice.actions;
export const authReducer = authSlice.reducer;
