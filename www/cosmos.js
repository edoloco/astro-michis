'use strict';
// ============================================================
//  EL ESPACIO EN ESTILO «DETALLADO»
//  Fondo con nebulosas tramadas, estrellas de la paleta, y planetas y
//  asteroides sombreados como esferas (luz desde arriba a la izquierda),
//  con borde oscuro, terminador tramado y halo de atmósfera en píxeles.
// ============================================================
const LUZ_ESFERA = (() => { const v = [-0.55, -0.62, 0.56], n = Math.hypot(...v); return v.map(c => c / n); })();

// ---------- fondo ----------
let nebulosaCv = null;
function ruidoValor(rng, n) { // rejilla de valores al azar que se repite
  const g = []; for (let i = 0; i < n * n; i++) g.push(rng());
  return (x, y) => {
    const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi;
    const v = (a, b) => g[((b % n + n) % n) * n + ((a % n + n) % n)];
    const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
    const a = v(xi, yi) + (v(xi + 1, yi) - v(xi, yi)) * sx, b = v(xi, yi + 1) + (v(xi + 1, yi + 1) - v(xi, yi + 1)) * sx;
    return a + (b - a) * sy;
  };
}
function hacerNebulosa() {
  const w = 320, h = 240, c = document.createElement('canvas');
  c.width = w; c.height = h;
  const x = c.getContext('2d'), im = x.createImageData(w, h), d = new Uint32Array(im.data.buffer);
  const rng = mulberry32(911), r1 = ruidoValor(rng, 8), r2 = ruidoValor(rng, 16), r3 = ruidoValor(rng, 32);
  const tonos = [RAMP.morado[1], RAMP.morado[2], RAMP.azul[0], RAMP.morado[3], RAMP.azul[1], RAMP.rosa[0]].map(empacar); // no tan oscuro: el michi negro se tiene que ver
  for (let y = 0; y < h; y++) for (let xx = 0; xx < w; xx++) {
    // fbm que se repite en el tile (8, 16 y 32 celdas a lo ancho)
    const u = xx / w, v = y / h;
    const f = r1(u * 8, v * 8) * 0.55 + r2(u * 16, v * 16) * 0.3 + r3(u * 32, v * 32) * 0.15;
    const g2 = r2(u * 16 + 7, v * 16 + 3); // tinte: azul o rosado
    const t = (f - 0.42) * 4 + (bayer(xx, y) - 0.5) * 0.9;
    let k = t < 0.5 ? 0 : t < 1.1 ? 1 : t < 1.7 ? (g2 > 0.55 ? 2 : 1) : (g2 > 0.55 ? 4 : g2 < 0.3 ? 5 : 3);
    d[y * w + xx] = tonos[k];
  }
  // polvo de estrellas lejanas
  for (let i = 0; i < 260; i++) {
    const px = (rng() * w) | 0, py = (rng() * h) | 0;
    d[py * w + px] = empacar(rng() < 0.7 ? RAMP.morado[4] : RAMP.azul[3]);
  }
  x.putImageData(im, 0, 0);
  return c;
}
function dibujarEspacio(z, camX = camara.x, camY = camara.y) {
  if (!nebulosaCv) nebulosaCv = hacerNebulosa();
  const n = nebulosaCv, w = n.width, h = n.height;
  const ox = Math.round(((-camX * 0.04 * z) % w + w) % w) - w, oy = Math.round(((-camY * 0.04 * z) % h + h) % h) - h;
  for (let y = oy; y < VH; y += h) for (let x = ox; x < VW; x += w) ctx.drawImage(n, x, y);
  for (const [x, y, s, f] of estrellas) {
    const sx = Math.round(((x - camX * 0.15 * z) % 400 + 400) % 400 - 40), sy = Math.round(((y - camY * 0.15 * z) % 260 + 260) % 260 - 40);
    const brillo = 0.5 + 0.5 * Math.sin(tiempo * 2 + f * 20);
    if (s > 1) { // estrella grande: una crucecita que titila
      ctx.fillStyle = brillo > 0.5 ? RAMP.hueso[5] : RAMP.cian[4];
      ctx.fillRect(sx, sy, 1, 1);
      ctx.fillStyle = brillo > 0.5 ? RAMP.cian[3] : RAMP.azul[3];
      ctx.fillRect(sx - 1, sy, 1, 1); ctx.fillRect(sx + 1, sy, 1, 1); ctx.fillRect(sx, sy - 1, 1, 1); ctx.fillRect(sx, sy + 1, 1, 1);
      if (brillo > 0.85) { ctx.fillStyle = RAMP.azul[2]; ctx.fillRect(sx - 2, sy, 1, 1); ctx.fillRect(sx + 2, sy, 1, 1); ctx.fillRect(sx, sy - 2, 1, 1); ctx.fillRect(sx, sy + 2, 1, 1); }
    } else {
      ctx.fillStyle = brillo > 0.3 ? (f < 0.2 ? RAMP.oro[4] : f < 0.4 ? RAMP.rosa[4] : RAMP.hueso[4]) : RAMP.morado[4];
      ctx.fillRect(sx, sy, 1, 1);
    }
  }
}

