# CHAOS RIFT — Integrated Local Build

Este paquete integra localmente los modelos GLB de DevKit 01 y DevKit 02 en un prototipo jugable Three.js.

## Ejecutar
1. Descomprime el ZIP.
2. Abre una terminal dentro de la carpeta.
3. Ejecuta `python -m http.server 8000`.
4. Abre `http://localhost:8000` en el navegador.

En Android, el servidor debe estar accesible desde el navegador del teléfono (por ejemplo, desde un PC en la misma red o un servidor local Android). No abras `index.html` directamente como `file://`: los módulos y GLB requieren HTTP.

## Controles
- PC: A/D o flechas para cambiar carril, espacio/arriba para saltar, S/abajo para deslizar.
- Android: botones táctiles o gestos de swipe.

## Integración incluida
- Personaje GLB como protagonista.
- Avenida gótica, torres, arcos y portal como escenario.
- Anillos, cristales, obstáculos y dos power-ups.
- Cámara tercera persona, niebla, iluminación de color, HUD, controles y loop de juego.

## Estado / límites honestos
Esta es una integración jugable temprana, no una build final. El personaje actual sigue siendo el blockout geométrico del DevKit 01: no tiene rig ni clips de animación. Los modelos se cargan como GLB. La iluminación y el bloom se mantienen ligeros para compatibilidad móvil; no es ray tracing físico. Three.js se importa desde jsDelivr, así que se requiere conexión a internet al cargar la página.

No se ha subido nada a GitHub y no se ha generado APK en esta fase.

## Build 04 — Crimson Eclipse
- Motor Three.js 0.160.0 incluido localmente (licencia MIT), escena WebGL de geometría 3D, materiales físicos y texturas originales.
- Protagonista provisional 2.5D: arte original animado por poses, sombra y reflejo; aún no es una malla 3D con esqueleto.
- Gráficos Móvil, Alto y Ultra (reflejo planar en Ultra, sin ray tracing de hardware).
- Controles por teclado o gestos; tres vidas, saltos, deslizamiento, combo, escudo, imán, Rift Drive y récord local.
- Ejecutar desde un servidor HTTP local: `python -m http.server 8000`. No requiere CDN en tiempo de ejecución.
