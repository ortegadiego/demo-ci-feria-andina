import { useEffect } from 'react';
import { useAppDispatch, useAppSelector } from './ganchos';
import { recuperarSesion } from './estado/authSlice';
import { PantallaLogin } from './componentes/PantallaLogin';
import { Marco } from './componentes/Marco';

export function App() {
  const despacho = useAppDispatch();
  const { sesion, cargando } = useAppSelector((estado) => estado.auth);

  useEffect(() => {
    void despacho(recuperarSesion());
  }, [despacho]);

  if (cargando) {
    return (
      <p className="centrado" role="status">
        Cargando…
      </p>
    );
  }

  if (!sesion) return <PantallaLogin />;

  return <Marco />;
}
