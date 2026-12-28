'use strict';
// ============================================================
//  LA LLUVIA MOJA
//  - Lo construido (madera, metal o vidrio) no absorbe: si es hueco y no
//    tiene techo, se llena de agua. El suelo de una construcción (con pared
//    atrás o al frente, o entre dos paredes) tampoco la deja pasar.
//  - La tierra absorbe la lluvia, que se junta en napas: pozos de agua
//    escondidos en el interior del planeta, solo donde llueve.
//  Se guarda en mapa.napas[id] = [[x, y, rx, ry, nivel, abierta]...]. Una napa
//  que nadie ha visto se vuelve a hacer desde ahí; una abierta ya es parte
//  de los cambios del terreno (regen.js).
// ============================================================
const LLENADO = 0.35;          // píxeles de agua por segundo que caen en cada columna construida
const PASO_LLUVIA = 0.5;
const NIVEL_NAPA = 0.4;        // en un planeta lluvioso ya llovió antes de que llegaras
const RECARGA_NAPA = 0.004;    // lo que crece cada napa por segundo de lluvia
const esConstruido = t => t > CRISTAL;
const llueveAgua = () => clima.ev === 'lluvia';
const lugarLluvioso = id => climaDe(id).eventos.includes('lluvia');
let tLluvia = 0, filtradas = []; // filtradas: gotas que se ven entrar en la tierra

function mojarConLluvia(dt) { // (ambiente.js)
  for (const f of filtradas) { f.t -= dt; f.y += 9 * dt; }
  filtradas = filtradas.filter(f => f.t > 0);
  if ((tLluvia += dt) < PASO_LLUVIA) return;
  const paso = tLluvia; tLluvia = 0;
  avisarNapas();
  if (!llueveAgua() || !terrenoDe) return;
  if (capas) llenarConstrucciones(paso * clima.fuerza);
  recargarNapas(paso * clima.fuerza);
}
function filtrarGota(x, y) { if (filtradas.length < 60 && Math.random() < 0.4) filtradas.push({ x: Math.floor(x), y, t: 0.5 }); }
function dibujarFiltradas() {
  ctx.fillStyle = RAMP.azul[4];
  for (const f of filtradas) { ctx.globalAlpha = Math.min(1, f.t * 1.6); ctx.fillRect(f.x, Math.round(f.y), 1, 1); }
  ctx.globalAlpha = 1;
}

// ---------- construcciones sin techo ----------
function llenarConstrucciones(seg) {
  const retenidas = new Set(); // celdas desde donde ya se sabe que el agua no se escapa
  for (let x = 0; x < W; x++) {
    if (Math.random() > LLENADO * seg) continue;
    let y = 0;
    while (y < H && (esHueco(T[idx(x, y)]) || T[idx(x, y)] === ANDAMIO)) y++;
    if (y === 0 || y >= H) continue;
    const i = idx(x, y), arriba = i - W;
    if (!esHueco(T[arriba]) || (T[i] !== AGUA && !esConstruido(T[i]) && !sueloSellado(arriba)) || !quedaRetenida(arriba, retenidas)) continue;
    T[arriba] = AGUA; vis[arriba] = 1; pintar(arriba);
    aguaSucia.add(arriba); aguaAct.add(arriba); porNivelar[AGUA].add(arriba);
  }
}
// Sigue la gota hacia abajo y hacia los lados. Si en algún punto llega al suelo, la tierra se la bebe: por eso un
// estanque se llena justo hasta el borde, y los lagos, los techos y los hoyos sin construir no juntan agua.
function quedaRetenida(i0, retenidas) {
  if (retenidas.has(i0)) return true;
  const pasa = t => t === AGUA || esHueco(t), vistas = new Set([i0]), pila = [i0];
  const ir = j => { if (pasa(T[j]) && !vistas.has(j) && !retenidas.has(j)) { vistas.add(j); pila.push(j); } };
  while (pila.length) {
    const i = pila.pop(), x = i % W, y = (i / W) | 0, abajo = i + W;
    if (abajo >= N || vistas.size > MAX_CUERPO) return false;
    const t = T[abajo];
    if (!pasa(t) && !esConstruido(t) && t !== ANDAMIO && !sueloSellado(i)) return false;
    if (!esHueco(t)) { ir(idx(x - 1, y)); ir(idx(x + 1, y)); }
    ir(abajo);
  }
  for (const j of vistas) retenidas.add(j);
  return true;
}

