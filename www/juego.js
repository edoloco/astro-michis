'use strict';
// ============================================================
//  ASTRO MICHIS — mundo 1: el asteroide hogar
// ============================================================
let VW = 320; const VH = 180;
const $ = id => document.getElementById(id);
const cv = $('juego');
const ctx = cv.getContext('2d');

function clamp0(v, a, b) { return Math.max(a, Math.min(b, v)); }
function ajustarPantalla() {
  // Pantalla completa: la altura del juego es fija (180) y el ancho se adapta al teléfono
  VW = Math.round(clamp0(VH * innerWidth / innerHeight, 240, 520));
  if (cv.width !== VW) { cv.width = VW; ctx.imageSmoothingEnabled = false; }
  const u = Math.min(innerWidth / VW, innerHeight / VH);
  document.documentElement.style.setProperty('--u', u + 'px');
  document.documentElement.style.setProperty('--vw', VW);
}
addEventListener('resize', ajustarPantalla);
ajustarPantalla();

// ---------- utilidades ----------
function mulberry32(a) {
  return function () {
    a |= 0; a = a + 0x6D2B79F5 | 0;
    let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}
const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
function rgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return ((255 << 24) | ((n & 255) << 16) | (n & 0xff00) | (n >> 16)) >>> 0;
}

// ---------- sprites ----------
const SPR = {};
for (const k in SPRITES) SPR[k] = hacerSprite(SPRITES[k]);
const imgTitulo = new Image();
imgTitulo.src = 'img/titulo.png';

// ---------- sonido ----------
let actx = null, sonidoOn = true;
function activarAudio() {
  if (!actx) { try { actx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { actx = null; } }
  if (actx && actx.state === 'suspended') actx.resume();
}
function tono(f, dur, tipo = 'square', vol = 0.06, f2 = null) {
  if (!actx || !sonidoOn) return;
  const o = actx.createOscillator(), g = actx.createGain(), t = actx.currentTime;
  o.type = tipo; o.frequency.setValueAtTime(f, t);
  if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g).connect(actx.destination); o.start(t); o.stop(t + dur);
}
function ruidoS(dur, vol = 0.1, freq = 900) {
  if (!actx || !sonidoOn) return;
  const n = Math.floor(actx.sampleRate * dur), buf = actx.createBuffer(1, n, actx.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
  const s = actx.createBufferSource(), f = actx.createBiquadFilter(), g = actx.createGain();
  s.buffer = buf; f.type = 'lowpass'; f.frequency.value = freq; g.gain.value = vol;
  s.connect(f).connect(g).connect(actx.destination); s.start();
}
const SFX = {
  cavar: () => ruidoS(0.07, 0.05, 1400),
  hierro: () => { tono(660, 0.08); setTimeout(() => tono(990, 0.12), 70); },
  polvora: () => { tono(330, 0.08); setTimeout(() => tono(440, 0.12), 70); },
  temblor: () => ruidoS(0.5, 0.12, 180),
  golpe: () => { ruidoS(0.3, 0.25, 300); tono(80, 0.3, 'sine', 0.2, 40); },
  viga: () => { tono(220, 0.05, 'square', 0.05); setTimeout(() => tono(260, 0.06, 'square', 0.05), 60); },
  muerte: () => { tono(400, 0.6, 'sawtooth', 0.07, 60); },
  boom: () => { ruidoS(0.8, 0.35, 500); tono(60, 0.6, 'sine', 0.25, 30); },
  comprar: () => { tono(523, 0.07); setTimeout(() => tono(659, 0.07), 70); setTimeout(() => tono(784, 0.12), 140); },
  no: () => tono(150, 0.15, 'square', 0.06),
  bip: () => tono(880, 0.04, 'square', 0.03),
  salto: () => tono(300, 0.12, 'square', 0.04, 600),
  rama: () => { tono(500, 0.05, 'triangle', 0.08); setTimeout(() => tono(700, 0.08, 'triangle', 0.08), 50); },
  guardar: () => { tono(392, 0.07); setTimeout(() => tono(523, 0.1), 80); },
  motor: () => ruidoS(2.5, 0.2, 400),
};

// ============================================================
//  MUNDO
// ============================================================
let W = 360, H = 360, CX = 180, CY = 180, R = 155;
let MUNDO = 1; // 1 = asteroide hogar, 2 = planeta verde
const AGUA = 11, LAVA = 12, CARBON = 13, HOJAS = 14, PASTO = 15, PIEDRA = 16, CRISTAL = 17; // PIEDRA: lava enfriada por el agua
const VACIO = 0, TUNEL = 1, TIERRA = 2, CORTEZA = 3, ROCA = 4, HIERRO = 5, POLVORA = 6, VIGA = 7, NAVE = 8, NUCLEO = 9, ANDAMIO = 10;
let R_NUCLEO = 30;
let N = W * H;
let T = new Uint8Array(N);      // tipo de celda
let vis = new Uint8Array(N);    // ¿revelada?
let dentro = new Uint8Array(N); // ¿dentro del asteroide?
let ruido = new Uint8Array(N);
let colExtra = new Uint32Array(N); // color propio (corteza, roca, viga, nave)
let bid = new Int16Array(N);    // id de roca (1..)
let imgMundo = new ImageData(W, H);
let px = new Uint32Array(imgMundo.data.buffer);
const mundoCv = document.createElement('canvas'); mundoCv.width = W; mundoCv.height = H;
const mctx = mundoCv.getContext('2d');
const exteriorCv = document.createElement('canvas'); exteriorCv.width = W; exteriorCv.height = H;
// Cambia el tamaño del mundo (cada planeta tiene su radio)
function prepararMundo(radio, nucleo, plano = true) {
  R = radio; R_NUCLEO = nucleo;
  PLANO = plano; discoSucio = true; // los planetas se juegan desenrollados (plano.js); la nave varada no
  if (plano) { W = 2 * Math.round(Math.PI * radio); H = CIELO + radio; CX = W / 2; CY = CIELO + radio; }
  else { W = H = Math.ceil(radio * 2 + 60); CX = CY = W / 2; }
  N = W * H;
  soltarConstrucciones(); // (construccion.js)
  T = new Uint8Array(N); vis = new Uint8Array(N); dentro = new Uint8Array(N); ruido = new Uint8Array(N);
  colExtra = new Uint32Array(N); bid = new Int16Array(N);
  imgMundo = new ImageData(W, H); px = new Uint32Array(imgMundo.data.buffer);
  mundoCv.width = W; mundoCv.height = H; exteriorCv.width = W; exteriorCv.height = H;
}
let sucio = true;

const COL = {
  tunel: ['#3d2a1e', '#43301f', '#38261b'].map(rgb),
  tierra: ['#8f553b', '#965a3e', '#894f37', '#9c6245'].map(rgb),
  hierro: ['#b8573a', '#d98b5a', '#e8e8e8'].map(rgb),
  polvora: ['#2c2c34', '#4a4a55', '#15151a'].map(rgb),
  negro: rgb('#000000'),
};

const idx = (x, y) => y * W + (PLANO ? ((x % W) + W) % W : x); // el mundo plano da la vuelta por los costados
const enMundo = (x, y) => y >= 0 && y < H && (PLANO || (x >= 0 && x < W));
const tipo = (x, y) => enMundo(x, y) ? T[idx(x, y)] : VACIO;
const solidoGato = t => t === TIERRA || t === CORTEZA || t === ROCA || t === HIERRO || t === POLVORA || t === NAVE || t === NUCLEO || t === CARBON || t === HOJAS || t === PASTO || t === PIEDRA || t === CRISTAL || t > CRISTAL; // más allá del cristal: lo construido (construccion.js)
const solidoRoca = t => t >= TIERRA && t !== AGUA;
const cavable = t => t === TIERRA || t === CORTEZA || t === HIERRO || t === POLVORA || t === CARBON || t === HOJAS || t === PASTO || t === CRISTAL;

let rocas = [];

function pintar(i) {
  const t = T[i];
  let c = pxConstruido(i, t); // (construccion.js)
  if (c !== null) { px[i] = t === TUNEL && !vis[i] ? NEGRO_FONDO : c; sucio = true; return; }
  if (t === VACIO) c = 0;
  else if (t === CORTEZA || t === PASTO) c = colExtra[i];
  else if (!vis[i]) c = COL.negro;
  else switch (t) {
    case TUNEL: c = COL.tunel[ruido[i] % 3]; break;
    case TIERRA: c = MUNDO === 2 ? colExtra[i] : COL.tierra[ruido[i] & 3]; break;
    case HIERRO: { const r = ruido[i]; c = r < 120 ? COL.hierro[0] : r < 215 ? COL.hierro[1] : COL.hierro[2]; break; }
    case POLVORA: { const r = ruido[i]; c = r < 150 ? COL.polvora[0] : r < 220 ? COL.polvora[1] : COL.polvora[2]; break; }
    case ROCA: {
      const b = rocas[bid[i] - 1];
      c = b && b.estado === 'tiembla' ? COL.tunel[ruido[i] % 3] : colExtra[i];
      break;
    }
    default: c = colExtra[i];
  }
  px[i] = estiloCelda(i, t, c); // la paleta y los bordes del estilo (estilo.js)
  sucio = true;
}
function quitarCelda(i) {
  if (T[i] > CRISTAL) olvidarCelda(i); // (construccion.js)
  T[i] = dentro[i] ? TUNEL : VACIO;
  bid[i] = 0;
  pintar(i);
  repintarVecinas(i); // los bordes de alrededor cambian (estilo.js)
  if (MUNDO === 2) despertarAgua(i);
}

// último punto vacío sobre la superficie en el ángulo dado
function superficie(ang) {
  if (PLANO) { // mundo desenrollado: se baja por la columna hasta tocar el suelo
    const x = Math.floor(xDeAngulo(ang));
    let y = 0;
    while (y < H && (tipo(x, y) === VACIO || tipo(x, y) > CRISTAL)) y++; // un refugio no es suelo
    return [x + 0.5, y];
  }
  const c = Math.cos(ang), s = Math.sin(ang);
  let d = R + 12;
  while (d > 0 && tipo(Math.floor(CX + c * d), Math.floor(CY + s * d)) === VACIO) d -= 0.5;
  return [CX + c * (d + 1), CY + s * (d + 1)];
}
const mesa = { x: CX + 26, y: 0 };
const robot = { x: 0, y: 0, panel: [0, 0] }; // el Make-o-matic vive junto al panel solar
const ANG_ROBOT = -Math.PI / 2 - 0.42; // a la izquierda de la casa, lejos de la mesa
let ramas = [], andamios = [];
const nave = { x0: 0, y0: 0, w: 0, h: 0, descubierta: false, carga: 0, reparada: 0, spawn: null };
const casa = { x: CX, y: 0 };

function generarMundo(semilla) {
  prepararMundo(155, 30);
  const rng = mulberry32(semilla);
  T.fill(0); vis.fill(0); dentro.fill(0); bid.fill(0); colExtra.fill(0);
  rocas = [];
  const luz = rgb('#7a4a2b'), med = rgb('#6b3f24'), osc = rgb('#4a2c1c'), med2 = rgb('#5c361f');
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = idx(x, y);
    ruido[i] = (rng() * 256) | 0;
    const [d, a] = polarDe(x, y);
    const reff = R + 2 * Math.sin(a * 7) + 1.5 * Math.sin(a * 13 + 1) + (rng() - 0.5) * 0.7;
    if (d > reff) continue;
    dentro[i] = 1;
    const rn = R_NUCLEO + 1.5 * Math.sin(a * 5 + 2) + Math.sin(a * 11);
    if (d < rn) {
      T[i] = NUCLEO;
      const s = Math.cos(a + Math.PI * 0.75), r = ruido[i];
      colExtra[i] = rgb(r < 18 ? '#6a3d8c' : d > rn - 2 ? (s > 0.3 ? '#4d2a66' : '#2a1638') : r < 90 ? '#3b1f4f' : r < 200 ? '#2f1840' : '#1f0f2b');
    } else if (d > reff - 5) {
      T[i] = CORTEZA;
      const s = Math.cos(a + Math.PI * 0.75); // luz desde arriba-izquierda
      colExtra[i] = s > 0.35 ? (ruido[i] < 40 ? med : luz) : s < -0.35 ? (ruido[i] < 40 ? med2 : osc) : (ruido[i] < 50 ? med2 : med);
    } else T[i] = TIERRA;
  }
  const mancha = (cx, cy, r, t) => {
    for (let y = Math.floor(cy - r); y <= cy + r; y++) for (let x = Math.floor(cx - r); x <= cx + r; x++) {
      if (!enMundo(x, y)) continue;
      const i = idx(x, y);
      if (T[i] === TIERRA && Math.hypot(x - cx, y - cy) < r - rng() * 0.9) T[i] = t;
    }
  };
  const top = CY - R;
  mesa.x = Math.round(CX + 26);
  // vetas fijas para enseñar a jugar
  mancha(CX + 20, top + 22, 3.4, HIERRO);
  mancha(CX - 32, top + 47, 3.4, HIERRO);
  for (let k = 0; k < 30; k++) {
    const a = rng() * Math.PI * 2, d = 22 + rng() * (R - 38);
    mancha(...dePolar(a, d), 2.3 + rng() * 1.6, HIERRO);
  }
  for (let k = 0; k < 10; k++) {
    const a = rng() * Math.PI * 2, d = R_NUCLEO + 8 + rng() * 50;
    mancha(...dePolar(a, d), 2.6 + rng() * 1.2, POLVORA);
  }
  // la nave enterrada
  const sn = SPRITES.naveLado;
  nave.w = sn[0].length; nave.h = sn.length;
  nave.x0 = Math.round(CX - 8); nave.y0 = Math.round(CY - R_NUCLEO - nave.h - 3); // siempre al fondo, sobre el núcleo
  nave.descubierta = false; nave.carga = 0; nave.reparada = 0; nave.spawn = null;
  for (let y = 0; y < nave.h; y++) for (let x = 0; x < nave.w; x++) {
    const ch = sn[y][x];
    if (ch === '.') continue;
    const i = idx(nave.x0 + x, nave.y0 + y);
    T[i] = NAVE; colExtra[i] = rgb(PALETA[ch]);
  }
  // rocas
  crearRoca(CX - 32, top + 31, 7, 5, rng, true);
  let intentos = 0;
  while (rocas.length < 20 && intentos++ < 400) {
    const a = rng() * Math.PI * 2, d = R_NUCLEO + 14 + rng() * (R - R_NUCLEO - 30);
    const [rx0, ry0] = dePolar(a, d);
    crearRoca(Math.round(rx0), Math.round(ry0), 4 + rng() * 6, 3 + rng() * 5, rng, false);
  }
  // superficie: casa del michi
  let ys = 0;
  while (T[idx(Math.round(CX), ys)] === VACIO) ys++;
  casa.x = Math.round(CX); casa.y = ys;
  let ym = 0;
  while (T[idx(mesa.x, ym)] === VACIO) ym++;
  mesa.y = ym;
  ramas = [];
  let intentosR = 0;
  while (ramas.length < 18 && intentosR++ < 300) {
    const ang = -Math.PI / 2 + (rng() - 0.5) * Math.PI * 1.5;
    const p = superficie(ang);
    if (Math.abs(p[0] - (casa.x - 14)) < 12 && p[1] < CY - R + 20) continue;
    if (Math.abs(p[0] - mesa.x) < 12 && p[1] < CY - R + 20) continue;
    if (ramas.some(r => Math.hypot(r.x - p[0], r.y - p[1]) < 10)) continue;
    ramas.push({ x: p[0], y: p[1], ang, activa: true, t: 0 });
  }
  andamios = [];
  const pr = superficie(ANG_ROBOT), pp = superficie(ANG_ROBOT + 0.07);
  robot.x = pr[0]; robot.y = pr[1]; robot.panel = pp;
  ramas = ramas.filter(r => Math.hypot(r.x - robot.x, r.y - robot.y) > 16 && Math.hypot(r.x - pp[0], r.y - pp[1]) > 12);
  for (let i = 0; i < N; i++) pintar(i);
  dibujarExterior(rng);
}

