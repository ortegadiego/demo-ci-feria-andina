import { useEffect, useState } from 'react';
import { estilos } from '../estilos';
import { api, formatearPesos, nombreDeMes } from '../api';
import { mensajeDeError } from '../ganchos';
import type { Ventas } from '../tipos';

export function PantallaVentas() {
  const [ventas, setVentas] = useState<Ventas | null>(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const cargar = async () => {
      try {
        setVentas(await api.ventas());
      } catch (falla) {
        setError(mensajeDeError(falla));
      } finally {
        setCargando(false);
      }
    };
    void cargar();
  }, []);

  if (cargando) return <p>Cargando ventas…</p>;
  if (error)
    return (
      <p className={estilos.error} role="alert">
        {error}
      </p>
    );
  if (!ventas) return null;

  const totalUnidades = ventas.porMes.reduce((suma, fila) => suma + fila.unidades, 0);
  const totalPesos = ventas.porMes.reduce((suma, fila) => suma + fila.total, 0);
  const maximo = Math.max(1, ...ventas.porMes.map((fila) => fila.total));

  return (
    <section>
      <h1>Panel de ventas</h1>

      <div className={estilos.grilla}>
        <article className={estilos.tarjeta}>
          <p className={estilos.subtitulo}>Unidades vendidas</p>
          <p className={estilos.precio}>{totalUnidades}</p>
        </article>
        <article className={estilos.tarjeta}>
          <p className={estilos.subtitulo}>Total vendido</p>
          <p className={estilos.precio}>{formatearPesos(totalPesos)}</p>
        </article>
      </div>

      <h2>Por mes</h2>
      {ventas.porMes.length === 0 && <p className={estilos.sinDatos}>Todavía no hay ventas.</p>}
      {ventas.porMes.map((fila) => (
        <div key={fila.mes} className={estilos.fila}>
          <span>{nombreDeMes(fila.mes)}</span>
          <span>
            {fila.unidades} u. · {formatearPesos(fila.total)}
          </span>
          <div className={estilos.barra} aria-hidden="true">
            <div className={estilos.rellenoBarra} style={{ width: `${Math.round((fila.total / maximo) * 100)}%` }} />
          </div>
        </div>
      ))}

      <h2>Por producto</h2>
      {ventas.porProducto.length === 0 && <p className={estilos.sinDatos}>Todavía no hay ventas.</p>}
      {ventas.porProducto.length > 0 && (
        <table className={estilos.tabla}>
          <thead>
            <tr>
              <th scope="col">Producto</th>
              <th scope="col">Unidades</th>
              <th scope="col">Total</th>
            </tr>
          </thead>
          <tbody>
            {ventas.porProducto.map((fila) => (
              <tr key={fila.productoId}>
                <td>{fila.nombre}</td>
                <td>{fila.unidades}</td>
                <td>{formatearPesos(fila.total)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}
