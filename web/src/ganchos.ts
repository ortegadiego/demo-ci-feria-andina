import { useDispatch, useSelector } from 'react-redux';
import type { Despacho, Estado } from './estado/store';

export const useAppDispatch = useDispatch.withTypes<Despacho>();
export const useAppSelector = useSelector.withTypes<Estado>();

/** Texto de error sin exponer detalles técnicos. */
export const mensajeDeError = (error: unknown): string =>
  error instanceof Error ? error.message : 'Ocurrió un error inesperado.';
