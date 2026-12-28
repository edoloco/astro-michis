'use strict';
// ============================================================
//  CONSTRUIR: paredes en tres capas y objetos, píxel a píxel
//  Un píxel de construcción mide lo mismo que un píxel del michi.
//  Paredes: atrás (la pared del fondo), dentro (paredes y techo: chocan)
//  y frente (la fachada, que se oculta cuando el michi entra).
//  Objetos («muebles»): se dibujan en un plano y se colocan armados.
//  Todo se guarda por lugar en mapa.construcciones.
//  El editor está en editor.js; Constructo Cat y Picto-Miau en vecinos.js.
// ============================================================
const T_MADERA = 18, T_METAL = 19, T_VIDRIO = 20; // celdas sólidas de la capa «dentro» (17 + material)
const MAT = [null, { id: 'madera', nombre: 'madera' }, { id: 'metal', nombre: 'metal' }, { id: 'vidrio', nombre: 'vidrio' }];
const ATRAS = 0, DENTRO = 1, FRENTE = 2;
const NOMBRE_CAPA = ['Atrás', 'Dentro', 'Frente'];
// los colores: 0 = natural, 1 = madera tallada (viene en el plano de la puerta), 2 en adelante = pigmentos de Picto-Miau (madera y metal)
const PX_PIGMENTO = 8000;
const PIGMENTOS = [
  { id: 'pescado', nombre: 'Naranja pez', hex: '#e8932a', cuesta: { pescado: 1 } },
  { id: 'pezCocido', nombre: 'Naranja asado', hex: '#d98f6c', cuesta: { pezCocido: 1 } },
  { id: 'hojas', nombre: 'Verde hoja', hex: '#3a7a3e', cuesta: { hojas: 5 } },
  { id: 'catnip', nombre: 'Verde catnip', hex: '#9bcc50', cuesta: { catnip: 1 } },
  { id: 'hierro', nombre: 'Rojo óxido', hex: '#b0233a', cuesta: { hierro: 5 } },
  { id: 'cristal', nombre: 'Celeste cristal', hex: '#5a94de', cuesta: { cristal: 3 } },
  { id: 'carbon', nombre: 'Negro carbón', hex: '#24242f', cuesta: { carbon: 5 } },
  { id: 'polvora', nombre: 'Gris pólvora', hex: '#6a6478', cuesta: { polvora: 5 } },
  { id: 'queso', nombre: 'Amarillo queso', hex: '#ffc845', cuesta: { queso: 1 } },
  { id: 'leche', nombre: 'Blanco leche', hex: '#ebeae0', cuesta: { leche: 1 } },
  { id: 'huevo', nombre: 'Morado cucatruca', hex: '#7f43ae', cuesta: { huevo: 1 } },
];
const pigmentoDe = c => PIGMENTOS[c - 2];
const sePinta = m => m === 1 || m === 2; // el vidrio no toma pintura

// ---------- colores: la misma madera se ve más oscura mientras más atrás está ----------
const SOMBRA_CAPA = [0.5, 0.78, 1];
function hexConstr(m, c, k) { // color de un píxel según material, tinte y capa
  if (m === 2 && c < 2) return RAMP.piedra[[2, 3, 4][k]];
  if (m === 3) return RAMP.azul[[2, 3, 4][k]];
  if (c === 0) return RAMP.madera[[1, 3, 4][k]];
  if (c === 1) return RAMP.madera[[0, 1, 2][k]];
  const p = pigmentoDe(c);
  const rgb = hexARgb(p ? p.hex : '#ff00ff'), gris = m === 2 ? hexARgb(RAMP.piedra[4]) : null; // en el metal la pintura queda un poco más fría
  return rgbAHex(rgb.map((v, q) => (gris ? v * 0.8 + gris[q] * 0.2 : v) * SOMBRA_CAPA[k]));
}
const cacheConstr = new Map();
// n: luz del píxel, de 0 (muy oscuro) a 15; 8 es el color tal cual
function luzHex(hex, n) { return n === 8 ? hex : rgbAHex(hexARgb(hex).map(v => Math.min(255, v * (0.6 + n * 0.05)))); }
function pxConstr(m, c, k, n = 8) {
  const q = m + c * 4 + k * 1024 + n * 4096;
  let v = cacheConstr.get(q);
  if (v === undefined) { v = empacar(luzHex(hexConstr(m, c, k), n)); if (m === 3) v = ((v & 0xffffff) | (140 << 24)) >>> 0; cacheConstr.set(q, v); }
  return v;
}
function mezclarPx(a, b) { // el vidrio (a, transparente) sobre otro color
  const q = (a >>> 24) / 255, f = s => Math.round(((a >>> s) & 255) * q + ((b >>> s) & 255) * (1 - q));
  return ((255 << 24) | (f(16) << 16) | (f(8) << 8) | f(0)) >>> 0;
}

