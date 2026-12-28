# Astro Michis 🐈‍⬛🚀

Un michi vive en un asteroide. Un día, por hambre, se pone a escarbar… y descubre una **nave espacial enterrada**.
La nave funciona con energía solar y está estropeada: mientras se carga, el michi excava en busca de **hierro**
para repararla y poder salir a explorar el universo en busca de comida y recursos.

- **Descargar para Android (APK):** https://github.com/edoloco/astro-michis/releases/tag/apk
- **Actualizar:** cuando hay una versión nueva, la portada del juego muestra el botón *¡Nueva versión!*; al tocarlo se descarga el APK nuevo y se instala encima (se conserva el avance).

## Cómo se juega

| Acción | Móvil | Teclado | Mando |
|---|---|---|---|
| Caminar / subir y bajar andamios | joystick (mitad izquierda) | flechas o WASD | stick / cruceta |
| **Cavar** (mantener + dirección) · **hablar / usar** cuando aparece el cartel | **A** | Z o J | A |
| **Saltar** | **B** | Espacio, X o K | B |
| Usar objeto (andamio, viga, explosivo) | **X** | C o L | X |
| Abrir la **mochila** (ver lo que llevas y elegir objeto) | botón **Mochila** arriba | E (Q cambia de objeto) | Y |
| Pausa | II | Esc o P | Start |

## Reglas del mundo 1: el asteroide hogar

1. Al empezar a cavar, el asteroide se ve **partido por la mitad** (vista de corte). La cámara sigue de cerca al michi y **gira con él**: abajo siempre es el centro del asteroide, por dentro y por fuera. El interior se va revelando a medida que excavas.
2. Cavas como en *Liero*: mantén **A** y apunta con el joystick.
3. Los michis de asteroide **no escalan paredes**: solo caminan y saltan (**B**). Para salir de un pozo hondo hacen falta **andamios**.
4. En la superficie hay **ramitas** que dan **tablas** (vuelven a crecer con el tiempo) y una **mesa de trabajo**:
   - 1 tabla → 3 fibras vegetales
   - 3 fibras vegetales → 1 cuerda
   - 2 tablas + 1 cuerda → 2 andamios de madera
5. Los **andamios** se ponen con **X**, se apilan uno encima de otro y se suben con el joystick.
6. Las **rocas caen hacia el centro** del asteroide: si cavas debajo de ellas primero **vibran** y luego **caen**.
   Si te caen encima, el michi muere y **pierde lo que lleva en la mochila** (lo encontrado en esa incursión).
   Las rocas también rompen los andamios de madera.
7. Las **vigas** de hierro sostienen las rocas: elígelas en la mochila y ponlas con **X** (van del suelo al techo). Si una roca tiembla cerca, **X** pone una viga aunque tengas otro objeto en la mano.
8. En el centro hay un **núcleo de obsidiana** morado oscuro: sirve de piso y es tan duro que ni los explosivos lo rompen.
9. Al encontrar la nave, el **Make-o-matic** sube a la superficie y se queda junto al **panel solar** (lejos de la mesa de trabajo). Al acercarte aparece un cartel: pulsa **A** para hablar con él. Solo él guarda los minerales: lo que no le entregues se pierde si el michi muere.
10. El Make-o-matic transmuta materiales:
    - 1 hierro → 2 vigas
    - 3 hierro → reparar el casco · 3 hierro → reparar el motor
    - 1 pólvora + 1 hierro → 1 explosivo (las rocas solo se rompen con explosivos; la pólvora está en lo profundo)
11. Con la nave reparada y la batería solar al 100 %, ¡a despegar! El Make-o-matic se va en la nave con el michi.

## Viaje guiado: el campo de asteroides

El Make-o-matic sabe que hay muchos planetas con recursos, pero no tiene un mapa espacial; solo recuerda un lugar seguro.
La nave sale de su agujero en el asteroide y desde ahí **la pilotas tú**, con controles tipo tanque (como el clásico de
asteroides): el joystick gira la nave y **A** la empuja hacia donde apunta. Michi y el robot viajan **encima de la nave**.
No hay pantallas de carga: el asteroide se suelta de la memoria cuando queda lejos y el planeta se genera al acercarse.

| Acción | Móvil | Teclado |
|---|---|---|
| Girar la nave | joystick izquierda/derecha | flechas o A/D |
| **Acelerar** | **A** | Z o J |
| **Frenar** | **B** | Espacio, X o K |
| **Disparar** | **X** | C o L |

Una **flecha amarilla** marca el camino. Hay que romper asteroides a disparos, pero la energía se acaba,
los asteroides vuelven a romper la nave y esta cae en un planeta…

## Planetas desenrollados y minado en grilla

- Al aterrizar, cada planeta o asteroide se juega **plano**, como Terraria: la gravedad siempre apunta hacia abajo
  y el mundo da la vuelta por los costados (si caminas siempre hacia un lado, vuelves al mismo lugar).
  Desde el espacio se sigue viendo redondo: el mundo plano se "enrolla" para dibujarlo, con lo que hayas cavado.
