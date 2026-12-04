-- Datos de prueba. Es idempotente: se puede correr varias veces.
-- Los usuarios se cargan en scripts/inicializar-base.ts porque necesitan hash de clave.

INSERT INTO cooperativas (nombre, descripcion) VALUES
  ('Manos de la Quebrada', 'Tejidos y cerámica de la quebrada de Humahuaca.'),
  ('Tejedoras de Tilcara', 'Lana de llama y oveja, hilada a mano.')
ON CONFLICT DO NOTHING;

INSERT INTO productos (cooperativa_id, nombre, descripcion, precio, stock)
SELECT c.id, p.nombre, p.descripcion, p.precio, p.stock
FROM (VALUES
  ('Manos de la Quebrada', 'Manta de lana de oveja', 'Tejida a telar, 1,5 × 1 m.', 45000.00, 8),
  ('Manos de la Quebrada', 'Cerámica para mate', 'Pieza única, esmaltada en horno.', 12000.00, 15),
  ('Manos de la Quebrada', 'Camino de mesa', 'Algodón teñido con cochinilla.', 18000.00, 0),
  ('Tejedoras de Tilcara', 'Bufanda de llama', 'Hilada a mano, color natural.', 16000.00, 20),
  ('Tejedoras de Tilcara', 'Gorro con orejeras', 'Lana de oveja, talla única.', 9000.00, 12)
) AS p (cooperativa, nombre, descripcion, precio, stock)
JOIN cooperativas c ON c.nombre = p.cooperativa
WHERE NOT EXISTS (
  SELECT 1 FROM productos x WHERE x.cooperativa_id = c.id AND x.nombre = p.nombre
);