// ---------- las tres capas del lugar cargado ----------
let capas = null;   // { m: [atrás, dentro, frente], c: [...] } o null si aquí no se ha construido
let muebles = [];   // objetos colocados
let fuegos = new Map(); // celdas de madera ardiendo: capa * N + i -> segundos
const cvMueble = new WeakMap();
function soltarConstrucciones() { capas = null; muebles = []; fuegos = new Map(); sombraSucia.clear(); fachada = null; if (typeof sellos !== 'undefined') sellos = new Map(); if (typeof gato !== 'undefined') gato.sentado = null; }
function asegurarCapas() {
  if (!capas) capas = { m: [0, 1, 2].map(() => new Uint8Array(N)), c: [0, 1, 2].map(() => new Uint8Array(N)) };
  return capas;
}
const hayConstr = (k, i) => capas ? capas.m[k][i] : 0;
// el sombreado: luz arriba y a la izquierda, sombra abajo y a la derecha, vetas en la madera, brillos en
// el metal y el vidrio. hay(dx, dy): ¿hay pared al lado?
function luzConstr(m, x, y, hay) {
  const arr = !hay(0, -1), aba = !hay(0, 1), izq = !hay(-1, 0), der = !hay(1, 0), h = hash2((x + ((y * 7) & 15)) >> 2, y);
  let n = 8;
  if (m === 1) n += h < 0.18 ? -1 : h > 0.88 ? 1 : 0; else if (m === 2) n += h > 0.93 ? 1 : 0; else n += (x + y) % 9 < 2 ? 2 : 0;
  if (arr && aba) n += 1; else if (arr) n += 3; else if (aba) n -= 3; else if (!hay(0, 2)) n -= 1;
  if (izq && !der) n += 1; else if (der && !izq) n -= 2;
  return n;
}
function luzCelda(k, i) {
  const L = capas.m[k], x = i % W, y = (i / W) | 0;
  let n = luzConstr(L[i], x, y, (a, b) => y + b >= H || y + b >= 0 && L[idx(x + a, y + b)] > 0);
  if (k === ATRAS) { // el techo y las paredes de dentro dan sombra sobre la del fondo
    for (let d = 1; d <= 5; d++) if (y >= d && capas.m[DENTRO][i - d * W]) { n -= 6 - d; break; }
    for (let d = 1; d <= 2; d++) if (capas.m[DENTRO][idx(x - d, y)] || capas.m[DENTRO][idx(x + d, y)]) { n -= 3 - d; break; }
  }
  return clamp(n, 0, 15);
}
const sombraSucia = new Set(); // celdas (capa * N + i) cuyas vecinas cambiaron: se repintan una vez, antes de dibujar
function ensuciarSombra(k, i) {
  const x = i % W, y = (i / W) | 0, s = (q, a, b) => { if (y + b < 0 || y + b >= H) return; const j = idx(x + a, y + b); if (capas.m[q][j]) sombraSucia.add(q * N + j); };
  s(k, 1, 0); s(k, -1, 0); s(k, 0, 1); s(k, 0, -1); s(k, 0, -2);
  if (k === DENTRO) { for (let d = 0; d <= 5; d++) s(ATRAS, 0, d); for (const a of [-2, -1, 1, 2]) s(ATRAS, a, 0); }
}
function repintarSombras() { // la llama dibujar (juego.js)
  if (!sombraSucia.size) return;
  if (capas) for (const q of sombraSucia) { const k = Math.floor(q / N), i = q % N; if (k === FRENTE) pintarFrente(i); else pintar(i); }
  sombraSucia.clear();
}
// el color que muestra el terreno donde hay algo construido (lo llama pintar, en juego.js); null = nada construido
function pxConstruido(i, t) {
  if (t < T_MADERA && t !== VACIO && t !== TUNEL) return null;
  const at = capas && capas.m[ATRAS][i] ? pxConstr(capas.m[ATRAS][i], capas.c[ATRAS][i], ATRAS, luzCelda(ATRAS, i)) : 0;
  const suelo = dentro[i] ? RAMP_PX.tierra[0] : 0;
  const fondo = at ? ((at >>> 24) < 255 && suelo ? mezclarPx(at, suelo) : at) : suelo;
  if (t < T_MADERA) return at ? fondo : null;
  const d = capas && capas.m[DENTRO][i] ? pxConstr(capas.m[DENTRO][i], capas.c[DENTRO][i], DENTRO, luzCelda(DENTRO, i)) : colExtra[i]; // si no es pared, es una puerta cerrada
  return (d >>> 24) < 255 && fondo ? mezclarPx(d, fondo) : d;
}
function ponerCelda(k, i, m, c) {
  asegurarCapas();
  capas.m[k][i] = m; capas.c[k][i] = sePinta(m) ? c : 0;
  ensuciarSombra(k, i);
  if (k === FRENTE) { pintarFrente(i); return; }
  if (k === DENTRO) { T[i] = m ? 17 + m : dentro[i] ? TUNEL : VACIO; if (!m && MUNDO !== 3) despertarAgua(i); }
  vis[i] = 1;
  pintar(i);
}
// una celda sólida de construcción desapareció (la aplastó una roca, una explosión...): la llama quitarCelda
function olvidarCelda(i) {
  if (capas && capas.m[DENTRO][i]) { capas.m[DENTRO][i] = 0; capas.c[DENTRO][i] = 0; ensuciarSombra(DENTRO, i); return; }
  if (romperSello(i)) return; // (tuberias.js)
  const o = puertaEn(i);
  if (o) romperPixel(o, i % W, (i / W) | 0);
}

// ---------- la fachada: se dibuja delante del michi ----------
let fachada = null; // { cv, x, im, px, mx: [x0,y0,x1,y1] sucio, ver, solo }
let alfaFachada = 1;
function asegurarFachada() {
  if (fachada && fachada.px.length === N) return fachada;
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const im = new ImageData(W, H);
  fachada = { cv, x: cv.getContext('2d'), im, px: new Uint32Array(im.data.buffer), encima: new Map(), sucio: null, ver: 0, solo: null };
  return fachada;
}
function pintarFrente(i) {
  const f = asegurarFachada(), m = hayConstr(FRENTE, i), o = f.encima.get(i);
  f.px[i] = o !== undefined ? o : m ? pxConstr(m, capas.c[FRENTE][i], FRENTE, luzCelda(FRENTE, i)) : 0; // un vidrio en la fachada deja ver el interior
  const x = i % W, y = (i / W) | 0, s = f.sucio;
  if (!s) f.sucio = [x, y, x, y];
  else { if (x < s[0]) s[0] = x; if (y < s[1]) s[1] = y; if (x > s[2]) s[2] = x; if (y > s[3]) s[3] = y; }
  f.ver++;
  discoSucio = true;
}
// los objetos anclados al frente (ventanas) forman parte de la fachada
function refrescarFrente() {
  const hay = muebles.some(o => o.dim === FRENTE);
  if (!fachada && !hay) return;
  const f = asegurarFachada(), antes = [...f.encima.keys()];
  f.encima = new Map();
  for (const o of muebles) if (o.dim === FRENTE) cadaPixel(o, (x, y, m, c) => { const i = idx(x, y); if (enMundo(x, y)) f.encima.set(i, pxConstr(m, c, FRENTE)); });
  for (const i of antes) pintarFrente(i);
  for (const i of f.encima.keys()) pintarFrente(i);
}
function volcarFachada() {
  const f = fachada, s = f.sucio;
  if (!s) return;
  f.x.putImageData(f.im, 0, 0, s[0], s[1], s[2] - s[0] + 1, s[3] - s[1] + 1);
  f.sucio = null;
}
// ¿el michi está detrás de la fachada? (más de la mitad del cuerpo tapado)
function celdaTapada() {
  if (!fachada || !gato.visible) return -1;
  const x0 = Math.floor(gato.x - 3), y0 = Math.floor(gato.y - 3);
  let n = 0, una = -1;
  for (let y = y0; y < y0 + 6; y++) for (let x = x0; x < x0 + 6; x++) if (enMundo(x, y) && fachada.px[idx(x, y)]) { n++; una = idx(x, y); }
  return n >= 19 ? una : -1;
}
// separa la fachada del refugio donde está el michi de las demás
function separarFachada(i0) {
  const f = fachada;
  if (f.solo && f.solo.ver === f.ver && f.solo.es[i0]) return;
  const es = new Uint8Array(N), pila = [i0];
  es[i0] = 1;
  while (pila.length) {
    const i = pila.pop(), x = i % W, y = (i / W) | 0;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      if (!enMundo(x + dx, y + dy)) continue;
      const j = idx(x + dx, y + dy);
      if (!es[j] && f.px[j]) { es[j] = 1; pila.push(j); }
    }
  }
  const lienzo = v => { const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const im = new ImageData(W, H), p = new Uint32Array(im.data.buffer); for (let i = 0; i < N; i++) if (f.px[i] && es[i] === v) p[i] = f.px[i]; cv.getContext('2d').putImageData(im, 0, 0); return cv; };
  f.solo = { ver: f.ver, es, este: lienzo(1), resto: lienzo(0) };
}
function actualizarFachada(dt) {
  const i = celdaTapada();
  if (i >= 0) separarFachada(i);
  alfaFachada = clamp(alfaFachada + (i >= 0 ? -dt : dt) * 4, 0, 1);
}
function dibujarFachada() {
  if (!fachada) return;
  volcarFachada();
  if (estado === 'editor') { if (fachadaVisibleEditor()) ctx.drawImage(fachada.cv, 0, 0); return; } // (editor.js)
  const s = fachada.solo;
  if (alfaFachada >= 1 || !s || s.ver !== fachada.ver) { ctx.drawImage(fachada.cv, 0, 0); return; }
  ctx.drawImage(s.resto, 0, 0);
  const a0 = ctx.globalAlpha;
  if (alfaFachada > 0) { ctx.globalAlpha = a0 * alfaFachada; ctx.drawImage(s.este, 0, 0); ctx.globalAlpha = a0; }
}
// ¿la luz de afuera da en este punto? (la fachada está al aire libre; el interior queda en penumbra)
function luzConstruccion(x, y) {
  if (!enMundo(x, y)) return 0;
  const i = idx(x, y);
  if (fachada && fachada.px[i] && (alfaFachada > 0.5 || !(fachada.solo && fachada.solo.es[i]))) return 1;
  return capas && capas.m[ATRAS][i] ? 0.5 : 0;
}

