import { useEffect, useState } from 'react';
import { estilos } from '../estilos';
import { formatearPesos } from '../api';
import { useAppDispatch, useAppSelector } from '../ganchos';
import { agregarLinea } from '../estado/carritoSlice';
import { cargarCatalogo } from '../estado/catalogoSlice';

export function Catalogo() {
  const despacho = useAppDispatch();
  const { productos, cooperativas, cargando, error } = useAppSelector((estado) => estado.catalogo);
  const carrito = useAppSelector((estado) => estado.carrito);
  const [cooperativaId, setCooperativaId] = useState<number | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);

  useEffect(() => {
    void despacho(cargarCatalogo());
  }, [despacho]);

  const visibles = cooperativaId === null ? productos : productos.filter((p) => p.cooperativaId === cooperativaId);

  return (
    <section>
      <h1>Catálogo</h1>

      <label className={estilos.campo}>
        <span className={estilos.etiqueta}>Cooperativa</span>
        <select
          className={estilos.entrada}
          value={cooperativaId ?? ''}
          onChange={(evento) => setCooperativaId(evento.target.value === '' ? null : Number(evento.target.value))}
        >
          <option value="">Todas</option>
          {cooperativas.map((cooperativa) => (
            <option key={cooperativa.id} value={cooperativa.id}>
              {cooperativa.nombre}
            </option>
          ))}
        </select>
      </label>

      {carrito.lineas.length > 0 && (
        <p className={estilos.subtitulo}>
          Tu pedido es de <strong>{carrito.cooperativaNombre}</strong>. Si comprás en otra cooperativa, el carrito se
          vacía.
        </p>
      )}
      {aviso && <p className={estilos.ok}>{aviso}</p>}
      {error && (
        <p className={estilos.error} role="alert">
          {error}
        </p>
      )}
      {cargando && <p>Cargando catálogo…</p>}
      {!cargando && visibles.length === 0 && <p className={estilos.sinDatos}>No hay productos para mostrar.</p>}

      <div className={estilos.grilla}>
        {visibles.map((producto) => (
          <article key={producto.id} className={estilos.tarjeta}>
            <h2>{producto.nombre}</h2>
            <p className={estilos.subtitulo}>{producto.cooperativaNombre}</p>
            {producto.descripcion && <p>{producto.descripcion}</p>}
            <p className={estilos.precio}>{formatearPesos(producto.precio)}</p>
            <p className={estilos.subtitulo}>
              {producto.stock > 0 ? `${producto.stock} disponibles` : 'Sin stock'}
            </p>
            <button
              className={estilos.boton}
              type="button"
              disabled={producto.stock === 0}
              onClick={() => {
                despacho(agregarLinea(producto));
                setAviso(`"${producto.nombre}" agregado al pedido.`);
              }}
            >
              {producto.stock === 0 ? 'Agotado' : 'Agregar al pedido'}
            </button>
          </article>
        ))}
      </div>
    </section>
  );
}