- El suelo está dividido en **bloques de 10x10 todos iguales**, como en Minecraft. Al cavar se saca un bloque entero
  y los túneles van derechos; los bordes tienen un poco de ruido para que se vean naturales.
- Un contorno suave marca el bloque que vas a cavar. Mientras cavas, la cámara se acerca igual que en los menús.
- Los andamios, las vigas y los explosivos se encajan en el centro del bloque: la base para construir casas y bases.
- Si cavas bajo buena parte de una roca, tiembla y se cae por el túnel, salvo que una **viga** la sujete.
- Una capa fina de tierra (menos de 7 píxeles) sobre un túnel no sostiene una roca: se rompe con el peso y la roca cae.
- Al aterrizar y despegar no hay corte: el planeta redondo se va aplanando a medida que la nave baja (ver «Llegar a un planeta»).
- Al cavar se limpian los pedacitos sueltos de 1 píxel que trababan al michi, y puede subir escalones de hasta 4 píxeles.
- En el tutorial la nave está siempre al fondo, sobre el núcleo. Al encontrarla, el Make-o-matic te da **50 andamios** para subir
  y te enseña que, si le traes materiales, él fabrica cosas por ti (por ejemplo 2 andamios con 3 tablas).
- Debajo del mundo plano todo es negro, para que no se vea el núcleo que falta.

- Con la nave rota y el piloto automático, las ratas igual pueden engancharte y abordarte. Si les ganas, el Make-o-matic
  retoma el aterrizaje de emergencia (15 segundos para abrir el cofre). Si se llevan el ala, viene el comerciante a remolcarte.

## Estilo gráfico y climas

- Todo usa una sola paleta de rampas de color (estilo «Detallado»): sombras moradas o azules, luces amarillas, luz desde arriba a la izquierda y tramado Bayer 4x4.
- El terreno tiene terrones, borde claro donde toca el aire y sombra abajo. Los túneles son el fondo oscuro de la cueva.
- La luz se calcula en celdas de 4 px y multiplica la escena: el cielo ilumina hacia abajo, la lava y los cristales brillan y el michi lleva una lucecita.
- Cielo con degradado tramado, sol y luna, estrellas, tres capas de montañas y nubes.
- Cada planeta tiene su clima al azar: ciclo de día y noche, día eterno o noche eterna; tormentas de arena y remolinos en los áridos,
  lluvia en bosques, océanos y hongos, nieve en los helados y ceniza en los volcánicos.
- El michi conserva su dibujo, pero respira, parpadea y rebota al andar. Los menús usan paneles oscuros y botones con luz arriba.

## Mochila en casillas y menú del Make-o-matic (`www/mochila.js`)

- La **Mochila** es una rejilla de casillas. Tocar un objeto lo pone en la mano (otro toque cierra) y arrastrarlo lo cambia
  de casilla; el orden se guarda con la partida. Abajo, en café, está lo guardado en el Make-o-matic.
- El **Make-o-matic** abre con tres botones: **Mapa**, **Despegar** y **Transmutar**, más la misión en curso si la hay.
- En **Transmutar** le presentas uno o más materiales y te ofrece lo que puede hacer con ellos, con lo que tienes, lo que
  pide y lo que te falta. Sin presentar nada, muestra lo que ya alcanza y la misión.
- Las recetas están en `recetas()`: para agregar una basta con una línea.

## Lo que llevas en la mano

- En la **Mochila** eliges qué llevar en la mano y lo usas con **X**: pistola láser, explosivo, queso, pescado, catnip,
  andamios y vigas. El hierro, las hojas y los demás materiales no son herramientas.
- La pistola láser queda contigo después de la primera vez que la tomas de la nave.

- La pistola láser destruye ratas y asteroides. Si le disparas a un pez, queda **cocinado**: recógelo, da 60 de vitalidad (el crudo, 35).
- Hay menos asteroides en los viajes y las lluvias de asteroides son más cortas y espaciadas.

## Naufragios

- Un barco de ratas que cae en un planeta queda **destrozado**: el casco partido, los mástiles tirados y tablas sueltas.
- Además del cofre, junto al barco puedes sacar **tablas** con **A** (15 en total, de a 3).

## Las alas de la nave

- Si hay dos barcos de ratas, los dos emboscan: uno se pega a la nave y las ratas del otro cruzan volando con sus propulsores.
- Una de las ratas va directo a la punta del ala. Si la deja trabajar 3 segundos, la desatornilla y todas se van.
  Si le disparas antes de que llegue a su barco, recuperas el ala.
- Sin alas la nave no vuela. Al rato llega el comerciante y ofrece **remolcarte** al planeta más cercano por **10 de hierro**
  (si no tienes, se queda con todo tu hierro y tu oro).
