'use strict';
// ============================================================
//  ESTILO GRÁFICO «DETALLADO»
//  Una sola paleta de rampas (de la sombra al brillo), luz desde arriba
//  a la izquierda y tramado Bayer 4x4. Todos los colores del juego se
//  llevan al color más parecido de la paleta.
// ============================================================
const RAMP = {
  hierba: ['#16302e', '#23503a', '#3a7a3e', '#62a644', '#9bcc50', '#d6ee86'],
  tierra: ['#2a1a22', '#46292b', '#683e33', '#8a573e', '#ad7a52', '#cfa574'],
  piedra: ['#1f2030', '#353850', '#515870', '#727c90', '#98a4ae', '#c6d0cd'],
  arena: ['#5e3a34', '#99683f', '#c99b58', '#e6c57c', '#f7e5a9', '#fffbdc'],
  madera: ['#33201f', '#543127', '#784a30', '#9d683d', '#c28d52', '#e2b777'],
  rojo: ['#3a0f26', '#741630', '#b0233a', '#dd3f40', '#f5745a', '#ffb18c'],
  azul: ['#181c44', '#293a7e', '#3f63b6', '#5a94de', '#88c8f2', '#cdf1fb'],
  morado: ['#0d0916', '#1f162b', '#33204c', '#532d76', '#7f43ae', '#b26ce2', '#e2b2fa'],
  piel: ['#6e3638', '#a85d4c', '#d98f6c', '#f7c397', '#ffe2bd', '#fff3dc'],
  oro: ['#5f2a1d', '#a9571d', '#e8932a', '#ffc845', '#ffec94', '#fffbe0'],
  cian: ['#0f3646', '#18686f', '#2aa59c', '#66dcc0', '#c0f8e0', '#f0fff8'],
  hueso: ['#3b3548', '#6a6478', '#9c98a4', '#c9c8c8', '#ebeae0', '#ffffff'],
  nieve: ['#56699a', '#7f9cc4', '#abcbe2', '#d5ebf4', '#f3fcff', '#ffffff'],
  gris: ['#12121a', '#24242f', '#3a3b49', '#5b5d6c', '#8a8d99', '#c0c2ca'],
  rosa: ['#4a1c3c', '#87345c', '#c65f83', '#ee96a4', '#ffc9c6', '#fff0ea'],
};
const CONTORNO = '#1a1220';
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v + 0.5) / 16);
const bayer = (x, y) => BAYER[(x & 3) + ((y & 3) << 2)];

// todos los tonos de la paleta, con su rampa y su lugar en ella
const TONOS = [];
for (const nombre in RAMP) RAMP[nombre].forEach((hex, i) => {
  const n = parseInt(hex.slice(1), 16);
  TONOS.push({ hex, r: n >> 16, g: (n >> 8) & 255, b: n & 255, rampa: nombre, i });
});
function tonoMasParecido(r, g, b) {
  let mejor = TONOS[0], dm = 1e9;
  for (const t of TONOS) {
    const dr = r - t.r, dg = g - t.g, db = b - t.b, rm = (r + t.r) / 2;
    const d = (2 + rm / 256) * dr * dr + 4 * dg * dg + (2 + (255 - rm) / 256) * db * db; // distancia "a ojo"
    if (d < dm) { dm = d; mejor = t; }
  }
  return mejor;
}
// los colores de los dibujos también salen de la paleta (el negro puro pasa a ser el contorno)
for (const k in PALETA) {
  const hex = PALETA[k];
  if (hex === '#000000') { PALETA[k] = CONTORNO; continue; }
  const n = parseInt(hex.slice(1), 16);
  PALETA[k] = tonoMasParecido(n >> 16, (n >> 8) & 255, n & 255).hex;
}

// ---------- colores empaquetados como los usa el mundo (ABGR) ----------
const empacar = hex => { const n = parseInt(hex.slice(1), 16); return ((255 << 24) | ((n & 255) << 16) | (n & 0xff00) | (n >> 16)) >>> 0; };
const RAMP_PX = {};
for (const k in RAMP) RAMP_PX[k] = RAMP[k].map(empacar);
const NEGRO_FONDO = empacar('#0d0916');
const cacheTono = new Map();
function tonoDe(c) { // c en ABGR -> tono de la paleta
  let t = cacheTono.get(c);
  if (!t) { t = tonoMasParecido(c & 255, (c >>> 8) & 255, (c >>> 16) & 255); cacheTono.set(c, t); }
  return t;
}
function hash2(x, y) {
  let h = (x * 374761393 + y * 668265263) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

// ---------- el color final de cada celda del terreno ----------
// Terrones horizontales, borde claro donde toca el aire arriba y a la izquierda,
// sombra abajo y a la derecha. Los túneles son el fondo de la cueva: oscuros, con sombra bajo el techo.
function esAire(t) { return t === 0 || t === 1 || t === 11 || t === 12 || t === undefined; } // vacío, túnel, agua, lava
const TERRENO_ESTILO = new Set([2, 3, 5, 6, 9, 13, 14, 15, 16, 17]); // tierra, corteza, hierro, pólvora, núcleo, carbón, hojas, pasto, piedra, cristal
function estiloCelda(i, t, c) {
  if (!c) return 0;
  if (c === COL.negro) return NEGRO_FONDO;
  const x = i % W, y = (i / W) | 0;
  if (t === 1) { // túnel: fondo de cueva
    const tt = tonoDe(c), rp = RAMP_PX[tt.rampa];
    let k = Math.min(tt.i, 1) + (hash2((x + ((y * 5) & 7)) >> 2, y >> 1) > 0.8 ? 1 : 0); // terrones, como el resto del suelo
    if (!esAire(tipo(x, y - 1)) || !esAire(tipo(x, y - 2))) k = 0; // sombra bajo los bloques de delante
    else if (!esAire(tipo(x - 1, y))) k = Math.max(0, k - 1);
    return rp[Math.max(0, Math.min(rp.length - 1, k))];
  }
  const tt = tonoDe(c), rp = RAMP_PX[tt.rampa];
  if (!TERRENO_ESTILO.has(t)) return rp[tt.i];
  let k = tt.i;
  // terrones de 2 a 5 píxeles a lo ancho, con alguna china clara
  const h = hash2((x + ((y * 5) & 7)) >> 2, y >> 1);
  if (h < 0.14) k--; else if (h > 0.9) k++;
  if (hash2(x, y) > 0.985) k++;
  // borde con el aire
  const arriba = esAire(tipo(x, y - 1)), izq = esAire(tipo(x - 1, y));
  const abajo = esAire(tipo(x, y + 1)), der = esAire(tipo(x + 1, y));
  if (arriba || izq) k += 1 + (arriba && t === 15 ? 1 : 0); // las puntas del pasto brillan más
  else if (abajo || der) k -= 1;
  else if (esAire(tipo(x, y + 2)) || esAire(tipo(x + 2, y))) k -= h < 0.5 ? 1 : 0;
  return rp[Math.max(0, Math.min(rp.length - 1, k))];
}
// al cambiar una celda, sus vecinas cambian de borde: se repintan
function repintarVecinas(i) {
  const x = i % W, y = (i / W) | 0;
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [2, 0], [0, 2], [0, -2], [-2, 0]]) {
    if (!enMundo(x + dx, y + dy)) continue;
    const j = idx(x + dx, y + dy);
    if (T[j] !== 0) pintar(j);
  }
}
