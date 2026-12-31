# CHAOS RIFT — Integrated Build 03

Prototipo 3D Three.js de endless runner. Contiene modelos GLB y texturas integrados localmente en la app Android.

GitHub Actions compila una APK debug al hacer push a main o ejecutar manualmente el workflow. Artefacto: Chaos-Rift-debug-apk.

Estado: build temprana jugable. El personaje GLB es un blockout geométrico estático, sin rig ni clips de animación. Three.js usa WebGL + GLTFLoader y CDN jsDelivr; requiere internet al ejecutar. No es ray tracing físico.

Controles PC: flechas/A-D, espacio para saltar, S para deslizar. Android: botones táctiles y swipes.