- En el **Make-o-matic** se fabrican **alas nuevas** con **50 de hierro**.

## Mundo 2: el planeta verde

1. Tiene **atmósfera**, **pasto**, **lagos** (el michi nada) y **árboles**: araña la base de un árbol con **A** para derribarlo y sacar tablas y fruta.
   La nave cae junto a un lago con un **pez**: ¡Michi lo atrapa y se lo come! (después aparecen más).
   El agua está hecha de partículas: si cavas bajo un lago, se escurre por los túneles.
2. Bajo tierra hay **hierro**, **carbón**, **hojas**, **pólvora** y bolsas de **lava** (¡quema!). El núcleo vuelve a ser de obsidiana.
3. Aquí no hay mesa de trabajo: el Make-o-matic hace cuerda y andamios, además de vigas y explosivos.
4. Reparar la nave: casco = 4 hierro · motor = 3 carbón + 2 hierro.
5. Fibra vegetal: 1 hoja → 2 fibras · 1 tabla → 3 fibras. Con ella: 3 fibras → 1 cuerda · 2 fibras vegetales → 1 papel.
6. Para salir del planeta verde hace falta un **mapa**: el Make-o-matic pide **50 hojas** para mejorar la nave con un **GPS**.
7. El GPS es un mapa (marco gris, fondo negro) que registra los lugares visitados y el camino de la nave. El Make-o-matic
   enseña a usarlo: **poner nombre** a los planetas y **marcar un destino** para que la flecha amarilla lo indique al volar.
   Hasta aprenderlo no se puede despegar. En pleno vuelo, el botón **II** (o Esc) abre el mapa.
8. La **lava** también está hecha de partículas, pero cae más lento. Si toca el agua se enfría y se vuelve **piedra** (el agua se evapora).
9. Con el mapa listo se viaja libremente entre los lugares conocidos: la nave despega, se pilota y **aterriza sola** al llegar.
   Así se puede volver al asteroide hogar y regresar al planeta verde.
10. La partida se guarda (lugar, materiales guardados, nave y mapa): en la portada aparece **Continuar**.

## El universo

Cada partida nueva crea su propio universo a partir de una semilla aleatoria: el asteroide hogar y el planeta verde
siempre están, y alrededor aparecen 18 lugares más. Tipos por ahora:

- **Planeta de bosque**, **planeta árido**, **planeta de agua** (océano con peces), **planeta volcánico** (lava en la superficie),
  **planeta helado** (sin aire), **planeta de hongos**.
- **Asteroide de cristal** (vetas de cristal) y **asteroide de roca** (piedra dura: solo se mina con explosivos).
- Los planetas pueden tener atmósfera o no ("sin aire"), y la cantidad de recursos cambia de un lugar a otro.

El mapa empieza oscuro: el espacio se va revelando a medida que la nave vuela cerca, igual que el interior de los planetas.
La energía de la nave alcanza justo para ir del asteroide al planeta verde y disparar un poco; al aterrizar se recarga con el sol.

## Llegar a un planeta (`www/llegada.js`)

- El planeta y su atmósfera están siempre ahí y la nave se acerca: primero se ve entero, después crece, el horizonte se
  aplana y la nave se mete en la capa de aire. No hay fundidos: todo depende de la distancia, y subir es lo mismo al revés.
- La atmósfera mide entre 400 y unos 560 píxeles de alto según el tamaño del planeta, con nubes que se atraviesan.
- Dentro de ella la nave vuela como un avión: va hacia donde apunta, con velocidad mantiene la altura, sin ella planea hacia
  abajo, y acelerar gasta menos batería. Levantar un poco la nariz sube de a poco; para salir al espacio hay que subir de verdad.
- Cerca del suelo la nave se posa sola siguiendo la velocidad que trae. Si vas subiendo, te deja seguir volando.
- Los asteroides que te siguen se queman en el aire y los barcos de ratas pierden el control y se estrellan.
- Los lugares sin aire también se aplanan al acercarse, con el espacio de fondo.

## Ratas del espacio

- Si la nave se queda sin energía lejos de todo, el Make-o-matic despliega el panel solar y la nave no se mueve hasta tener 50% de batería.
  Mientras tanto la nave se comporta como un mundito: el michi puede recorrerla y lleva una **pistola láser** (X).
- Puede llegar un **barco de ratas del espacio** que se pega a la nave. Las ratas golpean al michi y le roban minerales de la mochila.
  El láser las empuja: si salen del suelo, flotan en el vacío; con 3 disparos explotan y sus restos quedan flotando unos minutos.
- Si las derrotas, puedes explorar su barco y abrir el cofre: recursos, oro... o nada.
- Durante el viaje también hay barcos de ratas: chocar con uno quita 35% de casco; si el casco llega a cero, la nave queda destrozada y el Make-o-matic la lleva al lugar más cercano;
  se repara con 6 minerales de cualquier tipo.
