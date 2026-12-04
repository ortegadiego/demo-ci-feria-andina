import { screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { api } from '../api';
import { estadoConSesion, renderConEstado } from '../pruebas';
import { Marco } from './Marco';

afterEach(() => {
  vi.restoreAllMocks();
});

describe('Marco: cada rol ve sus secciones', () => {
  it('la cooperativa administra productos, pedidos y ventas', async () => {
    vi.spyOn(api, 'productos').mockResolvedValue({ productos: [] });
    renderConEstado(<Marco />, estadoConSesion('cooperativa'));

    expect(screen.getByRole('button', { name: 'Mis productos' })).toBeVisible();
    expect(screen.getByRole('button', { name: 'Pedidos' })).toBeVisible();
    expect(screen.getByRole('button', { name: 'Ventas' })).toBeVisible();
    expect(screen.queryByRole('button', { name: /Catálogo/ })).not.toBeInTheDocument();
    expect(screen.getByText(/Cooperativa/)).toBeVisible();
    expect(await screen.findByText('Todavía no publicaste productos.')).toBeVisible();
  });

  it('el comprador navega catálogo, pedido y sus pedidos', async () => {
    vi.spyOn(api, 'productos').mockResolvedValue({ productos: [] });
    vi.spyOn(api, 'cooperativas').mockResolvedValue({ cooperativas: [] });
    renderConEstado(<Marco />, estadoConSesion('comprador'));

    expect(screen.getByRole('button', { name: /Catálogo/ })).toBeVisible();
    expect(screen.getByRole('button', { name: /Mi pedido/ })).toBeVisible();
    expect(screen.getByRole('button', { name: 'Mis pedidos' })).toBeVisible();
    expect(screen.queryByRole('button', { name: 'Ventas' })).not.toBeInTheDocument();
    expect(await screen.findByText('No hay productos para mostrar.')).toBeVisible();
  });
});
