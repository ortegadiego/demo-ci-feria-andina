import { configureStore } from '@reduxjs/toolkit';
import { authReducer } from './authSlice';
import { carritoReducer } from './carritoSlice';
import { catalogoReducer } from './catalogoSlice';

export const crearStore = () =>
  configureStore({
    reducer: {
      auth: authReducer,
      carrito: carritoReducer,
      catalogo: catalogoReducer,
    },
  });

export type Store = ReturnType<typeof crearStore>;
export type Estado = ReturnType<Store['getState']>;
export type Despacho = Store['dispatch'];
