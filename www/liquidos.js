'use strict';
// ============================================================
//  LÍQUIDOS: agua y lava que fluyen, y los recipientes para llevarlos
//  Cada celda de líquido cae; si no puede, corre de lado hasta el
//  desnivel más cercano. Además cada cuerpo de agua se nivela entero
//  (vasos comunicantes), así nunca quedan cerritos.
//  Lava + agua = piedra. La lava hace lo mismo que el agua, más lento.
// ============================================================
const ALCANCE_CORRER = 60;                    // hasta dónde busca una celda un lugar más bajo
const FLUJO = { [AGUA]: { cae: 2, corre: 3, nivela: 40 }, [LAVA]: { cae: 1, corre: 1, nivela: 5 } };
const MAX_CUERPO = 6000;                      // celdas que se miran como mucho al nivelar
const esHueco = t => t === TUNEL || t === VACIO;
let asentando = false, azarFluido = Math.random; // al generar un planeta se asienta con azar fijo: siempre queda igual
let pasosFluido = 0, marca = new Uint32Array(0), marcaN = 0;
let porNivelar = { [AGUA]: new Set(), [LAVA]: new Set() }, charquitos = new Set(), tSecar = 0;
let aguaSucia = new Set(), tocadasAsentar = null;

function reiniciarFluidos() {
  aguaAct = new Set(); lavaAct = new Set(); charquitos = new Set(); aguaSucia = new Set(); chorros = [];
  porNivelar = { [AGUA]: new Set(), [LAVA]: new Set() };
}
function actualizarAgua(dt) {
  verterChorros(dt);
  if (aguaAct.size || porNivelar[AGUA].size) {
    tAgua += dt;
    let pasos = 0;
    while (tAgua >= 1 / 45 && pasos < 3) { tAgua -= 1 / 45; pasos++; pasosFluido++; aguaAct = pasoFluido(AGUA, aguaAct); if (pasosFluido % 4 === 0) nivelarCuerpos(AGUA, aguaAct); }
    if (pasos === 3) tAgua = 0;
  } else tAgua = 0;
  if (lavaAct.size || porNivelar[LAVA].size) {
    tLava += dt;
    if (tLava >= 1 / 12) { tLava = 0; lavaAct = pasoFluido(LAVA, lavaAct); nivelarCuerpos(LAVA, lavaAct); }
  } else tLava = 0;
  if (charquitos.size && (tSecar += dt) >= 1) { tSecar = 0; secarCharquitos(); }
}
function moverFluido(i, j, tf) {
  T[j] = tf; colExtra[j] = colExtra[i];
  T[i] = dentro[i] ? TUNEL : VACIO;
  if (asentando) { if (vis[i]) vis[j] = 1; tocadasAsentar.add(i); tocadasAsentar.add(j); return; }
  vis[i] = vis[j] = 1;
  pintar(i); pintar(j);
  aguaSucia.add(i); aguaSucia.add(j);
}
function pasoFluido(tf, act) {
  const otro = tf === AGUA ? LAVA : AGUA, F = FLUJO[tf], nuevo = new Set(), pend = porNivelar[tf];
  const lista = Uint32Array.from(act).sort(); // de arriba a abajo: se recorre al revés, primero las del fondo
  const despertar = (x, y) => {
    for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) {
      if (!enMundo(x + a, y + b)) continue;
      const v = idx(x + a, y + b);
      if (T[v] === tf) nuevo.add(v); else if (T[v] === otro && !asentando) (tf === AGUA ? lavaAct : aguaAct).add(v);
    }
  };
  for (let n = lista.length - 1; n >= 0; n--) {
    const i = lista[n];
    if (T[i] !== tf) continue;
    const x = i % W, y = (i / W) | 0;
    if (!asentando) {
      let mezcla = -1;
      for (const [dx, dy] of DIR8) { if (!enMundo(x + dx, y + dy)) continue; const j = idx(x + dx, y + dy); if (T[j] === otro) { mezcla = j; break; } }
      if (mezcla >= 0) { if (tf === LAVA) enfriar(i, mezcla); else enfriar(mezcla, i); continue; }
    }
    if (y + 1 >= H) continue;
    let nx = x, ny = y;
    while (ny - y < F.cae && ny + 1 < H && esHueco(T[idx(x, ny + 1)])) ny++;
    if (ny === y) { // no cae derecho: en diagonal
      const s = azarFluido() < 0.5 ? 1 : -1;
      for (const d of [s, -s]) if (esHueco(T[idx(x + d, y)]) && esHueco(T[idx(x + d, y + 1)])) { nx = x + d; ny = y + 1; break; }
      if (ny === y) { // de lado, hacia el desnivel más cercano
        let mejor = 0, dist = ALCANCE_CORRER + 1;
        for (const d of [s, -s]) for (let k = 1; k < dist; k++) {
          if (!esHueco(T[idx(x + d * k, y)])) break;
          if (esHueco(T[idx(x + d * k, y + 1)])) { dist = k; mejor = d; break; }
        }
        if (mejor) nx = x + mejor * Math.min(dist, F.corre);
      }
    }
    if (nx === x && ny === y) {
      if (T[idx(x, y + 1)] !== tf && (y === 0 || esHueco(T[idx(x, y - 1)]))) charquitos.add(i);
      continue;
    }
    const j = idx(nx, ny);
    moverFluido(i, j, tf);
    nuevo.add(j); if (pend.size < 400) pend.add(j);
    despertar(x, y);
  }
  return nuevo;
}
// Nivelar: lo más alto de cada cuerpo pasa a sus huecos más bajos. Siempre baja, así que termina solo.
function nivelarCuerpos(tf, act) {
  const semillas = porNivelar[tf];
  porNivelar[tf] = new Set();
  if (marca.length !== N) { marca = new Uint32Array(N); marcaN = 0; }
  const m = ++marcaN;
  let vistas = 0;
  for (const s of semillas) {
    if (T[s] !== tf || marca[s] === m) continue;
    if (vistas > MAX_CUERPO) { porNivelar[tf].add(s); break; } // el resto, en la próxima
    const cola = [s], altos = [], bajos = [];
    marca[s] = m;
    for (let q = 0; q < cola.length && q < MAX_CUERPO; q++) {
      const i = cola[q], x = i % W, y = (i / W) | 0;
      if (y > 0) {
        const j = i - W;
        if (T[j] === tf) { if (marca[j] !== m) { marca[j] = m; cola.push(j); } } else if (esHueco(T[j])) { altos.push(i); bajos.push(j); }
      }
      if (y + 1 < H && T[i + W] === tf && marca[i + W] !== m) { marca[i + W] = m; cola.push(i + W); }
      for (const d of [-1, 1]) {
        const j = idx(x + d, y);
        if (T[j] === tf) { if (marca[j] !== m) { marca[j] = m; cola.push(j); } } else if (esHueco(T[j]) && y + 1 < H && !esHueco(T[j + W])) bajos.push(j);
      }
    }
    vistas += cola.length;
    altos.sort((a, b) => a - b); bajos.sort((a, b) => b - a);
    let pasadas = 0, b = 0;
    for (const a of altos) {
      while (b < bajos.length && !esHueco(T[bajos[b]])) b++;
      if (b >= bajos.length || pasadas >= FLUJO[tf].nivela) break;
      const j = bajos[b];
      if (((j / W) | 0) <= ((a / W) | 0)) break;
      if (T[a] !== tf) continue;
      moverFluido(a, j, tf); pasadas++;
      act.add(j); porNivelar[tf].add(j);
      const x = a % W, y = (a / W) | 0;
      for (const [dx, dy] of DIR8) if (enMundo(x + dx, y + dy)) { const v = idx(x + dx, y + dy); if (T[v] === tf) act.add(v); }
    }
    if (!pasadas && altos.length) juntarSobra(tf, altos);
  }
}
// La última fila casi nunca alcanza justa: lo que sobra se junta a un lado para que no queden granos sueltos
function juntarSobra(tf, altos) {
  const y = (altos[0] / W) | 0, hechas = new Set();
  if (y + 1 >= H) return;
  const vale = x => { const i = idx(x, y); return (T[i] === tf || esHueco(T[i])) && T[i + W] === tf; };
  for (const a of altos) {
    if (((a / W) | 0) !== y) break;
    if (hechas.has(a) || T[a] !== tf || !vale(a % W)) continue;
    let x0 = a % W, largo = 1;
    while (largo < W && vale(x0 - 1)) { x0--; largo++; }
    while (largo < W && vale(x0 + largo)) largo++;
    let n = 0;
    for (let k = 0; k < largo; k++) { const i = idx(x0 + k, y); hechas.add(i); if (T[i] === tf) n++; }
    let libre = 0;
    for (let k = largo - 1; k >= n; k--) {
      const i = idx(x0 + k, y);
      if (T[i] !== tf) continue;
      while (T[idx(x0 + libre, y)] === tf) libre++;
      moverFluido(i, idx(x0 + libre, y), tf);
      if (!asentando) despertarAgua(i); // lo que estaba encima baja al hueco que quedó
    }
  }
}
// una película de 1 píxel sobre el suelo, sin nada de agua debajo: el agua se seca y la lava se vuelve piedra
function esPelicula(i) {
  const tf = T[i], y = (i / W) | 0, x = i % W;
  if ((tf !== AGUA && tf !== LAVA) || y + 1 >= H || y === 0) return false;
  const fina = j => !esHueco(T[j + W]) && T[j + W] !== tf && esHueco(T[j - W]);
  if (!fina(i)) return false;
  for (const d of [-1, 1]) for (let k = 1; k < 120; k++) { const j = idx(x + d * k, y); if (T[j] !== tf) break; if (!fina(j)) return false; }
  return true;
}
function secarCharquitos() {
  let n = 0;
  for (const i of charquitos) {
    const suelo = T[i + W];
    if (T[i] === AGUA && llueveAgua() && (esConstruido(suelo) || sueloSellado(i))) continue; // mientras llueve no se seca lo que cae sobre lo construido (lluvia.js)
    if (T[i] === AGUA && llenandose(i)) continue; // lo está llenando una tubería (tuberias.js)
    if (++n > 300) break;
    if (!esPelicula(i)) { charquitos.delete(i); continue; }
    if (Math.random() > (T[i] === AGUA && ES_TIERRA(suelo) ? 0.4 : 0.14)) continue; // la tierra la absorbe más rápido
    charquitos.delete(i);
    if (T[i] === LAVA) { T[i] = PIEDRA; colExtra[i] = COL_PIEDRA[ruido[i] % 3]; pintar(i); repintarVecinas(i); } else vaciarCelda(i);
  }
}
// Al generar un planeta, sus lagos se nivelan antes de que se vean (sin azar: la misma semilla da el mismo lago)
function asentarFluidos() {
  reiniciarFluidos();
  asentando = true; azarFluido = mulberry32(17); tocadasAsentar = new Set();
  for (const tf of [AGUA, LAVA]) {
    let act = new Set();
    for (let i = 0; i < N; i++) if (T[i] === tf) { act.add(i); if (i % 7 === 0 && i >= W && esHueco(T[i - W])) porNivelar[tf].add(i); }
    for (let k = 0; k < 900 && (act.size || porNivelar[tf].size); k++) { act = pasoFluido(tf, act); if (k % 3 === 0) nivelarCuerpos(tf, act); }
    porNivelar[tf] = new Set();
  }
  const secas = [...charquitos].filter(esPelicula);
  for (const i of secas) { T[i] = dentro[i] ? TUNEL : VACIO; tocadasAsentar.add(i); }
  for (let x = 0; x < W; x++) for (let i = x; i < N && (esHueco(T[i]) || T[i] === AGUA || T[i] === LAVA); i += W) { // detrás de un lago abierto hay cielo, no pared de cueva
    if (!dentro[i]) continue;
    dentro[i] = 0; if (T[i] === TUNEL) { T[i] = VACIO; tocadasAsentar.add(i); }
  }
  charquitos = new Set();
  asentando = false; azarFluido = Math.random;
  for (const i of tocadasAsentar) { pintar(i); repintarVecinas(i); aguaSucia.add(i); }
  tocadasAsentar = null;
  repintarAgua();
}