// ¿la celda está dentro de una construcción aunque pise tierra?
const conFondo = i => hayConstr(ATRAS, i) || hayConstr(FRENTE, i);
const ANCHO_CAJA = 80;
function sueloSellado(i) {
  if (!capas) return false;
  if (conFondo(i)) return true;
  const x = i % W, y0 = (i / W) | 0, suelto = t => esHueco(t) || t === AGUA;
  let ancho = 0;
  for (const d of [-1, 1]) { // sin pared de fondo: hace falta una pared a cada lado (el suelo puede ser disparejo)
    let k = 1, y = y0;
    for (; k < ANCHO_CAJA; k++) {
      while (y > y0 - 5 && y > 0 && !suelto(T[idx(x + d * k, y)]) && !esConstruido(T[idx(x + d * k, y)])) y--;
      if (!suelto(T[idx(x + d * k, y)])) break;
    }
    if (!esConstruido(T[idx(x + d * k, y)]) || (ancho += k) > ANCHO_CAJA) return false;
    while (k < ANCHO_CAJA * 2 && esConstruido(T[idx(x + d * k, y)])) k++;
    if (conFondo(idx(x + d * k, y))) return false; // es la pared de afuera de una casa: esto es la calle
  }
  return true;
}

// ---------- napas ----------
function celdasNapa([cx, cy, rx, ry, nivel]) { // un óvalo de borde irregular que crece con el nivel
  const k = Math.sqrt(nivel), r = [];
  for (let y = -ry; y <= ry; y++) for (let x = -rx; x <= rx; x++) {
    const borde = k * (0.88 + 0.12 * Math.sin(Math.atan2(y, x) * 3 + cx));
    if (Math.hypot(x / rx, y / ry) <= borde) r.push(idx(cx + x, cy + y));
  }
  return r;
}
function buscarNapas(id, nivel) { // sitios de pura tierra que nadie ha visto
  const L = LUGARES[id], rng = mulberry32(((L.semilla || semillas[id] || 7) ^ 0x1f83d9ab) >>> 0), r = [], cuantas = Math.max(3, Math.round(W / 95));
  for (let k = 0; k < cuantas * 30 && r.length < cuantas; k++) {
    const x = Math.floor(rng() * W), hondo = 26 + rng() * 80, rx = 7 + Math.floor(rng() * 6), ry = 4 + Math.floor(rng() * 3);
    const y = Math.floor(CIELO + hondo);
    if (y + ry > H - R_NUCLEO - 8 || r.some(n => Math.hypot(difX(n[0], x), n[1] - y) < 34)) continue;
    let libre = true;
    for (let b = -ry - 4; b <= ry + 4 && libre; b++) for (let a = -rx - 4; a <= rx + 4; a++) {
      const i = idx(x + a, y + b), t = T[i], cerca = Math.abs(a) <= rx + 1 && Math.abs(b) <= ry + 1;
      if (vis[i] || (cerca ? t !== TIERRA : esAire(t) || t === ROCA || esConstruido(t))) { libre = false; break; }
    }
    if (libre) r.push([x, y, rx, ry, nivel, 0]);
  }
  return r;
}
function cavarNapa(n) { for (const i of celdasNapa(n)) if (T[i] === TIERRA && !vis[i]) { T[i] = AGUA; pintar(i); } }
function prepararNapas(id) { // al cargar un lugar, con sus cambios ya puestos (regen.js)
  filtradas = [];
  if (!PLANO || MUNDO === 3 || !LUGARES[id]) return;
  let ns = mapa.napas && mapa.napas[id];
  if (!ns) {
    if (!lugarLluvioso(id)) return;
    ns = buscarNapas(id, LUGARES[id].vivo ? 0.05 : NIVEL_NAPA);
    if (!mapa.napas) mapa.napas = {};
    mapa.napas[id] = ns;
  }
  const tor = torretaDe(id);
  for (const n of ns) {
    if (tor && tor.activa) n[5] = 0; // el planeta está como nuevo
    if (!n[5]) cavarNapa(n);
  }
}
const napasAqui = () => (mapa.napas && terrenoDe && T.length && mapa.napas[terrenoDe]) || [];
function revisarNapas() { // las que ya se ven dejan de crecer; devuelve las recién abiertas
  return napasAqui().filter(n => !n[5] && celdasNapa(n).some(i => vis[i]) && (n[5] = 1));
}
function napasOcultas() { // celdas que no hay que anotar como cambios del terreno (regen.js)
  revisarNapas();
  const s = new Set();
  for (const n of napasAqui()) if (!n[5]) for (const i of celdasNapa(n)) s.add(i);
  return s;
}
function avisarNapas() {
  if (revisarNapas().some(n => Math.hypot(difX(n[0], gato.x), n[1] - gato.y) < 60)) aviso('¡Una napa! La lluvia que absorbe la tierra se junta aquí abajo', 3.5);
}
function recargarNapas(seg) {
  if (!mapa.napas || !mapa.napas[terrenoDe]) { prepararNapas(terrenoDe); return; } // acaba de empezar a llover en un lugar terraformado
  for (const n of napasAqui()) if (!n[5] && n[4] < 1) { n[4] = Math.min(1, +(n[4] + RECARGA_NAPA * seg).toFixed(4)); cavarNapa(n); }
}
if (window.AM) Object.defineProperties(window.AM, Object.getOwnPropertyDescriptors({ clima, celdasNapa, napasAqui, prepararNapas, get filtradas() { return filtradas; } }));
