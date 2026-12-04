-- Esquema de Feria Andina. Se aplica una vez por base y es idempotente.

CREATE TABLE IF NOT EXISTS cooperativas (
  id SERIAL PRIMARY KEY,
  nombre TEXT NOT NULL,
  descripcion TEXT NOT NULL DEFAULT '',
  creada_en TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS usuarios (
  id SERIAL PRIMARY KEY,
  nombre TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  clave_hash TEXT NOT NULL,
  rol TEXT NOT NULL CHECK (rol IN ('cooperativa', 'comprador')),
  -- Un comprador no pertenece a ninguna cooperativa.
  cooperativa_id INTEGER REFERENCES cooperativas (id) ON DELETE CASCADE,
  creado_en TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (
    (rol = 'cooperativa' AND cooperativa_id IS NOT NULL)
    OR (rol = 'comprador' AND cooperativa_id IS NULL)
  )
);

CREATE TABLE IF NOT EXISTS productos (
  id SERIAL PRIMARY KEY,
  cooperativa_id INTEGER NOT NULL REFERENCES cooperativas (id) ON DELETE CASCADE,
  nombre TEXT NOT NULL,
  descripcion TEXT NOT NULL DEFAULT '',
  -- Precio unitario en pesos, con dos decimales.
  precio NUMERIC(12, 2) NOT NULL CHECK (precio >= 0),
  stock INTEGER NOT NULL CHECK (stock >= 0),
  creado_en TIMESTAMPTZ NOT NULL DEFAULT now(),
  actualizado_en TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS productos_por_cooperativa ON productos (cooperativa_id);

CREATE TABLE IF NOT EXISTS pedidos (
  id SERIAL PRIMARY KEY,
  cooperativa_id INTEGER NOT NULL REFERENCES cooperativas (id) ON DELETE RESTRICT,
  comprador_id INTEGER NOT NULL REFERENCES usuarios (id) ON DELETE RESTRICT,
  estado TEXT NOT NULL DEFAULT 'recibido'
    CHECK (estado IN ('recibido', 'preparado', 'entregado')),
  total NUMERIC(12, 2) NOT NULL CHECK (total >= 0),
  creado_en TIMESTAMPTZ NOT NULL DEFAULT now(),
  -- Último cambio de estado; el pedido "queda registrado con fecha y hora".
  actualizado_en TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS pedidos_por_cooperativa ON pedidos (cooperativa_id);
CREATE INDEX IF NOT EXISTS pedidos_por_comprador ON pedidos (comprador_id);

CREATE TABLE IF NOT EXISTS pedido_items (
  id SERIAL PRIMARY KEY,
  pedido_id INTEGER NOT NULL REFERENCES pedidos (id) ON DELETE CASCADE,
  producto_id INTEGER NOT NULL REFERENCES productos (id) ON DELETE RESTRICT,
  -- Se copia el nombre y el precio al momento de la compra: el historial no cambia
  -- si después se edita o se borra el producto.
  nombre_producto TEXT NOT NULL,
  precio_unitario NUMERIC(12, 2) NOT NULL CHECK (precio_unitario >= 0),
  descuento NUMERIC(5, 4) NOT NULL DEFAULT 0 CHECK (descuento >= 0 AND descuento < 1),
  cantidad INTEGER NOT NULL CHECK (cantidad > 0),
  subtotal NUMERIC(12, 2) NOT NULL CHECK (subtotal >= 0)
);

CREATE INDEX IF NOT EXISTS items_por_pedido ON pedido_items (pedido_id);

CREATE TABLE IF NOT EXISTS sesiones (
  id SERIAL PRIMARY KEY,
  usuario_id INTEGER NOT NULL REFERENCES usuarios (id) ON DELETE CASCADE,
  -- Se guarda el hash del token, nunca el token en claro.
  token_hash TEXT NOT NULL UNIQUE,
  creada_en TIMESTAMPTZ NOT NULL DEFAULT now(),
  expira_en TIMESTAMPTZ NOT NULL DEFAULT now() + INTERVAL '30 days'
);

CREATE INDEX IF NOT EXISTS sesiones_por_usuario ON sesiones (usuario_id);
