# Astro Michis 🐈‍⬛🚀

Un michi vive en un asteroide. Un día, por hambre, se pone a escarbar… y descubre una **nave espacial enterrada**.
La nave funciona con energía solar y está estropeada: mientras se carga, el michi excava en busca de **hierro**
para repararla y poder salir a explorar el universo en busca de comida y recursos.

- **Descargar para Android (APK):** https://github.com/edoloco/astro-michis/releases/tag/apk

## Cómo se juega

| Acción | Móvil | Teclado | Mando |
|---|---|---|---|
| Caminar / subir y bajar andamios | joystick (mitad izquierda) | flechas o WASD | stick / cruceta |
| **Cavar** (mantener + dirección) · **hablar / usar** cuando aparece el cartel | **A** | Z o J | A |
| **Saltar** | **B** | Espacio, X o K | B |
| Usar objeto (andamio, viga, explosivo) | **X** | C o L | X |
| Elegir objeto | tocar su icono arriba | Q o E | Y |
| Pausa | II | Esc o P | Start |

## Reglas del mundo 1: el asteroide hogar

1. Al empezar a cavar, el asteroide se ve **partido por la mitad** (vista de corte). La cámara sigue de cerca al michi y **gira con él**: abajo siempre es el centro del asteroide, por dentro y por fuera. El interior se va revelando a medida que excavas.
2. Cavas como en *Liero*: mantén **A** y apunta con el joystick.
3. Los michis de asteroide **no escalan paredes**: solo caminan y saltan (**B**). Para salir de un pozo hondo hacen falta **andamios**.
4. En la superficie hay **ramas secas** (vuelven a crecer con el tiempo) y una **mesa de trabajo**:
   - 2 ramas → 1 cuerda
   - 2 ramas + 1 cuerda → 2 andamios de madera
5. Los **andamios** se ponen con **X**, se apilan uno encima de otro y se suben con el joystick.
6. Las **rocas caen hacia el centro** del asteroide: si cavas debajo de ellas primero **vibran** y luego **caen**.
   Si te caen encima, el michi muere y **pierde lo que lleva en la mochila** (lo encontrado en esa incursión).
   Las rocas también rompen los andamios de madera.
7. Las **vigas** de hierro sostienen las rocas: ponte debajo y usa la viga con **X** (va del suelo al techo).
8. En el centro hay un **núcleo de obsidiana** morado oscuro: sirve de piso y es tan duro que ni los explosivos lo rompen.
9. Al encontrar la nave, el **Make-o-matic** sube a la superficie y se queda junto al **panel solar** (lejos de la mesa de trabajo). Al acercarte aparece un cartel: pulsa **A** para hablar con él. Solo él guarda los minerales: lo que no le entregues se pierde si el michi muere.
10. El Make-o-matic transmuta materiales:
    - 1 hierro → 2 vigas
    - 3 hierro → reparar el casco · 3 hierro → reparar el motor
    - 1 pólvora + 1 hierro → 1 explosivo (las rocas solo se rompen con explosivos; la pólvora está en lo profundo)
11. Con la nave reparada y la batería solar al 100 %, ¡a despegar!

## Estructura

- `www/` — el juego (HTML + JavaScript, sin dependencias). `juego.js` tiene toda la lógica; `sprites.js` los dibujos en píxeles.
- `arte/` — los dibujos originales.
- `android/` — proyecto Android generado con [Capacitor](https://capacitorjs.com/) (horizontal y a pantalla completa).
- `.github/workflows/` — cada push a `main` compila el APK y lo publica en Releases.

## Desarrollo

```bash
npm run jugar            # prueba rápida en el navegador del computador (http://localhost:8080)
npm install && npx cap sync android && cd android && ./gradlew assembleDebug   # APK local (Node 24, Java 21, Android SDK)
```

Si cambias los iconos (`www/img/icono.png`) o la portada (`www/img/titulo.png`), regenera los de Android con
`python3 scripts/iconos_android.py`.

## Ideas para los próximos mundos

- Nuevos planetas con materiales distintos (y nuevas recetas del Make-o-matic).
- Comida que encontrar en el espacio (¡el michi sigue con hambre!).
- Guardar la partida.
