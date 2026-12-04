import { useState } from 'react';
import { estilos } from '../estilos';
import { api, formatearPesos } from '../api';
import { mensajeDeError, useAppDispatch, useAppSelector } from '../ganchos';
import { cambiarCantidad, descuentoDeLinea, quitarLinea, vaciarCarrito } from '../estado/carritoSlice';

interface Props {
  alConfirmar: () => void;
}

export function Carrito({ alConfirmar }: Props) {
  const despacho = useAppDispatch();
  const carrito = useAppSelector((estado) => estado.carrito);
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const lineas = carrito.lineas.map((linea) => {
    const descuento = descuentoDeLinea(linea.cantidad);
    return { ...linea, descuento, subtotal: linea.precio * linea.cantidad * (1 - descuento) };
  });
  const total = lineas.reduce((suma, linea) => suma + linea.subtotal, 0);

  const confirmar = async () => {
    setEnviando(true);
    setError(null);
    try {
      await api.crearPedido(carrito.lineas.map((l) => ({ productoId: l.productoId, cantidad: l.cantidad })));
      despacho(vaciarCarrito());
      alConfirmar();
    } catch (falla) {
      setError(mensajeDeError(falla));
    } finally {
      setEnviando(false);
    }
  };

  if (lineas.length === 0) {
    return (
      <section>
        <h1>Tu pedido</h1>
        <p className={estilos.sinDatos}>Todavía no agregaste productos.</p>
      </section>
    );
  }

  return (
    <section>
      <h1>Tu pedido</h1>
      <p className={estilos.subtitulo}>{carrito.cooperativaNombre}</p>

      <ul className={estilos.lista}>
        {lineas.map((linea) => (
          <li key={linea.productoId} className={estilos.tarjeta}>
            <div className={estilos.fila}>
              <strong>{linea.nombre}</strong>
              <button
                className={estilos.botonPeligro}
                type="button"
                aria-label={`Quitar ${linea.nombre}`}
                onClick={() => despacho(quitarLinea(linea.productoId))}
              >
                Quitar
              </button>
            </div>
            <div className={estilos.fila}>
              <label className={estilos.cantidad}>
                <span className={estilos.etiqueta}>Cantidad</span>
                <input
                  className={estilos.entrada}
                  type="number"
                  min={1}
                  max={linea.stock}
                  value={linea.cantidad}
                  onChange={(evento) =>
                    despacho(cambiarCantidad({ productoId: linea.productoId, cantidad: Number(evento.target.value) }))
                  }
                />
              </label>
              <span className={estilos.precio}>{formatearPesos(linea.subtotal)}</span>
            </div>
            <p className={estilos.subtitulo}>
              {formatearPesos(linea.precio)} por unidad
              {linea.descuento > 0 && ` · ${Math.round(linea.descuento * 100)} % de descuento por cantidad`}
            </p>
          </li>
        ))}
      </ul>

      <p className={estilos.precio}>Total: {formatearPesos(total)}</p>
      {error && (
        <p className={estilos.error} role="alert">
          {error}
        </p>
      )}
      <button className={estilos.boton} type="button" disabled={enviando} onClick={() => void confirmar()}>
        {enviando ? 'Confirmando…' : 'Confirmar pedido'}
      </button>
    </section>
  );
}