// ---------- cómo se ve ----------
const FONDO_AGUA = 14;
function colorAgua(i) { // más oscura mientras más honda, en franjas parejas (nada de granos)
  let d = 0;
  for (let j = i - W; d < FONDO_AGUA && j >= 0 && T[j] === AGUA && (T[j - 3] === AGUA || T[j + 3] === AGUA); j -= W) d++; // un chorro angosto no da hondura
  const x = i % W, e = d + Math.sin(x * 0.21) * 0.8 + Math.sin(x * 0.083) * 0.9;
  return RAMP_PX.azul[d === 0 ? 4 : e < 5 ? 3 : e < 13 ? 2 : 1];
}
function repintarAgua() { // la hondura cambió debajo de lo que se movió
  if (!aguaSucia.size) return;
  for (const i of aguaSucia) for (let k = 1, j = i + W; k <= FONDO_AGUA && j < N && T[j] === AGUA; k++, j += W) if (vis[j]) px[j] = colorAgua(j);
  aguaSucia.clear(); sucio = true;
}
function dibujarAgua() { // olas en la superficie, hilos de agua que caen y el michi mojado (encima de la escena)
  if (!PLANO || MUNDO === 3 || !T.length) return;
  const mw = VW / camara.z / 2 + 3, mh = VH / camara.z / 2 + 3, A4 = RAMP.azul[4], A5 = RAMP.azul[5], A3 = RAMP.azul[3];
  const y0 = Math.max(1, Math.floor(camara.y - mh)), y1 = Math.min(H - 2, Math.ceil(camara.y + mh)), xa = Math.floor(camara.x - mw), xb = Math.ceil(camara.x + mw);
  for (let xx = xa; xx <= xb; xx++) {
    const x = ((xx % W) + W) % W, ola = Math.sin(x * 0.45 + tiempo * 2.2) + Math.sin(x * 0.19 - tiempo * 1.3);
    for (let y = y0, i = y0 * W + x; y <= y1; y++, i += W) {
      if (T[i] !== AGUA || !vis[i]) continue;
      if (esHueco(T[i + W])) { ctx.globalAlpha = 0.75; ctx.fillStyle = A4; ctx.fillRect(x, y - 4, 1, 6); continue; } // cayendo
      if (esHueco(T[i - W])) {
        if (ola > 1.05 && T[i + W] === AGUA) { ctx.globalAlpha = 0.8; ctx.fillStyle = A4; ctx.fillRect(x, y - 1, 1, 1); }
        if (ola > 0.35) { ctx.globalAlpha = 0.9; ctx.fillStyle = A5; ctx.fillRect(x, y, 1, 1); } else if (ola < -0.9) { ctx.globalAlpha = 0.8; ctx.fillStyle = A3; ctx.fillRect(x, y, 1, 1); }
      } else if (y % 5 === 2 && Math.sin(x * 0.16 + y * 2.1 + tiempo * 0.9) > 0.93) { ctx.globalAlpha = 0.35; ctx.fillStyle = A5; ctx.fillRect(x, y, 1, 1); }
    }
  }
  if (gato.enAgua && gato.visible) {
    ctx.globalAlpha = 0.38; ctx.fillStyle = A3;
    const gx = Math.round(gato.x), gy = Math.round(gato.y);
    for (let y = gy - 8; y < gy + 4; y++) for (let x = gx - 6; x < gx + 6; x++) if (tipo(x, y) === AGUA) ctx.fillRect(x, y, 1, 1);
  }
  ctx.globalAlpha = 1;
  dibujarFiltradas(); // (lluvia.js)
  for (const c of chorros) if (c.im) { // el recipiente inclinado mientras se vacía
    ctx.save(); ctx.translate(Math.round(c.x), Math.round(c.y) - 3); ctx.rotate(c.lado * 1.9); ctx.drawImage(c.im, -Math.floor(c.im.width / 2), -Math.floor(c.im.height / 2)); ctx.restore();
  }
}
let mojado = false;
function chapuzon() {
  if (gato.enAgua && !mojado && gato.vu < -25) {
    for (let k = 0; k < 12; k++) particula(gato.x + (Math.random() - 0.5) * 8, gato.y - 2, (Math.random() - 0.5) * 40, -25 - Math.random() * 30, RAMP.azul[k % 2 ? 4 : 5], 0.5);
    ruidoS(0.2, 0.07, 1500);
  }
  mojado = gato.enAgua;
}