// ============================================================
//  OBJETOS
//  { n: nombre, w, h, d: dibujo (una letra por píxel), suelto, comp, dim, x, y, flip, ab, cosas }
//  comp: '' | 'montable' | 'recostable' | 'escalable' | 'repisa' | 'cerradura' | 'escotilla' | 'tuberia' (con bocas: tuberias.js). dim: capa donde queda.
//  suelto = cae al suelo; si no, está anclado.
// ============================================================
// letras: '.' vacío, 'M' metal, 'V' vidrio, 'a' madera natural, 'b' tallada, 'c'... pigmentos; metal pintado: 'Â'... (192 + color)
const letraPx = (m, c) => m === 0 ? '.' : m === 2 ? (c < 2 ? 'M' : String.fromCharCode(192 + c)) : m === 3 ? 'V' : String.fromCharCode(97 + c);
const leerPx = ch => !ch || ch === '.' ? [0, 0] : ch === 'M' ? [2, 0] : ch === 'V' ? [3, 0] : ch >= '\u00c0' ? [2, ch.charCodeAt(0) - 192] : [1, ch.charCodeAt(0) - 97];
const esEscotilla = o => o.comp === 'escotilla';
// dónde está en el dibujo el píxel (cx, cy) del objeto; invertida, la escotilla se da vuelta de arriba abajo y lo demás de lado
const indiceLetra = (o, cx, cy) => !o.flip ? cy * o.w + cx : esEscotilla(o) ? (o.h - 1 - cy) * o.w + cx : cy * o.w + o.w - 1 - cx;
const letraEn = (o, cx, cy) => cx < 0 || cy < 0 || cx >= o.w || cy >= o.h ? '.' : o.d[indiceLetra(o, cx, cy)];
function cadaPixel(o, f) {
  for (let cy = 0; cy < o.h; cy++) for (let cx = 0; cx < o.w; cx++) { const ch = letraEn(o, cx, cy); if (ch !== '.') { const [m, c] = leerPx(ch); f(envolverX(o.x + cx), o.y + cy, m, c, cx, cy); } }
}
const letraMundo = (o, x, y) => letraEn(o, Math.round(difX(x, o.x)), y - o.y);
const tocaMueble = (o, x0, y0, w, h) => { const dx = difX(x0, o.x); return dx < o.w && dx + w > 0 && y0 < o.y + o.h && y0 + h > o.y; };
const esPuerta = o => o.comp === 'cerradura' || o.comp === 'escotilla'; // la escotilla es una puerta acostada, para techos y suelos
const esTrepable = o => o.comp === 'escalable';
const esAsiento = o => o.comp === 'montable' || o.comp === 'recostable';
// antes se trepaba todo lo anclado en «dentro» sin uso: esas escaleras ahora son escalables
function actualizarEscaleras(m) {
  if (m.escalables) return;
  m.escalables = true;
  for (const o of [...(m.planos || []), ...Object.values(m.construcciones || {}).flatMap(c => c.m || [])]) if (!o.suelto && o.dim === DENTRO && !o.comp) o.comp = 'escalable';
}
function imagenMueble(o) {
  if (o.item) return imagenCosa(o.item, o.flip); // (materiales.js)
  const clave = o.d + (o.flip ? '1' : '0') + (o.bocas || ''), v = cvMueble.get(o);
  if (v && v.clave === clave) return v.cv;
  const cv = document.createElement('canvas'); cv.width = o.w; cv.height = o.h;
  const x = cv.getContext('2d'), k = o.dim === ATRAS ? DENTRO : FRENTE;
  for (let cy = 0; cy < o.h; cy++) for (let cx = 0; cx < o.w; cx++) {
    const [m, c] = leerPx(letraEn(o, cx, cy));
    if (!m) continue;
    x.globalAlpha = m === 3 ? 0.6 : 1; x.fillStyle = luzHex(hexConstr(m, c, k), clamp(luzConstr(m, cx, cy, (a, b) => letraEn(o, cx + a, cy + b) !== '.'), 0, 15)); x.fillRect(cx, cy, 1, 1);
  }
  if (esTuberia(o) && o.bocas) { x.globalAlpha = 0.55; x.fillStyle = CONTORNO; for (const q of o.bocas) if (o.d[q] !== '.') x.fillRect(o.flip ? o.w - 1 - q % o.w : q % o.w, (q / o.w) | 0, 1, 1); } // las bocas se ven huecas
  cvMueble.set(o, { clave, cv });
  return cv;
}
function costoDibujo(d) { // cuántos píxeles de cada material y cuántos de cada pigmento
  const r = { mat: [0, 0, 0, 0], tinte: {} };
  for (const ch of d) { const [m, c] = leerPx(ch); if (!m) continue; r.mat[m]++; if (c >= 2) r.tinte[c] = (r.tinte[c] || 0) + 1; }
  return r;
}
function textoCosto(q) {
  const p = [];
  for (let m = 1; m <= 3; m++) if (q.mat[m]) p.push(`${q.mat[m]} ${MAT[m].nombre}`);
  for (const c in q.tinte) p.push(`${q.tinte[c]} ${pigmentoDe(c).nombre.toLowerCase()}`);
  return p.join(' + ');
}
// lo que tienes: guardado más lo que llevas en la mochila
const tengo = k => (inv[k] || 0) + ((inv.bolsa && inv.bolsa[k]) || 0);
function gastar(k, n) {
  const b = Math.min(n, (inv.bolsa && inv.bolsa[k]) || 0);
  if (b) inv.bolsa[k] -= b;
  inv[k] = Math.max(0, (inv[k] || 0) - (n - b));
}
const pigmentoQueda = c => (inv.pigmentos && inv.pigmentos[pigmentoDe(c).id]) || 0;
function faltaPara(q) {
  const p = [];
  for (let m = 1; m <= 3; m++) if (q.mat[m] > tengo(MAT[m].id)) p.push(`${q.mat[m] - tengo(MAT[m].id)} ${MAT[m].nombre}`);
  for (const c in q.tinte) if (q.tinte[c] > pigmentoQueda(c)) p.push(`pigmento ${pigmentoDe(c).nombre.toLowerCase()}`);
  return p.join(', ');
}
function pagar(q) {
  for (let m = 1; m <= 3; m++) if (q.mat[m] > 0) gastar(MAT[m].id, q.mat[m]); else if (q.mat[m] < 0) inv[MAT[m].id] = (inv[MAT[m].id] || 0) - q.mat[m]; // negativo: se devuelve
  for (const c in q.tinte) if (q.tinte[c] > 0) inv.pigmentos[pigmentoDe(c).id] -= q.tinte[c];
}

