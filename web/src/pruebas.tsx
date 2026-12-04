import { configureStore } from '@reduxjs/toolkit';
import { render, type RenderResult } from '@testing-library/react';
import { Provider } from 'react-redux';
import type { ReactElement } from 'react';
import { authReducer } from './estado/authSlice';
import { carritoReducer } from './estado/carritoSlice';
import { catalogoReducer } from './estado/catalogoSlice';
import type { Estado } from './estado/store';

const ESTADO_INICIAL: Estado = {
  auth: { sesion: null, cargando: false, error: null },
  carrito: { cooperativaId: null, cooperativaNombre: '', lineas: [] },
  catalogo: { productos: [], cooperativas: [], cargando: false, error: null },
};

/** Renderiza un componente con un store propio, opcionalmente con estado previo. */
export const renderConEstado = (ui: ReactElement, previo?: Partial<Estado>): RenderResult => {
  const store = configureStore({
    reducer: { auth: authReducer, carrito: carritoReducer, catalogo: catalogoReducer },
    preloadedState: { ...ESTADO_INICIAL, ...previo },
  });
  return render(<Provider store={store}>{ui}</Provider>);
};

export const sesionDe = (rol: 'cooperativa' | 'comprador') => ({
  token: 'token-de-prueba',
  usuario: {
    id: 1,
    nombre: rol === 'cooperativa' ? 'Rosa Vilte' : 'Diego Ortega',
    email: rol === 'cooperativa' ? 'rosa@manosdelaquebrada.test' : 'comprador@feria.test',
    rol,
    cooperativaId: rol === 'cooperativa' ? 1 : null,
  },
});

export const estadoConSesion = (rol: 'cooperativa' | 'comprador'): Partial<Estado> => ({
  auth: { sesion: sesionDe(rol), cargando: false, error: null },
});