// ============================================================
//  BALDES Y BOTELLAS
//  Se eligen en la mochila y se abre la vista de colocar: encima de algo
//  que sirva, ofrece guardarlo. Lleno, ofrece vaciarlo donde se ponga.
// ============================================================
const CABE = { balde: 144, botella: 36 }; // el balde lleva lo mismo que una cavada, unos 12 x 12 píxeles
const RECIPIENTES = {
  balde: { vacio: 'balde' }, baldeAgua: { vacio: 'balde', que: AGUA, n: 'agua' }, baldeLava: { vacio: 'balde', que: LAVA, n: 'lava' }, baldeTierra: { vacio: 'balde', que: TIERRA, n: 'tierra' },
  botella: { vacio: 'botella' }, botellaAgua: { vacio: 'botella', que: AGUA, n: 'agua' }, botellaLuci: { vacio: 'botella', bicho: true, n: 'luciérnagas' },
};
const NOMBRE_RECIPIENTE = { balde: 'Balde vacío', baldeAgua: 'Balde con agua', baldeLava: 'Balde con lava', baldeTierra: 'Balde con tierra', botella: 'Botella vacía', botellaAgua: 'Botella con agua', botellaLuci: 'Botella con luciérnagas' };
const SIN_RECIPIENTES = () => { const r = { llenos: {}, tonosTierra: [] }; for (const k in RECIPIENTES) r[k] = 0; return r; };
const BALDE = c => ['..kkkkkkkk..', '.k........k.', 'k..kkkkkk..k', 'kkk' + c[0].repeat(6) + 'kkk', 'k5k' + c[1].repeat(6) + 'k2k', 'k44kkkkkk22k', '.k44333322k.', '.k44333322k.', '.k43333322k.', '..k433322k..', '..k433322k..', '...kkkkkk...'];
const BALDE_MINI = c => ['.kkkkk.', 'k.....k', 'k' + c.repeat(5) + 'k', 'k54332k', '.k432k.', '.k432k.', '..kkk..'];
const BOTELLA = c => ['...kkkk...', '...kDCk...', '...kkkk...', '...k5.k...', '..k5..4k..', '.k5' + c[0].repeat(4) + '4k.', 'k5' + c[1] + '4k', 'k5' + c[2] + '4k', 'k5' + c[3] + '3k', 'k4' + c[4] + '3k', '.k433333k.', '..kkkkkk..'].map(f => f.length < 10 ? f.padEnd(10, '.') : f);
const BOTELLA_MINI = (a, b) => ['.kDk.', '.k5k.', 'k5' + a + '4k', 'k' + b + '4k', 'k' + b + '3k', '.kkk.'];
Object.assign(DIBUJO_ITEM, {
  balde: [['piedra'], BALDE('10')], baldeAgua: [['piedra', 'azul'], BALDE('ED')], baldeLava: [['piedra', 'oro'], BALDE('DC')], baldeTierra: [['piedra', 'tierra'], BALDE('ED')],
  botella: [['azul', 'madera'], BOTELLA(['.', '......', '......', '......', '......'])],
  botellaAgua: [['azul', 'madera'], BOTELLA(['4', '333333', '333333', '222333', '222222'])],
  botellaLuci: [['azul', 'madera', 'hierba'], BOTELLA(['.', '.f....', '....f.', '..f..f', '.d..d.'])],
});
Object.assign(DIBUJO_COSA, {
  balde: [['piedra'], BALDE_MINI('1')], baldeAgua: [['piedra', 'azul'], BALDE_MINI('D')], baldeLava: [['piedra', 'oro'], BALDE_MINI('C')], baldeTierra: [['piedra', 'tierra'], BALDE_MINI('D')],
  botella: [['azul', 'madera'], BOTELLA_MINI('4', '54')], botellaAgua: [['azul', 'madera'], BOTELLA_MINI('3', '32')], botellaLuci: [['azul', 'madera', 'hierba'], BOTELLA_MINI('f', 'f5')],
});
for (const k in RECIPIENTES) {
  const elegir = () => { porColocar = nuevaCosa(k); };
  OBJETOS[k] = { nombre: NOMBRE_RECIPIENTE[k], cant: () => inv[k] || 0, usar: () => { if (k === 'botella' && atraparLuciernaga()) return; elegir(); }, aqui: () => MUNDO !== 3, cosa: true, alElegir: elegir }; // (mano.js, mochila.js)
  SPR[k] = dibujarItem(DIBUJO_COSA[k][0], DIBUJO_COSA[k][1]);
}
for (const k of ['botella', 'botellaAgua', 'botellaLuci']) COSAS_REPISA[k] = [k, NOMBRE_RECIPIENTE[k]];
Object.assign(NOMBRE_ITEM, { balde: 'balde', botella: 'botellas' });
Object.assign(USO_ITEM, {
  balde: 'Lleva agua, lava o tierra.', baldeAgua: 'Vacíalo en un hoyo y tendrás una charca.', baldeLava: '¡Cuidado al vaciarlo!', baldeTierra: 'Un bloque entero: sirve para rellenar, para construir y para llevar tierra a los asteroides de roca.',
  botella: 'Lleva un poco de agua o luciérnagas.', botellaAgua: 'Vacíala en un hoyo para hacer una charca chica.', botellaLuci: 'Alumbra en la mano o donde la pongas.',
});