// ---------- esferas ----------
const cacheTonoRgb = new Map();
function tonoRgb(r, g, b) {
  const k = (r << 16) | (g << 8) | b;
  let t = cacheTonoRgb.get(k);
  if (!t) { t = tonoMasParecido(r, g, b); cacheTonoRgb.set(k, t); }
  return t;
}
// sombrea un dibujo redondo (centrado en el canvas) como una esfera con luz arriba a la izquierda
function estilizarEsfera(c, r) {
  const n = c.width, m = n / 2, x = c.getContext('2d'), im = x.getImageData(0, 0, n, c.height), d = im.data;
  const cuerpo = new Uint8Array(n * c.height);
  for (let i = 0; i < cuerpo.length; i++) cuerpo[i] = d[i * 4 + 3] > 250 ? 1 : 0;
  const out = new Uint8ClampedArray(d.length);
  const cont = [26, 18, 32];
  const poner = (i, hex, a = 255) => { const v = parseInt(hex.slice(1), 16); out[i * 4] = v >> 16; out[i * 4 + 1] = (v >> 8) & 255; out[i * 4 + 2] = v & 255; out[i * 4 + 3] = a; };
  for (let y = 0; y < c.height; y++) for (let xx = 0; xx < n; xx++) {
    const i = y * n + xx, a = d[i * 4 + 3];
    if (!a) continue;
    const dx = xx + 0.5 - m, dy = y + 0.5 - m, dist = Math.hypot(dx, dy);
    const t = tonoRgb(d[i * 4], d[i * 4 + 1], d[i * 4 + 2]), R = RAMP[t.rampa];
    if (cuerpo[i]) {
      const borde = dist > r - 1 || !cuerpo[i - 1] || !cuerpo[i + 1] || !cuerpo[i - n] || !cuerpo[i + n];
      if (borde) { out.set([...cont, 255], i * 4); continue; }
      const nx = dx / r, ny = dy / r, nz = Math.sqrt(Math.max(0, 1 - nx * nx - ny * ny));
      const lam = nx * LUZ_ESFERA[0] + ny * LUZ_ESFERA[1] + nz * LUZ_ESFERA[2];
      const v = lam + (bayer(xx, y) - 0.5) * 0.14;
      if (v < -0.12) { poner(i, R[0]); continue; } // lado de noche: el tono más oscuro de su rampa
      const s = v > 0.82 ? 1 : v > 0.45 ? 0 : v > 0.2 ? -1 : v > 0.02 ? -2 : -3;
      poner(i, R[Math.max(0, Math.min(R.length - 1, t.i + s))]);
    } else {
      // halo de atmósfera: píxeles sueltos tramados, más tenue del lado de noche
      const lam = Math.max(0, (dx * LUZ_ESFERA[0] + dy * LUZ_ESFERA[1]) / Math.max(1, dist)) * 0.6 + 0.4;
      if (bayer(xx, y) < (a / 255) * lam * 1.05) poner(i, R[Math.max(0, Math.min(R.length - 1, t.i - (a < 120 ? 1 : 0)))]);
    }
  }
  im.data.set(out);
  x.putImageData(im, 0, 0);
  return c;
}
// sombra del lado de noche para el terreno real visto desde el espacio (tramada, se cachea por radio)
const sombrasEsfera = {};
function sombraEsfera(r) {
  r = Math.round(r);
  if (sombrasEsfera[r]) return sombrasEsfera[r];
  const n = r * 2 + 2, c = document.createElement('canvas');
  c.width = c.height = n;
  const x = c.getContext('2d'), im = x.createImageData(n, n), d = new Uint32Array(im.data.buffer);
  const sombra = NEGRO_FONDO & 0x00ffffff, m = n / 2;
  for (let y = 0; y < n; y++) for (let xx = 0; xx < n; xx++) {
    const dx = xx + 0.5 - m, dy = y + 0.5 - m;
    if (dx * dx + dy * dy > r * r) continue;
    const nx = dx / r, ny = dy / r, nz = Math.sqrt(Math.max(0, 1 - nx * nx - ny * ny));
    const lam = nx * LUZ_ESFERA[0] + ny * LUZ_ESFERA[1] + nz * LUZ_ESFERA[2];
    const a = lam < -0.12 ? 0.72 : lam < 0.2 ? (bayer(xx, y) < (0.2 - lam) / 0.32 ? 0.5 : 0) : 0;
    if (a) d[y * n + xx] = sombra | (Math.round(a * 255) << 24);
  }
  x.putImageData(im, 0, 0);
  return (sombrasEsfera[r] = c);
}