// ---------- puertas: dibujada de frente cuando está abierta; cerrada solo se ve su última línea ----------
// la puerta cierra en su columna derecha; la escotilla, en su fila de abajo (invertidas, en la izquierda y en la de arriba)
const colPuerta = o => envolverX(o.x + (o.flip ? 0 : o.w - 1));
const filaPuerta = o => o.y + (o.flip ? 0 : o.h - 1);
const enLineaPuerta = (o, x, y) => esEscotilla(o) ? y === filaPuerta(o) : x === colPuerta(o);
function michiEstorba(o) { // está justo donde cierra
  if (esEscotilla(o)) { const dx = difX(gato.x, o.x), dy = filaPuerta(o) - gato.y; return dx > -3 && dx < o.w + 3 && dy >= -8 && dy < 3; }
  const dx = difX(colPuerta(o), gato.x);
  return dx >= -4 && dx < 3.5 && gato.y > o.y - 3 && gato.y < o.y + o.h + 3;
}
function celdasPuerta(o) {
  const r = [];
  if (esEscotilla(o)) { const y = filaPuerta(o); for (let cx = 0; cx < o.w; cx++) { const [m, c] = leerPx(letraEn(o, cx, y - o.y)); if (m && enMundo(o.x + cx, y)) r.push([idx(o.x + cx, y), m, c]); } return r; }
  for (let cy = 0; cy < o.h; cy++) { const [m, c] = leerPx(letraEn(o, o.flip ? 0 : o.w - 1, cy)); if (m) r.push([idx(colPuerta(o), o.y + cy), m, c]); }
  return r;
}
function cerrarHoja(o) {
  o.ab = false;
  for (const [i, m, c] of celdasPuerta(o)) { if (T[i] !== VACIO && T[i] !== TUNEL) continue; T[i] = 17 + m; colExtra[i] = pxConstr(m, c, FRENTE); vis[i] = 1; pintar(i); }
}
function abrirHoja(o) {
  o.ab = true;
  for (const [i] of celdasPuerta(o)) if (T[i] >= T_MADERA && !hayConstr(DENTRO, i)) { T[i] = dentro[i] ? TUNEL : VACIO; pintar(i); if (MUNDO !== 3) despertarAgua(i); }
}
function puertaEn(i) { const x = i % W, y = (i / W) | 0; return muebles.find(o => esPuerta(o) && !o.ab && enLineaPuerta(o, x, y) && letraMundo(o, x, y) !== '.'); }
function alternarPuerta(o) {
  if (o.ab) {
    if (michiEstorba(o)) { SFX.no(); aviso(`Quítate de la ${esEscotilla(o) ? 'escotilla' : 'puerta'} para cerrarla`, 1.6); return; }
    cerrarHoja(o); tono(180, 0.08, 'square', 0.06, 120);
  } else { abrirHoja(o); tono(140, 0.12, 'square', 0.05, 240); }
  guardarPartida();
}

// ---------- asientos ----------
function asientoDe(o) { // la superficie pareja más ancha del dibujo (si empatan, la más baja)
  const tope = [];
  for (let cx = 0; cx < o.w; cx++) { let cy = 0; while (cy < o.h && letraEn(o, cx, cy) === '.') cy++; tope.push(cy); }
  let mejor = null;
  for (let a = 0; a < o.w;) {
    let b = a; while (b + 1 < o.w && tope[b + 1] === tope[a]) b++;
    if (tope[a] < o.h && (!mejor || b - a > mejor.n || (b - a === mejor.n && tope[a] > mejor.y))) mejor = { n: b - a, x: (a + b + 1) / 2, y: tope[a] };
    a = b + 1;
  }
  return mejor || { x: o.w / 2, y: 0 };
}
// para recostarse: el tramo más ancho sin escalones de más de 1 píxel (la almohada cuenta)
function camaDe(o) {
  let mejor = null;
  const tope = [];
  for (let cx = 0; cx < o.w; cx++) { let cy = 0; while (cy < o.h && letraEn(o, cx, cy) === '.') cy++; tope.push(cy); }
  for (let a = 0; a < o.w;) {
    let b = a; while (b + 1 < o.w && Math.abs(tope[b + 1] - tope[b]) <= 1) b++;
    if (tope[a] < o.h && (!mejor || b - a + 1 > mejor.n)) mejor = { n: b - a + 1, a, b };
    a = b + 1;
  }
  if (!mejor) return { n: 0, x: o.w / 2, y: 0, lado: 1 };
  const alto = (p, q) => { let m = 99; for (let k = p; k <= q; k++) if (k >= 0 && k < o.w) m = Math.min(m, tope[k]); return m; };
  const { a, b, n } = mejor, medio = (a + b) >> 1, izq = alto(a - 2, medio), der = alto(medio + 1, b + 2);
  const cuenta = {}; for (let k = a; k <= b; k++) cuenta[tope[k]] = (cuenta[tope[k]] || 0) + 1;
  return { n, x: (a + b + 1) / 2, y: +Object.keys(cuenta).sort((p, q) => cuenta[q] - cuenta[p])[0], lado: der < izq ? -1 : 1 }; // la cabeza va hacia la almohada o el respaldo (1: a la izquierda)
}
const lugarDe = o => o.comp === 'recostable' ? camaDe(o) : asientoDe(o);
let tCama = 0; // cuánto lleva acostado
function descansar(dt) { // en la cama se duerme sin parar el juego y se recupera lo mismo que en el sillón (vida.js)
  if (!gato.sentado || gato.sentado.comp !== 'recostable') { tCama = 0; return; }
  const antes = tCama;
  tCama += dt;
  if (tCama < 1.5) return;
  if (Math.floor(tCama / 0.9) !== Math.floor(antes / 0.9)) particula(gato.x, gato.y - 5, 3, -9, '#ffffff', 1.4);
  if (inv.vitOn && inv.vit < MAX_SIESTA) { inv.vit = Math.min(MAX_SIESTA, inv.vit + 5 * dt); if (inv.vit >= MAX_SIESTA) aviso(`¡Qué buena siesta! Vitalidad: ${MAX_SIESTA}%`, 2.5); }
}
function sentarse(o) {
  const s = lugarDe(o);
  gato.sentado = o; gato.vt = gato.vu = gato.vx = gato.vy = 0;
  gato.x = envolverX(o.x + s.x); gato.y = o.y + s.y - 3;
  SFX.bip();
}
// en el asiento el michi no se mueve hasta que se le pida algo (lo llama actualizarGato)
function sigueSentado() {
  const o = gato.sentado;
  if (!o) return false;
  if (muebles.includes(o) && Math.hypot(ent.x, ent.y) < 0.4 && !pulsado.b) { const s = lugarDe(o); gato.x = envolverX(o.x + s.x); gato.y = o.y + s.y - 3; gato.vt = gato.vu = 0; gato.cavando = 0; return true; }
  gato.sentado = null;
  return false;
}

