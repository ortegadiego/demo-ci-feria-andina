import { useState } from 'react';
import { estilos } from '../estilos';
import { useAppDispatch, useAppSelector } from '../ganchos';
import { cerrarSesion } from '../estado/authSlice';
import type { Rol } from '../tipos';
import { Catalogo } from './Catalogo';
import { Carrito } from './Carrito';
import { PantallaPedidos } from './PantallaPedidos';
import { PantallaProductos } from './PantallaProductos';
import { PantallaVentas } from './PantallaVentas';

type Seccion = 'catalogo' | 'carrito' | 'pedidos' | 'productos' | 'ventas';

const SECCIONES: Record<Rol, Array<{ id: Seccion; texto: string }>> = {
  cooperativa: [
    { id: 'productos', texto: 'Mis productos' },
    { id: 'pedidos', texto: 'Pedidos' },
    { id: 'ventas', texto: 'Ventas' },
  ],
  comprador: [
    { id: 'catalogo', texto: 'Catálogo' },
    { id: 'carrito', texto: 'Mi pedido' },
    { id: 'pedidos', texto: 'Mis pedidos' },
  ],
};

export function Marco() {
  const despacho = useAppDispatch();
  const usuario = useAppSelector((estado) => estado.auth.sesion?.usuario);
  const lineas = useAppSelector((estado) => estado.carrito.lineas.length);
  const [seccion, setSeccion] = useState<Seccion>(usuario?.rol === 'cooperativa' ? 'productos' : 'catalogo');

  if (!usuario) return null;

  const navegar = (destino: Seccion) => {
    setSeccion(destino);
    window.scrollTo({ top: 0 });
  };

  const contenido = () => {
    switch (seccion) {
      case 'catalogo':
        return <Catalogo />;
      case 'carrito':
        return <Carrito alConfirmar={() => navegar('pedidos')} />;
      case 'pedidos':
        return <PantallaPedidos />;
      case 'productos':
        return <PantallaProductos />;
      case 'ventas':
        return <PantallaVentas />;
    }
  };

  return (
    <div className={estilos.app}>
      <header className={estilos.encabezado}>
        <div>
          <p className={estilos.marca}>Feria Andina</p>
          <p className={estilos.usuario}>
            {usuario.nombre} · {usuario.rol === 'cooperativa' ? 'Cooperativa' : 'Comprador'}
          </p>
        </div>
        <button className={estilos.botonSalir} type="button" onClick={() => void despacho(cerrarSesion())}>
          Salir
        </button>
      </header>

      <nav className={estilos.nav} aria-label="Secciones">
        {SECCIONES[usuario.rol].map((opcion) => (
          <button
            key={opcion.id}
            type="button"
            className={seccion === opcion.id ? estilos.navActivo : undefined}
            aria-current={seccion === opcion.id ? 'page' : undefined}
            onClick={() => navegar(opcion.id)}
          >
            {opcion.texto}
            {opcion.id === 'carrito' && lineas > 0 ? ` (${lineas})` : ''}
          </button>
        ))}
      </nav>

      <main className={estilos.main}>{contenido()}</main>
    </div>
  );
}