// ---------- luces en el espacio ----------
// halos tramados que suman luz ('lighter'): turbina, disparos, chispas y explosiones
const cacheCalido = new Map();
function esCalido(c) { // rojo fuerte y poco azul: fuego, chispas, explosiones
  if (typeof c !== 'string' || c[0] !== '#') return false;
  let r = cacheCalido.get(c);
  if (r === undefined) { const n = parseInt(c.slice(1, 7), 16); r = (n >> 16) > 190 && (n & 255) < 120; cacheCalido.set(c, r); }
  return r;
}
function haloSuma(x, y, r, col, fuerza) {
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  dibujarHalo(x, y, r, col, fuerza);
  ctx.restore();
}
function halosEspacio(v, varada) {
  if (!v) return;
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  let n = 0;
  for (const p of v.part || []) {
    if (n > 80) break;
    if (!esCalido(p.c)) continue;
    dibujarHalo(p.x, p.y, 2, RAMP.oro[1], clamp(p.t / p.t0, 0, 1) * 0.8); n++;
  }
  for (const b of v.balas || []) { dibujarHalo(b.x, b.y, 4, RAMP.rojo[1], 0.85); dibujarHalo(b.x, b.y, 2, RAMP.oro[2], 0.9); }
  if (!varada && v.tFuego && tiempo - v.tFuego < 0.12) { // la boca de la turbina
    const d = [Math.cos(v.ang), Math.sin(v.ang)], fx = v.x - d[0] * 18, fy = v.y - d[1] * 18, t = 0.75 + Math.random() * 0.25;
    dibujarHalo(fx, fy, 8, RAMP.oro[1], t * 0.7); dibujarHalo(fx, fy, 4, RAMP.oro[2], t);
  }
  ctx.restore();
}
// en la nave varada: el láser del michi, las chispas y explosiones, y un poco de luz del sol en el casco
function halosVarado() {
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (const l of laseres) { dibujarHalo(l.x, l.y, 4, l.verde ? RAMP.hierba[1] : RAMP.rojo[1], 0.8); dibujarHalo(l.x, l.y, 2, l.verde ? RAMP.hierba[3] : RAMP.rosa[2], 0.8); }
  let n = 0;
  for (const p of particulas) {
    if (n > 80) break;
    if (!esCalido(p.c)) continue;
    dibujarHalo(p.x, p.y, 2, RAMP.oro[1], clamp(p.t / p.t0, 0, 1) * 0.8); n++;
  }
  if (gato.visible && gato.vivo) dibujarHalo(gato.x, gato.y - 4, 5, RAMP.morado[2], 0.35); // la lucecita del casco del michi
  ctx.restore();
}