function crearRoca(cx, cy, rx, ry, rng, forzada) {
  const celdas = [];
  for (let dy = -Math.ceil(ry); dy <= ry; dy++) for (let dx = -Math.ceil(rx); dx <= rx; dx++) {
    const e = (dx / rx) ** 2 + (dy / ry) ** 2;
    if (e <= 1 - rng() * 0.18) celdas.push([dx, dy]);
  }
  if (!forzada) {
    for (const [dx, dy] of celdas) {
      const x = cx + dx, y = cy + dy;
      if (!enMundo(x, y)) return;
      const dc = polarDe(x, y)[0];
      if (dc > R - 9 || dc < R_NUCLEO + 4) return;
      if (Math.abs(x - CX) < 28 && y < CY - R + 55) return; // zona inicial sin rocas
      if (x > nave.x0 - 6 && x < nave.x0 + nave.w + 6 && y > nave.y0 - 6 && y < nave.y0 + nave.h + 6) return;
      for (let yy = y - 2; yy <= y + 2; yy++) for (let xx = x - 2; xx <= x + 2; xx++) if (tipo(xx, yy) === ROCA) return;
    }
  }
  const id = rocas.length + 1;
  const cols = celdas.map(([dx, dy]) => {
    const nx = dx / rx, ny = dy / ry, l = -(nx + ny) * 0.7, r = rng();
    if (r < 0.05) return '#9a9ba0';
    return l > 0.32 ? '#c8c9cd' : l > -0.12 ? '#a9aaaf' : l > -0.5 ? '#8a8b91' : '#66666d';
  });
  let minx = 0, miny = 0, maxx = 0, maxy = 0, sx = 0, sy = 0;
  for (const [dx, dy] of celdas) { minx = Math.min(minx, dx); miny = Math.min(miny, dy); maxx = Math.max(maxx, dx); maxy = Math.max(maxy, dy); sx += dx; sy += dy; }
  const rc = document.createElement('canvas');
  rc.width = maxx - minx + 1; rc.height = maxy - miny + 1;
  const rx2 = rc.getContext('2d');
  celdas.forEach(([dx, dy], k) => { rx2.fillStyle = cols[k]; rx2.fillRect(dx - minx, dy - miny, 1, 1); });
  const b = {
    id, celdas, cols: cols.map(rgb), ox: cx, oy: cy, minx, miny, maxx, maxy, cv: rc,
    cmx: sx / celdas.length, cmy: sy / celdas.length, estado: 'quieta', t: 0, v: 0, acc: 0, vista: false,
  };
  rocas.push(b);
  estamparRoca(b);
}
function estamparRoca(b) {
  b.celdas.forEach(([dx, dy], k) => {
    const x = b.ox + dx, y = b.oy + dy;
    if (!enMundo(x, y)) return;
    const i = idx(x, y);
    T[i] = ROCA; bid[i] = b.id; colExtra[i] = b.cols[k];
    pintar(i);
  });
}
function despegarRocaDelSuelo(b) {
  for (const [dx, dy] of b.celdas) {
    const x = b.ox + dx, y = b.oy + dy;
    if (enMundo(x, y) && bid[idx(x, y)] === b.id) quitarCelda(idx(x, y));
  }
}
function repintarRoca(b) {
  for (const [dx, dy] of b.celdas) if (enMundo(b.ox + dx, b.oy + dy)) pintar(idx(b.ox + dx, b.oy + dy));
}
function dirCaida(b) {
  if (PLANO) return [0, 1];
  const dx = CX - (b.ox + b.cmx), dy = CY - (b.oy + b.cmy), l = Math.hypot(dx, dy);
  if (l < 2.5) return null;
  return [Math.round(dx / l), Math.round(dy / l)];
}
const blando = t => t === TIERRA || t === HIERRO || t === POLVORA || t === ANDAMIO || t === CARBON || t === HOJAS || t === CRISTAL || t === 18 || t === 20; // los andamios y lo construido de madera o vidrio se rompen
// Mira lo que hay justo delante de la roca en la dirección d.
// Devuelve { base, viga, duro, blandas: [índices] }
function contactos(b, ox, oy, d, enSuelo) {
  if (!b.set) b.set = new Set(b.celdas.map(([x, y]) => x + ',' + y));
  const r = { base: 0, viga: false, duro: 0, blandas: [], finas: 0 };
  for (const [dx, dy] of b.celdas) {
    if (b.set.has((dx + d[0]) + ',' + (dy + d[1]))) continue;
    const x = ox + dx + d[0], y = oy + dy + d[1];
    r.base++;
    if (!enMundo(x, y)) continue;
    const i = idx(x, y), t = T[i];
    if (enSuelo && bid[i] === b.id) continue;
    if (t === VIGA) r.viga = true;
    else if (blando(t)) { r.blandas.push(i); if (capaFina(x, y, d)) r.finas++; }
    else if (solidoRoca(t)) r.duro++;
  }
  return r;
}
// una capita de tierra con un hueco justo debajo no sostiene una roca: se rompe con el peso
const CAPA_FINA = 7;
function capaFina(x, y, d) {
  for (let s = 1; s <= CAPA_FINA; s++) {
    const xx = x + d[0] * s, yy = y + d[1] * s;
    if (!enMundo(xx, yy)) return false;
    const t = T[idx(xx, yy)];
    if (t === VACIO || t === TUNEL || t === AGUA) return true;
    if (!blando(t)) return false; // abajo hay algo duro: la tierra está bien apoyada
  }
  return false;
}
// Una roca está sujeta si toca una viga o si tiene apoyo bajo
// al menos el 40% de su base (lo duro cuenta triple).
function rocaApoyada(b) {
  const d = dirCaida(b);
  if (!d) return true;
  const c = contactos(b, b.ox, b.oy, d, true);
  if (c.viga) return true;
  const peso = c.blandas.length - c.finas + c.duro * 3; // la tierra fina sobre un túnel no cuenta
  return peso > 0 && peso >= c.base * 0.75; // si se cava bajo buena parte de la roca, se cae (salvo que una viga la sujete)
}
// ¿Puede la roca (fuera de la rejilla) avanzar un paso en d? Si la tierra
// que la frena es poca, la aplasta y sigue cayendo.
function rocaPuedeAvanzar(b, d) {
  const c = contactos(b, b.ox, b.oy, d, false);
  if (c.viga || c.duro) return null;
  if (c.blandas.length - c.finas > 0 && c.blandas.length - c.finas >= c.base * 0.4) return null; // la capa fina se rompe y la roca sigue
  return c.blandas;
}

function dibujarExterior(rng) {
  if (PLANO) { // la vista de afuera es el asteroide enrollado (plano.js)
    const im = enrollarImagen(true);
    exteriorCv.width = im.width; exteriorCv.height = im.height;
    exteriorCv.getContext('2d').drawImage(im, 0, 0);
    return;
  }
  const ec = exteriorCv.getContext('2d');
  const im = ec.createImageData(W, H), p = new Uint32Array(im.data.buffer);
  const c1 = rgb('#8f553b'), c2 = rgb('#7a4630'), c3 = rgb('#a56a4c');
  for (let i = 0; i < N; i++) if (dentro[i]) p[i] = T[i] === CORTEZA ? colExtra[i] : c1;
  for (let k = 0; k < 26; k++) {
    const a = rng() * Math.PI * 2, d = rng() * (R - 18), r = 3 + rng() * 9;
    const cx = CX + Math.cos(a) * d, cy = CY + Math.sin(a) * d;
    for (let y = Math.floor(cy - r - 1); y <= cy + r + 1; y++) for (let x = Math.floor(cx - r - 1); x <= cx + r + 1; x++) {
      if (!enMundo(x, y)) continue;
      const i = idx(x, y);
      if (!dentro[i] || T[i] === CORTEZA) continue;
      const dd = Math.hypot(x - cx, y - cy), dd2 = Math.hypot(x - cx - 1, y - cy - 1);
      if (dd < r) p[i] = c2;
      else if (dd2 < r + 1 && dd >= r) p[i] = c3;
    }
  }
  ec.putImageData(im, 0, 0);
}

// ============================================================
//  ESTADO DEL JUEGO
// ============================================================
let estado = 'portada';
let tiempo = 0;
const gato = { x: 0, y: 0, vx: 0, vy: 0, vt: 0, vu: 0, mira: [0, 1], miraLocal: [0, 1], ang: 0, suelo: false, enEsc: false, vivo: true, anim: 0, cavando: 0, visible: true, rot: 0 };
const inv = { bolsa: { hierro: 0, polvora: 0, carbon: 0, hojas: 0, cristal: 0, oro: 0 }, hierro: 0, polvora: 0, carbon: 0, hojas: 0, cristal: 0, oro: 0, fibra: 0, papel: 0, pxCarbon: 0, pxHojas: 0, vigas: 0, bombas: 0, ramas: 0, cuerda: 0, andamios: 0, sel: 'andamio', pxHierro: 0, pxPolvora: 0 };
const camara = { x: CX, y: CY, z: 1, ang: 0, temblor: 0 };
let particulas = [], bombas = [];
let estrellas = [];
let tCavar = 0, tSonidoCavar = 0, tRevisarRocas = 0, tAvisoRoca = 0, tPista = 0;
let muerteT = 0, corteT = 0, despegue = null;
let vistos = {};
const RAPIDEZ = 40, GRAV = 150, SALTO = 66, ZOOM = 2, ZOOM_CAVAR = 4, ZOOM_CAMBIO = 7; // ZOOM_CAMBIO: tan cerca de la nave que no se nota el paso de redondo a plano
// ZOOM_CAVAR: el mismo acercamiento de los menús

function nuevaPartida() {
  generarMundo((Math.random() * 1e9) | 0);
  Object.assign(inv, { bolsa: { hierro: 0, polvora: 0, carbon: 0, hojas: 0, cristal: 0, oro: 0 }, hierro: 0, polvora: 0, carbon: 0, hojas: 0, cristal: 0, oro: 0, fibra: 0, papel: 0, pxCarbon: 0, pxHojas: 0, vigas: 0, bombas: 0, ramas: 0, cuerda: 0, andamios: 0, sel: 'andamio', pxHierro: 0, pxPolvora: 0, vit: 100, vitOn: false, pescado: 0, queso: 0, catnip: 0, catnipT: 0, salud: 10, hambre0: 0, huevo: 0, leche: 0, madera: 0, metal: 0, vidrio: 0, pigmentos: {}, tablasOk: true, muebles: [] });
  vistos = {};
  nave.rotaLibre = false; nave.sinAlas = false; varado = null; ratas = []; pepitas = [];
  reiniciarMapa();
  particulas = []; bombas = []; despegue = null;
  aparecerEnCasa();
  estrellas = [];
  const rng = mulberry32(42);
  for (let i = 0; i < 90; i++) estrellas.push([rng() * 400, rng() * 260, rng() < 0.15 ? 2 : 1, rng()]);
}
function aparecerEnCasa() {
  const up = arribaLocal(casa.x, casa.y);
  gato.x = casa.x + 0.5 + up[0] * 3; gato.y = casa.y + up[1] * 3;
  gato.vx = gato.vy = gato.vt = gato.vu = 0; gato.vivo = true; gato.visible = true;
}

// ============================================================
//  ENTRADA (teclado, táctil, mando)
// ============================================================
const teclas = new Set();
const tactil = { x: 0, y: 0, a: false, b: false, usar: false, menu: false, pausa: false };
let usaTactil = false;
const ent = { x: 0, y: 0, a: false, b: false, usar: false, menu: false, pausa: false };
const prev = { a: false, b: false, usar: false, menu: false, pausa: false, arriba: false, abajo: false };
const pulsado = {};

addEventListener('keydown', e => {
  activarAudio();
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
  teclas.add(e.code);
});
addEventListener('keyup', e => teclas.delete(e.code));
addEventListener('blur', () => teclas.clear());

function leerEntrada() {
  const k = c => teclas.has(c);
  let x = (k('ArrowRight') || k('KeyD') ? 1 : 0) - (k('ArrowLeft') || k('KeyA') ? 1 : 0);
  let y = (k('ArrowDown') || k('KeyS') ? 1 : 0) - (k('ArrowUp') || k('KeyW') ? 1 : 0);
  let a = k('KeyZ') || k('KeyJ');
  let b = k('Space') || k('KeyX') || k('KeyK');
  let usar = k('KeyC') || k('KeyL');
  let menu = k('KeyE') || k('Enter');
  let pausa = k('Escape') || k('KeyP');
  const cambiar = k('KeyQ');
  x += tactil.x; y += tactil.y;
  a = a || tactil.a; b = b || tactil.b; usar = usar || tactil.usar; menu = menu || tactil.menu; pausa = pausa || tactil.pausa;
  const gps = navigator.getGamepads ? navigator.getGamepads() : [];
  for (const gp of gps) {
    if (!gp) continue;
    const bt = i => gp.buttons[i] && gp.buttons[i].pressed;
    if (Math.abs(gp.axes[0]) > 0.25) x += gp.axes[0];
    if (Math.abs(gp.axes[1]) > 0.25) y += gp.axes[1];
    x += (bt(15) ? 1 : 0) - (bt(14) ? 1 : 0);
    y += (bt(13) ? 1 : 0) - (bt(12) ? 1 : 0);
    a = a || bt(0); b = b || bt(1); usar = usar || bt(2); menu = menu || bt(3); pausa = pausa || bt(9);
    break;
  }
  const l = Math.hypot(x, y);
  if (l > 1) { x /= l; y /= l; }
  Object.assign(ent, { x, y, a, b, usar, menu, pausa });
  for (const n of ['a', 'b', 'usar', 'menu', 'pausa']) { pulsado[n] = ent[n] && !prev[n]; prev[n] = ent[n]; }
  pulsado.cambiar = cambiar && !prev.cambiar; prev.cambiar = cambiar;
  const arr = y < -0.5, aba = y > 0.5;
  pulsado.arriba = arr && !prev.arriba; pulsado.abajo = aba && !prev.abajo;
  prev.arriba = arr; prev.abajo = aba;
  // Enter también confirma en menús
  pulsado.ok = pulsado.a || (pulsado.menu && (estado === 'lista' || estado === 'dialogo'));
}

