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
    const t = (f - 0.42) * 4 + (bayer(xx, y) - 0.5) * 0.3; // manchas lisas, con tramado solo en el borde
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
// halos suaves que suman luz ('lighter'): turbina, disparos, chispas y explosiones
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
  const vp = mapa.vendedorPerdido; // el comerciante perdido (tienda.js): cian que parpadea, o flecha en el borde
  if (vp && Math.floor(tiempo * 3) % 2) { const [px, py] = pos(vp.x, vp.y); if (dentro(px, py, 2)) punto(px, py, 3, RAMP.cian[4]); else { const a = Math.atan2(py - cy, px - cx); punto(cx + Math.cos(a) * (rIn - 2), cy + Math.sin(a) * (rIn - 2), 2, RAMP.cian[4]); } }
  for (const f of v.flotantes || []) if (f.tipo === 'tesoro') { const [px, py] = pos(f.x, f.y); if (dentro(px, py)) punto(px, py, 2, RAMP.oro[4]); }
  // la nave: una flechita blanca al centro
  const d = [Math.cos(v.ang), Math.sin(v.ang)];
  punto(cx, cy, 2, RAMP.hueso[5]);
  punto(cx + d[0] * 2.5, cy + d[1] * 2.5, 1, RAMP.hueso[5]);
  punto(cx - d[0] * 2, cy - d[1] * 2, 1, RAMP.oro[3]);
}