- Las ratas también atacan en pleno vuelo: lanzan arpones con cuerda para detener la nave y abordarla. Dispara a la cuerda para soltarte.
- Cuando la nave queda quieta en el espacio puede no pasar nada, llegar ratas o un **comerciante** que cambia oro por pescado (2), queso (3) o catnip (10).
  Su nave-kiosko se pega a la del michi y se puede caminar por ella; se va al rato. En vuelo también aparecen kioskos: acércate para parar a comprar.
- El **queso** se lanza desde la mochila hacia donde apuntas: las ratas se juntan a comérselo y es más fácil dispararles.
- En el viaje hay más eventos: lluvias de asteroides, kioskos y barcos de ratas (una flechita en el borde muestra dónde vienen).
  La nave se detiene mirando hacia donde iba. La energía solo se gasta al acelerar.
- Los choques dañan el **casco**; si llega a cero, la nave queda destrozada y el Make-o-matic aterriza de emergencia en el lugar más cercano.
- Con la nave detenida también puede llegar una lluvia de asteroides: dispárales, algunos sueltan minerales.
- Queso y explosivos se eligen en la mochila para tenerlos en la mano y lanzarlos con X. Un explosivo rompe solo la capa de afuera del barco de las ratas.
- El comerciante se va después de atenderte. Si despegas, el kiosko y el barco de las ratas se quedan donde estaban, y las ratas te persiguen.
- Vuelo y nave varada son la misma escena: todas las naves (la del michi, los barcos y los kioskos) tienen el mismo tamaño en vuelo y quietas.
  Al quedar varada, la nave se endereza y frena, y solo se acerca la cámara; el kiosko y los barcos llegan desde donde estaban.
- En la nave quieta la gravedad apunta al casco: el michi puede darle la vuelta completa y la cámara queda fija.
- El barco de las ratas no es inmune: en vuelo, con 6 disparos huye y con 12 explota; las ratas, las tablas y el **tesoro** quedan flotando
  (pasa volando sobre el tesoro para recogerlo). Atracado a la nave, el láser también lo rompe: explota, las ratas salen flotando y el cofre cae en la nave.
- Quedar varado y viajar son el mismo espacio: mientras cargas batería, los asteroides, barcos y kioskos de alrededor siguen ahí y se mueven,
  y un barco que te perseguía llega a abordarte. Un barco derrotado queda a la deriva al despegar.
- Un barco que llega a un planeta se estrella y queda como **naufragio**, con su cofre para abrir cuando aterrices allí.

## Vitalidad y catnip

- La primera vez que el michi come aparece la barra de **vitalidad**, que baja con el hambre (de 100 a 0 en unos 10 minutos).
- Dormir en el sillón del asteroide hogar la sube, pero solo hasta 30%. Con vitalidad en cero el michi camina, cava, apunta y dispara más lento.
- El **catnip** quita la mitad del hambre y da 2 minutos de gravedad lunar (y ojos rojos).
- Con explosivos, los minerales no se pierden: quedan como pepitas sueltas que se recogen.

## Los planetas recuerdan (y la torreta de regeneración)

- Sin torreta, cada planeta queda como lo dejaste: hoyos, túneles, andamios, vigas, rocas caídas y minerales sacados
  siguen ahí en la próxima visita (`www/regen.js` guarda solo la diferencia con el terreno recién generado).
- **Torreta de regeneración** (antena tesla) en el Make-o-matic: 4 cristal + 10 tablas + 4 cuerda + 3 hierro. Se pone con
  X sobre suelo firme, una por planeta. Con A se enciende o se apaga; encendida, el planeta está como nuevo en cada visita.
- El Make-o-matic muestra lo que puedes fabricar con lo que tienes y lo de la misión en curso, con lo que te falta.
- Estilo «Detallado» también en el espacio (`www/cosmos.js`): nebulosas tramadas, estrellas de la paleta, planetas y
  asteroides sombreados como esferas. La nave y el barco de las ratas están dibujados al doble de detalle (`www/nave.js`).
- Biomas nuevos: jungla, pantano, tundra (nieve con aire) y ruinas (salas de ladrillo enterradas con cristales y
  columnas rotas). Son 10 lugares más (p18 a p27) con su propio azar: los planetas de las partidas guardadas no cambian.
- Planetas con plantas, agua o pasto siempre tienen atmósfera.
  Algunos planetas tienen una luna
  cerca (gravedad 0,4).
- Eventos dobles con la nave varada: ratas mientras está el comerciante (él ayuda con un láser verde y vienen 3 ratas
  más) y meteoritos durante un abordaje (aplastan ratas). El comerciante vende batería: 5 hojas + 1 cristal = +50 %,
  8 hojas + 2 cristales = 100 %. Minimapa circular con borde blanco en el viaje: lugares, destino, asteroides, barcos de
  ratas (rojo), kioskos y tesoros. La nave-kiosko también está detallada.