// --- controles táctiles ---
function mostrarTactil() {
  if (usaTactil) return;
  usaTactil = true;
}
addEventListener('touchstart', () => { activarAudio(); mostrarTactil(); }, { passive: true });
const stickZona = $('stick-zona'), stickBase = $('stick-base'), stickPomo = $('stick-pomo');
let stickId = null, stickCx = 0, stickCy = 0;
stickZona.addEventListener('pointerdown', e => {
  e.preventDefault(); activarAudio();
  stickId = e.pointerId; stickZona.setPointerCapture(e.pointerId);
  const zr = stickZona.getBoundingClientRect(), br = stickBase.getBoundingClientRect();
  stickCx = e.clientX; stickCy = e.clientY;
  stickBase.style.left = (e.clientX - zr.left - br.width / 2) + 'px';
  stickBase.style.top = (e.clientY - zr.top - br.height / 2) + 'px';
  stickBase.style.bottom = 'auto';
  moverStick(e);
});
function moverStick(e) {
  const rad = stickBase.getBoundingClientRect().width / 2;
  let dx = (e.clientX - stickCx) / rad, dy = (e.clientY - stickCy) / rad;
  const l = Math.hypot(dx, dy);
  if (l > 1) { dx /= l; dy /= l; }
  tactil.x = Math.abs(dx) > 0.2 ? dx : 0; tactil.y = Math.abs(dy) > 0.2 ? dy : 0;
  stickPomo.style.transform = `translate(${dx * rad * 0.6}px, ${dy * rad * 0.6}px)`;
}
stickZona.addEventListener('pointermove', e => { if (e.pointerId === stickId) moverStick(e); });
const soltarStick = e => {
  if (e.pointerId !== stickId) return;
  stickId = null; tactil.x = tactil.y = 0; stickPomo.style.transform = '';
};
stickZona.addEventListener('pointerup', soltarStick);
stickZona.addEventListener('pointercancel', soltarStick);
for (const [id, n] of [['b-a', 'a'], ['b-b', 'b'], ['b-x', 'usar'], ['b-pausa', 'pausa']]) {
  const el = $(id);
  el.addEventListener('pointerdown', e => { e.preventDefault(); activarAudio(); el.setPointerCapture(e.pointerId); tactil[n] = true; el.classList.add('activo'); });
  const up = () => { tactil[n] = false; el.classList.remove('activo'); };
  el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up); el.addEventListener('lostpointercapture', up);
}
$('portada').addEventListener('pointerdown', e => {
  if (e.target.closest('button')) return;
  e.preventDefault(); activarAudio(); if (e.pointerType === 'touch') mostrarTactil();
  if (!hayGuardado()) empezar();
});
$('dialogo').addEventListener('pointerdown', e => {
  e.preventDefault();
  if (estado === 'dialogo' && !eligeDialogo()) avanzarDialogo();
});
$('otra-vez').addEventListener('click', () => { $('final').classList.add('oculto'); empezar(); });

$('b-mochila').addEventListener('pointerdown', e => {
  e.preventDefault(); e.stopPropagation(); activarAudio();
  if (estado === 'juego') { SFX.bip(); abrirMochila(); }
});
function tecla(b) {
  if (usaTactil) return { A: 'A', B: 'B', X: 'X' }[b];
  return { A: 'Z', B: 'Espacio', X: 'C' }[b];
}

// ============================================================
//  INTERFAZ: avisos, pistas, diálogos, menús
// ============================================================
let avisoT = 0;
function aviso(txt, dur = 2.2) {
  const el = $('aviso'); el.textContent = txt; el.classList.remove('oculto'); avisoT = dur;
}
function pista(txt) {
  const el = $('pista');
  if (!txt || (typeof vueloActivo === 'function' && vueloActivo())) { el.classList.add('oculto'); return; }
  if (el.textContent !== txt) el.textContent = txt;
  el.classList.remove('oculto');
}
const QUIEN = {
  michi: { nombre: 'Michi', spr: 'quieto' },
  robot: { nombre: 'Make-o-matic', spr: 'makeomatic' },
  narrador: { nombre: '', spr: 'casco' },
  mesa: { nombre: 'Mesa de trabajo', spr: 'quieto' },
  pausa: { nombre: 'Pausa', spr: 'quieto' },
  mochila: { nombre: 'Mochila', spr: 'quieto' },
  comerciante: { nombre: 'Comerciante', spr: 'comerciante' },
  constructo: { nombre: 'Constructo Cat', spr: 'constructo' },
  picto: { nombre: 'Picto-Miau', spr: 'picto' },
  construir: { nombre: 'Construir', spr: 'martillo' },
};
function ponerRetrato(quien) {
  const q = QUIEN[quien], s = SPR[q.spr], rc = $('retrato');
  const w = s.width + 4, h = Math.round(w * 7 / 6);
  rc.width = w; rc.height = Math.max(h, s.height + 2);
  const c = rc.getContext('2d');
  c.fillStyle = '#262b5b'; c.fillRect(0, 0, rc.width, rc.height);
  c.drawImage(s, 2, Math.floor((rc.height - s.height) / 2));
  $('dialogo-nombre').textContent = q.nombre;
}
let dlg = null;
function decir(lineas, fin, opciones, sel = 0) { // opciones: respuestas para elegir en la última línea, [{ n, hacer }]
  dlg = { lineas, i: 0, fin, opciones, sel };
  estado = 'dialogo';
  $('dialogo').classList.remove('oculto');
  $('dialogo-lista').innerHTML = '';
  $('dialogo-sigue').classList.remove('oculto');
  mostrarLinea();
}
function mostrarLinea() {
  const [quien, texto] = dlg.lineas[dlg.i];
  ponerRetrato(quien);
  $('dialogo-texto').textContent = texto;
  SFX.bip();
  if (dlg.opciones && dlg.i === dlg.lineas.length - 1) pintarOpcionesDialogo();
}
const eligeDialogo = () => !!(dlg && dlg.opciones && dlg.i === dlg.lineas.length - 1);
function pintarOpcionesDialogo() {
  const c = $('dialogo-lista');
  c.innerHTML = ''; $('dialogo-sigue').classList.add('oculto');
  dlg.opciones.forEach((o, k) => {
    const b = document.createElement('button');
    b.className = 'dlg-op' + (k === dlg.sel ? ' sel' : ''); b.textContent = o.n;
    b.addEventListener('click', e => { e.stopPropagation(); if (eligeDialogo()) elegirDialogo(k); });
    c.appendChild(b);
  });
}
function elegirDialogo(k) { // la conversación se cierra y la respuesta puede abrir otra
  const o = dlg.opciones[k];
  cerrarDialogo(); dlg = null; estado = 'juego'; SFX.bip();
  if (o.hacer) o.hacer();
}
function avanzarDialogo() {
  dlg.i++;
  if (dlg.i < dlg.lineas.length) { mostrarLinea(); return; }
  cerrarDialogo();
  const fin = dlg.fin; dlg = null;
  estado = 'juego';
  if (fin) fin();
}
function cerrarDialogo() { $('dialogo').classList.add('oculto'); }

// Panel de opciones grande, pensado para el móvil (Make-o-matic, mesa, pausa)
let lista = null;
function ponerGatoAlLado(fx, fy) {
  if (capas) return; // con un refugio cerca no se le mueve: podría quedar del otro lado de una pared
  // el michi se coloca a la izquierda de con quien habla, para que ambos se vean
  const a = anguloDe(fx, fy), up0 = arribaLocal(fx, fy);
  for (const da of [-0.07, -0.09, 0.07, 0.09]) {
    const p = superficie(a + da), up = arribaLocal(p[0], p[1]);
    const x = p[0] + up[0] * 3, y = p[1] + up[1] * 3;
    if (!chocaGato(x, y)) { gato.x = x; gato.y = y; gato.vt = gato.vu = 0; gato.mira = [-up0[1], up0[0]]; gato.miraLocal = [da < 0 ? 1 : -1, 0]; return; }
  }
}
function abrirLista(quien, texto, opciones, foco) {
  $('aviso').classList.add('oculto'); avisoT = 0;
  lista = { quien, texto, opciones, sel: 0, foco, t0: performance.now() };
  estado = 'lista';
  $('panel').classList.remove('oculto');
  $('hud').classList.add('oculto');
  pista(''); cartel('');
  $('panel-nombre').textContent = QUIEN[quien].nombre || 'Pausa';
  $('panel-texto').textContent = texto;
  pintarLista();
}
function decirEnPanel(txt) { $('panel-texto').textContent = txt; }
function pintarLista() {
  const ops = lista.opciones();
  lista.sel = clamp(lista.sel, 0, ops.length - 1);
  const t = [];
  if (inv.hierro || inv.polvora || lista.quien === 'robot') t.push(`${inv.hierro} hierro`, `${inv.polvora} pólvora`);
  if (MUNDO === 2 && lista.quien === 'robot') t.push(`${inv.carbon || 0} carbón`, `${inv.hojas || 0} hojas`, `${inv.fibra || 0} fibra`, `${inv.papel || 0} papel`);
  if (lista.quien !== 'robot') t.push(`${inv.ramas} tablas`, `${inv.cuerda} cuerda`);
  $('panel-tienes').textContent = 'Tienes: ' + (textoTienes(lista.quien) || t.join(' · ')); // (vecinos.js)
  const esMochila = lista.quien === 'mochila';
  $('panel-tienes').classList.toggle('oculto', esMochila);
  $('panel-items').classList.toggle('oculto', !esMochila);
  if (esMochila) $('panel-items').innerHTML = htmlMochila();
  const cont = $('panel-lista');
  cont.innerHTML = '';
  ops.forEach((o, k) => {
    const d = document.createElement('button');
    d.className = 'boton' + (k === lista.sel ? ' sel' : '') + (o.ok() ? '' : ' no');
    d.innerHTML = '<span class="bn"></span><span class="bc"></span>';
    d.children[0].textContent = o.n; d.children[1].textContent = o.coste || '';
    if (o.color) { const m = document.createElement('i'); m.className = 'muestra'; m.style.background = o.color; d.children[0].prepend(m); } // los pigmentos muestran su color
    // 'click' y no 'pointerdown': así se puede deslizar el dedo para desplazar el menú sin elegir nada
    d.addEventListener('click', e => { e.stopPropagation(); if (!lista) return; lista.sel = k; elegirOpcion(); });
    cont.appendChild(d);
  });
  const sel = cont.children[lista.sel];
  if (sel && lista.mover) { sel.scrollIntoView({ block: 'nearest' }); lista.mover = false; }
}
function elegirOpcion() {
  if (performance.now() - lista.t0 < 450) return; // el mismo toque que abrió el menú no elige nada (el botón A queda debajo del panel)
  const o = lista.opciones()[lista.sel];
  if (!o) return;
  if (!o.ok()) { SFX.no(); if (o.motivo) decirEnPanel(o.motivo()); return; }
  o.hacer();
  if (lista) pintarLista();
}
function cerrarLista() {
  lista = null;
  $('panel').classList.add('oculto');
  if (estado === 'lista') { estado = 'juego'; $('hud').classList.remove('oculto'); }
}
// al hablar, la cámara se acerca y deja al michi y al otro personaje a la izquierda
function camaraDialogo(dt) { // en una conversación con foco (dlg.foco) la cámara se acerca y los deja sobre el cuadro de texto
  const f = dlg && dlg.foco;
  if (!f || !PLANO) return;
  const k = Math.min(1, dt * 5);
  camara.z = lerp(camara.z, 4, k);
  camara.x += difX((f[0] * 2 + gato.x) / 3, camara.x) * k;
  camara.y = lerp(camara.y, f[1] - 14 + VH * 0.2 / camara.z, k);
}
function camaraHablando(dt) {
  const f = lista && lista.foco;
  if (!f) return;
  const fx = (f[0] + gato.x) / 2, fy = (f[1] + gato.y) / 2, up = arribaLocal(fx, fy), der = [-up[1], up[0]];
  const z = lerp(camara.z, 4, Math.min(1, dt * 4));
  camara.z = z;
  const k = Math.min(1, dt * 6), dx = VW * 0.24 / z, dy = VH * 0.08 / z;
  camara.x = lerp(camara.x, fx + der[0] * dx + up[0] * dy, k);
  camara.y = lerp(camara.y, fy + der[1] * dx + up[1] * dy, k);
  girarCamara(dt, Math.atan2(up[0], -up[1]));
}

