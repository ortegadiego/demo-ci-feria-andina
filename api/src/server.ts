import { crearApp } from './app.js';
import { configuracion } from './config.js';

crearApp().listen(configuracion.puerto, () => {
  console.log(`API de Feria Andina escuchando en http://localhost:${configuracion.puerto}`);
});