- Luces en el espacio: halos tramados en la turbina, los disparos, el láser, las chispas y las explosiones, en vuelo y
  en la nave varada.
- Los lugares sin atmósfera muestran el espacio de fondo (sin montañas ni nubes); arena y remolinos solo en planetas de
  arena. Solo quedan naufragios de los barcos que te seguían; echan humo hasta que sacas todas sus tablas.

## Mundo abierto: llegar a un planeta sin cortes

Cerca de un planeta (bajo 125 de altura) la escena deja de dibujar la esfera y muestra su mundo desenrollado desde
el lado por donde llegas: el fondo gira solo para que el suelo quede abajo, el cielo aparece de a poco, y en los
planetas con aire atraviesas nubes de verdad antes de tocar el suelo. Los sin aire muestran el espacio de fondo.
No hay zoom ni pantallazo: despegar es lo mismo al revés (`www/cosmos.js`, `vistaPlana`/`dibujarVueloPlano`).

## Pelea en la tienda (`www/tienda.js`)

Si llegan ratas mientras está el comerciante, él pelea con su láser verde y algunas ratas van por él (tiene 10 de vida,
con barrita). Puede salir una segunda tanda de ratas del barco y pueden caer meteoritos. Si el comerciante queda muy
herido a veces huye y las ratas salen tras él:
- Si lo atrapan, se llevan al comerciante, su kiosko y el ala de nuestra nave.
- Si escapa (y aún tenemos alas), nos carga la batería al 100 % y nos pide avisar a otra tienda. Al hablar con el
  próximo kiosko aparece "Avisar del comerciante perdido" (4 de oro); en el viaje esa tienda va a buscarlo y se lo
  lleva remolcado (se ve si la sigues; el minimapa marca al perdido en cian).
Si el comerciante cae y las ratas ganan, se llevan su nave. Si ganamos, la tienda da un premio: batería llena,
catnip, 2 quesos o 2 pescados.

## Vida, hambre y cucatrucas (`www/cucas.js`)

- Barra de **vida** de 10 espacios (corazón) y barra de **hambre** (naranja). El hambre no quita vida, salvo que
  pase más de 4 minutos en 0: ahí la vida baja 1 espacio cada 15 s. Comer llena el hambre y cura vida
  (1 espacio por cada 15 de comida), y salen cruces verdes del michi.
- **Cucatrucas** (dibujos del usuario): bichos invasores que viven en grupo (4 a 6) en uno de cada cuatro planetas
  más o menos (nunca en el asteroide, el planeta verde ni las lunas). Corren en cuatro patas, se paran y disparan
  láseres amarillos (1 espacio de vida por golpe). Aguantan 3 disparos del láser.
- Si te vencen, despiertas en el último planeta seguro (la última partida guardada en un lugar sin cucatrucas,
  `am_punto`) y pierdes todo lo que hiciste desde entonces.
- Al vencer al grupo dejan un **huevo de cucatruca**; el comerciante lo cambia por una **botella de leche**, que
  llena el hambre y la vida al 100 %.
- Se llevan mal con las ratas: le disparan desde su planeta a los barcos de ratas que pasan cerca.
- Si un barco de ratas se estrella en un planeta, sobreviven 2 o 3 ratas que rondan el naufragio y atacan al michi
  (quitan vida). Si en ese planeta hay cucatrucas, ratas y cucatrucas pelean entre sí.
- Los asteroides también quitan vida (1 en vuelo, 2 en la lluvia con la nave detenida). Con la vida en 0, por
  cualquier causa, se vuelve al último planeta seguro y se pierde lo avanzado (salvo en el primer capítulo).
- El comerciante repara el casco por 10 de hierro y 2 de fibra vegetal. Los kioskos que llegan desde el viaje
  también pueden traer ratas detrás (35 %), y el comerciante espera a que lleguen.
- Al acercarse a un planeta se aplica la misma luz que abajo (día, noche, cuevas), y aparece a medida que bajas.
- Las cucatrucas pasean de pie y, para correr rápido, se acuestan en cuatro patas.
- Algunas ratas (30 %) tienen láser: se quedan a distancia y disparan si tienen al michi a tiro (1 de vida).
- El comerciante solo dispara si tiene una rata a tiro (cerca y sin nada sólido en medio).
- Los láseres del michi y de la nave revientan a las ratas que flotan en el espacio y rompen los cofres que flotan:
  su botín queda flotando y se recoge pasando con la nave.
- El mapa espacial se acerca y aleja con dos dedos (o la rueda del mouse) y se arrastra con un dedo.
- Con la nave detenida, las ratas y cofres que flotan no se alejan demasiado ni desaparecen: quedan a tiro del
  láser del michi, que ahora llega más lejos.
- Frenar del todo en el espacio (mantener B con la nave casi quieta, lejos de los planetas) deja la nave detenida
  igual que cuando se acaba la batería: se puede caminar por ella y pueden pasar cosas; se despega cuando quieras.
