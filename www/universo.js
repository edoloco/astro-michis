'use strict';
// ============================================================
//  UNIVERSO ALEATORIO: cada partida tiene sus propios planetas y asteroides
// ============================================================
// Tipos de lugares. Los recursos son números de vetas (se multiplican por un azar de cada planeta).
// sup = color de la superficie, tierra/prof = colores del interior, atm = color del cielo (null = sin atmósfera).
const TIPOS = {
  bosque: { nombre: 'Planeta de bosque', r: [170, 230], sup: ['#00e436', '#3aa335', '#008751', '#2fbf4a'], tierra: ['#9a6a45', '#8f603e', '#a3714a'], prof: ['#7a4a3a', '#704436', '#82503e'],
    atm: [120, 190, 255], lejos: '#2fbf4a', min: { hierro: 30, carbon: 22, hojas: 30, polvora: 8 }, lagos: 4, lava: 6, rocas: 18, arboles: 14, relieve: 3 },
  arido: { nombre: 'Planeta árido', r: [150, 220], sup: ['#e8c170', '#d9a956', '#f0d090'], tierra: ['#c98d4a', '#b97d3e', '#d39a58'], prof: ['#9a5f32', '#8a542c', '#a8683a'],
    atm: [240, 170, 100], lejos: '#d9a956', min: { hierro: 40, polvora: 24, cristal: 6 }, lagos: 0, lava: 5, rocas: 30, arboles: 0, relieve: 6 },
  agua: { nombre: 'Planeta de agua', r: [180, 240], sup: ['#f0d090', '#e8c170'], tierra: ['#5a7d8a', '#4f6f7a', '#668a96'], prof: ['#3a5560', '#33505a', '#40606a'],
    atm: [110, 200, 255], lejos: '#1d8fe0', min: { hierro: 16, hojas: 30, carbon: 10 }, lagos: 0, oceano: true, lava: 2, rocas: 8, arboles: 0, relieve: 9 },
  volcanico: { nombre: 'Planeta volcánico', r: [140, 200], sup: ['#3a3a44', '#2b2b30', '#45454d'], tierra: ['#4a3030', '#553838', '#3f2828'], prof: ['#2a1a1a', '#331f1f', '#261616'],
    atm: [200, 90, 60], lejos: '#5f2a2a', min: { hierro: 26, polvora: 34, carbon: 16 }, lagos: 0, lavaSup: 4, lava: 18, rocas: 16, arboles: 0, relieve: 7 },
  helado: { nombre: 'Planeta helado', r: [140, 200], sup: ['#ffffff', '#ebedfc', '#c8e8ff'], tierra: ['#a8c8e0', '#98b8d4', '#b8d4ea'], prof: ['#6a8aa8', '#5f7f9c', '#7494b0'],
    atm: null, lejos: '#c8e8ff', min: { hierro: 22, cristal: 14, carbon: 8 }, lagos: 3, lava: 1, rocas: 14, arboles: 0, relieve: 4 },
  cristal: { nombre: 'Asteroide de cristal', r: [70, 110], asteroide: true, sup: ['#c8b8f0', '#b0a0e0'], tierra: ['#6a5a9a', '#5f5090', '#7466a6'], prof: ['#4a3f6b', '#40365f', '#54487a'],
    atm: null, lejos: '#9d8fc0', min: { cristal: 26, hierro: 6 }, lagos: 0, lava: 0, rocas: 0, arboles: 0, relieve: 5 },
  roca: { nombre: 'Asteroide de roca', r: [60, 100], asteroide: true, base: 'piedra', sup: ['#8a8b91', '#9e9e9e'], tierra: ['#6b6b73', '#5f5f66', '#74747c'], prof: ['#4a4a55', '#55555f'],
    atm: null, lejos: '#8a8b91', min: { hierro: 18, polvora: 10, cristal: 3 }, lagos: 0, lava: 0, rocas: 0, arboles: 0, relieve: 5 },
  hongos: { nombre: 'Planeta de hongos', r: [150, 210], sup: ['#ff77a8', '#d85c8c', '#ff9ec0'], tierra: ['#7a4a6a', '#6a3f5c', '#86527a'], prof: ['#4a2a40', '#552f4a', '#402438'],
    atm: [200, 150, 255], lejos: '#d85c8c', min: { hojas: 24, carbon: 18, hierro: 14, cristal: 4 }, lagos: 2, lava: 3, rocas: 12, arboles: 0, relieve: 5 },
  luna: { nombre: 'Luna', r: [42, 62], asteroide: true, sup: ['#c9c8c8', '#b8b8b4', '#d8d8d2'], tierra: ['#9c98a4', '#8c8894', '#a8a4ae'], prof: ['#6a6478', '#5f5a6c', '#747084'],
    atm: null, lejos: '#c9c8c8', min: { hierro: 10, cristal: 5, polvora: 4 }, lagos: 0, lava: 0, rocas: 4, arboles: 0, relieve: 3 },
  // biomas nuevos (build 32): se suman al universo sin cambiar los planetas que ya existían
  jungla: { nombre: 'Planeta jungla', r: [170, 230], sup: ['#1f8a3a', '#2a9d45', '#127a30', '#3aa335'], tierra: ['#6a4a2a', '#5f4226', '#75522f'], prof: ['#4a3020', '#42291b', '#523624'],
    atm: [140, 210, 170], siempreAire: true, lejos: '#1f8a3a', min: { hojas: 40, carbon: 18, hierro: 16 }, lagos: 3, lava: 2, rocas: 10, arboles: 26, relieve: 6 },
  pantano: { nombre: 'Planeta pantano', r: [160, 220], sup: ['#5a6a3a', '#4a5a30', '#6a7a42'], tierra: ['#4a4a3a', '#40402f', '#55553f'], prof: ['#33332a', '#2a2a22', '#3a3a30'],
    atm: [150, 170, 120], siempreAire: true, lejos: '#5a6a3a', min: { carbon: 30, hojas: 20, hierro: 10 }, lagos: 10, lava: 1, rocas: 8, arboles: 8, relieve: 2 },
  tundra: { nombre: 'Planeta tundra', r: [150, 210], sup: ['#ffffff', '#ebedfc', '#d8e4f0'], tierra: ['#c8d8e8', '#b8c8dc', '#d4e2ee'], prof: ['#6a7a88', '#5f6f7c', '#74848f'],
    atm: [180, 210, 240], siempreAire: true, lejos: '#d8e4f0', min: { hierro: 26, cristal: 8, carbon: 12 }, lagos: 3, lava: 1, rocas: 16, arboles: 3, relieve: 5 },
  ruinas: { nombre: 'Planeta de ruinas', r: [150, 210], sup: ['#c9a878', '#b89868', '#d8b888'], tierra: ['#9a7a5a', '#8a6c50', '#a88866'], prof: ['#6a5040', '#5f4838', '#745a48'],
    atm: [220, 190, 150], lejos: '#b89868', min: { hierro: 20, cristal: 10, polvora: 10 }, ruinas: 9, lagos: 0, lava: 3, rocas: 14, arboles: 2, relieve: 4 },
};
// los planetitas de los vecinos (vecinos.js): siempre están cerca del asteroide hogar
Object.assign(TIPOS, {
  construccion: { nombre: 'Planeta en construcción', r: [90, 90], sup: ['#3a3b49', '#3a3b49', '#24242f'], tierra: ['#8a573e', '#8a573e', '#683e33'], prof: ['#515870', '#353850', '#515870'],
    atm: [250, 215, 180], lejos: '#d98f6c', min: { hierro: 16, carbon: 6 }, lagos: 0, lava: 0, rocas: 0, arboles: 0, relieve: 0 },
  arcoiris: { nombre: 'Planeta arcoíris', r: [90, 90], sup: ['#dd3f40', '#ffc845', '#62a644', '#5a94de'], tierra: ['#ee96a4', '#ffc9c6'], prof: ['#7f43ae', '#b26ce2'],
    atm: [200, 220, 255], lejos: '#ee96a4', min: { cristal: 8, hojas: 8 }, lagos: 1, lava: 0, rocas: 0, arboles: 4, relieve: 1 },
});
const VECINOS = [
  { id: 'construccion', tipo: 'construccion', semilla: 789, a: 2.35, clima: { ciclo: 'dia', eventos: [], montanas: false, fondo: 'ciudad', cielo: ['#c98d7a', '#f0c8a4', '#f7e0c4'] } },
  { id: 'arcoiris', tipo: 'arcoiris', semilla: 790, a: -2.45, clima: { ciclo: 'dia', eventos: [], montanas: false, fondo: 'arcoiris', cielo: ['#5a94de', '#88c8f2', '#ffe2ee'] } },
];
// se suman al final, sin gastar azar: los demás lugares del universo no cambian
function sumarVecinos(U) {
  for (const v of VECINOS) {
    const r = TIPOS[v.tipo].r[0]; let mejor = null;
    for (let k = 0; k < 24; k++) for (const d of [600, 680, 760]) { // el sitio con más espacio, cerca del ángulo que le toca
      const a = v.a + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 0.06, x = Math.round(Math.cos(a) * d), y = Math.round(Math.sin(a) * d);
      let aire = 1e9; for (const id in U) aire = Math.min(aire, Math.hypot(U[id].x - x, U[id].y - y) - U[id].r - r);
      const nota = Math.min(aire, 330) - k * 2;
      if (!mejor || nota > mejor.nota) mejor = { nota, x, y };
    }
    const T0 = TIPOS[v.tipo];
    U[v.id] = { id: v.id, x: mejor.x, y: mejor.y, r, tipo: v.tipo, atm: T0.atm, color: T0.lejos, nombre0: T0.nombre, semilla: v.semilla, riqueza: 1, vecino: true, clima: v.clima };
  }
  return U;
}
// donde hay plantas o agua líquida siempre hay aire (el hielo no cuenta)
function conVida(T0, atm) { return (T0.arboles > 0 || T0.lagos > 0 || T0.oceano) && T0 !== TIPOS.helado ? (T0.atm || [120, 190, 255]) : atm; }
// los tipos de los lugares extra (de p18 en adelante), con su propio azar para no tocar los anteriores
const TIPOS_EXTRA = ['jungla', 'pantano', 'tundra', 'ruinas', 'jungla', 'pantano', 'tundra', 'ruinas', 'bosque', 'arido'];
const TIPOS_AZAR = ['bosque', 'arido', 'agua', 'volcanico', 'helado', 'cristal', 'roca', 'roca', 'cristal', 'hongos', 'arido', 'agua'];