// ---------- entrar en una atmósfera ----------
// Primero el roce (fuego bajo la nave), después el color del aire envuelve la escena y pasan nubes cada vez más
// densas; justo al tocar el suelo las nubes tapan todo (ahí el planeta pasa de redondo a plano) y luego se abren.
let finEntrada = null, nubesEntradaCv = null;
function colorAire(id) { const L = LUGARES[id]; return (L && L.atm) || [120, 190, 255]; }
function nubesDeEntrada() {
  if (nubesEntradaCv) return nubesEntradaCv;
  const rng = mulberry32(77);
  nubesEntradaCv = Array.from({ length: 16 }, (_, k) => ({ x: rng(), y: k / 16 + rng() * 0.05, esc: 2 + Math.floor(rng() * 3), cv: hacerNube(rng) }));
  return nubesEntradaCv;
}
// velo tramado de un color sobre toda la pantalla
function veloTramado(col, dens) {
  if (dens <= 0) return;
  ctx.globalAlpha = Math.min(1, dens); ctx.fillStyle = col; ctx.fillRect(0, 0, VW, VH); ctx.globalAlpha = 1; // un velo parejo (tramado a pantalla completa se veía como tablero)
}
function dibujarNubesPasando(prog, dens) {
  for (const n of nubesDeEntrada()) {
    const w = n.cv.width * n.esc, h = n.cv.height * n.esc;
    const y = ((n.y - prog * 2.2) % 1 + 1) % 1 * (VH + 2 * h) - h, x = n.x * (VW + w) - w / 2;
    ctx.globalAlpha = Math.min(1, dens * 1.4);
    ctx.drawImage(n.cv, Math.round(x), Math.round(y), w, h);
  }
  ctx.globalAlpha = 1;
}
function dibujarEntrada(k, id) {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  const aire = enPaleta(colorAire(id)), cx = VW / 2, cy = VH / 2;
  // 1) el roce: fuego bajo la nave y rayas de aire que suben
  const fuego = k < 0.5 ? Math.sin(k / 0.5 * Math.PI) : 0;
  if (fuego > 0.02) {
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    dibujarHalo(cx, cy + 10, 16, RAMP.rojo[1], fuego * 0.8);
    dibujarHalo(cx, cy + 12, 9, RAMP.oro[2], fuego * 0.9);
    ctx.fillStyle = RAMP.oro[2];
    for (let i = 0; i < 18; i++) {
      const x = cx + (hash2(i, 3) - 0.5) * 60, y = (cy + 30 - ((tiempo * 260 + hash2(i, 7) * 200) % 200));
      if (fuego > hash2(i, 9)) ctx.fillRect(Math.round(x), Math.round(y), 1, 4 + Math.round(hash2(i, 5) * 6));
    }
    ctx.restore();
  }
  // 2) el color del aire va envolviendo todo
  veloTramado(aire, clamp((k - 0.25) / 0.6, 0, 1) * 0.45);
  // 3) las nubes pasan; al final tapan todo
  const dens = clamp((k - 0.4) / 0.4, 0, 1);
  if (dens > 0) dibujarNubesPasando(k * 3, dens);
  veloTramado(RAMP.nieve[4], clamp((k - 0.82) / 0.16, 0, 1));
}
// ya en el suelo: las nubes se abren en un segundo
function dibujarFinEntrada() {
  if (!finEntrada) return;
  const s = (tiempo - finEntrada.t) / 1.1;
  if (s >= 1 || s < 0) { finEntrada = null; return; }
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  veloTramado(RAMP.nieve[4], 1 - s);
  dibujarNubesPasando(3 + s * 1.5, 1 - s);
}