- Opcional en la pausa: **volar con giroscopio**. Se inclina el teléfono como un volante; la nave queda fija en la
  pantalla y gira el espacio a su alrededor (`www/giro.js`).
- Si el casco llega a 0 en el viaje, la nave se descontrola dando vueltas, el Make-o-matic avisa que intentará un viaje
  de emergencia, todo tiembla y se funde a blanco; despiertas en el planeta más cercano con la nave destrozada y el
  Make-o-matic cuenta que se salvaron de milagro (no se pierde lo avanzado).
- El barco de las ratas se va agrietando a medida que recibe daño, en vuelo y atracado.
- Los explosivos lanzados al barco atracado le hacen 10 veces el daño de un láser (3 lo revientan). Las explosiones
  también matan a las cucatrucas y a las ratas del naufragio que estén cerca.
- Los cofres se rompen a disparos (el cerrado suelta su botín); el cofre ya abierto se desarma solo a los 8 s.
- Una rata que flota y vuelve a tocar una superficie se agarra y sigue peleando.
- Volando, la batería solar no se carga aparte: la energía que se ve es la que hay.
- Al pasar cerca de un planeta con cucatrucas, a veces hay un barco de ratas dando vueltas y peleando con ellas
  (láseres amarillos desde el suelo, cañonazos rojos desde el barco). Si te acercas mucho, viene por ti.

## Construir en pixel art (`www/construccion.js`, `www/editor.js`, `www/vecinos.js`)

- Cerca del asteroide inicial hay dos planetas pequeños: el **planeta en construcción**, donde **Constructo Cat** enseña a
  construir (sin hablar con él no aparece el botón **Construir**) y regala los planos de la ventana, la silla y la puerta,
  y el **planeta arcoíris**, donde **Picto-Miau** hace pigmentos con oro y el material que da el color (un bote tiñe
  8000 píxeles de madera o metal; el vidrio no se pinta).
- Al lado de Picto-Miau está la tienda de **Estilicat** (`www/estilicat.js`): el michi se pinta **píxel a
  píxel** (cuerpo y ojos) con los pigmentos que tengas, tocando o arrastrando sobre su reflejo. Probar es gratis; al pintar se
  gasta 1 píxel de pigmento por cada píxel que cambia, y volver al color original no cuesta. Cada píxel sigue en su lugar en
  todas las poses (`PIEL_MICHI`).
- Los píxeles de construcción miden lo mismo que los del michi. Materiales en el Make-o-matic: 1 tabla = 9 de madera,
  1 hierro = 9 de metal, 1 cristal = 9 de vidrio.
- Herramientas: lápiz, cubo, goma, mover, deshacer, rehacer, malla y zoom (también con dos dedos).
- **Paredes** en tres capas: *frente* (fachada), *dentro* (paredes laterales y techo, son sólidas) y *atrás* (pared del
  fondo). La madera natural es más oscura mientras más atrás. Se pinta después de armarla.
- Al entrar, la fachada desaparece y lo de afuera se oscurece en degradado; al salir reaparece.
- No se puede encerrar un espacio: siempre queda un paso para el michi. Solo las puertas cierran.
- **Objetos**: *sueltos* (caen al suelo) o *anclados* (se fijan atrás, dentro o al frente). Usos: *montable* (sentarse), *recostable* (cama: duerme
  y recupera vitalidad hasta 30 %), *escalable* (se trepa como un andamio),
  *repisa* (guardar cosas en los huecos y encima) y *cerradura* (puerta: cerrada se ve su última línea de la derecha) y *escotilla* (una puerta
  para techos y suelos: cierra en su línea de abajo o, invertida, en la de arriba).
  Se guardan como planos y se arman solos si alcanza el material;
  al desarmarlos se recupera.
- **Tuberías** (`www/tuberias.js`): un dibujo con metal ofrece el uso *tubería*. Al elegirlo se vuelve al dibujo para marcar dos
  bocas: cada una es un solo píxel en una punta del tubo, y tienen que estar unidas por metal. El agua pasa gota a gota y solo por
  gravedad: entra si su superficie está tan alta como lo más alto del tubo y sale si la otra boca queda más abajo (dos estanques
  unidos por abajo se nivelan). Cada gota es un píxel de agua que cambia de lugar. Boca con boca, los tramos se empalman, y el
  tubo tapa el agujero de un píxel por donde cruza una pared.
- **Invertir**: al colocar un objeto (o en *Mover, invertir o desarmar*) se da vuelta en espejo, y así queda guardado.
- **Recoger** (`www/recoger.js`): con **A** mantenido y sin mover el joystick, el michi guarda enteros los objetos, andamios,
  vigas y la torreta que tenga al lado. Los objetos quedan en la mochila y se vuelven a poner con **X** sin gastar material.