// ---------- repisas: guardan cosas en sus huecos y encima ----------
SPRITES.quesito = ['..YY', 'YYoY', 'YYYY']; SPRITES.hojita = ['.vv.', 'vvvv', '.Vv.', '..V.'];
const COSAS_REPISA = { pescado: ['pez', 'Pescado'], pezCocido: ['pezCocido', 'Pescado asado'], queso: ['quesito', 'Queso'], leche: ['leche', 'Botella de leche'], catnip: ['hojita', 'Catnip'], huevo: ['huevoCuca', 'Huevo de cucatruca'], bombas: ['bomba', 'Explosivo'] };
for (const k of ['quesito', 'hojita']) SPR[k] = hacerSprite(SPRITES[k]);
function ranurasDe(o) {
  const r = [];
  for (let cy = 0; cy < o.h; cy++) for (let a = 0; a < o.w;) {
    const libre = cx => { if (letraEn(o, cx, cy) === '.') return false; for (let k = 1; k <= 4; k++) if (letraEn(o, cx, cy - k) !== '.') return false; return true; };
    if (!libre(a)) { a++; continue; }
    let b = a; while (b + 1 < o.w && libre(b + 1)) b++;
    const ancho = b - a + 1, n = ancho >= 4 ? Math.max(1, Math.floor(ancho / 7)) : 0;
    for (let k = 0; k < n; k++) r.push([a + (k + 0.5) * ancho / n, cy]);
    a = b + 1;
  }
  return r;
}
function invertirMueble(o) { // en espejo, de izquierda a derecha (la escotilla, de arriba abajo); lo guardado sigue en su hueco
  const antes = o.comp === 'repisa' ? ranurasDe(o) : [];
  if (esTuberia(o)) { soltarSellos(o); vaciarTubo(o); }
  o.flip = !o.flip;
  if (!antes.length) return;
  const cosas = {}, ahora = ranurasDe(o);
  for (const k in o.cosas || {}) { const q = antes[k], j = q ? ahora.findIndex(p => p[1] === q[1] && Math.abs(p[0] - (o.w - q[0])) < 0.01) : -1; cosas[j < 0 ? k : j] = o.cosas[k]; }
  o.cosas = cosas;
}
function abrirRepisa(o) {
  const huecos = ranurasDe(o);
  o.cosas = o.cosas || {};
  const libre = () => huecos.findIndex((_, k) => !o.cosas[k]);
  abrirLista('construir', `${o.n}: caben ${huecos.length} cosas en sus huecos y encima.`, () => {
    const ops = [];
    for (const k in o.cosas) { const q = COSAS_REPISA[o.cosas[k]]; if (q) ops.push({ n: 'Sacar ' + q[1].toLowerCase(), ok: () => true, hacer: () => { inv[o.cosas[k]] = (inv[o.cosas[k]] || 0) + 1; delete o.cosas[k]; SFX.bip(); guardarPartida(); } }); }
    for (const k in COSAS_REPISA) if (inv[k] > 0) ops.push({ n: 'Poner ' + COSAS_REPISA[k][1].toLowerCase(), coste: `tienes ${inv[k]}`, ok: () => libre() >= 0, motivo: () => 'Ya no cabe nada más.', hacer: () => { o.cosas[libre()] = k; inv[k]--; SFX.guardar(); guardarPartida(); } });
    ops.push({ n: `Recoger ${o.n.toLowerCase()}`, coste: 'vuelve entero a tu mochila', ok: () => true, hacer: () => { cerrarLista(); guardarMueble(o); guardarPartida(); } }); // (recoger.js)
    ops.push({ n: 'Cerrar', ok: () => true, hacer: () => cerrarLista() });
    return ops;
  });
  lista.foco = [gato.x, gato.y];
}
function soltarCosas(o) { for (const k in o.cosas || {}) { inv[o.cosas[k]] = (inv[o.cosas[k]] || 0) + 1; } o.cosas = {}; } // nada se pierde: vuelve a la mochila
// una repisa sostiene al michi por arriba (y a los objetos sueltos)
function repisaBajo(x, y) { // ¿hay una tabla justo bajo los pies, con la caja del michi en (x, y)?
  if (!muebles.length) return false;
  const x0 = Math.floor(x - 3), yp = Math.floor(y - 3) + 6;
  for (const o of muebles) {
    if (o.comp !== 'repisa' || o.dim === FRENTE || !tocaMueble(o, x0, yp, 6, 1)) continue;
    for (let xx = x0; xx < x0 + 6; xx++) if (letraMundo(o, xx, yp) !== '.' && letraMundo(o, xx, yp - 1) === '.') return true;
  }
  return false;
}
function frenoRepisa(baja) { // cuánto puede caer antes de posarse en una repisa
  if (!muebles.length) return baja;
  for (let k = 0; k < baja; k++) if (repisaBajo(gato.x, gato.y + k)) return k;
  return baja;
}
function enEscalera(x, y) { return muebles.some(o => esTrepable(o) && tocaMueble(o, Math.floor(x - 3), Math.floor(y - 3), 6, 6)); }

// ---------- física de los sueltos ----------
function apoyado(o) {
  let si = false;
  cadaPixel(o, (x, y, m, c, cx, cy) => {
    if (si || letraEn(o, cx, cy + 1) !== '.') return;
    if (y + 1 >= H || solidoGato(tipo(x, y + 1))) { si = true; return; }
    for (const p of muebles) if (p !== o && (p.comp === 'repisa' || esTrepable(p) || (o.item && !p.item)) && p.dim !== FRENTE && letraMundo(p, x, y + 1) !== '.' && letraMundo(p, x, y) === '.') { si = true; return; }
  });
  return si;
}
function actualizarMuebles(dt) {
  for (const o of muebles) {
    if (o.arde > 0) { // se quema de a poco
      o.arde -= dt;
      if (Math.random() < dt * 14) { const k = Math.floor(Math.random() * o.d.length); if (leerPx(o.d[k])[0] === 1) { const cx = k % o.w; particula(o.x + (o.flip ? o.w - 1 - cx : cx), o.y + ((k / o.w) | 0), 0, -20, '#ffa300', 0.5); quitarLetra(o, k); } }
    }
    if (!o.suelto || o.fuera) continue;
    if (!o.vy && (o.tRev = (o.tRev || 0) - dt) > 0) continue;
    o.tRev = 0.15;
    if (apoyado(o)) { if (o.vy > 40) { SFX.viga(); for (let k = 0; k < 5; k++) particula(o.x + Math.random() * o.w, o.y + o.h, (Math.random() - 0.5) * 20, -8, '#c2c3c7', 0.3); } o.vy = 0; o.acum = 0; continue; }
    o.vy = Math.min(120, (o.vy || 0) + GRAV * factorGravedad() * dt + 0.01);
    o.acum = (o.acum || 0) + o.vy * dt;
    while (o.acum >= 1 && !apoyado(o)) { o.y++; o.acum--; }
  }
  if (muebles.some(o => o.fuera)) quitarMuebles(o => o.fuera);
}
function quitarMuebles(f) {
  for (const o of muebles) if (f(o)) { if (esPuerta(o) && !o.ab) abrirHoja(o); if (esTuberia(o)) { soltarSellos(o); vaciarTubo(o); } if (gato.sentado === o) gato.sentado = null; }
  muebles = muebles.filter(o => !f(o));
  refrescarFrente();
}
function quitarLetra(o, k) {
  o.d = o.d.slice(0, k) + '.' + o.d.slice(k + 1);
  if (o.n0 === undefined) o.n0 = [...o.d].filter(c => c !== '.').length + 1;
  if ([...o.d].filter(c => c !== '.').length < o.n0 * 0.55 && !o.fuera) { // se desarma del todo
    o.fuera = true; soltarCosas(o); ruidoS(0.25, 0.12, 700);
    cadaPixel(o, (x, y, m, c) => { if (Math.random() < 0.6) particula(x, y, (Math.random() - 0.5) * 50, -Math.random() * 40, hexConstr(m, c, FRENTE), 0.7); });
  }
}
function romperPixel(o, x, y) {
  const cx = Math.round(difX(x, o.x)), cy = y - o.y;
  if (letraEn(o, cx, cy) === '.') return;
  if (esPuerta(o) && !o.ab && enLineaPuerta(o, x, y)) { const i = idx(x, y); if (T[i] >= T_MADERA) { T[i] = dentro[i] ? TUNEL : VACIO; pintar(i); } }
  quitarLetra(o, indiceLetra(o, cx, cy));
}