// ---------- minimapa del viaje: un círculo con borde blanco grueso ----------
let marcoMinimapa = null;
const MINI_R = 30, MINI_ESC = 40; // radio en pantalla, unidades del espacio por píxel
function hacerMarcoMinimapa() {
  const n = MINI_R * 2 + 2, c = document.createElement('canvas');
  c.width = c.height = n;
  const x = c.getContext('2d');
  for (let yy = 0; yy < n; yy++) for (let xx = 0; xx < n; xx++) {
    const d = Math.hypot(xx + 0.5 - n / 2, yy + 0.5 - n / 2);
    if (d > MINI_R + 0.5) continue;
    if (d > MINI_R - 2.6) x.fillStyle = d > MINI_R - 0.6 ? CONTORNO : RAMP.hueso[5]; // borde blanco grueso con contorno
    else x.fillStyle = (Math.floor(d) % 10 === 0 && d > 2) ? RAMP.morado[2] : RAMP.morado[0]; // anillos de distancia
    x.fillRect(xx, yy, 1, 1);
  }
  return c;
}
function dibujarMinimapa(v) {
  if (!v || typeof LUGARES === 'undefined') return;
  if (!marcoMinimapa) marcoMinimapa = hacerMarcoMinimapa();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  const n = marcoMinimapa.width, ox = 4, oy = 4, cx = ox + n / 2, cy = oy + n / 2, rIn = MINI_R - 3;
  ctx.globalAlpha = 0.92; ctx.drawImage(marcoMinimapa, ox, oy); ctx.globalAlpha = 1;
  const pos = (x, y) => [cx + (x - v.x) / MINI_ESC, cy + (y - v.y) / MINI_ESC];
  const dentro = (px, py, m = 0) => Math.hypot(px - cx, py - cy) < rIn - m;
  const punto = (px, py, s, col) => { ctx.fillStyle = col; ctx.fillRect(Math.round(px - s / 2), Math.round(py - s / 2), s, s); };
  // lugares
  for (const id in LUGARES) {
    const L = LUGARES[id], [px, py] = pos(L.x, L.y), s = Math.max(2, Math.min(7, Math.round(L.r * 2 / MINI_ESC)));
    if (!dentro(px, py, s / 2)) continue;
    punto(px, py, s, L.color || RAMP.piedra[4]);
  }
  // destino: dentro del mapa un anillo; fuera, una flecha en el borde
  const dest = v.libre ? (mapa.destino && LUGARES[mapa.destino]) : v.planeta;
  if (dest && Math.floor(tiempo * 3) % 3) {
    const [px, py] = pos(dest.x, dest.y);
    if (dentro(px, py, 2)) { ctx.strokeStyle = RAMP.oro[4]; ctx.lineWidth = 1; ctx.strokeRect(Math.round(px) - 3.5, Math.round(py) - 3.5, 7, 7); }
    else { const a = Math.atan2(py - cy, px - cx); punto(cx + Math.cos(a) * (rIn - 2), cy + Math.sin(a) * (rIn - 2), 3, RAMP.oro[4]); }
  }
  // peligros: asteroides, barcos de ratas (rojo que parpadea), y lo bueno: kioskos y tesoros
  for (const a of v.ast || []) { const [px, py] = pos(a.x, a.y); if (dentro(px, py)) punto(px, py, a.cazador ? 2 : 1, a.cazador ? RAMP.rojo[4] : RAMP.piedra[4]); }
  if (v.lluvia) for (const a of v.lluvia.ast || []) { const [px, py] = pos(a.x, a.y); if (dentro(px, py)) punto(px, py, 1, RAMP.piedra[4]); }
  for (const b of v.barcos || []) {
    const [px, py] = pos(b.x, b.y);
    if (dentro(px, py, 1)) { if (Math.floor(tiempo * 5) % 2 || b.abandonado) punto(px, py, 3, b.abandonado ? RAMP.madera[3] : RAMP.rojo[3]); }
    else if (!b.abandonado && Math.hypot(b.x - v.x, b.y - v.y) < MINI_ESC * MINI_R * 2.2) { const a = Math.atan2(py - cy, px - cx); if (Math.floor(tiempo * 5) % 2) punto(cx + Math.cos(a) * (rIn - 1), cy + Math.sin(a) * (rIn - 1), 2, RAMP.rojo[3]); }
  }
  for (const k of v.kioscos || []) { const [px, py] = pos(k.x, k.y); if (dentro(px, py)) punto(px, py, 3, RAMP.cian[3]); }
  for (const f of v.flotantes || []) if (f.tipo === 'tesoro') { const [px, py] = pos(f.x, f.y); if (dentro(px, py)) punto(px, py, 2, RAMP.oro[4]); }
  // la nave: una flechita blanca al centro
  const d = [Math.cos(v.ang), Math.sin(v.ang)];
  punto(cx, cy, 2, RAMP.hueso[5]);
  punto(cx + d[0] * 2.5, cy + d[1] * 2.5, 1, RAMP.hueso[5]);
  punto(cx - d[0] * 2, cy - d[1] * 2, 1, RAMP.oro[3]);
}