- Constructo Cat conversa en el cuadro de diálogo (`decir` acepta respuestas para elegir) delante de su pizarra.
- **Materiales y comida** (`www/materiales.js`) también se colocan: se eligen en la mochila y se ponen con **X** (la comida se
  come con un toque y se coloca manteniendo **X**). Un disparo funde el queso, cocina el pez y la fruta, enciende el carbón y hace
  explotar la pólvora. El carbón ilumina 3 minutos y prende la madera donde se apoya; sobre metal es seguro. Los disparos rompen la
  madera pero no la prenden. Se apaga
  manteniendo **A**.
- El fuego quema al contacto: la llama prende la madera que toca (sube unos 6 píxeles sobre el carbón), en cualquier capa y en los objetos; una plancha de metal la
  tapa. Dentro de un refugio, la pared de atrás y la fachada no se prenden solas.
- **Cocinar** (`www/cocina.js`): la comida puesta cerca del fuego, también en una repisa, se cocina en 8 segundos y se quema 16
  después: queso fundido, pescado asado, manzana asada, durazno asado y plátano frito. El limón solo se quema.
- **Sombreado**: `luzConstr` y `luzCelda` dan luz arriba, sombra abajo, vetas y la sombra del techo sobre la pared del fondo. No
  cambia lo dibujado ni lo que se guarda.
- El balde saca la tierra como un bloque entero de hasta 12 × 12 y así la deja (`sitioCubo` en `www/liquidos.js`).
- Si se quema parte de lo de dentro, se quema la misma proporción de la pared de atrás.
- La madera se quema y se rompe con disparos y explosiones, el metal solo con explosiones y el vidrio con ambos.

## Líquidos, baldes y botellas (`www/liquidos.js`)

- El agua corre hasta el lugar más bajo y cada cuerpo de agua se nivela entero (también por túneles, como vasos
  comunicantes): no quedan cerritos. Una película de 1 píxel sobre el suelo se seca. La lava hace lo mismo, más lento,
  y al quedar en película se vuelve piedra. Los lagos se nivelan al generar el planeta, siempre igual para la misma semilla.
- Make-o-matic: 1 cristal → 2 **botellas** · 3 hierro → 1 **balde**.
- Al elegirlos en la mochila (o con **X**) se abre la vista de colocar. Encima de algo que sirva aparece el botón para
  guardarlo; llenos, el botón para vaciarlos ahí. El balde lleva agua, lava o tierra (144 píxeles, una palada de 12 × 12);
  la botella, agua (36 píxeles) o luciérnagas. Cada recipiente recuerda cuánto lleva.

## Lluvia y napas (`www/lluvia.js`)

- La lluvia llena lo construido (madera, metal o vidrio) que sea hueco y no tenga techo, justo hasta el borde. También si el
  piso es de tierra, cuando hay pared atrás o al frente, o una pared a cada lado. Un hoyo sin construir y los lagos no suben.
- La tierra absorbe la lluvia y la junta en **napas**: pozos de agua escondidos en el interior, solo donde llueve. Crecen con
  cada lluvia hasta que alguien los abre. Se guardan en `mapa.napas`.
- Peces: 4 como máximo por planeta y uno por charca nueva. Al sacar uno, tarda 5 minutos de juego en volver.

## Planetas vivos (`www/vidaplaneta.js`)

- **Hierba alta** en los planetas con vida: con **A** (quieto) da hojas y vuelve a crecer.
- **Luciérnagas** de noche cerca de la hierba alta: se cazan con una botella vacía (**X** cerca, o en la vista de colocar).
  La botella alumbra en la mano, en el suelo o en una repisa.
- **Terraformar**: el agua a cielo abierto cubre la tierra de pasto a su alrededor (más lejos mientras más agua), después
  salen hierba alta y peces. Con 60 % de la superficie viva, un lugar sin aire forma su atmósfera de a poco (45 s) y se ve
  vivo también desde el espacio. Sigue creciendo con el tiempo de juego aunque no estés. Sobre piedra no crece nada: hay
  que llevar tierra. Los lagos de hielo de los planetas helados no cuentan.

## Árboles frutales (`www/arboles.js`)

- Limoneros, durazneros, manzanos y plataneros. Cada árbol se dibuja a partir de su propia semilla: no hay dos iguales.
- Se derriban arañando la base (**A** mantenido), con la pistola láser (3 o 4 tiros), con explosivos o quitándoles el suelo.
  Dan tablas y toda su fruta, y queda el tocón. Un disparo a una fruta la baja sin dañar el árbol.
- La fruta vuelve a salir en el árbol (una por minuto). Se come (limón 10, durazno y manzana 20, plátano 30 de hambre), se
  coloca como la demás comida y, de a 3, Picto-Miau la convierte en pigmento.
- Al comer una fruta, 35 % de las veces queda su semilla. Se planta con **X**, solo en tierra, y en 5 minutos es un árbol
  adulto con fruta (también crece mientras el michi viaja).