const ES_TIERRA = t => t === TIERRA || t === PASTO || t === CORTEZA;
const ALCANCE_BALDE = 48;
function bocaDe(o) { return [Math.floor(envolverX(o.x + o.w / 2)), Math.floor(o.y + o.h / 2)]; }
function celdaLiquida(o) { // la celda de líquido que toca el recipiente
  let mejor = -1, dm = 1e9;
  const [cx, cy] = bocaDe(o);
  for (let y = o.y - 1; y <= o.y + o.h; y++) for (let x = o.x - 1; x <= o.x + o.w; x++) {
    const t = tipo(x, y), d = Math.abs(x - o.x - o.w / 2) + Math.abs(y - cy);
    if ((t === AGUA || t === LAVA) && vis[idx(x, y)] && d < dm) { dm = d; mejor = idx(x, y); }
  }
  return mejor;
}
function cuerpoDe(i, max) { // las celdas del cuerpo de líquido, las de más arriba primero
  const tf = T[i], v = new Set([i]), cola = [i];
  for (let q = 0; q < cola.length && q < max; q++) {
    const x = cola[q] % W, y = (cola[q] / W) | 0;
    for (const [a, b] of [[1, 0], [-1, 0], [0, -1], [0, 1]]) { if (!enMundo(x + a, y + b)) continue; const j = idx(x + a, y + b); if (T[j] === tf && !v.has(j)) { v.add(j); cola.push(j); } }
  }
  return cola.sort((a, b) => a - b);
}
function tierraBajo(o) { // lo que se llevaría una palada de 12 x 12
  const [cx, cy] = bocaDe(o), r = [];
  let duras = 0;
  for (let y = cy - 6; y < cy + 6; y++) for (let x = cx - 6; x < cx + 6; x++) {
    if (!enMundo(x, y)) continue;
    const i = idx(x, y), t = T[i];
    if (ES_TIERRA(t)) r.push(i); else if (solidoGato(t)) duras++;
  }
  return { celdas: r, duras };
}
// qué se puede hacer con el recipiente donde está: { n: botón, txt, hacer } o solo { txt }
function accionRecipiente(o) {
  const R0 = RECIPIENTES[o.item];
  if (!R0) return null;
  const [cx, cy] = bocaDe(o);
  if (Math.hypot(difX(cx, gato.x), cy - gato.y) > ALCANCE_BALDE) return { txt: 'Muy lejos: el michi no llega hasta ahí' };
  if (!R0.que && !R0.bicho) {
    const cabe = CABE[o.item];
    if (o.item === 'botella') { const l = luciernagaEn(cx, cy, 9); if (l) return { n: 'Guardar luciérnaga', txt: '¿Guardar la luciérnaga en la botella?', hacer: () => embotellar(l) }; }
    const i = celdaLiquida(o);
    if (i >= 0) {
      const lava = T[i] === LAVA;
      if (lava && o.item === 'botella') return { txt: 'La lava rompería la botella: usa un balde' };
      const cs = cuerpoDe(i, 2500), que = lava ? 'lava' : 'agua';
      if (cs.length < cabe / 4) return { txt: `Hay muy poca ${que} para llenar ${o.item === 'balde' ? 'el balde' : 'la botella'}` };
      return { n: `Guardar ${que}`, txt: `¿Guardar ${que} en ${o.item === 'balde' ? 'el balde' : 'la botella'}?`, hacer: () => {
        const toma = cs.slice(0, cabe);
        for (const j of toma) vaciarCelda(j);
        for (const j of toma) aguaSucia.add(j);
        porNivelar[lava ? LAVA : AGUA].add(cs[cs.length - 1]);
        ruidoS(0.35, 0.1, lava ? 400 : 1200);
        llenar(o.item, o.item + (lava ? 'Lava' : 'Agua'), toma.length);
      } };
    }
    const { celdas, duras } = tierraBajo(o);
    if (o.item === 'botella') return solidoGato(tipo(cx, cy)) ? { txt: 'En la botella solo caben agua y bichos pequeños' } : null;
    if (celdas.length < 40) return duras > 30 ? { txt: 'Es demasiado duro para el balde' } : null;
    return { n: 'Guardar tierra', txt: '¿Sacar este bloque de tierra?', hacer: () => {
      const tonos = MUNDO === 2 ? celdas.filter(j => T[j] === TIERRA).filter((j, k, l) => k % Math.ceil(l.length / 4) === 0).map(j => colExtra[j]) : [];
      (inv.tonosTierra = inv.tonosTierra || []).push(tonos.length ? tonos : null); // la arena sigue siendo arena donde la dejes
      for (const j of celdas) { vis[j] = 1; quitarCelda(j); }
      despertarRocas(cx, cy, 6 + CAPA_FINA + 3); limpiarMigas(cx - 9, cy - 9, cx + 9, cy + 9);
      SFX.cavar(); llenar('balde', 'baldeTierra', celdas.length);
    } };
  }
  if (solidoGato(tipo(cx, cy))) return { txt: 'Ahí no cabe: ponlo en un lugar libre' };
  if (R0.bicho) return { n: 'Soltarla', txt: 'Colócala como lámpara o suelta la luciérnaga', hacer: () => { vaciarRecipiente(o.item); soltarLuciernaga(cx, cy); aviso('¡La luciérnaga quedó libre!', 2); } };
  if (R0.que === LAVA && Math.hypot(difX(cx, gato.x), cy - gato.y) < 16) return { txt: '¡Muy cerca del michi! La lava lo quemaría' };
  if (R0.que === TIERRA) {
    const l = inv.llenos && inv.llenos.baldeTierra, sitio = sitioCubo(cx, cy, l && l.length ? l[l.length - 1] : CABE.balde);
    if (!sitio) return { txt: 'El bloque de tierra no cabe ahí: busca un lugar más ancho' };
    return { n: 'Poner bloque', txt: '¿Poner aquí el bloque de tierra?', hacer: () => {
      vaciarRecipiente(o.item);
      echarTierra(sitio, inv.tonosTierra && inv.tonosTierra.pop() || COL_TIERRA);
      SFX.viga();
    } };
  }
  return { n: 'Vaciar aquí', txt: `¿Vaciar ${R0.n === 'agua' ? 'el agua' : 'la ' + R0.n} aquí?`, hacer: () => {
    const n = vaciarRecipiente(o.item);
    chorros.push({ x: cx, y: cy, tf: R0.que, n, im: imagenCosa(R0.vacio), lado: difX(cx, gato.x) < 0 ? -1 : 1, t: 0 });
    ruidoS(0.5, 0.1, R0.que === AGUA ? 1400 : 500);
  } };
}
function llenar(vacio, lleno, cant) {
  inv[vacio]--; inv[lleno] = (inv[lleno] || 0) + 1; inv.sel = lleno;
  if (!inv.llenos) inv.llenos = {};
  (inv.llenos[lleno] = inv.llenos[lleno] || []).push(cant); // cuánto lleva cada uno: ni se pierde ni se inventa
  aviso(`${NOMBRE_RECIPIENTE[lleno]}. ${lleno === 'botellaLuci' ? `Ponla con ${tecla('X')} y alumbra` : `Vacíalo con ${tecla('X')} donde quieras`}`, 2.8);
}
function vaciarRecipiente(k) { // devuelve cuánto llevaba
  const v = RECIPIENTES[k].vacio, l = inv.llenos && inv.llenos[k];
  inv[k]--; inv[v] = (inv[v] || 0) + 1; inv.sel = v;
  return (l && l.pop()) || CABE[v];
}
function hacerAccionEd() { // el botón de la vista de colocar (editor.js)
  const a = ed && ed.modo === 'colocar' && accionRecipiente(ed.o);
  if (!a || !a.hacer) { SFX.no(); return; }
  cerrarEditor(); a.hacer(); guardarPartida();
}
function ubicarRecipiente(o) { // al abrirse, uno vacío ya aparece sobre lo que tiene a mano
  o.y = Math.round(gato.y - 6 - o.h / 2);
  if (o.item !== 'balde' && o.item !== 'botella') return;
  const l = o.item === 'botella' && luciernagaEn(gato.x, gato.y, 34);
  let mejor = l ? [l.x, l.y] : null, dm = 34;
  if (!mejor) for (let y = Math.floor(gato.y) - 30; y < gato.y + 30; y++) for (let x = Math.floor(gato.x) - 30; x < gato.x + 30; x++) {
    const t = tipo(x, y), d = Math.hypot(x - gato.x, y - gato.y);
    if ((t === AGUA || (t === LAVA && o.item === 'balde')) && vis[idx(x, y)] && d < dm) { dm = d; mejor = [x, y]; }
  }
  if (mejor) { o.x = Math.round(envolverX(mejor[0] - o.w / 2)); o.y = Math.round(mejor[1] - o.h / 2); }
}

