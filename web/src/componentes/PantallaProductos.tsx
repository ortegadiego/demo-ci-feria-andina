import { useEffect, useState, type FormEvent } from 'react';
import { estilos } from '../estilos';
import { api, formatearPesos } from '../api';
import { mensajeDeError, useAppSelector } from '../ganchos';
import type { DatosProducto, Producto } from '../tipos';

const VACIO: DatosProducto & { id: number | null } = { id: null, nombre: '', descripcion: '', precio: 0, stock: 0 };

export function PantallaProductos() {
  const usuario = useAppSelector((estado) => estado.auth.sesion?.usuario);
  const [productos, setProductos] = useState<Producto[]>([]);
  const [formulario, setFormulario] = useState<DatosProducto & { id: number | null }>(VACIO);
  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);

  const cargar = async () => {
    if (!usuario?.cooperativaId) return;
    setCargando(true);
    try {
      const { productos: lista } = await api.productos(usuario.cooperativaId);
      setProductos(lista);
    } catch (falla) {
      setError(mensajeDeError(falla));
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => {
    void cargar();
  }, []);

  const guardar = async (evento: FormEvent) => {
    evento.preventDefault();
    setError(null);
    setAviso(null);
    setGuardando(true);
    try {
      const datos: DatosProducto = {
        nombre: formulario.nombre,
        descripcion: formulario.descripcion,
        precio: formulario.precio,
        stock: formulario.stock,
      };
      if (formulario.id === null) await api.crearProducto(datos);
      else await api.editarProducto(formulario.id, datos);
      setAviso(formulario.id === null ? 'Producto publicado.' : 'Producto actualizado.');
      setFormulario(VACIO);
      await cargar();
    } catch (falla) {
      setError(mensajeDeError(falla));
    } finally {
      setGuardando(false);
    }
  };

  const borrar = async (producto: Producto) => {
    setError(null);
    setAviso(null);
    try {
      await api.borrarProducto(producto.id);
      setAviso('Producto borrado.');
      await cargar();
    } catch (falla) {
      setError(mensajeDeError(falla));
    }
  };

  return (
    <section>
      <h1>Mis productos</h1>

      <form className={estilos.tarjeta} onSubmit={(evento) => void guardar(evento)} aria-label="Producto">
        <h2>{formulario.id === null ? 'Publicar un producto' : `Editar "${formulario.nombre}"`}</h2>
        <label className={estilos.campo}>
          <span className={estilos.etiqueta}>Nombre</span>
          <input
            className={estilos.entrada}
            required
            maxLength={200}
            value={formulario.nombre}
            onChange={(evento) => setFormulario({ ...formulario, nombre: evento.target.value })}
          />
        </label>
        <label className={estilos.campo}>
          <span className={estilos.etiqueta}>Descripción</span>
          <textarea
            className={estilos.entrada}
            maxLength={500}
            rows={2}
            value={formulario.descripcion}
            onChange={(evento) => setFormulario({ ...formulario, descripcion: evento.target.value })}
          />
        </label>
        <div className={estilos.fila}>
          <label className={estilos.campo}>
            <span className={estilos.etiqueta}>Precio</span>
            <input
              className={estilos.entrada}
              type="number"
              min={0}
              step={0.01}
              required
              value={formulario.precio}
              onChange={(evento) => setFormulario({ ...formulario, precio: Number(evento.target.value) })}
            />
          </label>
          <label className={estilos.campo}>
            <span className={estilos.etiqueta}>Stock</span>
            <input
              className={estilos.entrada}
              type="number"
              min={0}
              step={1}
              required
              value={formulario.stock}
              onChange={(evento) => setFormulario({ ...formulario, stock: Number(evento.target.value) })}
            />
          </label>
        </div>
        {error && (
          <p className={estilos.error} role="alert">
            {error}
          </p>
        )}
        {aviso && <p className={estilos.ok}>{aviso}</p>}
        <div className={estilos.fila}>
          <button className={estilos.boton} type="submit" disabled={guardando}>
            {guardando ? 'Guardando…' : formulario.id === null ? 'Publicar' : 'Guardar cambios'}
          </button>
          {formulario.id !== null && (
            <button className={estilos.botonSecundario} type="button" onClick={() => setFormulario(VACIO)}>
              Cancelar
            </button>
          )}
        </div>
      </form>

      {cargando && <p>Cargando productos…</p>}
      {!cargando && productos.length === 0 && <p className={estilos.sinDatos}>Todavía no publicaste productos.</p>}

      <div className={estilos.grilla}>
        {productos.map((producto) => (
          <article key={producto.id} className={estilos.tarjeta}>
            <h2>{producto.nombre}</h2>
            {producto.descripcion && <p>{producto.descripcion}</p>}
            <p className={estilos.precio}>{formatearPesos(producto.precio)}</p>
            <p className={estilos.subtitulo}>
              {producto.stock > 0 ? `${producto.stock} en stock` : 'Sin stock'}
            </p>
            <div className={estilos.fila}>
              <button
                className={estilos.botonSecundario}
                type="button"
                onClick={() => setFormulario({ ...producto, id: producto.id })}
              >
                Editar
              </button>
              <button className={estilos.botonPeligro} type="button" onClick={() => void borrar(producto)}>
                Borrar
              </button>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
