# Starship · Simulador de vuelo

Abre **Starship.html** con Chrome o Edge en un equipo compatible con WebGL 2. El archivo incluye los modelos, las fuentes y los recursos para jugar sin conexión. También puedes ejecutar `npm ci` y `npm run dev` con Node 22.12 o superior para trabajar sobre el código.

## Misiones

- **Vuelo completo**. Despega con empuje asistido, corrige la deriva y recupera el Super Heavy después de la separación automática a 480 m sobre el soporte.
- **Super Heavy**. Practica la captura del propulsor con una desviación inicial hacia la derecha.
- **Starship**. Recupera la etapa superior con los brazos situados más arriba en la torre.

La altitud se mide desde el soporte de lanzamiento. La velocidad vertical es negativa durante el descenso. La distancia a la captura indica cuánto queda para alcanzar la altura de los brazos. Frena con pulsaciones y centra el indicador naranja dentro de la franja verde. Para ganar debes quedar a 5 m o menos del centro, bajar a 8 m/s o menos y llevar como máximo 4 m/s de velocidad lateral. La puntuación premia la precisión y la suavidad.

| Control | Función |
| --- | --- |
| Espacio | Iniciar vuelo o mantener el motor encendido |
| ↑ o W | Empuje |
| ← y → o A y D | Corrección lateral |
| Arrastrar y rueda | Girar y acercar la cámara |
| C | Cambiar entre cuatro vistas y restablecer el encuadre |
| P o Esc | Pausa |
| H · M · F | Ayuda, sonido y pantalla completa |

En móvil usa los botones de la pantalla. Las correcciones laterales siguen el eje de la barra de alineación en todas las cámaras.

Es un juego de habilidad con física simplificada en el plano vertical, empuje, gravedad, viento, resistencia y combustible limitado. Las alturas, los tiempos y las tolerancias están adaptados a partidas cortas. El vuelo completo sigue al propulsor tras la separación. La recuperación de la etapa superior se practica por separado.

## Archivos y desarrollo

- `blender/Starbase.blend` contiene la escena editable, organizada por objetos padre, con unidades en metros, iluminación, cámara y cielo empaquetado. Pulsa F12 en Blender para renderizar.
- `blender/Starbase.png` es una vista de la escena renderizada en Cycles.
- `blender/starbase.py` reconstruye la geometría en Blender 5.3. Ejecutar `blender -b --factory-startup --python blender/starbase.py` desde la raíz vuelve a generar el archivo de Blender y `public/starbase.glb`. Guarda una copia de tus ediciones manuales antes de regenerarlos.
- `blender/atmosfera.py` genera el panorama y el ruido del agua con Python, NumPy y Pillow. Los archivos generados ya están en `public`.
- `src/flight.js` contiene la simulación con pasos fijos de 1/120 s. `src/world.js` administra la escena Three.js, efectos, iluminación y cámaras. `src/main.js` conecta los controles, el sonido y la interfaz.
- `npm test` ejecuta las pruebas de vuelo. `npm run build` genera la web en `dist` y el archivo portátil `Starship.html`.

Las imágenes y videos originales se conservan en `referencias`. La geometría es una interpretación visual. El sonido se sintetiza en el navegador.
