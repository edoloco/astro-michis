# Astro Michis 🐈‍⬛🚀

Un michi vive en un asteroide. Un día, por hambre, se pone a escarbar… y descubre una **nave espacial enterrada**.
La nave funciona con energía solar y está estropeada: mientras se carga, el michi excava en busca de **hierro**
para repararla y poder salir a explorar el universo en busca de comida y recursos.

- **Jugar en el navegador:** https://edoloco.github.io/astro-michis/
- **Descargar para Android (APK):** https://github.com/edoloco/astro-michis/releases/tag/apk

## Cómo se juega

| Acción | Móvil | Teclado | Mando |
|---|---|---|---|
| Moverse / trepar | joystick (mitad izquierda) | flechas o WASD | stick / cruceta |
| **Cavar** (mantener + dirección) | **A** | Z, J o Espacio | A |
| Poner **viga** | **B** | X o K | B |
| Explosivo | 💣 | C o L | X |
| Make-o-matic (en la nave) | ☰ | E o Enter | Y |
| Pausa | II | Esc o P | Start |

## Reglas del mundo 1: el asteroide hogar

1. Al empezar a cavar, el asteroide se ve **partido por la mitad** (vista de corte). El interior se va revelando a medida que excavas.
2. Cavas como en *Liero*: mantén **A** y apunta con el joystick.
3. Los michis **trepan paredes**, así que siempre pueden salir de la mina… salvo que un derrumbe tape la salida.
4. Las **rocas caen hacia el centro** del asteroide: si cavas debajo de ellas primero **vibran** y luego **caen**.
   Si te caen encima, el michi muere y **pierde lo que lleva en la mochila** (lo encontrado en esa incursión).
5. Las **vigas** (hechas con hierro) sostienen las rocas. Ponte debajo y pulsa **B**: la viga va del suelo al techo.
6. Lo que llevas se guarda al volver a **casa** (la caja de la superficie) o a la **nave**.
7. El **Make-o-matic** de la nave transmuta materiales:
   - 1 hierro → 2 vigas
   - 3 hierro → reparar el casco · 3 hierro → reparar el motor
   - 1 pólvora + 1 hierro → 1 explosivo (las rocas solo se rompen con explosivos; la pólvora está en lo profundo)
8. Con la nave reparada y la batería solar al 100 %, ¡a despegar!

## Estructura

- `www/` — el juego (HTML + JavaScript, sin dependencias). `juego.js` tiene toda la lógica; `sprites.js` los dibujos en píxeles.
- `arte/` — los dibujos originales.
- `android/` — proyecto Android generado con [Capacitor](https://capacitorjs.com/) (horizontal y a pantalla completa).
- `.github/workflows/` — cada push a `main` compila el APK y publica la versión web.

## Desarrollo

```bash
npm run jugar            # abre el juego en http://localhost:8080
npm install && npx cap sync android && cd android && ./gradlew assembleDebug   # APK local (Node 24, Java 21, Android SDK)
```

Si cambias los iconos (`www/img/icono.png`) o la portada (`www/img/titulo.png`), regenera los de Android con
`python3 scripts/iconos_android.py`.

## Ideas para los próximos mundos

- Nuevos planetas con materiales distintos (y nuevas recetas del Make-o-matic).
- Comida que encontrar en el espacio (¡el michi sigue con hambre!).
- Guardar la partida.
