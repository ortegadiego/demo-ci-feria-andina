import { useEffect, useState } from 'react';
import { estilos } from '../estilos';
import { api, formatearFecha, formatearPesos } from '../api';
import { mensajeDeError, useAppSelector } from '../ganchos';
import type { EstadoPedido, Pedido } from '../tipos';

const SIGUIENTE: Record<EstadoPedido, EstadoPedido | null> = {
  recibido: 'preparado',
  preparado: 'entregado',
  entregado: null,
};

const NOMBRES_DE_ESTADO: Record<EstadoPedido, string> = {
  recibido: 'Recibido',
  preparado: 'Preparado',
  entregado: 'Entregado',
};

interface Props {
  pedido: Pedido;
  alCambiar: () => void;
}

export function TarjetaPedido({ pedido, alCambiar }: Props) {
  const usuario = useAppSelector((estado) => estado.auth.sesion?.usuario);
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const siguiente = SIGUIENTE[pedido.estado];

  const avanzar = async () => {
    if (!siguiente) return;
    setEnviando(true);
    setError(null);
    try {
      await api.cambiarEstado(pedido.id, siguiente);
      alCambiar();
    } catch (falla) {
      setError(mensajeDeError(falla));
    } finally {
      setEnviando(false);
    }
  };

  return (
    <article className={estilos.tarjeta}>
      <div className={estilos.fila}>
        <h2>Pedido #{pedido.id}</h2>
        <span className={estilos.chip}>{NOMBRES_DE_ESTADO[pedido.estado]}</span>
      </div>
      <p className={estilos.subtitulo}>
        {pedido.cooperativaNombre} · {formatearFecha(pedido.creadoEn)}
      </p>
      {usuario?.rol === 'cooperativa' && <p>Comprador: {pedido.compradorNombre}</p>}

      <ul className={estilos.lista}>
        {pedido.items.map((item) => (
          <li key={item.productoId}>
            {item.cantidad} × {item.nombre} — {formatearPesos(item.subtotal)}
            {item.descuento > 0 && (
              <span className={estilos.subtitulo}> ({Math.round(item.descuento * 100)} % de descuento)</span>
            )}
          </li>
        ))}
      </ul>

      <p className={estilos.precio}>Total: {formatearPesos(pedido.total)}</p>
      <p className={estilos.subtitulo}>Último cambio: {formatearFecha(pedido.actualizadoEn)}</p>

      {error && (
        <p className={estilos.error} role="alert">
          {error}
        </p>
      )}
      {usuario?.rol === 'cooperativa' && siguiente && (
        <button className={estilos.boton} type="button" disabled={enviando} onClick={() => void avanzar()}>
          {enviando ? 'Guardando…' : `Marcar como ${NOMBRES_DE_ESTADO[siguiente].toLowerCase()}`}
        </button>
      )}
      {usuario?.rol === 'cooperativa' && !siguiente && <p className={estilos.ok}>Pedido entregado.</p>}
    </article>
  );
}

export function PantallaPedidos() {
  const usuario = useAppSelector((estado) => estado.auth.sesion?.usuario);
  const [pedidos, setPedidos] = useState<Pedido[]>([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const cargar = async () => {
    setCargando(true);
    setError(null);
    try {
      const respuesta = await api.pedidos();
      setPedidos(respuesta.pedidos);
    } catch (falla) {
      setError(mensajeDeError(falla));
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => {
    void cargar();
  }, []);

  return (
    <section>
      <h1>{usuario?.rol === 'cooperativa' ? 'Pedidos recibidos' : 'Mis pedidos'}</h1>
      {error && (
        <p className={estilos.error} role="alert">
          {error}
        </p>
      )}
      {cargando && <p>Cargando pedidos…</p>}
      {!cargando && pedidos.length === 0 && <p className={estilos.sinDatos}>Todavía no hay pedidos.</p>}
      <div className={estilos.grilla}>
        {pedidos.map((pedido) => (
          <TarjetaPedido key={pedido.id} pedido={pedido} alCambiar={() => void cargar()} />
        ))}
      </div>
    </section>
  );
}
