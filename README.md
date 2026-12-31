# Prisma Rush

Juego arcade de carrera infinita protagonizado por Mika, una mensajera de la academia que cruza una ciudad flotante. Esta rama mantiene el proyecto de Prisma Rush independiente del juego original de la rama principal.

## Jugar

Cada vuelta de 1.800 metros pasa por Bahía Celeste, Cumbres de Ámbar y Órbita Prisma. El trazado cambia en cada partida. Los primeros 600 metros presentan las mecánicas en el mismo orden.

| Acción | Pantalla táctil | Teclado |
| --- | --- | --- |
| Cambiar de carril | Deslizar a izquierda o derecha | A, D o flechas |
| Salto y doble salto | Tocar o deslizar hacia arriba una o dos veces | W o flecha arriba |
| Deslizamiento y caída rápida | Deslizar hacia abajo | S o flecha abajo |
| Impulso | Tocar el rayo cuando se llena | Espacio o Mayús |
| Pausa | Tocar el botón de pausa | P o Esc |
| Sonido | Tocar el altavoz | M |

Salta las vallas rojas, pasa por debajo de los arcos con láser y cambia de carril ante las torres con una X. Los prismas cargan el impulso, que permite romper obstáculos y atraer prismas. El escudo absorbe un golpe, el imán atrae prismas durante ocho segundos y los corazones recuperan una vida. Las rachas multiplican los puntos de los prismas. El récord se mide en metros y se guarda en el dispositivo.

## Versión web

La carpeta [app/src/main/assets](app/src/main/assets) contiene el juego completo. Desde la raíz del repositorio se puede iniciar un servidor estático para desarrollo.

```sh
python3 -m http.server 8080 --directory app/src/main/assets
```

Abrir [localhost](http://localhost:8080). No hay dependencias de ejecución externas. La proyección de la pista, las animaciones por fotogramas y las partículas usan Canvas 2D. La simulación avanza a intervalos fijos de 1/120 s.

## Android

El paquete de prueba utiliza WebView con los mismos recursos locales que la web. Requiere Android 8.0 o posterior y un componente WebView actualizado. Funciona sin conexión y no solicita permisos. El identificador de aplicación es `com.prismarush.sky`.

Los cambios en esta rama activan [Prisma Rush APK](https://github.com/NiKoT1Na/Chaos-Rift/actions/workflows/prisma.yml). El artefacto de prueba se llama `PrismaRush-Android`. Para una compilación local, usar JDK 17, Gradle 8.9 y el SDK de Android 35.

```sh
gradle :app:assembleDebug
```

La salida es `app/build/outputs/apk/debug/app-debug.apk`. Las firmas de depuración de distintas máquinas pueden diferir. La distribución permanente requiere una clave de firma propia.

## Pruebas y recursos

Ejecutar `node tests/race.cjs` para validar maniobras, colisiones, progresión, trazados y archivos. La automatización comprueba la firma de la compilación, instala la aplicación en un emulador de Android 13 y captura el menú y la carrera.

Arte, protagonista, animaciones y música instrumental originales para este proyecto. Las tipografías Barlow Condensed y Montserrat se distribuyen con sus licencias SIL Open Font License en la carpeta de recursos.