- Los árboles cortados y plantados se recuerdan por planeta (`mapa.arboles`). Con la torreta de regeneración vuelven los del
  planeta y los plantados se conservan.

## Naves de cucatrucas y litium-max (`www/cucanave.js`)

- Cruzan el espacio sin acercarse a ti (siempre llegan desde más allá de lo que muestra la cámara). A veces vienen peleando con
  un barco de ratas: si lo revientan, se comen a las ratas que quedan flotando.
- Si les das con el láser se detienen y sale la tripulación (3 o 4). Se pelea volando, o frenando para enfrentarlas sobre la
  nave con la pistola. Si te alejas o entras a un planeta, vuelven a su nave.
- Al vencerlas dejan un **huevo de cucatruca** y su nave queda vacía, a la deriva: no se destruye sola. Aguanta 14 disparos (un
  explosivo vale por 10) y al destruirla suelta entre 60 y 90 de **litium-max**.
- El litium-max también está en vetas escasas de asteroides de roca y algunas lunas (cada píxel vale 1).
- Con **1000 de litium-max** el Make-o-matic mejora la batería: volar y disparar gastan 1,5 veces menos (la barra se ve verde).

## Invasiones y miedo al fuego (`www/invasion.js`)

- Cada 7 a 12 minutos de juego en planetas (después del tutorial) una nave de cucatrucas puede bajar del cielo a donde estás:
  se posa y salen 3 a 5. No van al asteroide, a los planetas de los vecinos ni a los que ya tienen cucatrucas.
- **Un planeta iluminado y con fuego se defiende solo**: la mitad de la protección es la luz (5 zonas alumbradas con botellas de
  luciérnagas, torreta o fuego) y la otra mitad el fuego (2 hogueras). Con todo, el 85 % de las veces la nave mira y se va.
- **Odian el fuego**: ninguna cucatruca se acerca a menos de 55 px de algo que arde; si lo enciendes a su lado, escapan, y si lo
  tocan se queman.
- Si te vas sin vencerlas, el planeta sigue invadido cuando vuelves (`mapa.invadidos`). Al vencerlas dejan el huevo y la nave
  vacía: con 14 disparos (un explosivo vale por 10) se rompe y suelta el litium-max.

## Todo pasa a la vez (`www/convivencia.js` y `www/gravedad.js`)

- Ningún encuentro espera a otro: con la nave detenida pueden estar enganchados el kiosko (a un lado) y el barco de las ratas
  (al otro), con una nave de cucatrucas al costado, arriba o abajo. La cámara se abre para mostrarlos a todos.
- **Las cucatrucas comen ratas**: atacan a los barcos de ratas que ven, aunque te estén persiguiendo. Si uno te está abordando,
  suben a tu nave a comerse a las ratas y se van; a ti no te hacen nada, salvo que les dispares.
- **Los comerciantes quieren los huevos de cucatruca**: les disparan con láser verde y ellas escapan. En plena pelea aguantan
  varios disparos antes de irse. Los kioskos también les disparan a los barcos de ratas.
- **Todas las naves tienen gravedad**: mientras llegan, se van o flotan al lado atraen al michi, que puede saltar a ellas,
  caminarlas y viajar encima. Si se va demasiado lejos, el Make-o-matic lo trae de vuelta con su brazo.
- Las naves que se mueven pasan siempre por encima de la tuya y del michi (no lo aplastan).

## Estructura

- `www/` — el juego (HTML + JavaScript, sin dependencias). `juego.js` tiene la lógica principal, `plano.js` los planetas desenrollados, `capitulo2.js` el viaje y el planeta verde, `universo.js` el generador de planetas y asteroides, `capitulo3.js` el mapa GPS, los viajes libres y el guardado, `ratas.js` la nave varada y las ratas del espacio, `vida.js` la vitalidad, el catnip y los comerciantes, `espacio.js` los barcos que explotan, lo que flota en el espacio y los naufragios, `sprites.js` los dibujos en píxeles.
- `arte/` — los dibujos originales.
- `android/` — proyecto Android generado con [Capacitor](https://capacitorjs.com/) (horizontal, pantalla completa inmersiva y firma fija para poder actualizar encima).
- `.github/workflows/` — cada push a `main` compila el APK y lo publica en Releases.

## Desarrollo

```bash
npm run jugar            # prueba rápida en el navegador del computador (http://localhost:8080)
npm install && npx cap sync android && cd android && ./gradlew assembleDebug   # APK local (Node 24, Java 21, Android SDK)
```

Si cambias los iconos (`www/img/icono.png`) o la portada (`www/img/titulo.png`), regenera los de Android con
`python3 scripts/iconos_android.py`.

## Ideas para los próximos mundos

- Tabla de recursos por tipo de planeta y lista de transmutaciones del Make-o-matic.
- Comida que encontrar en el espacio (¡el michi sigue con hambre!).