// ============================================================
//  ROTURAS Y FUEGO
//  madera: se rompe con disparos y explosiones; se quema solo si la toca una llama (o una explosión)
//  metal: solo se rompe con explosiones · vidrio: disparos y explosiones
// ============================================================
function esquirla(x, y, m, c) { particula(x, y, (Math.random() - 0.5) * 50, (Math.random() - 0.7) * 45, m === 3 ? '#cdf1fb' : hexConstr(m, c, FRENTE), 0.6); }
function encender(k, i, t = 0.9 + Math.random()) { if (capas && capas.m[k][i] === 1 && !fuegos.has(k * N + i)) fuegos.set(k * N + i, t); }
function impactoConstruccion(x, y) { // un disparo dio en algo sólido
  if (MUNDO === 3 || !PLANO) return;
  x = Math.floor(envolverX(x)); y = Math.floor(y);
  if (!enMundo(x, y)) return;
  const t = tipo(x, y);
  if (t < T_MADERA) return;
  if (t === T_METAL) { tono(1800, 0.05, 'square', 0.03, 900); return; }
  if (t === T_VIDRIO) tono(2200, 0.15, 'triangle', 0.05, 900); else ruidoS(0.08, 0.08, 900);
  for (let yy = y - 1; yy <= y + 1; yy++) for (let xx = x - 1; xx <= x + 1; xx++) {
    const tt = tipo(xx, yy);
    if (tt !== T_MADERA && tt !== T_VIDRIO) continue;
    const i = idx(xx, yy);
    esquirla(xx, yy, tt - 17, hayConstr(DENTRO, i) ? capas.c[DENTRO][i] : 0);
    quitarCelda(i);
  }
}
function disparoAMueble(l) { // los objetos de adentro también reciben los disparos (las puertas cerradas son sólidas y van aparte)
  if (!muebles.length || MUNDO === 3) return false;
  const x = Math.floor(envolverX(l.x)), y = Math.floor(l.y);
  if (disparoACosa(x, y)) return true; // (materiales.js)
  for (const o of muebles) {
    if (o.item || o.dim !== DENTRO || esPuerta(o) || o.fuera || gato.sentado === o) continue;
    const [m, c] = leerPx(letraMundo(o, x, y));
    if (!m) continue;
    if (m === 2) { tono(1800, 0.05, 'square', 0.03, 900); return true; }
    for (let yy = y - 1; yy <= y + 1; yy++) for (let xx = x - 1; xx <= x + 1; xx++) if (leerPx(letraMundo(o, xx, yy))[0] !== 2) romperPixel(o, envolverX(xx), yy);
    esquirla(x, y, m, c); ruidoS(0.08, 0.08, 900);
    return true;
  }
  return false;
}
function explosionConstruccion(bx, by, r) {
  if (MUNDO === 3 || (!capas && !muebles.length)) return;
  for (let y = Math.floor(by - r - 4); y <= by + r + 4; y++) for (let x = Math.floor(bx - r - 4); x <= bx + r + 4; x++) {
    if (!enMundo(x, y) || !capas) continue;
    const d = Math.hypot(x - bx, y - by), i = idx(x, y);
    for (let k = 0; k < 3; k++) {
      const m = capas.m[k][i];
      if (!m) continue;
      if (d <= r) { if (Math.random() < 0.15) esquirla(x, y, m, capas.c[k][i]); ponerCelda(k, i, 0, 0); }
      else if (Math.random() < 0.12) encender(k, i);
    }
  }
  for (const o of muebles) {
    if (!tocaMueble(o, Math.floor(bx - r), by - r, r * 2, r * 2)) continue;
    if (o.item) { calentarCosa(o); continue; }
    const golpes = [];
    cadaPixel(o, (x, y) => { if (Math.hypot(difX(x, bx), y - by) <= r) golpes.push([x, y]); });
    for (const [x, y] of golpes) romperPixel(o, x, y);
    if (golpes.length && !o.fuera && /[a-z]/.test(o.d)) o.arde = 1.5;
  }
  quitarMuebles(o => o.fuera);
}
let tFuego2 = 0;
function actualizarFuego(dt) {
  // la lava enciende la madera que toca
  if ((tFuego2 -= dt) <= 0) {
    tFuego2 = 0.5;
    if (capas && typeof lavaAct !== 'undefined') for (const i of lavaAct) if (T[i] === LAVA) prenderVecinas(i, 0.5, 0.5);
  }
  if (!fuegos.size) { if (fondos.length) { fondos = []; deFondo.clear(); } fuegoVivo.clear(); return; }
  const llueve = clima.ev === 'lluvia' || clima.ev === 'nieve';
  for (const [q, t] of [...fuegos]) {
    const k = Math.floor(q / N), i = q % N, x = i % W, y = (i / W) | 0;
    if (!capas || capas.m[k][i] !== 1) { fuegos.delete(q); continue; }
    if ((llueve && Math.random() < dt * 2 && !bajoTecho(x, y)) || [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => tipo(x + a, y + b) === AGUA)) { fuegos.delete(q); particula(x, y, 0, -12, '#c2c3c7', 0.6); continue; }
    if (t > dt) { fuegos.set(q, t - dt); if (Math.random() < dt * 1.5) particula(x, y - 1, (Math.random() - 0.5) * 8, -14, Math.random() < 0.6 ? '#ffa300' : '#5f574f', 0.5); continue; }
    fuegos.delete(q);
    ponerCelda(k, i, 0, 0);
    if (k === DENTRO) { encender(FRENTE, i, 0.2 + Math.random() * 0.5); quemarFondo(x, y); } // la fachada se quema donde tapa la pared; el fondo, en proporción (materiales.js)
    if (deFondo.delete(q)) continue;
    const vivo = fuegoVivo.get(q);
    if (vivo) { fuegoVivo.delete(q); extenderVivo(k, i, vivo); }
    prenderVecinas(i, 0.21, 0.03, k); // casi siempre se apaga solo: deja un hoyo, no se lleva la casa entera
    for (const o of muebles) if (!o.item && !o.arde && Math.random() < 0.05 && letraMundo(o, x, y) !== '.') o.arde = 1.5;
  }
  if (gato.vivo && estado === 'juego') { // quema al michi si pisa las llamas
    gato.tQuema = Math.max(0, (gato.tQuema || 0) - dt);
    if (!gato.tQuema) for (const q of fuegos.keys()) if (Math.floor(q / N) === DENTRO) { const i = q % N; if (Math.abs(difX(i % W, gato.x)) < 4.5 && Math.abs(((i / W) | 0) - gato.y) < 4.5) { gato.tQuema = 1.5; danarGato(1, 'fuego'); break; } }
  }
}
function prenderVecinas(i, p, otras, capa) { // capa: la que ardía; a las otras dos les llega menos
  const x = i % W, y = (i / W) | 0;
  for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (enMundo(x + a, y + b)) for (let k = 0; k < 3; k++) if (Math.random() < (k === capa ? p : otras)) encender(k, idx(x + a, y + b));
}