// el asteroide hogar y el planeta verde son fijos; el resto depende de la semilla del universo
function universoBase() {
  return {
    asteroide: { id: 'asteroide', x: 0, y: 0, r: 155, tipo: 'hogar', color: '#8f553b', nombre0: 'Asteroide hogar' },
    verde: { id: 'verde', x: PLANETA2.x, y: PLANETA2.y, r: PLANETA2.r, tipo: 'bosque', atm: [120, 190, 255], color: '#2fbf4a', nombre0: 'Planeta verde' },
  };
}
function generarUniverso(semilla) {
  const U = universoBase(), rng = mulberry32(semilla);
  const lista = Object.values(U);
  // distancia de un punto al camino del primer viaje (ahí está el campo de asteroides)
  const aCamino = (x, y) => { const t = clamp((x * PLANETA2.x + y * PLANETA2.y) / (PLANETA2.x ** 2 + PLANETA2.y ** 2), 0, 1); return Math.hypot(x - t * PLANETA2.x, y - t * PLANETA2.y); };
  let n = 0, intentos = 0;
  while (n < 18 && intentos++ < 3000) {
    const tipo = TIPOS_AZAR[Math.floor(rng() * TIPOS_AZAR.length)], T0 = TIPOS[tipo];
    const r = Math.round(T0.r[0] + rng() * (T0.r[1] - T0.r[0]));
    const a = rng() * Math.PI * 2, d = 1400 + Math.sqrt(rng()) * 9000;
    const x = Math.round(Math.cos(a) * d), y = Math.round(Math.sin(a) * d);
    if (aCamino(x, y) < r + 700) continue;
    if (lista.some(o => Math.hypot(o.x - x, o.y - y) < o.r + r + 700)) continue;
    const id = 'p' + n;
    // atmósfera: casi siempre en planetas que la tienen por tipo, a veces no
    const atm = conVida(T0, T0.atm && rng() < 0.8 ? T0.atm : null); // el azar se consume igual: los planetas no cambian
    const o = { id, x, y, r, tipo, atm, color: T0.lejos, nombre0: T0.nombre + (atm || T0.asteroide ? '' : ' sin aire'), semilla: (rng() * 1e9) | 0, riqueza: 0.4 + rng() * 1.2 };
    U[id] = o; lista.push(o); n++;
  }
  // lugares extra con los biomas nuevos: otro azar, así los p0..p17 de las partidas guardadas no cambian
  const rng2 = mulberry32((semilla ^ 0x2545f491) >>> 0);
  let m = 0; intentos = 0;
  while (m < TIPOS_EXTRA.length && intentos++ < 4000) {
    const tipo = TIPOS_EXTRA[m], T0 = TIPOS[tipo];
    const r = Math.round(T0.r[0] + rng2() * (T0.r[1] - T0.r[0]));
    const a = rng2() * Math.PI * 2, d = 1600 + Math.sqrt(rng2()) * 11000;
    const x = Math.round(Math.cos(a) * d), y = Math.round(Math.sin(a) * d);
    if (aCamino(x, y) < r + 700) continue;
    if (lista.some(o => Math.hypot(o.x - x, o.y - y) < o.r + r + 650)) continue;
    const id = 'p' + (18 + m);
    const atm = conVida(T0, T0.atm && (T0.siempreAire || rng2() < 0.8) ? T0.atm : null);
    const o = { id, x, y, r, tipo, atm, color: T0.lejos, nombre0: T0.nombre + (atm || T0.asteroide ? '' : ' sin aire'), semilla: (rng2() * 1e9) | 0, riqueza: 0.4 + rng2() * 1.2 };
    U[id] = o; lista.push(o); m++;
  }
  // lunas: algunos planetas tienen una cerca, chica y de poca gravedad (otro azar más, para no tocar lo anterior)
  const rng3 = mulberry32((semilla ^ 0x68e31da4) >>> 0);
  for (const pl of lista.slice()) {
    const T0 = TIPOS[pl.tipo];
    if (!T0 || T0.asteroide || pl.tipo === 'hogar' || pl.tipo === 'luna') continue;
    const sale = rng3() < 0.45, r = Math.round(TIPOS.luna.r[0] + rng3() * (TIPOS.luna.r[1] - TIPOS.luna.r[0]));
    const sem = (rng3() * 1e9) | 0, rq = 0.6 + rng3() * 0.8;
    for (let k = 0; k < 8 && sale; k++) {
      const a = rng3() * Math.PI * 2, d = pl.r + r + 170 + rng3() * 90;
      const x = Math.round(pl.x + Math.cos(a) * d), y = Math.round(pl.y + Math.sin(a) * d);
      if (aCamino(x, y) < r + 400) continue;
      if (lista.some(o => o !== pl && Math.hypot(o.x - x, o.y - y) < o.r + r + 250)) continue;
      const id = 'l' + pl.id;
      U[id] = { id, x, y, r, tipo: 'luna', atm: null, luna: true, de: pl.id, color: TIPOS.luna.lejos, nombre0: 'Luna', semilla: sem, riqueza: rq };
      lista.push(U[id]);
      break;
    }
  }
  return sumarVecinos(U);
}