function abrirMakeomatic() {
  const op = [];
  const frases = () => nave.sinAlas ? `Las ratas se llevaron el ala de la nave. Con ${COSTE_ALAS} de hierro fabrico alas nuevas.` : MUNDO === 3 ? (nave.carga < cargaMinima() ? `Panel solar desplegado. Con ${CARGA_VARADO}% de batería seguimos el viaje.` : '¡Ya tenemos energía! ¿Seguimos el viaje?')
    : nave.rotaLibre ? 'La nave quedó destrozada por el choque. Tráeme 6 minerales de cualquier tipo y la reparo.'
    : nave.reparada < 2
    ? (MUNDO === 2 ? 'La nave quedó destrozada. Necesito hierro y carbón para repararla.' : '¡Bip bup! Tráeme hierro y lo transmuto en lo que necesites.')
    : nave.carga < 100 ? 'Nave reparada. El panel solar sigue cargando...' : '¡Todo listo, michi! ¿Despegamos?';
  abrirLista('robot', frases(), () => {
    const ops = [
      { n: 'Fabricar 2 vigas', coste: '1 hierro', ok: () => inv.hierro >= 1,
        motivo: () => 'Necesito 1 hierro para fabricar vigas.',
        hacer: () => { inv.hierro -= 1; inv.vigas += 2; SFX.comprar(); decirEnPanel('¡Transmutación completa! 2 vigas listas.'); } },
    ];
    opcionReparacionChoque(ops);
    if (MUNDO === 1) ops.push({ n: 'Fabricar 2 andamios', coste: '3 tablas', ok: () => inv.ramas >= 3, motivo: () => 'Tráeme 3 tablas: las hay en la superficie.',
      hacer: () => { inv.ramas -= 3; inv.andamios += 2; inv.sel = 'andamio'; SFX.comprar(); decirEnPanel('¡2 andamios listos! Tú me traes materiales y yo fabrico.'); } });
    opcionAlas(ops); // (alas.js)
    if (MUNDO === 2) {
      ops.push({ n: 'Hacer cuerda', coste: '2 tablas', ok: () => inv.ramas >= 2, motivo: () => 'Necesito 2 tablas. Las dan los árboles.',
        hacer: () => { inv.ramas -= 2; inv.cuerda += 1; SFX.comprar(); decirEnPanel('¡Cuerda lista!'); } });
      ops.push({ n: 'Hacer 2 andamios', coste: '2 tablas + 1 cuerda', ok: () => inv.ramas >= 2 && inv.cuerda >= 1,
        motivo: () => inv.cuerda < 1 ? 'Primero haz una cuerda.' : 'Necesito 2 tablas más.',
        hacer: () => { inv.ramas -= 2; inv.cuerda -= 1; inv.andamios += 2; inv.sel = 'andamio'; SFX.comprar(); decirEnPanel('¡2 andamios listos!'); } });
      ops.push({ n: 'Hacer fibra vegetal', coste: '2 hojas', ok: () => (inv.hojas || 0) >= 2, motivo: () => 'Necesito 2 hojas. Están bajo tierra.',
        hacer: () => { inv.hojas -= 2; inv.fibra = (inv.fibra || 0) + 1; SFX.comprar(); decirEnPanel('¡Fibra vegetal lista!'); } });
      ops.push({ n: 'Hacer papel', coste: '2 fibra vegetal', ok: () => (inv.fibra || 0) >= 2, motivo: () => 'Necesito 2 fibras vegetales. Se hacen con hojas.',
        hacer: () => { inv.fibra -= 2; inv.papel = (inv.papel || 0) + 1; SFX.comprar(); decirEnPanel('¡Una hoja de papel! Algún día servirá para dibujar un mapa espacial...'); } });
      if (nave.rotaLibre) { /* se repara con minerales cualquiera */ }
      else if (nave.reparada === 0) ops.push({ n: 'Reparar casco de la nave', coste: costeFalta(4, inv.hierro, 'hierro'), ok: () => inv.hierro >= 4,
        motivo: () => 'El casco necesita 4 hierro.',
        hacer: () => { inv.hierro -= 4; nave.reparada = 1; SFX.comprar(); decirEnPanel('¡Casco reparado! El motor necesita carbón para funcionar.'); } });
      else if (nave.reparada === 1) ops.push({ n: 'Reparar motor de la nave', coste: '3 carbón + 2 hierro', ok: () => (inv.carbon || 0) >= 3 && inv.hierro >= 2,
        motivo: () => (inv.carbon || 0) < 3 ? 'Necesito 3 carbón. Búscalo bajo tierra.' : 'Necesito 2 hierro.',
        hacer: () => { inv.carbon -= 3; inv.hierro -= 2; nave.reparada = 2; SFX.comprar(); decirEnPanel('¡Motor reparado! Pero sin mapa nos perderíamos en el espacio: tráeme 50 HOJAS y construiré un GPS.'); } });
    }
    else if (nave.rotaLibre || MUNDO === 3) { /* nada */ }
    else if (nave.reparada === 0) ops.push({ n: 'Reparar casco de la nave', coste: costeFalta(3, inv.hierro, 'hierro'), ok: () => inv.hierro >= 3,
      motivo: () => 'El casco necesita 3 hierro.',
      hacer: () => { inv.hierro -= 3; nave.reparada = 1; SFX.comprar(); decirEnPanel('¡Casco reparado! Ahora falta el motor.'); } });
    else if (nave.reparada === 1) ops.push({ n: 'Reparar motor de la nave', coste: costeFalta(3, inv.hierro, 'hierro'), ok: () => inv.hierro >= 3,
      motivo: () => 'El motor necesita 3 hierro.',
      hacer: () => { inv.hierro -= 3; nave.reparada = 2; SFX.comprar(); decirEnPanel(nave.carga >= 100 ? '¡Motor reparado y batería llena!' : '¡Motor reparado! Esperemos a que cargue el panel solar.'); } });
    ops.push({ n: 'Fabricar explosivo', coste: '1 pólvora + 1 hierro', ok: () => inv.hierro >= 1 && inv.polvora >= 1,
      motivo: () => inv.polvora < 1 ? 'Necesito pólvora. Suele estar en lo profundo.' : 'Necesito 1 hierro para la carcasa.',
      hacer: () => { inv.hierro -= 1; inv.polvora -= 1; inv.bombas += 1; SFX.comprar(); decirEnPanel(`¡Explosivo listo! Úsalo con ${tecla('X')} para romper rocas.`); } });
    opcionTorreta(ops); // (regen.js)
    opcionesMapa(ops);
    ops.push({ n: '¡Despegar!', coste: nave.sinAlas ? 'sin alas' : nave.reparada < 2 ? 'nave rota' : faltaMapa() ? 'falta el mapa' : nave.carga < cargaMinima() ? `carga ${Math.floor(nave.carga)}% de ${cargaMinima()}%` : '¡listo!',
      ok: () => !nave.sinAlas && nave.reparada >= 2 && nave.carga >= cargaMinima() && !faltaMapa() && !ratasABordo(),
      motivo: () => ratasABordo() ? '¡Hay ratas a bordo! Primero hay que echarlas.' : nave.sinAlas ? `Sin alas la nave no puede volar. Tráeme ${COSTE_ALAS} de hierro y fabrico alas nuevas.` : nave.reparada < 2 ? 'Primero hay que reparar casco y motor.' : faltaMapa() || (MUNDO === 3 ? `La nave no se mueve hasta tener ${CARGA_VARADO}% de batería.` : 'La batería solar aún no está llena. Sigue explorando mientras carga.'),
      hacer: () => { cerrarLista(); empezarDespegue(); } });
    opcionesPixeles(ops); // píxeles para construir (vecinos.js)
    ops.push({ n: 'Salir', ok: () => true, hacer: () => cerrarLista() });
    // como en Minecraft: solo aparece lo que se puede fabricar con lo que tienes, más lo de la misión en curso (con lo que falta)
    const MISION = /Reparar|alas|GPS|mapa|Mapa|Despegar|Salir|Aprender/;
    return ops.filter(o => MISION.test(o.n) || o.ok() || (o.pista && o.pista()));
  });
  lista.foco = [robot.x, robot.y];
  ponerGatoAlLado(robot.x, robot.y);
  return op;
}
function abrirMesa() {
  abrirLista('mesa', 'Aquí transformo tablas en cosas útiles.', () => [
    { n: 'Hacer cuerda', coste: '2 tablas', ok: () => inv.ramas >= 2,
      motivo: () => 'Necesito 2 tablas para sacar fibras y trenzar una cuerda.',
      hacer: () => { inv.ramas -= 2; inv.cuerda += 1; SFX.comprar(); decirEnPanel('¡Cuerda lista!'); } },
    { n: 'Hacer 2 andamios de madera', coste: '2 tablas + 1 cuerda', ok: () => inv.ramas >= 2 && inv.cuerda >= 1,
      motivo: () => inv.cuerda < 1 ? 'Primero necesito una cuerda para atar la madera.' : 'Necesito 2 tablas más.',
      hacer: () => { inv.ramas -= 2; inv.cuerda -= 1; inv.andamios += 2; inv.sel = 'andamio'; SFX.comprar(); decirEnPanel(`¡2 andamios! Ponlos con ${tecla('X')} y apílalos para subir.`); } },
    { n: 'Salir', ok: () => true, hacer: () => cerrarLista() },
  ]);
  lista.foco = [mesa.x, mesa.y];
  ponerGatoAlLado(mesa.x, mesa.y);
}
function abrirMochila() {
  abrirLista('mochila', `Toca un objeto para llevarlo en la mano y usarlo con ${tecla('X')}.`, () => [
    ...Object.entries(OBJETOS).filter(([k]) => objetoUsable(k) || inv.sel === k).map(([k, o]) => ({
      n: (inv.sel === k ? '► ' : '') + o.nombre + (o.sinCantidad ? '' : ' × ' + o.cant()), coste: inv.sel === k ? `en la mano: se usa con ${tecla('X')}` : 'tocar para llevarlo en la mano', ok: () => objetoUsable(k),
      motivo: () => `No tienes ${o.nombre.toLowerCase()}s.`,
      hacer: () => { inv.sel = k; SFX.bip(); cerrarLista(); } })),
    { n: 'Cerrar', ok: () => true, hacer: () => cerrarLista() },
  ]);
  lista.foco = [gato.x, gato.y];
}
// contenido de la mochila en el panel: iconos grandes con su cantidad
function htmlMochila() {
  const ico = (c, n, nombre) => `<span class="item"><span class="ico ${c}"></span><b>${n}</b><small>${nombre}</small></span>`;
  const m2 = MUNDO === 2, b = inv.bolsa;
  let h = '<div class="seccion">Llevas encima <small>(se pierde si mueres)</small></div><div class="items">';
  h += ico('hierro', b.hierro || 0, 'hierro') + ico('polvora', b.polvora || 0, 'pólvora');
  if (m2) h += ico('carbon', b.carbon || 0, 'carbón') + ico('hojas', b.hojas || 0, 'hojas');
  if (b.cristal || inv.cristal) h += ico('cristal', b.cristal || 0, 'cristal');
  if (b.oro || inv.oro) h += ico('oro', b.oro || 0, 'oro');
  h += ico('rama', inv.ramas, 'tablas') + ico('cuerda', inv.cuerda, 'cuerda') + htmlComida(ico) + '</div>';
  if (nave.descubierta) {
    h += '<div class="seccion">Guardado en el Make-o-matic</div><div class="items">';
    h += ico('hierro', inv.hierro, 'hierro') + ico('polvora', inv.polvora, 'pólvora');
    if (m2) h += ico('carbon', inv.carbon || 0, 'carbón') + ico('hojas', inv.hojas || 0, 'hojas') + ico('fibra', inv.fibra || 0, 'fibra') + ico('papel', inv.papel || 0, 'papel');
    if (inv.cristal) h += ico('cristal', inv.cristal, 'cristal');
    if (inv.oro) h += ico('oro', inv.oro, 'oro');
    h += htmlConstruccion(ico); // píxeles de madera, metal y vidrio, y pigmentos (vecinos.js)
    h += '</div>';
  }
  return h;
}
function abrirPausa() {
  abrirLista('pausa', 'El juego está en pausa.', () => [
    { n: 'Continuar', ok: () => true, hacer: () => cerrarLista() },
    ...(MUNDO === 3 ? [] : [{ n: 'Volver a la superficie', coste: 'pierdes la mochila', ok: () => true, hacer: () => { cerrarLista(); perderMochila(); aparecerEnBase(); aviso('De vuelta en la superficie'); } }]),
    { n: 'Sonido: ' + (sonidoOn ? 'sí' : 'no'), ok: () => true, hacer: () => { sonidoOn = !sonidoOn; } },
    { n: 'Volar con giroscopio: ' + (giroOn ? 'sí' : 'no'), coste: 'inclina el teléfono como un volante', ok: () => true, hacer: () => alternarGiro() }, // (giro.js)
    { n: 'Pantalla completa', ok: () => true, hacer: () => { const d = document.documentElement; (document.fullscreenElement ? document.exitFullscreen() : d.requestFullscreen && d.requestFullscreen().catch(() => {})); } },
  ]);
}

function actualizarHud() {
  $('b-construir').classList.toggle('oculto', !puedeConstruir()); // (editor.js)
  const set = (id, v) => { const el = $(id); if (el.textContent !== String(v)) el.textContent = v; };
  document.body.classList.toggle('mundo2', MUNDO === 2);
  document.body.classList.toggle('varado', MUNDO === 3);
  // la mochila muestra cuántos minerales llevas sin guardar (se pierden si mueres)
  let bolsa = 0;
  for (const k in MATERIALES) bolsa += inv.bolsa[k] || 0;
  set('h-bolsa', bolsa);
  $('h-bolsa').classList.toggle('oculto', !bolsa);
  if (typeof vueloActivo !== 'function' || !vueloActivo()) set('x-nombre', nombreMano());
  $('hud-der').classList.toggle('oculto', !nave.descubierta);
  set('h-carga-txt', Math.floor(nave.carga) + '%');
  $('h-carga').style.width = nave.carga + '%';
  set('h-repar', nave.reparada + '/2');
}

// ============================================================
//  MICHI
// ============================================================
function chocaGato(x, y) {
  const x0 = Math.floor(x - 3), y0 = Math.floor(y - 3);
  for (let yy = y0; yy < y0 + 6; yy++) for (let xx = x0; xx < x0 + 6; xx++) if (solidoGato(tipo(xx, yy))) return true;
  return false;
}
function medioGato() {
  const x0 = Math.floor(gato.x - 3), y0 = Math.floor(gato.y - 3);
  let agua = false, lava = false;
  for (let yy = y0 - 1; yy < y0 + 7; yy++) for (let xx = x0 - 1; xx < x0 + 7; xx++) {
    const t = tipo(xx, yy);
    if (t === LAVA) lava = true;
    if (t === AGUA && yy >= y0 && yy < y0 + 6 && xx >= x0 && xx < x0 + 6) agua = true;
  }
  return { agua, lava };
}
function tocaAndamio(x, y) {
  const x0 = Math.floor(x - 3), y0 = Math.floor(y - 3);
  for (let yy = y0; yy < y0 + 6; yy++) for (let xx = x0; xx < x0 + 6; xx++) if (tipo(xx, yy) === ANDAMIO) return true;
  return muebles.length > 0 && MUNDO !== 3 && enEscalera(x, y); // las escaleras construidas también se trepan
}
function arribaLocal(x, y) {
  if (MUNDO === 3) return arribaVarado(x, y); // la nave varada atrae hacia su casco (ratas.js)
  if (PLANO) return [0, -1]; // mundo desenrollado: siempre hacia abajo
  const dx = x - CX, dy = y - CY, l = Math.hypot(dx, dy) || 1;
  return [dx / l, dy / l];
}
// Mueve al michi en la dirección d (vector unitario). Con escalon puede subir
// pequeños desniveles de hasta 4 píxeles.
function moverDir(d, cant, escalon, up) {
  const signo = Math.sign(cant);
  let rest = Math.abs(cant);
  while (rest > 0) {
    const p = Math.min(1, rest) * signo;
    const nx = gato.x + d[0] * p, ny = gato.y + d[1] * p;
    rest -= 1;
    if (!chocaGato(nx, ny)) { gato.x = nx; gato.y = ny; continue; }
    let ok = false;
    if (escalon) for (let k = 1; k <= 4 && !ok; k++) {
      const sx = nx + up[0] * k, sy = ny + up[1] * k;
      if (!chocaGato(sx, sy) && !chocaGato(gato.x + up[0] * k, gato.y + up[1] * k)) { gato.x = sx; gato.y = sy; ok = true; }
    }
    if (!ok) return false;
  }
  return true;
}
function enSuelo(up, bajar) {
  if (chocaGato(gato.x - up[0] * 1.2, gato.y - up[1] * 1.2)) return true;
  // la parte de arriba de un andamio sirve de piso (si no estás bajando)
  if (!bajar && !tocaAndamio(gato.x, gato.y) && tocaAndamio(gato.x - up[0] * 1.5, gato.y - up[1] * 1.5)) return true;
  if (!bajar && repisaBajo(gato.x, gato.y)) return true; // de pie sobre una mesa o repisa (construccion.js)
  return false;
}