// ============================================================
//  REGLA: un refugio nunca queda cerrado (salvo por una puerta)
//  Se busca hasta dónde llega un michi (un paso de 6 x 7) desde el cielo.
// ============================================================
const ALTO_MICHI = 10, ALTO_PASO = 7; // el paso admite un escalón de 3 píxeles: el suelo casi nunca es parejo
function alcanceMichi() {
  const S = new Uint8Array(N), G = new Uint8Array(N), A = new Uint8Array(N);
  for (let i = 0; i < N; i++) if (solidoGato(T[i]) && !(T[i] >= T_MADERA && !hayConstr(DENTRO, i))) S[i] = 1; // las puertas se pueden abrir
  // G[i] = la caja del michi cabe con su esquina de arriba a la izquierda en i
  const col = new Uint8Array(N); // cuántas celdas libres hacia abajo (hasta el alto del paso)
  for (let y = H - 1; y >= 0; y--) for (let x = 0; x < W; x++) { const i = y * W + x; col[i] = S[i] ? 0 : Math.min(ALTO_PASO, y === H - 1 ? 1 : col[i + W] + 1); }
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let ok = 1; for (let k = 0; k < 6 && ok; k++) if (col[y * W + (x + k) % W] < ALTO_PASO) ok = 0; G[y * W + x] = ok; }
  const pila = [];
  for (let x = 0; x < W; x++) if (G[x]) { A[x] = 1; pila.push(x); }
  while (pila.length) {
    const i = pila.pop(), x = i % W, y = (i / W) | 0;
    for (const j of [y * W + (x + 1) % W, y * W + (x + W - 1) % W, y ? i - W : -1, y < H - 1 ? i + W : -1]) if (j >= 0 && G[j] && !A[j]) { A[j] = 1; pila.push(j); }
  }
  return { G, A };
}
function encerradas(antes) { // lugares donde cabe un michi, a los que antes se llegaba y ahora no
  const { G, A } = alcanceMichi(), r = [];
  for (let i = 0; i < N; i++) if (G[i] && !A[i] && antes.A[i]) r.push(i);
  return r;
}

// ============================================================
//  GUARDAR (por lugar, dentro del mapa)
// ============================================================
function comprimirCapa(k) { // "hueco.valor.largo" en base 36
  const p = [], M = capas.m[k], C = capas.c[k];
  let ult = 0;
  for (let i = 0; i < N; i++) {
    if (!M[i]) continue;
    const v = M[i] + C[i] * 4; let n = 1;
    while (i + n < N && M[i + n] + C[i + n] * 4 === v) n++;
    p.push((i - ult).toString(36) + '.' + v.toString(36) + (n > 1 ? '.' + n.toString(36) : ''));
    ult = i + n; i += n - 1;
  }
  return p.join(',');
}
function anotarConstrucciones(id) {
  if (!mapa.construcciones) mapa.construcciones = {};
  const c = capas ? [0, 1, 2].map(comprimirCapa) : ['', '', ''];
  const m = muebles.filter(o => !o.fuera).map(({ n, w, h, d, suelto, comp, dim, x, y, flip, ab, cosas, n0, item, fuego, bocas }) => ({ n, w, h, d, suelto, comp, dim, x, y, flip, ab, cosas, n0, item, fuego, bocas }));
  if (!m.length && !c.some(Boolean)) { delete mapa.construcciones[id]; return; }
  mapa.construcciones[id] = { c, m };
}
function restaurarConstrucciones(id) {
  soltarConstrucciones();
  const g = mapa.construcciones && mapa.construcciones[id];
  if (!g) return;
  asegurarCapas();
  g.c.forEach((txt, k) => {
    let i = 0;
    for (const e of (txt || '').split(',')) {
      if (!e) continue;
      const [a, v, n] = e.split('.'), val = parseInt(v, 36), largo = n ? parseInt(n, 36) : 1;
      i += parseInt(a, 36);
      for (let q = 0; q < largo && i < N; q++, i++) {
        if (k === ATRAS && T[i] !== VACIO && T[i] !== TUNEL && cavable(T[i])) T[i] = TUNEL; // la torreta regeneró el suelo: el interior del refugio se respeta
        ponerCelda(k, i, val & 3, val >> 2);
      }
    }
  });
  muebles = g.m.map(o => Object.assign({}, o, { cosas: Object.assign({}, o.cosas) }));
  for (const o of muebles) if (esPuerta(o) && !o.ab) cerrarHoja(o);
  refrescarFrente();
}
// columnas donde no debe aterrizar la nave: hay un refugio o vive un vecino
function columnasOcupadas() {
  const o = new Uint8Array(W);
  if (capas) for (let k = 0; k < 3; k++) for (let i = 0; i < N; i++) if (capas.m[k][i]) o[i % W] = 1;
  for (const m of muebles) for (let x = 0; x < m.w; x++) o[envolverX(m.x + x)] = 1;
  const v = zonaVecino(); // (vecinos.js)
  if (v) for (let x = v[0]; x <= v[1]; x++) o[envolverX(x)] = 1;
  return o;
}
function anguloLibre(a) {
  const oc = columnasOcupadas(), x0 = Math.floor(xDeAngulo(a));
  if (!oc.some(Boolean)) return a;
  for (const margen of [64, 36]) for (let d = 0; d < W / 2; d++) for (const s of [1, -1]) {
    let ok = true;
    for (let q = -margen; q <= margen && ok; q++) if (oc[envolverX(x0 + d * s + q)]) ok = false;
    if (ok) return anguloDeX(envolverX(x0 + d * s) + 0.5);
  }
  return a;
}