// ---------- verter ----------
let chorros = [];
function verterChorros(dt) {
  for (const c of chorros) {
    c.t += dt;
    let salen = Math.min(c.n, Math.max(1, Math.round((c.tf === LAVA ? 90 : 190) * dt)));
    for (let r = 0; r <= 30 && salen > 0; r++) for (let dy = -r; dy <= 0 && salen > 0; dy++) for (const dx of r ? [-(r + dy), r + dy] : [0]) { // en la boca; si está llena, lo más cerca posible hacia arriba
      if (salen <= 0 || !enMundo(c.x + dx, c.y + dy)) continue;
      const j = idx(c.x + dx, c.y + dy);
      if (!esHueco(T[j])) continue;
      T[j] = c.tf; vis[j] = 1; if (c.tf === LAVA) colExtra[j] = COL_LAVA[(Math.random() * 4) | 0];
      pintar(j); aguaSucia.add(j); (c.tf === AGUA ? aguaAct : lavaAct).add(j); porNivelar[c.tf].add(j);
      c.n--; salen--;
    }
    if (c.t > 5) c.n = 0;
  }
  chorros = chorros.filter(c => c.n > 0);
}
const COL_LAVA = ['#ff6a00', '#ffa300', '#ff004d', '#ffec27'].map(rgb), COL_TIERRA = ['#9a6a45', '#8f603e', '#a3714a'].map(rgb);
// La tierra sale y entra como un bloque entero: cuadrado, y si es menos tierra, más chico
const LADO_CUBO = 12;
function formaCubo(n) { // celdas del bloque con el centro en (0, 0), llenas de abajo arriba
  const l = clamp(Math.ceil(Math.sqrt(n)), 1, LADO_CUBO), alto = Math.ceil(n / l), r = [];
  for (let k = 0; k < n; k++) r.push([(k % l) - (l >> 1), (alto >> 1) - 1 - Math.floor(k / l)]);
  return r;
}
function sitioCubo(cx, cy, n) { // dónde queda el bloque: cae entero hasta apoyarse; null si no cabe
  const f = formaCubo(n);
  const cabe = (x, y) => f.every(([a, b]) => {
    if (!enMundo(x + a, y + b)) return false;
    const t = tipo(x + a, y + b);
    return !solidoGato(t) && t !== LAVA && t !== ANDAMIO && !(Math.abs(difX(x + a + 0.5, gato.x)) < 4 && y + b > gato.y - 8 && y + b < gato.y + 4);
  });
  for (let r = 0; r <= 9; r++) for (const [a, b] of r ? [[0, -r], [r, 0], [-r, 0], [r, -r], [-r, -r]] : [[0, 0]]) {
    const x = cx + a;
    let y = cy + b;
    if (!cabe(x, y)) continue;
    while (cabe(x, y + 1)) y++;
    return f.map(([p, q]) => [envolverX(x + p), y + q]);
  }
  return null;
}
function siluetaCubo(o) { // lo que se marca en la vista de colocar (editor.js)
  if (o.item === 'baldeTierra') { const l = inv.llenos && inv.llenos.baldeTierra, [cx, cy] = bocaDe(o); return ed.accion ? sitioCubo(cx, cy, l && l.length ? l[l.length - 1] : CABE.balde) : null; }
  return o.item === 'balde' && ed.accion === 'Guardar tierra' ? tierraBajo(o).celdas.map(i => [i % W, (i / W) | 0]) : null;
}
function echarTierra(sitio, tonos) {
  for (const [x, y] of sitio) {
    const i = idx(x, y), agua = T[i] === AGUA;
    T[i] = TIERRA; colExtra[i] = tonos[(Math.random() * tonos.length) | 0]; vis[i] = 1; aguaSucia.add(i);
    if (agua) { let j = i - W; while (j >= 0 && T[j] === AGUA) j -= W; if (j >= 0 && esHueco(T[j]) && !sitio.some(([a, b]) => idx(a, b) === j)) { T[j] = AGUA; vis[j] = 1; pintar(j); aguaAct.add(j); porNivelar[AGUA].add(j); aguaSucia.add(j); } } // el agua sube
    despertarAgua(i);
  }
  for (const [x, y] of sitio) { pintar(idx(x, y)); repintarVecinas(idx(x, y)); }
  const [x, y] = sitio[0];
  for (let k = 0; k < 10; k++) particula(x + k, y, (Math.random() - 0.5) * 30, -Math.random() * 15, '#8f603e', 0.5);
}
if (window.AM) Object.defineProperties(window.AM, Object.getOwnPropertyDescriptors({ RECIPIENTES, accionRecipiente, hacerAccionEd, get ed() { return ed; }, get lavaAct() { return lavaAct; }, get chorros() { return chorros; }, asentarFluidos, AGUA, LAVA, TIERRA, PASTO }));