// imagen para ver un lugar de lejos
function hacerImagenLejana(L) { return estilizarEsfera(vestirDeVida(L, imagenLejanaBase(L)), L.r); } // sombreada como esfera (cosmos.js)
function imagenLejanaBase(L) {
  if (L.id === 'verde') return hacerPlanetaLejano(L.r);
  if (L.id === 'asteroide') return hacerAsteroideLejano(L.r);
  const T0 = TIPOS[L.tipo], r = L.r, n = r * 2 + 80, c = document.createElement('canvas');
  c.width = c.height = n;
  const x = c.getContext('2d'), m = n / 2, rng = mulberry32(L.semilla);
  if (L.atm) {
    const [a, b, d] = L.atm, g = x.createRadialGradient(m, m, r - 6, m, m, r + 40);
    g.addColorStop(0, `rgba(${a},${b},${d},.9)`); g.addColorStop(0.4, `rgba(${a},${b},${d},.5)`); g.addColorStop(1, `rgba(${a},${b},${d},0)`);
    x.fillStyle = g; x.fillRect(0, 0, n, n);
  }
  x.fillStyle = T0.prof[0]; x.beginPath(); x.arc(m, m, r, 0, Math.PI * 2); x.fill();
  x.fillStyle = T0.tierra[0]; x.beginPath(); x.arc(m, m, r - 2, 0, Math.PI * 2); x.arc(m, m, r * 0.6, 0, Math.PI * 2, true); x.fill();
  x.fillStyle = '#3b1f4f'; x.beginPath(); x.arc(m, m, Math.max(12, r * 0.16), 0, Math.PI * 2); x.fill();
  x.strokeStyle = T0.sup[0]; x.lineWidth = 4; x.beginPath(); x.arc(m, m, r - 1, 0, Math.PI * 2); x.stroke();
  const manchas = (col, k, tam) => { for (let i = 0; i < k; i++) { const a = rng() * Math.PI * 2, d = rng() * (r - 10); x.fillStyle = col; x.beginPath(); x.arc(m + Math.cos(a) * d, m + Math.sin(a) * d, tam * (0.5 + rng()), 0, Math.PI * 2); x.fill(); } };
  if (L.tipo === 'agua') { x.strokeStyle = '#1d8fe0'; x.lineWidth = 8; x.beginPath(); x.arc(m, m, r - 4, 0, Math.PI * 2); x.stroke(); }
  if (L.tipo === 'volcanico') manchas('#ff6a00', 10, 6);
  if (L.tipo === 'cristal') manchas('#29adff', 16, 4), manchas('#ff77a8', 10, 3);
  if (L.tipo === 'roca' || L.tipo === 'arido') manchas('rgba(0,0,0,.25)', 14, 7);
  if (L.tipo === 'helado') manchas('#ffffff', 10, 6);
  if (L.tipo === 'hongos') manchas('#ff9ec0', 12, 5);
  if (L.tipo === 'jungla') manchas('#127a30', 18, 7), manchas('#3aa335', 10, 4);
  if (L.tipo === 'pantano') manchas('#1d8fe0', 10, 5), manchas('#40402f', 8, 6);
  if (L.tipo === 'tundra') manchas('#ffffff', 14, 7), manchas('#abcbe2', 6, 5);
  if (L.vecino) pintarVecinoLejos(L, x, m, r); // (vecinos.js)
  if (L.tipo === 'ruinas') manchas('#6a5040', 12, 4);
  return c;
}

