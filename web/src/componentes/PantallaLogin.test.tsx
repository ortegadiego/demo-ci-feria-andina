import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { api, ErrorApi } from '../api';
import { renderConEstado } from '../pruebas';
import { PantallaLogin } from './PantallaLogin';

describe('PantallaLogin', () => {
  it('muestra el formulario y los usuarios de prueba', () => {
    renderConEstado(<PantallaLogin />);

    expect(screen.getByRole('heading', { name: 'Feria Andina' })).toBeVisible();
    expect(screen.getByLabelText('Email')).toBeVisible();
    expect(screen.getByLabelText('Clave')).toBeVisible();
    expect(screen.getByRole('button', { name: 'Entrar' })).toBeVisible();
    expect(screen.getByText(/comprador@feria\.test/)).toBeVisible();
  });

  it('envía las credenciales al iniciar sesión', async () => {
    const inicio = vi.spyOn(api, 'login').mockResolvedValue({
      token: 'token',
      usuario: { id: 1, nombre: 'Rosa', email: 'rosa@manosdelaquebrada.test', rol: 'cooperativa', cooperativaId: 1 },
    });
    renderConEstado(<PantallaLogin />);

    await userEvent.type(screen.getByLabelText('Email'), 'rosa@manosdelaquebrada.test');
    await userEvent.type(screen.getByLabelText('Clave'), 'feria1234');
    await userEvent.click(screen.getByRole('button', { name: 'Entrar' }));

    await waitFor(() => expect(inicio).toHaveBeenCalledWith('rosa@manosdelaquebrada.test', 'feria1234'));
  });

  it('entra con un clic usando un usuario de prueba', async () => {
    const inicio = vi.spyOn(api, 'login').mockResolvedValue({
      token: 'token',
      usuario: { id: 3, nombre: 'Diego', email: 'comprador@feria.test', rol: 'comprador', cooperativaId: null },
    });
    renderConEstado(<PantallaLogin />);

    await userEvent.click(screen.getByRole('button', { name: /Entrar como Comprador/ }));

    await waitFor(() => expect(inicio).toHaveBeenCalledWith('comprador@feria.test', 'feria1234'));
  });

  it('muestra el mensaje de la API cuando la clave es incorrecta', async () => {
    vi.spyOn(api, 'login').mockRejectedValue(new ErrorApi('Credenciales inválidas.', 401, 'NO_AUTENTICADO'));
    renderConEstado(<PantallaLogin />);

    await userEvent.type(screen.getByLabelText('Email'), 'rosa@manosdelaquebrada.test');
    await userEvent.type(screen.getByLabelText('Clave'), 'mala');
    await userEvent.click(screen.getByRole('button', { name: 'Entrar' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Credenciales inválidas.');
  });
});
