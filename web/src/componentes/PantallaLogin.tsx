import { useState, type FormEvent } from 'react';
import { estilos } from '../estilos';
import { useAppDispatch, useAppSelector } from '../ganchos';
import { iniciarSesion, limpiarError } from '../estado/authSlice';

const CLAVE_DE_PRUEBA = 'feria1234';

const usuariosDePrueba = [
  { etiqueta: 'Rosa · Manos de la Quebrada', email: 'rosa@manosdelaquebrada.test' },
  { etiqueta: 'Elena · Tejedoras de Tilcara', email: 'elena@tejedorasdetilcara.test' },
  { etiqueta: 'Comprador', email: 'comprador@feria.test' },
];

export function PantallaLogin() {
  const despacho = useAppDispatch();
  const { cargando, error } = useAppSelector((estado) => estado.auth);
  const [email, setEmail] = useState('');
  const [clave, setClave] = useState('');
  const [verClave, setVerClave] = useState(false);

  const enviar = (evento: FormEvent) => {
    evento.preventDefault();
    despacho(iniciarSesion({ email: email.trim().toLowerCase(), clave }));
  };

  const entrarComo = (emailDePrueba: string) => {
    setEmail(emailDePrueba);
    setClave(CLAVE_DE_PRUEBA);
    despacho(iniciarSesion({ email: emailDePrueba, clave: CLAVE_DE_PRUEBA }));
  };

  return (
    <div className={estilos.login}>
      <main className={`${estilos.tarjeta} ${estilos.centrado}`}>
        <h1>Feria Andina</h1>
        <p className={estilos.subtitulo}>El catálogo de las cooperativas, sin perder pedidos.</p>

        <form onSubmit={enviar} aria-label="Iniciar sesión">
          <label className={estilos.campo}>
            <span className={estilos.etiqueta}>Email</span>
            <input
              className={estilos.entrada}
              type="email"
              name="email"
              autoComplete="username"
              required
              value={email}
              onChange={(evento) => {
                setEmail(evento.target.value);
                if (error) despacho(limpiarError());
              }}
            />
          </label>
          <label className={estilos.campo}>
            <span className={estilos.etiqueta}>Clave</span>
            <div className={`${estilos.fila} ${estilos.campoClave}`}>
              <input
                className={estilos.entrada}
                type={verClave ? 'text' : 'password'}
                name="clave"
                autoComplete="current-password"
                required
                value={clave}
                onChange={(evento) => {
                  setClave(evento.target.value);
                  if (error) despacho(limpiarError());
                }}
              />
              <button
                className={estilos.botonSecundario}
                type="button"
                onClick={() => setVerClave((visible) => !visible)}
              >
                {verClave ? 'Ocultar' : 'Ver'}
              </button>
            </div>
          </label>

          {error && (
            <p className={estilos.error} role="alert">
              {error}
            </p>
          )}

          <button className={estilos.boton} type="submit" disabled={cargando}>
            {cargando ? 'Entrando…' : 'Entrar'}
          </button>
        </form>

        <div className={estilos.ayuda}>
          <p>
            <strong>Usuarios de prueba</strong>
          </p>
          <p>Entrá con un clic, sin escribir nada:</p>
          <div className={estilos.accesos}>
            {usuariosDePrueba.map((usuario) => (
              <button
                key={usuario.email}
                className={estilos.botonSecundario}
                type="button"
                onClick={() => entrarComo(usuario.email)}
                disabled={cargando}
              >
                Entrar como {usuario.etiqueta}
              </button>
            ))}
          </div>
          <ul>
            <li>Cooperativa: rosa@manosdelaquebrada.test</li>
            <li>Otra cooperativa: elena@tejedorasdetilcara.test</li>
            <li>Comprador: comprador@feria.test</li>
          </ul>
          <p>Clave para los tres: feria1234</p>
        </div>
      </main>
    </div>
  );
}