// genera el terreno de un planeta o asteroide del universo
let atmosfera = [120, 190, 255];
function generarPlanetaAleatorio(L) {
  MUNDO = 2;
  const T0 = TIPOS[L.tipo];
  prepararMundo(L.r, Math.max(12, Math.round(L.r * 0.16)));
  const rng = mulberry32(L.semilla);
  rocas = []; andamios = []; ramas = []; arboles = []; peces = []; aguaAct = new Set(); lavaAct = new Set(); naveCaida = null;
  atmosfera = L.atm;
  const C = s => rgb(s), sup = T0.sup.map(C), tie = T0.tierra.map(C), pro = T0.prof.map(C);
  const nuc = ['#3b1f4f', '#2f1840', '#1f0f2b', '#6a3d8c'].map(C);
  const BASE = T0.base === 'piedra' ? PIEDRA : TIERRA, SUP = T0.base === 'piedra' ? PIEDRA : PASTO;
  const f1 = rng() * 6, f2 = rng() * 6, amp = T0.relieve;
  const reffDe = a => R + amp * Math.sin(a * 5 + f1) + amp * 0.6 * Math.sin(a * 11 + f2) + (T0.asteroide ? amp * 0.8 * Math.sin(a * 2 + f2) : 0);
  const mar = R - 2; // nivel del mar de los planetas de agua
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = idx(x, y);
    ruido[i] = (rng() * 256) | 0;
    const [d, a] = polarDe(x, y);
    const reff = reffDe(a) + (rng() - 0.5) * 0.6;
    if (d > reff) {
      if (T0.oceano && d <= mar) { T[i] = AGUA; colExtra[i] = rgb(['#29adff', '#1d8fe0', '#3fb8ff'][ruido[i] % 3]); vis[i] = 1; dentro[i] = 1; }
      continue;
    }
    dentro[i] = 1;
    const r = ruido[i];
    if (d < R_NUCLEO + 1.5 * Math.sin(a * 5 + 2)) { T[i] = NUCLEO; colExtra[i] = nuc[r < 18 ? 3 : r % 3]; }
    else if (d > reff - 3) { T[i] = SUP; colExtra[i] = sup[r % sup.length]; }
    else { T[i] = BASE; colExtra[i] = (d > R * 0.6 ? tie : pro)[r % 3]; }
    if (d > reff - 14) vis[i] = 1;
  }
  const mancha = (cx, cy, r, t, cols) => {
    for (let y = Math.floor(cy - r); y <= cy + r; y++) for (let x = Math.floor(cx - r); x <= cx + r; x++) {
      if (!enMundo(x, y)) continue;
      const i = idx(x, y);
      if (T[i] === BASE && Math.hypot(x - cx, y - cy) < r - rng() * 0.9) { T[i] = t; if (cols) colExtra[i] = cols[ruido[i] % cols.length]; }
    }
  };
  const enAnillo = (dmin, dmax) => { const a = rng() * Math.PI * 2, d = dmin + rng() * (dmax - dmin); return dePolar(a, d); };
  const COLS = {
    hierro: [HIERRO, ['#b8573a', '#d98b5a', '#e8e8e8']], polvora: [POLVORA, ['#2c2c34', '#4a4a55', '#15151a']],
    carbon: [CARBON, ['#1a1a1f', '#2b2b30', '#45454d', '#101014']], hojas: [HOJAS, ['#5a7d2a', '#7a9a3a', '#4a6a20', '#8a7a3a']],
    cristal: [CRISTAL, ['#e0f7ff', '#29adff', '#ff77a8', '#c8b8f0']],
  };
  const esc = L.r / 200; // los planetas chicos tienen menos vetas
  for (const k in T0.min) {
    const [t, cols] = COLS[k], cant = Math.round(T0.min[k] * (L.riqueza || 1) * esc * (0.7 + rng() * 0.6));
    for (let j = 0; j < cant; j++) { const [x, y] = enAnillo(R_NUCLEO + 6, R - 8); mancha(x, y, 2.4 + rng() * 1.8, t, cols.map(C)); }
  }
  // bolsas de lava bajo tierra y lagos (de agua o de lava) en la superficie
  const lava = ['#ff6a00', '#ffa300', '#ff004d', '#ffec27'].map(C), agua = ['#29adff', '#1d8fe0', '#3fb8ff'].map(C);
  for (let j = 0; j < (T0.lava || 0); j++) { const [x, y] = enAnillo(R_NUCLEO + 8, R * 0.6); mancha(x, y, 3 + rng() * 4, LAVA, lava); }
  const lago = (ang, t, cols) => {
    const s = reffDe(ang), [cx, cy] = dePolar(ang, s - 2), rr = 9 + rng() * 6;
    for (let y = Math.floor(cy - rr - 2); y <= cy + rr + 2; y++) for (let x = Math.floor(cx - rr - 2); x <= cx + rr + 2; x++) {
      if (!enMundo(x, y)) continue;
      const i = idx(x, y);
      if (dentro[i] && T[i] !== NUCLEO && Math.hypot(x - cx, (y - cy) * 1.2) < rr) { T[i] = t; colExtra[i] = cols[ruido[i] % cols.length]; vis[i] = 1; }
    }
    if (t === AGUA) { const [fx, fy] = dePolar(ang, s - 7); peces.push({ x: fx, y: fy, vx: 7, t: 0, x0: 0, y0: 0, espera: 0 }); }
  };
  for (let j = 0; j < (T0.lagos || 0); j++) lago(rng() * Math.PI * 2, AGUA, agua);
  for (let j = 0; j < (T0.lavaSup || 0); j++) lago(rng() * Math.PI * 2, LAVA, lava);
  if (T0.oceano) for (let j = 0; j < 8; j++) { // peces en el mar
    const a = rng() * Math.PI * 2, s = reffDe(a);
    if (s < mar - 4) { const [fx, fy] = dePolar(a, s + 2); peces.push({ x: fx, y: fy, vx: 7, t: 0, x0: 0, y0: 0, espera: 0 }); }
  }
  // ruinas: salas de ladrillo enterradas (con cristales adentro) y columnas rotas en la superficie
  if (T0.ruinas) {
    const ladrillo = ['#9c98a4', '#c9c8c8', '#6a6478', '#3b3548'].map(C), musgo = C('#62a644');
    const pared = (x, y) => { if (!enMundo(x, y)) return; const i = idx(x, y); if (!dentro[i] || T[i] === NUCLEO || T[i] === AGUA) return; T[i] = CORTEZA; const fila = (y % 3 === 2), junta = ((x + (Math.floor(y / 3) & 1) * 3) % 6 === 0); colExtra[i] = fila || junta ? ladrillo[3] : ladrillo[(x + y) % 7 === 0 ? 2 : (y % 3 === 0 ? 1 : 0)]; }; // ladrillos de piedra con juntas oscuras
    for (let j = 0; j < T0.ruinas; j++) {
      const [cx, cy] = enAnillo(R_NUCLEO + 16, R - 22), w = 22 + Math.floor(rng() * 14), h = 12 + Math.floor(rng() * 6);
      const x0 = Math.round(cx - w / 2), y0 = Math.round(cy - h / 2);
      for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) {
        if (!enMundo(x, y)) continue;
        const i = idx(x, y), borde = x < x0 + 3 || x >= x0 + w - 3 || y < y0 + 3 || y >= y0 + h - 3;
        if (T[i] === NUCLEO || !dentro[i]) continue;
        if (borde) pared(x, y);
        else { T[i] = TUNEL; }
      }
      // un tesoro de cristales en el piso de la sala
      for (let x = x0 + 4; x < x0 + w - 4; x += 3) if (rng() < 0.6) { const i = idx(x, y0 + h - 4); if (enMundo(x, y0 + h - 4)) { T[i] = CRISTAL; colExtra[i] = C(['#e0f7ff', '#29adff', '#ff77a8'][j % 3]); } }
    }
    for (let j = 0; j < 6; j++) { // columnas rotas sobre la superficie
      const a = rng() * Math.PI * 2, s = reffDe(a), alto = 10 + Math.floor(rng() * 14), [bx, by] = dePolar(a, s - 1);
      for (let k = 0; k < alto; k++) for (let dx = (k < 2 || k === alto - 1 ? -3 : -2); dx <= (k < 2 || k === alto - 1 ? 3 : 2); dx++) { // base y capitel más anchos
        const x = Math.round(bx) + dx, y = Math.round(by) - k;
        if (!enMundo(x, y)) continue;
        const i = idx(x, y);
        if (T[i] !== VACIO) continue;
        T[i] = CORTEZA; dentro[i] = 1; vis[i] = 1; colExtra[i] = k === alto - 1 && dx % 2 ? musgo : dx === -2 || dx === -3 ? ladrillo[1] : dx >= 2 ? ladrillo[2] : (k % 4 === 3 ? ladrillo[3] : ladrillo[0]); // luz a la izquierda, junta cada 4
      }
    }
  }
  let intentos = 0;
  while (rocas.length < (T0.rocas || 0) && intentos++ < 500) {
    const a = rng() * Math.PI * 2, d = R_NUCLEO + 12 + rng() * (R - R_NUCLEO - 30);
    const [rx0, ry0] = dePolar(a, d);
    crearRoca(Math.round(rx0), Math.round(ry0), 4 + rng() * 6, 3 + rng() * 5, rng, false);
  }
  let ia = 0;
  while (arboles.length < (T0.arboles || 0) && ia++ < 400) {
    const p = superficie(rng() * Math.PI * 2);
    const debajo = tipo(...debajoDe(p));
    if (debajo === AGUA || debajo === LAVA || arboles.some(o => Math.hypot(o.x - p[0], o.y - p[1]) < 16)) continue;
    arboles.push({ x: p[0], y: p[1], cd: 0 });
  }
  for (const p of peces) { p.x0 = p.x; p.y0 = p.y; }
  peces = peces.filter(p => tipo(Math.floor(p.x), Math.floor(p.y)) === AGUA);
  casa.x = Math.round(CX); casa.y = superficie(-Math.PI / 2)[1];
  if (L.vecino) decorarVecino(L); // (vecinos.js)
  for (let i = 0; i < N; i++) pintar(i);
}