function actualizarGato(dt) {
  if (gato.vivo && sigueSentado()) return; // en una silla (construccion.js)
  desatascarGato();
  if (!gato.vivo) return;
  let ix = ent.x, iy = ent.y;
  const hayEnt = Math.hypot(ix, iy) > 0.3;
  const cavando = ent.a && !gato.noCavar && hayEnt; // solo se cava con una dirección: A sola no cava hacia abajo
  const vel = (cavando ? RAPIDEZ * 0.7 : RAPIDEZ) * (vidaLenta() ? 0.55 : 1); // sin vitalidad el michi va lento (vida.js)
  const up = arribaLocal(gato.x, gato.y), der = [-up[1], up[0]];
  if (MUNDO === 3) [ix, iy] = joystickPantalla(ix, iy, up, der); // en la nave varada la cámara no gira (ratas.js)
  // La cámara gira con el michi: "abajo" en la pantalla es siempre el centro del asteroide.
  // Por eso el joystick se lee en el marco local: derecha es derecha y arriba es arriba.
  if (hayEnt) {
    const l = Math.hypot(ix, iy);
    gato.miraLocal = [ix / l, iy / l];
    gato.mira = [der[0] * ix / l - up[0] * iy / l, der[1] * ix / l - up[1] * iy / l];
  }
  const camina = ix, sube = -iy;
  gato.enEsc = tocaAndamio(gato.x, gato.y);
  const medio = medioGato();
  if (medio.lava) { morir('lava'); return; }
  gato.enAgua = medio.agua;
  gato.suelo = enSuelo(up, sube < -0.4);
  let vt = Math.abs(camina) > 0.3 ? Math.sign(camina) * vel * Math.min(1, Math.abs(camina) * 1.3) : 0;
  let vu = gato.vu;
  if (gato.enEsc) {
    // en un andamio se sube y baja con el joystick
    vu = Math.abs(sube) > 0.4 ? Math.sign(sube) * RAPIDEZ * 0.8 : 0;
  } else {
    if (gato.enAgua) {
      // en el agua se nada: se cae lento y se puede subir
      vu = Math.abs(sube) > 0.4 ? Math.sign(sube) * 26 : Math.max(vu - GRAV * 0.25 * dt, -18);
      vt *= 0.6;
    } else vu -= GRAV * factorGravedad() * dt; // el catnip da gravedad lunar (vida.js)
    if (gato.suelo && vu < 0) vu = 0;
    vu = Math.max(vu, -120);
  }
  if (pulsado.b && (gato.suelo || gato.enEsc)) { vu = SALTO; SFX.salto(); }
  moverDir(der, vt * dt, gato.suelo || gato.enEsc, up);
  const caida = vu < 0 && sube > -0.4 && MUNDO !== 3 ? -frenoRepisa(-vu * dt) : vu * dt;
  if (!moverDir(up, caida, false, up)) {
    // en los pozos derechos de la grilla la gravedad inclinada hace resbalar por la pared
    const uq = eje4(up);
    if (!(vu < 0 && !gato.enEsc && moverDir(uq, vu * dt, false, up))) vu = 0;
  }
  gato.vt = vt; gato.vu = vu;
  gato.vx = der[0] * vt + up[0] * vu; gato.vy = der[1] * vt + up[1] * vu;
  if (PLANO) { // al dar la vuelta, la cámara se corre igual y no se nota
    if (gato.x < 0) { gato.x += W; camara.x += W; } else if (gato.x >= W) { gato.x -= W; camara.x -= W; }
    gato.y = clamp(gato.y, 4, H - 4);
  } else { gato.x = clamp(gato.x, 4, W - 4); gato.y = clamp(gato.y, 4, H - 4); }
  if (vt || (gato.enEsc && vu)) gato.anim += dt;
  gato.ang = Math.atan2(up[0], -up[1]);
  gato.rot = Math.round(gato.ang / (Math.PI / 2));

  // cavar
  gato.cavando = Math.max(0, gato.cavando - dt);
  tCavar -= dt;
  if (cavando && tCavar <= 0) {
    tCavar = vidaLenta() ? 0.6 : 0.3; // pausa entre cavadas
    gato.cavando = 0.2;
    cavarBloque(gato.x, gato.y, gato.mira, up);
  }
  gato.dirCavar = hayEnt ? gato.mira : null;
  gato.tZoom = cavando ? 1.5 : Math.max(0, (gato.tZoom || 0) - dt); // al cavar la cámara se acerca como en los menús
  if (pulsado.usar) usarObjeto();

  // ramas secas de la superficie
  for (const r of ramas) {
    if (r.activa && Math.hypot(r.x - gato.x, r.y - gato.y) < 7) {
      r.activa = false; r.t = 60; inv.ramas++; SFX.rama();
      aviso('+1 tabla', 1.2);
      if (!vistos.rama) { vistos.rama = true; setTimeout(() => aviso('Lleva las tablas a la mesa de trabajo', 3), 1300); }
    }
  }
  revelar(gato.x, gato.y, 18);
}

// lo que se puede llevar en la mano y usar con X (los materiales como hierro u hojas no son herramientas)
const OBJETOS = {
  andamio: { nombre: 'Andamio', cant: () => inv.andamios, usar: () => ponerAndamio(), aqui: () => MUNDO !== 3 },
  viga: { nombre: 'Viga', cant: () => inv.vigas, usar: () => ponerViga(), aqui: () => MUNDO !== 3 },
  bomba: { nombre: 'Explosivo', cant: () => inv.bombas, usar: () => MUNDO === 3 ? lanzarBomba() : ponerBomba() },
  laser: { nombre: 'Pistola láser', cant: () => MUNDO === 3 || inv.laser ? 1 : 0, usar: () => { if (MUNDO !== 3) gato.apunta = null; dispararLaser(); }, sinCantidad: true },
  queso: { nombre: 'Queso', cant: () => inv.queso || 0, usar: () => MUNDO === 3 ? lanzarQueso() : comerDeLaMano('queso') },
  pescado: { nombre: 'Pescado', cant: () => inv.pescado || 0, usar: () => comerDeLaMano('pescado') },
  pezCocido: { nombre: 'Pez cocinado', cant: () => inv.pezCocido || 0, usar: () => comerDeLaMano('pezCocido') },
  torreta: { nombre: 'Torreta de regeneración', cant: () => inv.torretas || 0, usar: () => ponerTorreta(), aqui: () => MUNDO !== 3 },
  leche: { nombre: 'Botella de leche', cant: () => inv.leche || 0, usar: () => comerDeLaMano('leche') },
  catnip: { nombre: 'Catnip', cant: () => inv.catnip || 0, usar: () => { if (inv.catnip > 0) { inv.catnip--; usarCatnip(); } } },
};
const objetoAqui = k => !!OBJETOS[k] && (!OBJETOS[k].aqui || OBJETOS[k].aqui());
const objetoUsable = k => objetoAqui(k) && OBJETOS[k].cant() > 0;
function comerDeLaMano(k) {
  if (!(inv[k] > 0)) return;
  inv[k]--; alimentar(COMIDAS[k].vit, COMIDAS[k].cura); SFX.comprar(); aviso(COMIDAS[k].frase, 2); // (vida.js)
}
// si lo de la mano se acabó, se toma otra cosa útil (en la nave varada primero el láser)
function asegurarMano() {
  if (objetoUsable(inv.sel)) return true;
  const orden = MUNDO === 3 ? ['laser', 'bomba', 'queso', 'pezCocido', 'pescado', 'catnip'] : ['andamio', 'viga', 'bomba', 'laser', 'pezCocido', 'pescado', 'queso', 'catnip'];
  const otro = orden.find(objetoUsable);
  if (!otro) return false;
  inv.sel = otro;
  return true;
}
function nombreMano() {
  if (!objetoAqui(inv.sel)) asegurarMano();
  const o = OBJETOS[inv.sel] || OBJETOS.andamio;
  return o.sinCantidad ? o.nombre.toLowerCase() : o.nombre.toLowerCase() + ' ' + o.cant();
}
function rocaTemblandoCerca() {
  return rocas.some(b => b.estado === 'tiembla' && Math.hypot(b.ox - gato.x, b.oy - gato.y) < 50);
}
function usarObjeto() {
  // X usa lo que el michi lleva en la mano
  if (MUNDO !== 3 && inv.vigas > 0 && inv.sel !== 'viga' && rocaTemblandoCerca()) { ponerViga(); return; }
  if (!asegurarMano()) {
    aviso(inv.ramas || inv.cuerda ? 'Fabrica andamios en la mesa de trabajo' : 'No tienes nada en la mano: junta tablas o pídele cosas al Make-o-matic', 2.5);
    SFX.no(); return;
  }
  OBJETOS[inv.sel].usar();
}

const ANCLA4 = [[0, -1], [1, 0], [0, 1], [-1, 0]];
function ponerAndamio() {
  const rot = ((gato.rot % 4) + 4) % 4, up = ANCLA4[rot], der = [-up[1], up[0]];
  const spr = SPRITES.andamio;
  let B = null;
  // ¿estoy en un andamio? entonces el nuevo va encima del último de la pila
  let base = andamios.find(a => a.rot === rot && Math.hypot(a.B[0] + up[0] * 4.5 - gato.x, a.B[1] + up[1] * 4.5 - gato.y) < 9);
  if (!base) base = andamios.find(a => a.rot === rot && Math.hypot(a.B[0] + up[0] * 10 - gato.x, a.B[1] + up[1] * 10 - gato.y) < 5);
  if (base) {
    for (let k = 0; k < 40; k++) {
      const sig = andamios.find(a => a.rot === rot && Math.abs(a.B[0] - base.B[0] - up[0] * 10) <= 2 && Math.abs(a.B[1] - base.B[1] - up[1] * 10) <= 2); // puede estar corrido 1 o 2 píxeles
      if (!sig) break;
      base = sig;
    }
    B = [base.B[0] + up[0] * 10, base.B[1] + up[1] * 10];
  }
  // ¿caben las celdas del andamio con la base en b0?
  const probar = b0 => {
    const cs = [];
    for (let sy = 0; sy < spr.length; sy++) for (let sx = 0; sx < spr[sy].length; sx++) {
      const ch = spr[sy][sx];
      if (ch === '.') continue;
      const x = b0[0] + der[0] * (sx - 3) + up[0] * (spr.length - 1 - sy), y = b0[1] + der[1] * (sx - 3) + up[1] * (spr.length - 1 - sy);
      const t = tipo(x, y);
      if (!enMundo(x, y) || (t !== TUNEL && t !== VACIO)) return null;
      cs.push([idx(x, y), ch]);
    }
    return cs.length ? cs : null;
  };
  let celdas = null;
  if (base) { // encima de la pila; si un bulto de tierra estorba, se corre un poquito
    for (const o of [0, 1, -1, 2, -2]) {
      const b0 = [B[0] + der[0] * o, B[1] + der[1] * o], cs = probar(b0);
      if (cs) { celdas = cs; B = b0; break; }
    }
  }
  else {
    // primero en el centro del bloque de la grilla; si no cabe (un pozo angosto), se corre un poco hacia los lados
    const [gx0, gy0] = MUNDO === 3 ? [gato.x, gato.y] : encajarEnGrilla(gato.x, gato.y);
    const centros = [[gx0, gy0]];
    for (const o of [1, -1, 2, -2, 3, -3, 4, -4]) centros.push([gx0 + der[0] * o, gy0 + der[1] * o], [gato.x + der[0] * o, gato.y + der[1] * o]);
    let sinSuelo = true;
    for (const [cx0, cy0] of centros) {
      const x0 = Math.floor(cx0), y0 = Math.floor(cy0);
      let b = null;
      for (let s = 0; s <= 14; s++) {
        if (solidoGato(tipo(x0 - up[0] * s, y0 - up[1] * s))) { if (s > 0) b = [x0 - up[0] * (s - 1), y0 - up[1] * (s - 1)]; break; }
      }
      if (!b) continue;
      sinSuelo = false;
      // si el fondo del pozo es redondo, el andamio se acomoda un poco más arriba
      for (let k = 0; k <= 5 && !celdas; k++) {
        const b0 = [b[0] + up[0] * k, b[1] + up[1] * k], cs = probar(b0);
        if (cs) { celdas = cs; B = b0; }
      }
      if (celdas) break;
    }
    if (sinSuelo) { aviso('Necesitas suelo firme para el andamio'); SFX.no(); return; }
  }
  if (!celdas) { aviso('No cabe el andamio: cava más espacio'); SFX.no(); return; }
  for (const [i, ch] of celdas) { T[i] = ANDAMIO; vis[i] = 1; colExtra[i] = rgb(PALETA[ch]); pintar(i); }
  andamios.push({ B, rot });
  inv.andamios--;
  SFX.viga();
  if (!vistos.andamio) { vistos.andamio = true; aviso('Sube y baja por el andamio con el joystick', 2.5); }
}

// cada 9 píxeles de mineral forman 1 unidad en la mochila
const PX_MINERAL = { [HIERRO]: 'hierro', [POLVORA]: 'polvora', [CARBON]: 'carbon', [HOJAS]: 'hojas', [CRISTAL]: 'cristal' };
const pxDe = {};
function sumarMineral(t) { const k = PX_MINERAL[t]; if (k) pxDe[k] = (pxDe[k] || 0) + 1; }
function convertirMinerales() {
  for (const k in pxDe) {
    while (pxDe[k] >= 9) {
      pxDe[k] -= 9; inv.bolsa[k] = (inv.bolsa[k] || 0) + 1;
      (k === 'hierro' ? SFX.hierro : k === 'hojas' ? SFX.rama : SFX.polvora)();
      aviso('+1 ' + MATERIALES[k], 1.2);
      if (k === 'hierro' && !vistos.hierro) { vistos.hierro = true; setTimeout(() => aviso(nave.descubierta ? '¡Hierro! Llévalo al Make-o-matic para guardarlo' : '¡Hierro! Guárdalo bien: si mueres lo pierdes', 3), 1300); }
      if (k === 'polvora' && !vistos.polvora) { vistos.polvora = true; setTimeout(() => aviso('¡Pólvora! El Make-o-matic puede hacer explosivos', 3), 1300); }
      if (k === 'cristal' && !vistos.cristal) { vistos.cristal = true; setTimeout(() => aviso('¡Cristal! Algún día el Make-o-matic sabrá transmutarlo', 3), 1300); }
    }
  }
}
function morder(bx, by, r) {
  let quitadas = 0, roca = false;
  for (let y = Math.floor(by - r); y <= by + r; y++) for (let x = Math.floor(bx - r); x <= bx + r; x++) {
    if (!enMundo(x, y) || Math.hypot(x + 0.5 - bx, y + 0.5 - by) > r) continue;
    const i = idx(x, y), t = T[i];
    if (cavable(t)) {
      sumarMineral(t);
      vis[i] = 1;
      quitarCelda(i);
      quitadas++;
      if (Math.random() < 0.08) particula(x, y, (Math.random() - 0.5) * 30, (Math.random() - 0.5) * 30, t === HIERRO ? '#d98b5a' : '#8f553b', 0.4);
    } else if (t === ROCA && vis[i]) roca = true;
  }
  if (quitadas) despertarRocas(bx, by, r);
  if (quitadas && tSonidoCavar <= 0) { SFX.cavar(); tSonidoCavar = 0.13; }
  if (roca && tAvisoRoca <= 0) {
    aviso(inv.bombas > 0 ? `Roca muy dura: usa un explosivo (${tecla('X')})` : 'Roca muy dura: necesitas explosivos');
    tAvisoRoca = 3;
  }
  convertirMinerales();
}

