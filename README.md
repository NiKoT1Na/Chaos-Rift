# Prisma Rush 3D
Aventura de plataformas con Mika en tres islas. Sigue los prismas y cruza cada portal. Recoge los tres cristales de cada isla para ganar oro.

Palanca o WASD y flechas para desplazarse. Suelta para frenar. Salta dos veces con Espacio o el botón amarillo. Usa Shift o el botón azul contra los drones. P pausa. M cambia el sonido. Busca el trampolín central para cruzar el gran vacío.

## Desarrollo
Desde la raíz, ejecuta `python3 -m http.server 8080 -d app/src/main/assets` y visita http://localhost:8080 en un navegador con WebGL. Pruebas de física sin GPU con `node tests/race.cjs`. Compila el APK local con JDK 17, Gradle 8.9, SDK 35 y `gradle :app:assembleDebug`. Android 8 o superior con WebView moderno y aceleración gráfica. Los recursos funcionan sin conexión.

Modelado y animación procedurales en hero.js. Niveles, cámara, efectos y colisiones en game.js. Panoramas ilustrados al fondo. Three.js (MIT) y fuentes OFL con licencias incluidas.