// ============================================================
//  EN EL JUEGO
// ============================================================
function muebleCerca() { // el objeto con el que se puede hacer algo
  if (!muebles.length || MUNDO === 3) return null;
  if (gato.sentado) return gato.sentado;
  let mejor = null, dm = 1e9;
  for (const o of muebles) {
    if (o.dim === FRENTE || !o.comp || esTrepable(o) || esTuberia(o) || o.fuera) continue;
    if (o.comp === 'repisa' && !ranurasDe(o).length) continue;
    const cx = esPuerta(o) ? colPuerta(o) + 0.5 : o.x + o.w / 2, dx = Math.abs(difX(cx, gato.x)), dy = Math.max(0, Math.abs(o.y + o.h / 2 - gato.y) - o.h / 2 - 3);
    if (esEscotilla(o)) { // se alcanza desde abajo, aunque esté en el techo, y desde encima
      const f = filaPuerta(o) - gato.y, lx = Math.abs(difX(o.x + o.w / 2, gato.x)), d = lx + Math.abs(f) / 3;
      if (lx <= o.w / 2 + 5 && f > -20 && f < 9 && d < dm) { dm = d; mejor = o; }
      continue;
    }
    if (dx > (esPuerta(o) ? 9 : o.w / 2 + 4) || dy > 3) continue;
    const d = dx + dy + (esPuerta(o) ? -2 : 0);
    if (d < dm) { dm = d; mejor = o; }
  }
  return mejor;
}
function textoMueble() {
  const o = muebleCerca();
  if (!o) return '';
  return esPuerta(o) ? (o.ab ? 'cerrar la ' : 'abrir la ') + (esEscotilla(o) ? 'escotilla' : 'puerta') : esAsiento(o) ? (gato.sentado ? 'levantarse' : o.comp === 'montable' ? 'sentarse' : 'recostarse') : 'usar ' + o.n.toLowerCase();
}
function usarMueble() {
  const o = muebleCerca();
  if (!o) return;
  if (esPuerta(o)) alternarPuerta(o);
  else if (esAsiento(o)) { if (gato.sentado) gato.sentado = null; else sentarse(o); }
  else abrirRepisa(o);
}
function actualizarConstruccion(dt) {
  if (MUNDO === 3) return;
  quitarFocosCosas(); // (materiales.js)
  actualizarMuebles(dt); actualizarTuberias(dt); descansar(dt); actualizarFuego(dt); actualizarCosas(dt); actualizarCocina(dt); actualizarFachada(dt);
}
// el michi se agacha si el techo está muy bajo para su cabeza
Object.assign(SPRITES, {
  agachado: ['...k..k.', '...kkkk.', '...kyky.', '...kkkk.', 'kk.kkk..', '.kkkkk..', '...k.k..'],
  sentado: ['...k..k.', '...kkkk.', '...kyky.', '...kkkk.', '........', '...kkk..', 'kk.kkk..', '.k.kkk..', '..kkkkk.'],
  acostado: ['.k..k......', '.kkkk......', '.ykyk.kkk..', '.kkkkkkkkk.', '..kkkkkkkkk'],
  dormido: ['.k..k......', '.kkkk......', '.kkkk.kkk..', '.kkkkkkkkk.', '..kkkkkkkkk'],
  martillo: ['.GGGG.', 'GGGGGG', '.GnnG.', '..nn..', '..nn..', '..nn..', '..NN..'],
});
for (const n of ['agachado', 'sentado', 'acostado', 'dormido', 'martillo']) SPR[n] = hacerSprite(SPRITES[n]);
for (const n of ['agachado', 'sentado', 'acostado']) SPR[n + 'Rojo'] = hacerSprite(SPRITES[n].map(f => f.replace(/y/g, 'R')));
function poseConstruccion(spr) {
  if (gato.sentado) return gato.sentado.comp !== 'recostable' ? 'sentado' : tCama < 1.5 ? 'acostado' : 'dormido';
  if (spr !== 'quieto' || !capas) return spr;
  const x0 = Math.floor(gato.x - 3), y0 = Math.floor(gato.y - 3);
  for (let y = y0 - 4; y < y0; y++) for (let x = x0 + 1; x < x0 + 5; x++) if (tipo(x, y) >= T_MADERA) return 'agachado';
  return spr;
}
function dibujarMueble(o, ox = o.x, oy = o.y) {
  if (esPuerta(o) && !o.ab) return; // cerrada: su línea ya está en el terreno
  ctx.drawImage(imagenMueble(o), ox, oy);
  if (esTuberia(o)) dibujarGotas(o); // (tuberias.js)
  if (o.comp === 'repisa' && o.cosas) { const r = ranurasDe(o); for (const k in o.cosas) { const q = COSAS_REPISA[o.cosas[k]], p = r[k]; if (q && p) { const im = SPR[q[0]]; ctx.drawImage(im, Math.round(ox + p[0] - im.width / 2), oy + p[1] - im.height); } } }
}
function dibujarMuebles() { // detrás del michi
  if (MUNDO === 3) return;
  for (const k of [ATRAS, DENTRO]) for (const o of muebles) if (o.dim === k) dibujarMueble(o);
}
function dibujarFuego() {
  dibujarFuegoCosas(); // (materiales.js)
  for (const q of fuegos.keys()) {
    const i = q % N, x = i % W, y = (i / W) | 0, f = Math.floor(tiempo * 12 + x * 3 + y * 5) % 3;
    if (Math.floor(q / N) === FRENTE && alfaFachada < 0.5) continue;
    ctx.fillStyle = [RAMP.oro[2], RAMP.oro[3], RAMP.rojo[3]][f]; ctx.fillRect(x, y - (f === 1 ? 1 : 0), 1, f === 1 ? 2 : 1);
  }
}
// Con el michi dentro, la luz se concentra en el refugio: lo de afuera se ve, pero se apaga
// de a poco hacia los bordes (se aplica sobre el mapa de luz antes de suavizarlo, en ambiente.js)
function oscurecerAfuera(gx0, gy0, gw, gh) {
  const s = fachada && fachada.solo, fuerza = 1 - alfaFachada;
  if (!s || fuerza <= 0) return;
  if (!s.caja) { // el rectángulo que ocupa el refugio (puede cruzar el borde donde el mundo da la vuelta)
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    for (let i = 0; i < N; i++) if (s.es[i]) { const d = difX(i % W, gato.x), y = (i / W) | 0; if (d < x0) x0 = d; if (d > x1) x1 = d; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    s.caja = { cx: gato.x + (x0 + x1) / 2, cy: (y0 + y1) / 2, mx: (x1 - x0) / 2, my: (y1 - y0) / 2 };
  }
  const c = s.caja;
  for (let gy = 0; gy < gh; gy++) for (let gx = 0; gx < gw; gx++) {
    const x = (gx0 + gx) * CELDA_LUZ + 2, y = (gy0 + gy) * CELDA_LUZ + 2, k = gy * gw + gx;
    const d = Math.hypot(Math.max(0, Math.abs(difX(x, c.cx)) - c.mx), Math.max(0, Math.abs(y - c.cy) - c.my));
    const t = clamp((d - 4) / 72, 0, 1), f = 1 - fuerza * t * t * (3 - 2 * t) * 0.86;
    if (f < 1) { luzR[k] *= f; luzG[k] *= f; luzB[k] *= f; }
    const p = 0.55 * fuerza * (1 - d / 10); // adentro nunca queda negro, y se funde con lo de afuera
    if (p > 0) { luzR[k] = Math.max(luzR[k], p); luzG[k] = Math.max(luzG[k], p * 0.92); luzB[k] = Math.max(luzB[k], p * 0.85); }
  }
}
