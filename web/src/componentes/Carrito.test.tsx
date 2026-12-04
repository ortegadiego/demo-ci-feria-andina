import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { api, ErrorApi } from '../api';
import { renderConEstado } from '../pruebas';
import type { Estado } from '../estado/store';
import type { Pedido } from '../tipos';
import { Carrito } from './Carrito';

const PEDIDO: Pedido = {
  id: 9,
  cooperativaId: 1,
  cooperativaNombre: 'Manos de la Quebrada',
  compradorId: 2,
  compradorNombre: 'Diego Ortega',
  estado: 'recibido',
  total: 2000,
  creadoEn: new Date().toISOString(),
  actualizadoEn: new Date().toISOString(),
  items: [
    {
      productoId: 5,
      nombre: 'Manta de lana',
      precioUnitario: 1000,
      descuento: 0,
      cantidad: 2,
      subtotal: 2000,
    },
  ],
};

const conUnaManta: Partial<Estado> = {
  carrito: {
    cooperativaId: 1,
    cooperativaNombre: 'Manos de la Quebrada',
    lineas: [{ productoId: 5, nombre: 'Manta de lana', precio: 1000, stock: 10, cantidad: 2 }],
  },
};

describe('Carrito', () => {
  it('muestra el total y el descuento por cantidad', () => {
    renderConEstado(<Carrito alConfirmar={() => undefined} />, {
      carrito: {
        cooperativaId: 1,
        cooperativaNombre: 'Manos de la Quebrada',
        lineas: [{ productoId: 5, nombre: 'Manta de lana', precio: 1000, stock: 20, cantidad: 10 }],
      },
    });

    expect(screen.getByText(/Total:/)).toHaveTextContent('9.500');
    expect(screen.getByText(/5 % de descuento/)).toBeVisible();
  });

  it('confirma el pedido, vacía el carrito y avisa para navegar', async () => {
    const crear = vi.spyOn(api, 'crearPedido').mockResolvedValue({ pedido: PEDIDO });
    const alConfirmar = vi.fn();
    renderConEstado(<Carrito alConfirmar={alConfirmar} />, conUnaManta);

    await userEvent.click(screen.getByRole('button', { name: 'Confirmar pedido' }));

    await waitFor(() => expect(alConfirmar).toHaveBeenCalledTimes(1));
    expect(crear).toHaveBeenCalledWith([{ productoId: 5, cantidad: 2 }]);
    expect(screen.getByText('Todavía no agregaste productos.')).toBeVisible();
  });

  it('muestra el 409 de stock y no vacía el carrito', async () => {
    vi.spyOn(api, 'crearPedido').mockRejectedValue(
      new ErrorApi('No hay stock suficiente de "Manta de lana".', 409, 'SIN_STOCK'),
    );
    const alConfirmar = vi.fn();
    renderConEstado(<Carrito alConfirmar={alConfirmar} />, conUnaManta);

    await userEvent.click(screen.getByRole('button', { name: 'Confirmar pedido' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('No hay stock suficiente');
    expect(alConfirmar).not.toHaveBeenCalled();
    expect(screen.getByText('Manta de lana')).toBeVisible();
  });
});