// ============================================================
//  CERCA DE UN PLANETA: SU SUPERFICIE PLANA (mundo abierto, sin cortes)
//  Bajo cierta altura la escena deja de dibujar el planeta redondo y
//  muestra el mundo desenrollado desde el lado por donde llegas: el suelo
//  abajo, el cielo (o el espacio) arriba, y nubes de verdad que atraviesas.
//  La física del vuelo sigue igual; solo cambia cómo se ve. Al cambiar, el
//  suelo todavía está fuera de la pantalla, así que no se nota.
// ============================================================
const ALT_PLANO = 125;
function alturaSobre(v) { return Math.hypot(v.x - terreno.x, v.y - terreno.y) - R; }
function vistaPlana(v) {
  return !!(v && v.libre && terrenoCargado && PLANO && terrenoDe && LUGARES[terrenoDe] && MUNDO !== 3 && alturaSobre(v) < ALT_PLANO);
}
const rotPlano = (x, y) => -(Math.atan2(y - terreno.y, x - terreno.x) + Math.PI / 2);
function aPlanoCerca(x, y, fx) {
  let [px, py] = espacioAPlano(x, y);
  if (px - fx > W / 2) px -= W; else if (fx - px > W / 2) px += W;
  return [px, py];
}
const rotarV = (vx, vy, a) => [vx * Math.cos(a) - vy * Math.sin(a), vx * Math.sin(a) + vy * Math.cos(a)];
// nubes de verdad, quietas en el cielo de cada planeta con aire (entre 55 y 115 de altura)
let nubesCielo = null, nubesCieloDe = '';
function nubesDelCielo() {
  const clave = terrenoDe + ':' + W;
  if (nubesCielo && nubesCieloDe === clave) return nubesCielo;
  nubesCieloDe = clave;
  const rng = mulberry32(((LUGARES[terrenoDe] && LUGARES[terrenoDe].semilla) || 9) + 333), n = Math.max(8, Math.round(W / 45));
  nubesCielo = Array.from({ length: n }, () => ({ x: rng() * W, y: CIELO - 55 - rng() * 60, esc: rng() < 0.4 ? 2 : 1, cv: hacerNube(rng), deriva: 2 + rng() * 4 }));
  return nubesCielo;
}
function dibujarVueloPlano(v) {
  const z = camara.z, aire = !!(LUGARES[terrenoDe].atm || terrenoDe === 'verde');
  const [fx, fy] = espacioAPlano(camara.x, camara.y), camAng = camara.ang + rotPlano(camara.x, camara.y);
  const alt = CIELO - fy; // altura de la cámara sobre el suelo (más o menos)
  const guard = { x: camara.x, y: camara.y, ang: camara.ang };
  camara.x = fx; camara.y = fy; camara.ang = camAng;
  // fondo: el espacio arriba; con aire, el cielo aparece al bajar
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  dibujarEspacio(1, guard.x, guard.y);
  if (aire) {
    const a = clamp((ALT_PLANO - alt) / (ALT_PLANO - 45), 0, 1);
    if (a > 0) { ctx.globalAlpha = a; dibujarCielo(); ctx.globalAlpha = 1; }
  } else if (alt < ALT_PLANO) { // sin aire: el sol y las estrellas del cielo sin atmósfera
    ctx.globalAlpha = clamp((ALT_PLANO - alt) / 60, 0, 1); dibujarCielo(); ctx.globalAlpha = 1;
  }
  if (sucio) { mctx.putImageData(imgMundo, 0, 0); sucio = false; }
  let tx = 0, ty = 0;
  if (camara.temblor > 0) { camara.temblor -= 1 / 60; tx = (Math.random() - 0.5) * 4; ty = (Math.random() - 0.5) * 4; }
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.translate(VW / 2 + tx, VH / 2 + ty); ctx.scale(z, z); ctx.rotate(-camAng); ctx.translate(-fx, -fy);
  dibujarFondoNucleo(1);
  dibujarEnvuelto(() => { dibujarTerreno(); dibujarFachada(); });
  // lo que anda por el espacio, llevado al mundo plano
  const P = (x, y) => aPlanoCerca(x, y, fx);
  for (const a of v.ast) { const [px, py] = P(a.x, a.y); ctx.drawImage(a.cv, Math.round(px - a.cv.width / 2), Math.round(py - a.cv.height / 2)); }
  for (const b of v.balas) {
    const [px, py] = P(b.x, b.y), [bx, by] = rotarV(b.vx, b.vy, rotPlano(b.x, b.y));
    ctx.save(); ctx.translate(px, py); ctx.rotate(Math.atan2(by, bx));
    ctx.fillStyle = RAMP.rojo[3]; ctx.fillRect(-5, -1, 7, 3); ctx.fillStyle = RAMP.oro[4]; ctx.fillRect(-3, -0.5, 6, 2);
    ctx.restore();
  }
  for (const p of v.part) { const [px, py] = P(p.x, p.y); ctx.globalAlpha = clamp(p.t / p.t0 * 1.5, 0, 1); ctx.fillStyle = p.c; ctx.fillRect(Math.round(px), Math.round(py), 1, 1); }
  ctx.globalAlpha = 1;
  const [sx, sy] = P(v.x, v.y);
  const mapear = o => { const [px, py] = P(o.x, o.y), r = rotPlano(o.x, o.y), [vx, vy] = rotarV(o.vx || 0, o.vy || 0, r); return Object.assign({}, o, { x: px, y: py, vx, vy, giro: (o.giro || 0) + r }); };
  const sombra = {
    x: sx, y: sy,
    kioscos: (v.kioscos || []).map(mapear),
    barcos: (v.barcos || []).map(b => { const m = mapear(b); if (b.arpon) { const [ax, ay] = P(b.arpon.x, b.arpon.y); m.arpon = Object.assign({}, b.arpon, { x: ax, y: ay }); } return m; }),
    flotantes: (v.flotantes || []).map(mapear),
  };
  dibujarBarcosVuelo(sombra);
  dibujarFlotantes(sombra);
  // nubes de verdad: se atraviesan al bajar (delante de la nave las más grandes)
  if (aire) dibujarEnvuelto(() => {
    for (const n of nubesDelCielo()) {
      const x = ((n.x + tiempo * n.deriva) % W + W) % W;
      ctx.globalAlpha = 0.9 * clamp((ALT_PLANO - alt) / 35, 0, 1); ctx.drawImage(n.cv, Math.round(x), Math.round(n.y), n.cv.width * n.esc, n.cv.height * n.esc);
    }
    ctx.globalAlpha = 1;
  });
  dibujarNaveConTripulacion(sx, sy, v.ang + rotPlano(v.x, v.y), v.giro);
  // la misma luz que abajo en el planeta (día, noche, cuevas), que aparece a medida que bajas (ambiente.js)
  aplicarLuz(clamp((ALT_PLANO - alt) / (ALT_PLANO - 45), 0, 1));
  // halos de la turbina, disparos y chispas, en el mundo plano
  halosEspacio({ part: v.part.map(p => Object.assign({}, p, { x: P(p.x, p.y)[0], y: P(p.x, p.y)[1] })), balas: v.balas.map(b => Object.assign({}, b, { x: P(b.x, b.y)[0], y: P(b.x, b.y)[1] })), tFuego: v.tFuego, x: sx, y: sy, ang: v.ang + rotPlano(v.x, v.y) });
  if (mapa.destino && mapa.destino !== terrenoDe && v.fase === 'volar' && Math.floor(tiempo * 3) % 3) {
    const D = LUGARES[mapa.destino];
    dibujarFlecha(sx, sy, Math.atan2(D.y - v.y, D.x - v.x) + rotPlano(v.x, v.y));
  }
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  camara.x = guard.x; camara.y = guard.y; camara.ang = guard.ang;
  if (v.fase !== 'aterrizaje') dibujarMinimapa(v);
}