// ---------- minado en grilla cuadrada ----------
// el mundo se divide en bloques de 10x10 todos iguales (como Minecraft);
// los bordes tienen un poco de ruido para que los túneles no se vean de regla
const BLOQUE = 10;
function ruidoBorde(x, y) {
  let h = (x * 374761393 + y * 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16;
  return 0.4 * Math.sin(x * 0.61 + y * 0.37) + 0.3 * Math.sin(x * 0.23 - y * 0.71) + ((h & 255) / 255 - 0.5) * 0.5;
}
function bloqueDe(x, y) {
  const ix = Math.floor((x + 0.5 + ruidoBorde(y, x)) / BLOQUE), iy = Math.floor((y + 0.5 + ruidoBorde(x + 31, y + 17)) / BLOQUE);
  return (iy + 8) * 4096 + ix + 8;
}
// la dirección de los 4 ejes más parecida (los túneles van derechos por la grilla)
function eje4(v) { return Math.abs(v[0]) > Math.abs(v[1]) ? [Math.sign(v[0]), 0] : [0, Math.sign(v[1]) || 1]; }
// quita un bloque entero; devuelve cuántas celdas sacó
// centro y bordes de un bloque (para encajar objetos y construcciones en la grilla)
function geoBloque(id) {
  const ix = id % 4096 - 8, iy = Math.floor(id / 4096) - 8;
  return { x0: ix * BLOQUE, y0: iy * BLOQUE, cx: (ix + 0.5) * BLOQUE, cy: (iy + 0.5) * BLOQUE };
}
// lleva un punto al centro de su bloque, de lado (se queda a la misma altura respecto del suelo)
function encajarEnGrilla(x, y) {
  const g = geoBloque(bloqueDe(Math.floor(x), Math.floor(y))), uq = eje4(arribaLocal(x, y));
  return uq[0] === 0 ? [g.cx, y] : [x, g.cy];
}
function dibujarBloqueApuntado() {
  if (estado !== 'juego' || MUNDO === 3 || !gato.vivo || !gato.dirCavar) return;
  const up = arribaLocal(gato.x, gato.y), pts = puntosApuntados(gato.x, gato.y, gato.dirCavar, up);
  ctx.save();
  ctx.strokeStyle = '#fff1e8'; ctx.lineWidth = 0.6; ctx.globalAlpha = 0.25 + 0.15 * Math.sin(tiempo * 5);
  for (const [x, y] of pts) {
    const g = geoBloque(bloqueDe(Math.floor(x), Math.floor(y)));
    ctx.strokeRect(g.x0 + 0.3, g.y0 + 0.3, BLOQUE - 0.6, BLOQUE - 0.6);
  }
  ctx.restore();
}
function morderBloque(bx, by) {
  bx = Math.floor(bx); by = Math.floor(by);
  if (!enMundo(bx, by)) return 0;
  const id = bloqueDe(bx, by), r = BLOQUE + 4;
  let quitadas = 0, roca = false, x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
  for (let y = by - r; y <= by + r; y++) for (let x = bx - r; x <= bx + r; x++) {
    if (!enMundo(x, y)) continue;
    const i = idx(x, y), t = T[i];
    if (t === VACIO || bloqueDe(x, y) !== id) continue;
    if (cavable(t)) {
      sumarMineral(t); vis[i] = 1; quitarCelda(i); quitadas++;
      x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
      if (Math.random() < 0.08) particula(x, y, (Math.random() - 0.5) * 30, (Math.random() - 0.5) * 30, t === HIERRO ? '#d98b5a' : '#8f553b', 0.4);
    } else if (t === ROCA && vis[i]) roca = true;
  }
  // las rocas que tocan el bloque sacado se revisan: si quedaron sin apoyo, se caen
  if (quitadas) despertarRocas((x0 + x1) / 2, (y0 + y1) / 2, Math.max(x1 - x0, y1 - y0) / 2 + CAPA_FINA + 3); // también las que quedaron sobre una capa fina
  if (quitadas) limpiarMigas(x0 - 3, y0 - 3, x1 + 3, y1 + 3);
  return quitadas || (roca ? -1 : 0);
}
// los bordes con ruido dejan pedacitos de 1 píxel (puntas y repisas finas) que traban al michi: se sacan
function limpiarMigas(xa, ya, xb, yb) {
  const lleno = (x, y) => enMundo(x, y) && solidoGato(T[idx(x, y)]);
  for (let pasada = 0; pasada < 3; pasada++) {
    let cambio = false;
    for (let y = ya; y <= yb; y++) for (let x = xa; x <= xb; x++) {
      if (!enMundo(x, y)) continue;
      const i = idx(x, y);
      if (!cavable(T[i])) continue;
      const fina = (!lleno(x, y - 1) && !lleno(x, y + 1)) || (!lleno(x - 1, y) && !lleno(x + 1, y));
      if (!fina) continue;
      sumarMineral(T[i]); vis[i] = 1; quitarCelda(i); cambio = true;
    }
    if (!cambio) break;
  }
}
// el bloque de enfrente que todavía tenga tierra (a la altura del cuerpo y de la cabeza)
function tieneTierra(x, y) {
  x = Math.floor(x); y = Math.floor(y);
  if (!enMundo(x, y)) return false;
  const id = bloqueDe(x, y), r = BLOQUE + 4;
  for (let yy = y - r; yy <= y + r; yy += 1) for (let xx = x - r; xx <= x + r; xx += 1)
    if (enMundo(xx, yy) && cavable(T[idx(xx, yy)]) && bloqueDe(xx, yy) === id) return true;
  return false;
}
function puntosApuntados(gx, gy, a, up) {
  const aq = eje4(a), uq = eje4(up), vertical = aq[0] === uq[0] && aq[1] === uq[1] || aq[0] === -uq[0] && aq[1] === -uq[1];
  for (const d of [4, 9, 13]) {
    const pts = [], vistos = new Set();
    for (const h of vertical ? [0] : [-2, 2.5]) {
      const x = gx + aq[0] * d + uq[0] * h, y = gy + aq[1] * d + uq[1] * h;
      if (!enMundo(Math.floor(x), Math.floor(y))) continue;
      const id = bloqueDe(Math.floor(x), Math.floor(y));
      if (vistos.has(id)) continue;
      vistos.add(id);
      if (tieneTierra(x, y)) pts.push([x, y]);
    }
    if (pts.length) return pts;
  }
  return [];
}
function cavarBloque(gx, gy, a, up) {
  let total = 0, roca = false;
  for (const [x, y] of puntosApuntados(gx, gy, a, up)) { const q = morderBloque(x, y); if (q > 0) total += q; else if (q < 0) roca = true; }
  if (!total) { const q = morderBloque(gx + a[0] * 6, gy + a[1] * 6); if (q < 0) roca = true; }
  // al cavar hacia abajo el michi se acomoda al centro del pozo para caber
  const aq = eje4(a), uq = eje4(up);
  if (aq[0] === -uq[0] && aq[1] === -uq[1]) {
    const bx = Math.floor(gx - uq[0] * 7), by = Math.floor(gy - uq[1] * 7);
    if (enMundo(bx, by)) {
      const g = geoBloque(bloqueDe(bx, by)), der = [-up[1], up[0]];
      const lado = uq[0] === 0 ? [g.cx - gx, 0] : [0, g.cy - gy];
      const off = lado[0] * der[0] + lado[1] * der[1];
      if (Math.abs(off) > 0.5) moverDir(der, clamp(off, -2.5, 2.5), true, up);
    }
  }
  if (total) { despertarRocas(gx + a[0] * 9, gy + a[1] * 9, BLOQUE); if (tSonidoCavar <= 0) { SFX.cavar(); tSonidoCavar = 0.13; } }
  if (!total && roca && tAvisoRoca <= 0) {
    aviso(inv.bombas > 0 ? `Roca muy dura: usa un explosivo (${tecla('X')})` : 'Roca muy dura: necesitas explosivos');
    tAvisoRoca = 3;
  }
  convertirMinerales();
}

function despertarRocas(cx, cy, r) {
  for (const b of rocas) {
    if (!b.estable) continue;
    if (cx + r < b.ox + b.minx - 2 || cx - r > b.ox + b.maxx + 2 || cy + r < b.oy + b.miny - 2 || cy - r > b.oy + b.maxy + 2) continue;
    b.estable = false;
  }
}
function revelar(cx, cy, r) {
  for (let y = Math.floor(cy - r); y <= cy + r; y++) for (let x = Math.floor(cx - r); x <= cx + r; x++) {
    if (!enMundo(x, y)) continue;
    const i = idx(x, y);
    if (vis[i]) continue;
    if ((x - cx) ** 2 + (y - cy) ** 2 > r * r) continue;
    vis[i] = 1;
    if (T[i] !== VACIO) pintar(i);
  }
}

function ponerViga() {
  if (inv.vigas <= 0) {
    aviso(nave.descubierta ? 'No tienes vigas: fabrícalas con el Make-o-matic' : 'No tienes vigas todavía', 2.5); SFX.no(); return;
  }
  // dirección "arriba" en 4 direcciones
  const rot = ((gato.rot % 4) + 4) % 4;
  const up = [[0, -1], [1, 0], [0, 1], [-1, 0]][rot];
  const perp = [up[1], -up[0]];
  const [gx0, gy0] = MUNDO === 3 ? [gato.x, gato.y] : encajarEnGrilla(gato.x, gato.y);
  const x0 = Math.floor(gx0), y0 = Math.floor(gy0);
  // buscar techo
  let techo = -1;
  for (let s = 1; s <= 44; s++) {
    const t = tipo(x0 + up[0] * s, y0 + up[1] * s);
    if (t === VACIO) break;
    if (solidoRoca(t) && t !== VIGA) { techo = s; break; }
  }
  if (techo < 0) { aviso('Aquí no hay techo que sostener'); SFX.no(); return; }
  let suelo = 0;
  for (let s = 0; s <= 12; s++) {
    const t = tipo(x0 - up[0] * s, y0 - up[1] * s);
    if (solidoGato(t)) { suelo = s; break; }
    suelo = s;
  }
  let puestas = 0;
  for (let s = -suelo + 1; s < techo; s++) for (const p of [-1, 0, 1]) {
    const x = x0 + up[0] * s + perp[0] * p, y = y0 + up[1] * s + perp[1] * p;
    if (!enMundo(x, y)) continue;
    const i = idx(x, y);
    if (T[i] !== TUNEL) continue;
    const k = s + suelo;
    if (p === 0 && k % 3 !== 0) continue;
    T[i] = VIGA; vis[i] = 1;
    colExtra[i] = rgb(p === -1 ? '#b3a6d6' : p === 1 ? '#7d6fa0' : '#9d8fc0');
    pintar(i); puestas++;
  }
  if (!puestas) { aviso('No cabe una viga aquí'); SFX.no(); return; }
  inv.vigas--;
  SFX.viga();
}

function ponerBomba() {
  if (inv.bombas <= 0) { aviso('No tienes explosivos'); SFX.no(); return; }
  inv.bombas--;
  const [bx, by] = MUNDO === 3 ? [gato.x, gato.y] : encajarEnGrilla(gato.x, gato.y);
  bombas.push({ x: bx, y: by, t: 2.5 });
  aviso('¡Explosivo encendido! ¡Aléjate!', 1.6);
  tono(1200, 0.05);
}
function explotar(bx, by, r) {
  SFX.boom();
  camara.temblor = 0.5;
  const rotas = new Set(), sueltas = [];
  explosionConstruccion(bx, by, r); // paredes, fachadas y objetos (construccion.js)
  for (let y = Math.floor(by - r); y <= by + r; y++) for (let x = Math.floor(bx - r); x <= bx + r; x++) {
    if (!enMundo(x, y) || Math.hypot(x - bx, y - by) > r) continue;
    const i = idx(x, y), t = T[i];
    vis[i] = 1;
    if (t === NAVE || t === NUCLEO) { pintar(i); continue; }
    if (t === ROCA) { rotas.add(bid[i]); continue; }
    if (PX_MINERAL[t]) sueltas.push([x, y, PX_MINERAL[t]]);
    if (t >= TIERRA) quitarCelda(i); else pintar(i);
  }
  pepitasDeExplosion(sueltas, bx, by); // los minerales sobreviven a la explosión como pepitas (ratas.js)
  explosionRatas(bx, by, r);
  explosionBichos(bx, by, r); // cucatrucas y ratas del naufragio también mueren (cucas.js)
  if (MUNDO === 3) bombaABarco(bx, by, r); // un explosivo le hace mucho más daño al barco que el láser (espacio.js)
  despertarRocas(bx, by, r);
  for (const id of rotas) {
    const b = rocas[id - 1];
    if (!b || b.estado === 'rota') continue;
    for (const [dx, dy] of b.celdas) {
      const x = b.ox + dx, y = b.oy + dy;
      if (enMundo(x, y) && bid[idx(x, y)] === id) quitarCelda(idx(x, y));
      if (Math.random() < 0.15) particula(x, y, (x - bx) * 6, (y - by) * 6, '#a9aaaf', 0.8);
    }
    b.estado = 'rota';
  }
  for (let k = 0; k < 40; k++) {
    const a = Math.random() * Math.PI * 2, v = 20 + Math.random() * 80;
    particula(bx, by, Math.cos(a) * v, Math.sin(a) * v, ['#ffec27', '#ffa300', '#ff004d', '#fff'][k % 4], 0.6);
  }
  if (gato.vivo && Math.hypot(gato.x - bx, gato.y - by) < r + 3) morir('boom');
}

function perderMochila() {
  const p = inv.bolsa;
  let habia = 0;
  for (const k in MATERIALES) { habia += p[k] || 0; p[k] = 0; }
  inv.pxHierro = inv.pxPolvora = inv.pxCarbon = inv.pxHojas = 0;
  for (const k in pxDe) pxDe[k] = 0;
  return habia;
}
function morir(causa) {
  if (!gato.vivo) return;
  gato.vivo = false; gato.visible = false;
  SFX.muerte();
  for (let k = 0; k < 25; k++) particula(gato.x, gato.y, (Math.random() - 0.5) * 60, (Math.random() - 0.5) * 60, k % 5 ? '#000' : '#ffec27', 1);
  const habia = perderMochila();
  estado = 'muerto'; muerteT = 2.4;
  inv.salud = 0;
  if (prepararReinicio(causa)) return; // (cucas.js) sin vida: vuelves al último planeta y pierdes lo avanzado
  aviso((causa === 'boom' ? '¡Boom! El explosivo te alcanzó.' : causa === 'lava' ? '¡Te quemaste con la lava!' : causa === 'hambre' ? '¡El michi se desmayó de hambre!' : causa === 'asteroide' ? '¡Un asteroide acabó con el michi!' : causa === 'cucas' ? '¡Las cucatrucas te vencieron!' : '¡Aplastado por una roca!') + (habia ? ' Perdiste tu mochila.' : ''), 3);
}
function aparecerEnBase() { aparecerEnCasa(); }

function cercaRobot() { return nave.descubierta && Math.hypot(gato.x - robot.x, gato.y - robot.y) < 14; }
function cercaNave() {
  return gato.x > nave.x0 - 9 && gato.x < nave.x0 + nave.w + 9 && gato.y > nave.y0 - 9 && gato.y < nave.y0 + nave.h + 9;
}
function interactivo() {
  if (gato.sentado) return 'mueble';
  if (cercaRobot()) return 'robot';
  if (MUNDO === 2 && cercaVecino()) return cercaVecino(); // Constructo Cat o Picto-Miau (vecinos.js)
  if (muebleCerca()) return 'mueble'; // (construccion.js)
  if (MUNDO === 1 && cercaMesa()) return 'mesa';
  if (MUNDO === 2 && arbolCerca()) return 'arbol';
  if (MUNDO === 3 && cercaCofre()) return 'cofre';
  if (MUNDO === 3 && cercaComerciante()) return 'comerciante';
  if (MUNDO !== 3 && cercaNaufragio()) return 'naufragio'; // (espacio.js)
  if (MUNDO !== 3 && cercaMadera()) return 'madera';
  if (MUNDO !== 3 && cercaTorreta()) return 'torreta'; // (regen.js)
  if (MUNDO === 1 && inv.vitOn && cercaCasa()) return 'sillon';
  return null;
}
function cartel(txt) {
  const el = $('cartel');
  if (!txt) { el.classList.add('oculto'); return; }
  if (el.textContent !== txt) el.textContent = txt;
  el.classList.remove('oculto');
}
function cambiarObjeto() {
  const ks = Object.keys(OBJETOS).filter(objetoUsable);
  if (!ks.length) return;
  inv.sel = ks[(ks.indexOf(inv.sel) + 1) % ks.length];
  SFX.bip();
}
function cercaMesa() { return Math.hypot(gato.x - mesa.x, gato.y - (mesa.y - 4)) < 14; }
function cercaCasa() { return Math.hypot(gato.x - (casa.x - 8), gato.y - casa.y) < 16; }

const MATERIALES = { hierro: 'hierro', polvora: 'pólvora', carbon: 'carbón', hojas: 'hojas', cristal: 'cristal', oro: 'oro' };
function guardarMochila(donde) {
  const p = inv.bolsa, partes = [];
  for (const k in MATERIALES) if (p[k]) { partes.push(`${p[k]} ${MATERIALES[k]}`); inv[k] = (inv[k] || 0) + p[k]; p[k] = 0; }
  if (!partes.length) return;
  aviso(`Guardado en ${donde}: ${partes.join(' y ')}`);
  SFX.guardar();
  guardarPartida();
}

function descubrirNave() {
  nave.descubierta = true;
  // el panel solar y el Make-o-matic suben a la superficie (ver ANG_ROBOT)
  decir([
    ['michi', '¡¿Una nave espacial?! ¡Estaba enterrada aquí todo este tiempo!'],
    ['robot', '¡Bip bup! ¡Un michi! Soy el MAKE-O-MATIC, el asistente de esta nave.'],
    ['robot', 'La nave está estropeada y sin energía. Subiré a la superficie a desplegar el panel solar: se cargará poco a poco.'],
    ['robot', 'Me quedaré junto al panel. Tráeme ahí el HIERRO que encuentres: yo lo guardo y lo transmuto en piezas para la nave... ¡y en VIGAS!'],
    ['robot', 'Cuidado: las rocas caen hacia el centro del asteroide. Primero tiemblan y luego ¡CRASH! Sostenlas con vigas.'],
    ['robot', 'Si una roca te aplasta pierdes todo lo que llevas en la mochila. Solo está a salvo lo que me entregues a mí.'],
    ['robot', 'Estamos muy al fondo, junto al núcleo. Toma: te fabriqué 50 ANDAMIOS para que puedas subir.'],
    ['robot', `Ponlos con ${tecla('X')} y apílalos. Cuando se acaben, tráeme materiales y yo los fabrico por ti: con tablas hago andamios y con hierro, vigas.`],
    ['michi', 'Con esta nave podré buscar comida por todo el universo... ¡manos a la obra!'],
  ], () => aviso('El Make-o-matic te espera en la superficie, junto al panel solar', 3.5));
  inv.andamios += 50; inv.sel = 'andamio';
}

// ============================================================
//  ROCAS
// ============================================================
function actualizarRocas(dt) {
  tRevisarRocas -= dt;
  const revisar = tRevisarRocas <= 0;
  if (revisar) tRevisarRocas = 0.15;
  for (const b of rocas) {
    if (b.estado === 'quieta' && revisar && !b.estable) {
      if (!rocaApoyada(b)) {
        b.estado = 'tiembla'; b.t = 1.6;
        b.vista = b.celdas.some(([dx, dy]) => enMundo(b.ox + dx, b.oy + dy) && vis[idx(b.ox + dx, b.oy + dy)]);
        repintarRoca(b);
        const cerca = Math.hypot(b.ox - gato.x, b.oy - gato.y) < 90;
        if (cerca) {
          SFX.temblor();
          if (!vistos.temblor) { vistos.temblor = true; aviso('¡Esa roca tiembla! ¡Va a caer!', 2.5); }
        }
      }
    } else if (b.estado === 'tiembla') {
      b.t -= dt;
      if (rocaApoyada(b)) { b.estado = 'quieta'; repintarRoca(b); continue; }
      if (b.t <= 0) { despegarRocaDelSuelo(b); b.estado = 'cae'; b.v = 10; b.acc = 0; }
    } else if (b.estado === 'cae') {
      b.v = Math.min(b.v + 160 * dt, 130);
      b.acc += b.v * dt;
      while (b.acc >= 1) {
        b.acc -= 1;
        const d = dirCaida(b);
        let paso = null;
        if (d) {
          const opciones = [d];
          const r1 = [Math.sign(d[0] - d[1]), Math.sign(d[0] + d[1])], r2 = [Math.sign(d[0] + d[1]), Math.sign(d[1] - d[0])];
          if (Math.random() < 0.5) opciones.push(r1, r2); else opciones.push(r2, r1);
          for (const o of opciones) {
            const blandas = rocaPuedeAvanzar(b, o);
            if (blandas) { for (const i of blandas) quitarCelda(i); paso = o; break; }
          }
        }
        if (!paso) { aterrizar(b); break; }
        b.ox += paso[0]; b.oy += paso[1];
        if (gato.vivo && aplastaGato(b)) morir('roca');
      }
    }
  }
}
function aplastaGato(b) {
  // mismas celdas que usa chocaGato, para que una roca nunca quede encajada en el michi sin aplastarlo
  const x0 = Math.floor(gato.x - 3), y0 = Math.floor(gato.y - 3);
  if (b.ox + b.maxx < x0 || b.ox + b.minx > x0 + 5 || b.oy + b.maxy < y0 || b.oy + b.miny > y0 + 5) return false;
  for (const [dx, dy] of b.celdas) {
    const x = b.ox + dx, y = b.oy + dy;
    if (x >= x0 && x <= x0 + 5 && y >= y0 && y <= y0 + 5) return true;
  }
  return false;
}
// si algo sólido quedó encima del michi (una roca, el andamio, etc.), se le busca el hueco libre más cercano
function desatascarGato() {
  if (!chocaGato(gato.x, gato.y)) return;
  for (let rr = 1; rr <= 8; rr++) {
    for (let k = 0; k < 16; k++) {
      const a = k / 16 * Math.PI * 2, x = gato.x + Math.cos(a) * rr, y = gato.y + Math.sin(a) * rr;
      if (!chocaGato(x, y)) { gato.x = x; gato.y = y; gato.vt = gato.vu = 0; return; }
    }
  }
  morir('roca'); // sin ningún hueco: quedó aplastado
}
function aterrizar(b) {
  b.estado = 'quieta';
  estamparRoca(b);
  // si quedó encajada sin poder caer más, no vuelve a temblar hasta que caves cerca
  b.estable = !rocaApoyada(b);
  const d = Math.hypot(b.ox - gato.x, b.oy - gato.y);
  if (d < 120) { SFX.golpe(); camara.temblor = Math.max(camara.temblor, 0.35); }
  for (let k = 0; k < 10; k++) particula(b.ox + b.cmx, b.oy + b.cmy, (Math.random() - 0.5) * 50, (Math.random() - 0.5) * 50, '#8a8b91', 0.6);
  tRevisarRocas = 0.3;
}

// ============================================================
//  PARTÍCULAS Y BOMBAS
// ============================================================
function particula(x, y, vx, vy, c, t) { if (particulas.length < 400) particulas.push({ x, y, vx, vy, c, t, t0: t }); }
function actualizarParticulas(dt) {
  for (const p of particulas) {
    const up = arribaLocal(p.x, p.y);
    p.vx -= up[0] * 60 * dt; p.vy -= up[1] * 60 * dt;
    p.x += p.vx * dt; p.y += p.vy * dt; p.t -= dt;
  }
  particulas = particulas.filter(p => p.t > 0);
}
function actualizarBombas(dt) {
  for (const b of bombas) {
    b.t -= dt;
    if (Math.random() < 0.5) particula(b.x + 1, b.y - 5, (Math.random() - 0.5) * 10, -15, '#ffec27', 0.25);
    if (b.t <= 0) explotar(b.x, b.y, 13);
  }
  bombas = bombas.filter(b => b.t > 0);
}

// ============================================================
//  FLUJO DEL JUEGO
// ============================================================
function irAPortada() {
  estado = 'portada';
  $('portada').classList.remove('oculto');
  $('hud').classList.add('oculto');
  pista('');
}
function empezar() {
  if (estado !== 'portada' && estado !== 'final') return;
  MUNDO = 1;
  activarAudio();
  corteT = 0;
  $('portada').classList.add('oculto');
  $('final').classList.add('oculto');
  nuevaPartida();
  camara.x = CX; camara.y = CY + 40; camara.z = 0.4; camara.ang = 0;
  estado = 'intro';
  decir([
    ['michi', 'Este es Michi. Vive solito en un asteroide perdido en el espacio.'],
    ['michi', 'Hoy tiene muchísima hambre... ¡y en la superficie no hay nada que comer!'],
    ['michi', 'Quizás haya algo bajo tierra... pero los michis de asteroide no saben trepar paredes.'],
    ['michi', 'Primero juntaré ramitas para sacar tablas y en mi mesa de trabajo haré andamios para poder salir de los pozos. ¡A escarbar!'],
  ], () => { estado = 'introEspera'; });
}

function empezarDespegue() {
  if (MUNDO === 3) { despegarVarado(); return; } // desde la nave varada (ratas.js)
  if (mapa.listo) { iniciarVueloLibre(); return; } // con mapa se viaja libremente entre lugares conocidos
  if (MUNDO === 1) { iniciarVuelo(); return; } // desde el asteroide la nave se pilota (capitulo2.js)
  estado = 'despegue';
  pista('');
  gato.visible = false;
  for (let y = 0; y < nave.h; y++) for (let x = 0; x < nave.w; x++) {
    const i = idx(nave.x0 + x, nave.y0 + y);
    if (T[i] === NAVE) quitarCelda(i);
  }
  despegue = { x: nave.x0 + nave.w / 2, y: nave.y0 + nave.h / 2, v: 0, t: 0 };
  $('hud').classList.add('oculto');
  SFX.motor();
  aviso('¡3, 2, 1... DESPEGUE!', 2.5);
}
function actualizarDespegue(dt) {
  const d = despegue;
  d.t += dt;
  if (d.t > 1) {
    d.v = Math.min(d.v + 90 * dt, 160);
    d.y -= d.v * dt;
    // la nave abre su camino a través del asteroide
    for (let y = Math.floor(d.y - 14); y <= d.y + 4; y++) for (let x = Math.floor(d.x - 11); x <= d.x + 11; x++) {
      if (!enMundo(x, y)) continue;
      const i = idx(x, y);
      if (Math.hypot(x - d.x, (y - d.y) * 0.8) > 11) continue;
      vis[i] = 1;
      if (T[i] === ROCA) {
        const b = rocas[bid[i] - 1];
        if (b && b.estado !== 'rota') { for (const [dx, dy] of b.celdas) { const xx = b.ox + dx, yy = b.oy + dy; if (enMundo(xx, yy) && bid[idx(xx, yy)] === b.id) quitarCelda(idx(xx, yy)); } b.estado = 'rota'; }
      } else if (T[i] >= TIERRA && T[i] !== NUCLEO) quitarCelda(i); else pintar(i);
    }
  }
  camara.temblor = d.t < 4 ? 0.15 : 0;
  for (let k = 0; k < 3; k++) particula(d.x + (Math.random() - 0.5) * 8, d.y + 12, (Math.random() - 0.5) * 20, 40 + Math.random() * 40, ['#ffec27', '#ffa300', '#ff004d'][k], 0.5);
  if (d.y < -80 && !d.fin) {
    d.fin = true;
    if (MUNDO === 1) { setTimeout(iniciarVuelo, 900); return; }
    setTimeout(() => {
      estado = 'final';
      $('final').classList.remove('oculto');
      $('hud').classList.add('oculto');
      pintarMapa();
      $('final').querySelector('h1').textContent = '¡La nave despega del planeta verde!';
      $('final').querySelector('p').textContent = 'Michi y el Make-o-matic siguen su viaje por el espacio.';
      $('final').querySelector('.peq').textContent = 'Continuará...';
    }, 1200);
  }
}
function pintarMapa() {
  const mundos = [
    ['Asteroide hogar', '#8f553b', '✓ explorado'],
    MUNDO >= 2 ? ['Planeta verde', '#00e436', '✓ explorado'] : ['???', '#29adff', 'por descubrir'],
    ['???', '#ffa300', 'por descubrir'],
  ];
  $('mapa').innerHTML = mundos.map(([n, c, e]) => `<div class="mundo"><i style="background:${c}"></i>${n}<br><small>${e}</small></div>`).join('');
}

function girarCamara(dt, objetivo, rapidez = 6) {
  const d = ((objetivo - camara.ang + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
  camara.ang += d * Math.min(1, dt * rapidez);
}
function seguirCamara(dt, x, y) {
  if (MUNDO === 3) { camaraVarado(dt); return; } // en la nave varada la cámara queda quieta (ratas.js)
  // la cámara siempre sigue al michi y gira para que el centro quede abajo
  const k = Math.min(1, dt * 12);
  camara.x = lerp(camara.x, x, k); camara.y = lerp(camara.y, y, k);
  camara.z = lerp(camara.z, gato.tZoom > 0 ? ZOOM_CAVAR : ZOOM, Math.min(1, dt * 3));
  const up = arribaLocal(x, y);
  girarCamara(dt, Math.atan2(up[0], -up[1]));
}
let tactilVisible = null;
function actualizar(dt) {
  tiempo += dt;
  leerEntrada();
  // los controles táctiles se ocultan en diálogos y menús (ahí se toca directamente)
  const verTactil = usaTactil && ['juego', 'muerto', 'introEspera', 'corte', 'vuelo'].includes(estado);
  if (verTactil !== tactilVisible) {
    tactilVisible = verTactil;
    $('tactil').classList.toggle('oculto', !verTactil);
    if (!verTactil) { for (const k of ['a', 'b', 'usar', 'menu', 'pausa']) tactil[k] = false; tactil.x = tactil.y = 0; stickId = null; stickPomo.style.transform = ''; }
  }
  if (pulsado.a || pulsado.menu) activarAudio();
  if (avisoT > 0) { avisoT -= dt; if (avisoT <= 0) $('aviso').classList.add('oculto'); }
  tSonidoCavar -= dt; tAvisoRoca -= dt;
  actualizarVida(dt);
  if (nave.descubierta && nave.carga < 100 && estado !== 'despegue' && !vuelo) { // volando, la energía es la del viaje (no se carga aparte)
    const antes = Math.floor(nave.carga);
    nave.carga = Math.min(100, nave.carga + dt * 100 / 120);
    if (estado === 'lista' && Math.floor(nave.carga) !== antes) pintarLista();
    if (nave.carga >= 100 && antes < 100) aviso('¡Batería solar al 100%!', 2.5);
  }

  switch (estado) {
    case 'portada':
      if (pulsado.b && hayGuardado()) { continuarGuardado(); return; }
      if (pulsado.a || pulsado.b || pulsado.menu) empezar();
      return;
    case 'dialogo':
      camaraDialogo(dt);
      if (eligeDialogo()) {
        const der = ent.x > 0.5, izq = ent.x < -0.5, paso = (der && !dlg.lado) || pulsado.abajo ? 1 : (izq && !dlg.lado) || pulsado.arriba ? -1 : 0;
        dlg.lado = der || izq;
        if (paso) { dlg.sel = (dlg.sel + paso + dlg.opciones.length) % dlg.opciones.length; SFX.bip(); pintarOpcionesDialogo(); }
        if (pulsado.ok) elegirDialogo(dlg.sel); else if (pulsado.b) elegirDialogo(dlg.opciones.length - 1); // la última es despedirse
        return;
      }
      if (pulsado.ok || pulsado.b) avanzarDialogo();
      return;
    case 'lista':
      camaraHablando(dt);
      if (pulsado.arriba) { lista.sel--; lista.mover = true; SFX.bip(); pintarLista(); }
      if (pulsado.abajo) { lista.sel++; lista.mover = true; SFX.bip(); pintarLista(); }
      if (pulsado.ok) elegirOpcion();
      else if (pulsado.b || pulsado.pausa) cerrarLista();
      return;
    case 'introEspera':
      pista(`Pulsa ${tecla('A')} para escarbar`);
      if (pulsado.a) { estado = 'corte'; corteT = 0; pista(''); SFX.cavar(); }
      return;
    case 'corte': {
      corteT += dt;
      const k = clamp(corteT / 1.4, 0, 1), e = k * k * (3 - 2 * k);
      camara.z = lerp(0.4, ZOOM, e);
      camara.x = lerp(CX, gato.x, e); camara.y = lerp(CY + 40, gato.y, e);
      if (k >= 1) {
        estado = 'juego';
        $('hud').classList.remove('oculto');
        aviso(`Mantén ${tecla('A')} + dirección para cavar · ${tecla('B')} salta`, 3.5);
      }
      return;
    }
    case 'muerto':
      muerteT -= dt;
      seguirCamara(dt, gato.x, gato.y);
      actualizarRocas(dt); actualizarParticulas(dt); actualizarBombas(dt); actualizarPepitas(dt);
      if (MUNDO === 2) { actualizarAgua(dt); actualizarPeces(dt); }
      if (MUNDO === 3) actualizarVarado(dt);
      if (muerteT <= 0) { if (reiniciarTrasCucas()) break; aparecerEnBase(); estado = 'juego'; trasRevivir(); } // (cucas.js)
      break;
    case 'vuelo':
      if (pulsado.pausa && mapa.gps) { abrirGps(); return; } // en vuelo, II abre el mapa
      actualizarVuelo(dt);
      return;
    case 'editor':
      actualizarEditor(dt); // (editor.js)
      break;
    case 'gps':
      actualizarGps(dt);
      return;
    case 'durmiendo':
      actualizarSueno(dt);
      break;
    case 'despegue':
      actualizarDespegue(dt); actualizarParticulas(dt);
      camara.z = lerp(camara.z, PLANO ? ZOOM_CAMBIO : 1, Math.min(1, dt * 1.5));
      girarCamara(dt, 0, 2);
      camara.x = lerp(camara.x, despegue.x, Math.min(1, dt * 3));
      camara.y = lerp(camara.y, Math.max(despegue.y, CY - 120), Math.min(1, dt * 3));
      return;
    case 'final':
      if (pulsado.a) { $('final').classList.add('oculto'); empezar(); }
      return;
    case 'juego': {
      if (pulsado.pausa) { abrirPausa(); return; }
      const cerca = interactivo();
      const textos = { robot: 'hablar con el Make-o-matic', mesa: 'usar la mesa de trabajo', arbol: 'sacar tablas del árbol', cofre: 'abrir el cofre', comerciante: 'hablar con el comerciante', sillon: 'dormir en el sillón', naufragio: 'abrir el cofre del naufragio', madera: 'sacar tablas del naufragio', constructo: 'hablar con Constructo Cat', picto: 'hablar con Picto-Miau', mueble: textoMueble(), torreta: torretaAqui() && torretaAqui().activa ? 'apagar la torreta' : 'encender la torreta' };
      if (porColocar && colocarDeMochila()) return; // (recoger.js)
      const recoger = actualizarRecoger(dt, cerca);
      cartel(cerca ? `${tecla('A')}: ${textos[cerca]}${recoger}` : recoger);
      if (cerca && (pulsado.a || pulsado.menu)) {
        if (cerca === 'arbol') recogerArbol();
        else if (cerca === 'cofre') abrirCofre();
        else if (cerca === 'naufragio') abrirNaufragio();
        else if (cerca === 'madera') recogerMadera();
        else if (cerca === 'torreta') alternarTorreta();
        else if (cerca === 'mueble') { usarMueble(); if (estado !== 'juego') break; }
        else if (cerca === 'constructo' || cerca === 'picto') { cartel(''); hablarVecino(cerca); break; }
        else if (cerca === 'comerciante') { cartel(''); abrirComerciante(); break; }
        else if (cerca === 'sillon') { cartel(''); dormir(); break; }
        else { cartel(''); cerca === 'robot' ? abrirMakeomatic() : abrirMesa(); break; }
      }
      if (pulsado.menu) { abrirMochila(); break; }
      if (pulsado.cambiar) cambiarObjeto();
      gato.noCavar = !!cerca;
      actualizarGato(dt);
      seguirCamara(dt, gato.x, gato.y);
      for (const r of ramas) if (!r.activa && (r.t -= dt) <= 0) r.activa = true; // vuelven a crecer
      actualizarRocas(dt);
      actualizarBombas(dt);
      actualizarParticulas(dt);
      actualizarPepitas(dt);
      if (MUNDO !== 3) { tLaser -= dt; actualizarLaseres(dt); actualizarCucas(dt); } // (cucas.js)
      actualizarComidasSueltas(dt); // (mano.js)
      actualizarConstruccion(dt); // (construccion.js)
      if (avisoVecinos(dt)) break; // (vecinos.js)
      actualizarClima(dt); // día y noche, tormentas, remolinos (ambiente.js) // la pistola láser también sirve fuera de la nave
      if (MUNDO === 2) { actualizarAgua(dt); actualizarPeces(dt); if (estado !== 'juego') break; }
      if (MUNDO === 3) { actualizarVarado(dt); if (estado !== 'juego') break; }
      const enNave = cercaRobot();
      if (!nave.descubierta && cercaNave() && estado === 'juego') { descubrirNave(); break; }
      if (enNave) guardarMochila('el Make-o-matic');
      tPista -= dt;
      if (tPista <= 0 && estado === 'juego') { tPista = 0.25; pista(textoPista(enNave)); }
      break;
    }
  }
  actualizarHud();
}
function textoPista(enNave) {
  if (interactivo()) return '';
  if (MUNDO === 2) return textoPista2();
  if (MUNDO === 3) return textoPistaVarado();
  const temblando = rocas.find(b => b.estado === 'tiembla' && Math.hypot(b.ox - gato.x, b.oy - gato.y) < 50);
  if (temblando) return inv.vigas > 0 ? `¡Pon una viga con ${tecla('X')} o aléjate!` : '¡Aléjate de la roca!';
  if (!inv.andamios && !vistos.andamio && gato.y < CY - R + 14) return inv.ramas >= 4 ? 'Ve a la mesa de trabajo a hacer cuerda y andamios' : 'Junta ramitas por la superficie: dan tablas';
  if (!nave.descubierta && !inv.hierro && !inv.bolsa.hierro) return `Mantén ${tecla('A')} + dirección para cavar · ${tecla('B')} salta`;
  if (nave.sinAlas) return `Junta ${COSTE_ALAS} de hierro: el Make-o-matic hará alas nuevas`;
  if (nave.reparada >= 2 && nave.carga >= 100) return '¡La nave está lista! Ve al Make-o-matic para despegar';
  if (nave.descubierta && (inv.bolsa.hierro || inv.bolsa.polvora)) return 'Lleva lo que encontraste al Make-o-matic (superficie)';
  return '';
}

// ============================================================
//  DIBUJO
// ============================================================
function dibujarFondo(z) {
  dibujarEspacio(z); // nebulosas y estrellas de la paleta (cosmos.js)
}
function dibujarGato() {
  if (!gato.visible) return;
  let spr = 'quieto', fx = 1, fy = 1;
  const f = Math.floor(gato.anim * 8) % 2;
  const rot = gato.ang;
  const lmx = gato.miraLocal[0];
  if (estado === 'intro' || estado === 'introEspera' || (estado === 'dialogo' && corteT === 0)) spr = 'quieto';
  else if (gato.cavando > 0) { spr = f ? 'cavar' : 'quieto'; if (lmx < -0.3) fx = -1; }
  else if (gato.enEsc && Math.abs(gato.vu) > 5) { spr = f ? 'trepaA' : 'trepaB'; if (gato.vu > 0) fy = -1; }
  else if (Math.abs(gato.vt) > 5) { spr = f ? 'caminaA' : 'caminaB'; if (gato.vt > 0) fx = -1; }
  if (gato.sentado && gato.sentado.comp === 'recostable') fx = camaDe(gato.sentado).lado;
  spr = poseConstruccion(spr); // sentado o agachado (construccion.js)
  const ani = animacionGato(spr); // respira, parpadea y rebota al andar (ambiente.js)
  const im = (!ojosRojos() && ani.ciego) || SPR[ojosRojos() ? spr + 'Rojo' : spr] || SPR[spr], w = im.width, h = im.height;
  ctx.save();
  ctx.translate(Math.round(gato.x), Math.round(gato.y));
  ctx.rotate(rot);
  ctx.translate(0, 3 - h / 2 + ani.dy);
  ctx.scale(fx, fy);
  ctx.drawImage(im, -Math.floor(w / 2), -Math.floor(h / 2));
  ctx.restore();
}
function dibujarEnSuperficie(im, x, y) {
  // dibuja un objeto "de pie" sobre la superficie del asteroide
  const up = arribaLocal(x, y);
  ctx.save();
  ctx.translate(Math.round(x), Math.round(y));
  ctx.rotate(Math.atan2(up[0], -up[1]));
  ctx.drawImage(im, -Math.floor(im.width / 2), -im.height + 1);
  ctx.restore();
}
function dibujar() {
  const z = camara.z;
  if (vueloActivo()) { dibujarVuelo(); return; }
  // en los planetas y el asteroide: cielo con día y noche, montañas y nubes (ambiente.js)
  const conCielo = PLANO && (MUNDO === 1 || MUNDO === 2) && !['portada', 'intro', 'introEspera', 'corte'].includes(estado) && !(estado === 'dialogo' && corteT === 0 && !$('hud').offsetParent);
  if (conCielo) dibujarCielo(); else dibujarFondo(z);
  if (estado === 'portada') {
    if (imgTitulo.complete) ctx.drawImage(imgTitulo, Math.round((VW - 320) / 2), 0, 320, VH);
    return;
  }
  if (sucio) { mctx.putImageData(imgMundo, 0, 0); sucio = false; }
  let tx = 0, ty = 0;
  if (camara.temblor > 0) { camara.temblor -= 1 / 60; tx = (Math.random() - 0.5) * 4; ty = (Math.random() - 0.5) * 4; }
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.translate(VW / 2 + tx, VH / 2 + ty);
  ctx.scale(z, z);
  ctx.rotate(-camara.ang);
  ctx.translate(-camara.x, -camara.y);
  const afuera = estado === 'intro' || estado === 'introEspera' || estado === 'corte' || (estado === 'dialogo' && !$('hud').offsetParent && corteT === 0);
  const aCorte = estado === 'corte' ? clamp(corteT / 0.9, 0, 1) : afuera ? 0 : 1;
  // en el mundo desenrollado se dibuja todo tres veces (una vuelta a cada lado) para que no se vea el borde (plano.js)
  if (!conCielo && PLANO && MUNDO === 2 && aCorte > 0) dibujarAtmosferaPlana();
  if (PLANO && aCorte > 0) dibujarFondoNucleo(aCorte);
  if (aCorte > 0) dibujarEnvuelto(() => { ctx.globalAlpha = PLANO ? aCorte : 1; dibujarEscena(); ctx.globalAlpha = 1; });
  // vista exterior del asteroide (antes de partirlo por la mitad)
  if (afuera) {
    ctx.globalAlpha = 1 - aCorte;
    if (PLANO) ctx.drawImage(exteriorCv, Math.round(CX - exteriorCv.width / 2), Math.round(CY - exteriorCv.height / 2));
    else ctx.drawImage(exteriorCv, 0, 0);
    ctx.globalAlpha = 1;
    dibujarGato();
  }
  if (conCielo) { dibujarClima(); if (estado === 'editor') dibujarEditorMundo(); else aplicarLuz(); } // lluvia, arena... y la luz que multiplica la escena (ambiente.js)
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  if (conCielo) dibujarVeloClima();
  if (estado === 'durmiendo') dibujarSueno();
  if (estado === 'editor') dibujarEditorPantalla(); // (editor.js)
}

// todo lo que está en el mundo (terreno, rocas, michi, partículas)
function dibujarEscena() {
  dibujarTerreno();
  // rocas que tiemblan o caen
  for (const b of rocas) {
    if (b.estado === 'tiembla' && b.vista) {
      const j = Math.floor(tiempo * 30) % 2 ? 1 : -1;
      ctx.drawImage(b.cv, b.ox + b.minx + j, b.oy + b.miny);
    } else if (b.estado === 'cae') ctx.drawImage(b.cv, b.ox + b.minx, b.oy + b.miny);
  }
  dibujarBloqueApuntado();
  dibujarPepitas();
  for (const b of bombas) {
    if (b.t > 0.6 || Math.floor(tiempo * 12) % 2) ctx.drawImage(SPR.bomba, Math.round(b.x - 2), Math.round(b.y - 3));
  }
  dibujarGato();
  dibujarComidasSueltas();
  dibujarRecoger(); // (recoger.js)
  dibujarMano(); // lo que lleva en la mano y los disparos del láser (mano.js)
  if (MUNDO === 3) dibujarEncimaVarado(); else { dibujarFachada(); dibujarFuego(); } // la fachada tapa el interior (construccion.js)
  for (const p of particulas) { ctx.globalAlpha = clamp(p.t / p.t0 * 1.5, 0, 1); ctx.fillStyle = p.c; ctx.fillRect(Math.round(p.x), Math.round(p.y), 1, 1); }
  ctx.globalAlpha = 1;
  if (despegue) {
    const im = SPR.naveArriba;
    ctx.drawImage(im, Math.round(despegue.x - im.width / 2), Math.round(despegue.y - im.height / 2));
  }
}
// el planeta o asteroide cargado, en sus coordenadas locales
function dibujarTerreno() {
  if (MUNDO === 2 && !PLANO) dibujarAtmosfera(); // en el mundo plano el cielo va una sola vez, detrás de todo
  if (MUNDO === 3) dibujarLejanosVarado();
  ctx.drawImage(mundoCv, 0, 0);
  if (MUNDO === 1) {
    dibujarEnSuperficie(SPR.caja, casa.x - 14, casa.y);
    dibujarEnSuperficie(SPR.mesa, mesa.x, mesa.y);
    for (const r of ramas) if (r.activa) dibujarEnSuperficie(SPR.rama, r.x, r.y);
    dibujarNaveSuelo(); // la nave estacionada al volver al asteroide
  } else if (MUNDO === 3) dibujarVarado();
  else dibujarPlaneta2();
  if (MUNDO !== 3) { dibujarVecinos(); dibujarMuebles(); } // (vecinos.js, construccion.js)
  dibujarNaufragios(); // barcos de ratas estrellados (espacio.js)
  dibujarTorreta(); // la torreta de regeneración del planeta (regen.js)
  dibujarCucas(); // (cucas.js)
  if (nave.descubierta && !despegue && !vuelo) { // al despegar, el Make-o-matic se va en la nave
    dibujarEnSuperficie(SPR.panel, robot.panel[0], robot.panel[1]);
    dibujarEnSuperficie(SPR.makeomatic, robot.x, robot.y);
    if (nave.carga < 100 && Math.floor(tiempo * 2) % 2) dibujarEnSuperficie(SPR.chispa, robot.panel[0], robot.panel[1] - 0);
  }
}

let ultimo = performance.now();
function bucle(t) {
  const dt = Math.min((t - ultimo) / 1000, 1 / 30);
  ultimo = t;
  // pase lo que pase, el juego sigue corriendo: un error no debe congelarlo
  requestAnimationFrame(bucle);
  try { actualizar(dt); dibujar(); dibujarFundido(dt); } catch (e) { console.error(e); } // (ratas.js)
}
ctx.imageSmoothingEnabled = false;
// arranca cuando todos los scripts (también capitulo2.js) están cargados
document.addEventListener('DOMContentLoaded', () => { irAPortada(); requestAnimationFrame(bucle); });

// Exponer para pruebas
window.AM = { get lista() { return lista; }, gato, inv, nave, mesa, robot, get ramas() { return ramas; }, get andamios() { return andamios; }, usarObjeto, abrirMesa, get rocas() { return rocas; }, get estado() { return estado; }, get T() { return T; }, idx, tipo, morder, get MUNDO() { return MUNDO; }, explotar, empezar, abrirMakeomatic, actualizar, dibujar, camara };
