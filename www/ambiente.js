'use strict';
// ============================================================
//  AMBIENTE: cielo, montañas, luz, día y noche, climas y animaciones
//  (estilo «Detallado»: la luz se pinta en celdas de 4 px que
//  multiplican la escena; el cielo es un degradado con tramado)
// ============================================================
let reloj = 0; // avanza mientras se juega en un lugar (día y noche)
const LUZ_NOCHE = [0.24, 0.26, 0.46], LUZ_DIA = [1, 0.97, 0.92];
const CIELO_COLORES = {
  noche: ['#0b0d24', '#141a40', '#263262'],
  alba: ['#3a3f86', '#b0628e', '#ffb07a'],
  dia: ['#3f86d6', '#7dbcec', '#d6f0f4'],
  tarde: ['#4a3f8c', '#d2607a', '#ffb45c'],
  espacio: ['#0b0d24', '#141a40', '#263262'],
};
const hexARgb = h => { const n = parseInt(h.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
const rgbAHex = c => '#' + c.map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
const mezclar = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const cacheMezcla = new Map();
function enPaleta(rgb3) { // el color de la paleta más parecido (cacheado)
  const k = rgb3.map(v => v >> 3).join();
  let h = cacheMezcla.get(k);
  if (!h) { h = tonoMasParecido(...rgb3).hex; cacheMezcla.set(k, h); }
  return h;
}

// ---------- el clima de cada lugar (sale de su semilla: siempre igual en esa partida) ----------
const cacheClima = {};
function climaDe(id) {
  const L = (typeof LUGARES !== 'undefined' && LUGARES[id]) || { tipo: 'hogar' };
  const clave = id + ':' + (L.semilla || 0) + ':' + L.tipo; // cada universo tiene sus propios planetas p0, p1...
  if (cacheClima[clave]) return cacheClima[clave];
  let c;
  if (id === 'asteroide') c = { ciclo: 'normal', periodo: 360, desfase: 0.3, eventos: [], aire: false, montanas: false };
  else if (id === 'verde') c = { ciclo: 'normal', periodo: 300, desfase: 0.25, eventos: ['lluvia'], aire: true, montanas: true };
  else {
    const rng = mulberry32((L.semilla || 7) ^ 0x5bd1e995), T0 = TIPOS[L.tipo] || {};
    const r = rng(), aire = !!L.atm;
    c = { ciclo: r < 0.2 ? 'dia' : r < 0.38 ? 'noche' : 'normal', periodo: 180 + rng() * 300, desfase: rng(), eventos: [], aire, montanas: aire && !T0.asteroide }; // sin aire no hay montañas en el horizonte: se ve el espacio
    const quizas = (ev, p) => { if (rng() < p) c.eventos.push(ev); };
    if (aire) {
      if (L.tipo === 'arido') { quizas('arena', 0.8); quizas('remolinos', 0.7); }
      if (L.tipo === 'volcanico') quizas('ceniza', 0.7); // arena y remolinos solo en los planetas de arena
      if (L.tipo === 'bosque' || L.tipo === 'agua' || L.tipo === 'hongos') quizas('lluvia', 0.6);
      if (L.tipo === 'jungla') quizas('lluvia', 0.9);
      if (L.tipo === 'pantano') quizas('lluvia', 0.8);
      if (L.tipo === 'tundra') quizas('nieve', 0.95);
      if (L.tipo === 'helado') quizas('nieve', 0.8);
    }
  }
  if (L.clima) Object.assign(c, L.clima); // los planetas de los vecinos (universo.js)
  cacheClima[clave] = c;
  return c;
}
function lugarDelAmbiente() { return (typeof terrenoDe !== 'undefined' && terrenoDe) || (typeof lugarActual !== 'undefined' ? lugarActual : 'asteroide'); }
// sol: 1 = mediodía, 0 = noche cerrada; sube = está amaneciendo
function solDe(c) {
  if (c.ciclo === 'dia') return { d: 1, sube: true, fase: 0.25 };
  if (c.ciclo === 'noche') return { d: 0, sube: true, fase: 0.75 };
  const fase = ((reloj / c.periodo + c.desfase) % 1 + 1) % 1, s = Math.sin(fase * Math.PI * 2);
  return { d: clamp(s * 2.2 + 0.45, 0, 1), sube: Math.cos(fase * Math.PI * 2) > 0, fase };
}

// ---------- eventos del clima ----------
const clima = { ev: null, t: 0, espera: 40, fuerza: 0, viento: 1, part: [], remolinos: [] };
const NOMBRES_EVENTO = { arena: '¡Tormenta de arena!', remolinos: '¡Remolinos de viento!', lluvia: 'Empieza a llover...', nieve: 'Está nevando', ceniza: 'Cae ceniza del volcán' };
let climaLugar = null;
function actualizarClima(dt) {
  if (!PLANO || MUNDO === 3 || estado === 'portada') return;
  const id = lugarDelAmbiente(), c = climaDe(id);
  if (climaLugar !== id) { climaLugar = id; Object.assign(clima, { ev: null, t: 0, espera: 25 + Math.random() * 30, fuerza: 0, part: [], remolinos: [] }); }
  reloj += dt;
  // empieza o termina un evento
  if (!clima.ev && c.eventos.length && (clima.espera -= dt) <= 0) {
    clima.ev = c.eventos[Math.floor(Math.random() * c.eventos.length)];
    clima.t = 35 + Math.random() * 40; clima.viento = Math.random() < 0.5 ? -1 : 1;
    if (estado === 'juego') aviso(NOMBRES_EVENTO[clima.ev], 3);
    if (clima.ev === 'remolinos') for (let k = 0; k < 2; k++) clima.remolinos.push({ x: gato.x + (Math.random() < 0.5 ? -1 : 1) * (120 + Math.random() * 120), vx: (Math.random() - 0.5) * 30, t: 0 });
  }
  if (clima.ev && (clima.t -= dt) <= 0) { clima.ev = null; clima.espera = 50 + Math.random() * 60; }
  clima.fuerza = clamp(clima.fuerza + (clima.ev ? dt : -dt) / 4, 0, 1);
  if (!clima.ev && clima.fuerza <= 0) { clima.remolinos = []; }
  // partículas: arena, lluvia, nieve o ceniza alrededor de la cámara
  const tipoEv = clima.ev || clima.ultimo;
  if (clima.ev) clima.ultimo = clima.ev;
  const vx0 = camara.x - VW / camara.z / 2 - 20, ancho = VW / camara.z + 40, arriba = camara.y - VH / camara.z / 2 - 10;
  if (tipoEv && tipoEv !== 'remolinos' && clima.fuerza > 0) {
    const cuantas = { arena: 260, lluvia: 160, nieve: 110, ceniza: 90 }[tipoEv] * clima.fuerza;
    while (clima.part.length < cuantas) {
      const p = { x: vx0 + Math.random() * ancho, y: arriba + Math.random() * (VH / camara.z + 20), t: 0 };
      if (tipoEv === 'arena') { p.vx = clima.viento * (90 + Math.random() * 60); p.vy = 8 + Math.random() * 10; p.c = Math.random() < 0.5 ? RAMP.arena[3] : RAMP.arena[2]; }
      else if (tipoEv === 'lluvia') { p.vx = clima.viento * 12; p.vy = 150 + Math.random() * 40; p.c = RAMP.azul[4]; p.y = arriba - Math.random() * 40; }
      else if (tipoEv === 'nieve') { p.vx = clima.viento * 8; p.vy = 14 + Math.random() * 10; p.c = RAMP.nieve[4]; }
      else { p.vx = clima.viento * 10; p.vy = 12 + Math.random() * 8; p.c = Math.random() < 0.7 ? RAMP.gris[3] : RAMP.oro[2]; }
      clima.part.push(p);
    }
  }
  for (const p of clima.part) {
    p.t += dt; p.x += p.vx * dt + (tipoEv === 'nieve' ? Math.sin(p.t * 3 + p.y) * 6 * dt : 0); p.y += p.vy * dt;
    const t = tipo(Math.floor(p.x), Math.floor(p.y));
    if ((t !== VACIO && t !== undefined) || p.y > arriba + VH / camara.z + 30 || p.x < vx0 - 40 || p.x > vx0 + ancho + 40) p.fuera = true;
  }
  clima.part = clima.part.filter(p => !p.fuera);
  if (clima.part.length > 400) clima.part.length = 400;
  // remolinos que recorren la superficie: levantan y tiran al michi
  for (const r of clima.remolinos) {
    r.t += dt; r.x += (r.vx + Math.sin(r.t * 0.7) * 20) * dt;
    if (Math.abs(r.x - gato.x) > 500) r.x = gato.x + Math.sign(r.x - gato.x) * 300;
    r.y = superficie(anguloDe(r.x, CIELO))[1];
    r.cd = (r.cd || 0) - dt;
    if (estado === 'juego' && gato.vivo && r.cd <= 0 && Math.abs(gato.x - r.x) < 7 && gato.y > r.y - 30 && gato.y < r.y + 4) {
      r.cd = 2.5; r.tira = 0.6; r.lado = Math.sign(gato.x - r.x) || 1;
      gato.vu = Math.max(gato.vu, 80); // te levanta una vez y te tira para un costado
      aviso('¡Un remolino te levantó!', 2);
    }
    if (r.tira > 0) { r.tira -= dt; moverDir([1, 0], r.lado * 45 * dt, true, [0, -1]); }
  }
  // el viento de la tormenta empuja al michi cuando está al aire libre
  if (clima.ev === 'arena' && estado === 'juego' && gato.vivo && alAireLibre(gato.x, gato.y)) moverDir([1, 0], clima.viento * 9 * clima.fuerza * dt, true, [0, -1]);
}
function alAireLibre(x, y) {
  for (let s = 4; s < 60; s += 2) if (solidoGato(tipo(Math.floor(x), Math.floor(y - s)))) return false;
  return true;
}
function dibujarClima() {
  if (!PLANO || MUNDO === 3) return;
  for (const p of clima.part) {
    ctx.fillStyle = p.c;
    if (p.vy > 100) ctx.fillRect(Math.round(p.x), Math.round(p.y), 1, 3); // gota
    else if (Math.abs(p.vx) > 60) ctx.fillRect(Math.round(p.x), Math.round(p.y), 2, 1); // grano de arena
    else ctx.fillRect(Math.round(p.x), Math.round(p.y), 1, 1);
  }
  for (const r of clima.remolinos) {
    if (r.y === undefined) continue;
    const a = clima.fuerza;
    for (let k = 0; k < 26; k++) {
      const h = (k / 26) * 44, ancho = 2 + h * 0.18, ang = r.t * 9 + k * 1.7;
      const x = r.x + Math.cos(ang) * ancho, y = r.y - h;
      if (Math.sin(ang) < -0.2 && k % 2) continue;
      ctx.fillStyle = k % 3 ? RAMP.arena[2] : RAMP.arena[4];
      ctx.globalAlpha = a;
      ctx.fillRect(Math.round(x), Math.round(y), 1 + (k % 4 === 0), 1);
    }
    ctx.globalAlpha = 1;
  }
}
// la tormenta tiñe todo (encima de la luz)
function dibujarVeloClima() {
  if (!PLANO || MUNDO === 3 || clima.fuerza <= 0) return;
  const ev = clima.ev || clima.ultimo;
  const col = { arena: RAMP.arena[2], ceniza: RAMP.gris[2], lluvia: RAMP.azul[1], nieve: RAMP.nieve[2] }[ev];
  if (!col) return;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalAlpha = (ev === 'arena' ? 0.38 : 0.16) * clima.fuerza;
  ctx.fillStyle = col; ctx.fillRect(0, 0, VW, VH);
  ctx.globalAlpha = 1;
}

// ---------- el cielo ----------
let cieloCv = null, cieloClave = '';
function coloresCielo(c, sol) {
  if (!c.aire) return CIELO_COLORES.espacio.map(hexARgb);
  if (c.cielo) return c.cielo.map(hexARgb);
  const n = CIELO_COLORES.noche.map(hexARgb), d = CIELO_COLORES.dia.map(hexARgb), m = (sol.sube ? CIELO_COLORES.alba : CIELO_COLORES.tarde).map(hexARgb);
  let cols;
  if (sol.d >= 0.75) cols = d.map((v, i) => mezclar(m[i], v, (sol.d - 0.75) / 0.25));
  else if (sol.d >= 0.35) cols = m.map((v, i) => mezclar(m[i], v, 1));
  else cols = n.map((v, i) => mezclar(v, m[i], sol.d / 0.35));
  // el color del aire del planeta tiñe el cielo de día
  if (atmosfera) cols = cols.map((v, i) => mezclar(v, atmosfera, 0.25 * sol.d * (i === 0 ? 0.5 : 1)));
  return cols;
}
function hacerCielo(cols) {
  const w = 64, h = 160, cvs = document.createElement('canvas');
  cvs.width = w; cvs.height = h;
  const x = cvs.getContext('2d'), im = x.createImageData(w, h), p = new Uint32Array(im.data.buffer);
  // cinco tonos (arriba, medio y horizonte, y dos intermedios) en franjas lisas, con tramado sólo entre una y otra
  const stops = [cols[0], mezclar(cols[0], cols[1], 0.5), cols[1], mezclar(cols[1], cols[2], 0.5), cols[2]];
  const pal = stops.map(c => empacar(enPaleta(c)));
  for (let y = 0; y < h; y++) {
    const t = y / (h - 1) * 4, a = Math.min(3, Math.floor(t)), f = clamp((t - a - 0.5) * 2.2 + 0.5, 0, 1);
    for (let xx = 0; xx < w; xx++) p[y * w + xx] = f > bayer(xx, y) ? pal[a + 1] : pal[a];
  }
  x.putImageData(im, 0, 0);
  return cvs;
}
let estrellasCielo = null;
// x de la cámara sin el salto de una vuelta entera cuando el mundo plano da la vuelta (para el parallax)
let camXCont = 0, camXPrev = null;
function camaraXContinua() {
  if (camXPrev === null) camXPrev = camara.x;
  let d = camara.x - camXPrev;
  if (PLANO && Math.abs(d) > W / 2) d -= Math.sign(d) * W;
  if (Math.abs(d) > 300) d = 0; // un salto (aterrizaje, aparecer en la base): el fondo no se mueve
  camXPrev = camara.x;
  return (camXCont += d);
}
function dibujarCielo() {
  const z = camara.z, c = climaDe(lugarDelAmbiente()), sol = solDe(c), camX = camaraXContinua();
  if (!c.aire) { // sin atmósfera: el mismo espacio que se ve al volar, con el sol
    const horizonte = VH / 2 + (CIELO + 6 - camara.y) * z;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    dibujarEspacio(0.5, camX, camara.y);
    if (c.ciclo !== 'noche') dibujarAstro(sol.fase, horizonte, true);
    ctx.fillStyle = '#0d0916'; ctx.fillRect(0, Math.round(horizonte) - 1, VW, VH);
    return;
  }
  const cols = coloresCielo(c, sol), clave = cols.map(enPaleta).join();
  if (clave !== cieloClave) { cieloClave = clave; cieloCv = hacerCielo(cols); }
  const horizonte = VH / 2 + (CIELO + 6 - camara.y) * z; // en pantalla
  const esc = Math.max(1, Math.round(z * 0.6)), alto = 160 * esc, top = horizonte - alto; // siempre ampliado por un número entero
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = enPaleta(cols[0]); ctx.fillRect(0, 0, VW, VH);
  for (let x = -((((camX * z * 0.05) % (64 * esc)) + 64 * esc) % (64 * esc)) - 64 * esc; x < VW; x += 64 * esc) ctx.drawImage(cieloCv, Math.round(x), Math.round(top), 64 * esc, alto);
  ctx.fillStyle = enPaleta(cols[2]); ctx.fillRect(0, Math.round(horizonte) - 1, VW, VH);
  // estrellas de noche (o siempre, si no hay aire)
  const noche = c.aire ? 1 - sol.d : 1;
  if (noche > 0.05) {
    if (!estrellasCielo) { const rng = mulberry32(5); estrellasCielo = Array.from({ length: 70 }, () => [rng() * 600, rng() * 200, rng()]); }
    for (const [x, y, f] of estrellasCielo) {
      const sx = ((x - camX * 0.02) % 600 + 600) % 600 - 40, sy = y - (camara.y - CIELO) * 0.02 * z;
      if (sy > horizonte - 4) continue;
      if (f * noche < 0.15) continue;
      ctx.fillStyle = Math.sin(tiempo * 2 + f * 30) > 0.6 ? '#ffffff' : RAMP.nieve[2];
      ctx.fillRect(Math.round(sx), Math.round(sy), f > 0.9 ? 2 : 1, f > 0.9 ? 2 : 1);
    }
  }
  // sol o luna, recorriendo el cielo
  if (c.ciclo !== 'noche') dibujarAstro(sol.fase, horizonte, true);
  if (c.ciclo !== 'dia') dibujarAstro((sol.fase + 0.5) % 1, horizonte, false);
  if (c.fondo) dibujarFondoVecino(c.fondo, horizonte, camX); // (vecinos.js)
  if (c.montanas) dibujarMontanas(horizonte, cols, sol, camX);
  if (c.aire) dibujarNubes(horizonte, sol, camX);
}
const astros = {};
function spriteAstro(esSol) {
  const k = esSol ? 'sol' : 'luna';
  if (astros[k]) return astros[k];
  const r = esSol ? 7 : 6, n = r * 2 + 8, cvs = document.createElement('canvas');
  cvs.width = cvs.height = n;
  const x = cvs.getContext('2d'), rampa = esSol ? RAMP.oro : RAMP.nieve, m = n / 2;
  for (let yy = 0; yy < n; yy++) for (let xx = 0; xx < n; xx++) {
    const u = (xx - m + 0.5) / r, v = (yy - m + 0.5) / r, q = u * u + v * v;
    if (q <= 1) {
      const zz = Math.sqrt(1 - q), luz = (-u * 0.5 - v * 0.68 + zz * 0.54) * 0.5 + 0.5;
      let i = Math.floor(luz * rampa.length + (bayer(xx, yy) - 0.5) * 0.35) + (esSol ? 1 : 0);
      if (!esSol && hash2(xx, yy) > 0.86) i -= 2; // cráteres de la luna
      x.fillStyle = rampa[clamp(i, 0, rampa.length - 1)]; x.fillRect(xx, yy, 1, 1);
    } else if (esSol && q < 1.9 && bayer(xx, yy) < (1.9 - q) * 0.6) { x.fillStyle = RAMP.oro[3]; x.fillRect(xx, yy, 1, 1); } // halo tramado
  }
  return (astros[k] = cvs);
}
function dibujarAstro(fase, horizonte, esSol) {
  const s = Math.sin(fase * Math.PI * 2);
  if (s < -0.1) return;
  const im = spriteAstro(esSol), x = VW * (0.85 - 0.7 * ((fase + 0.25) % 1 * 2 % 1)), h0 = Math.min(horizonte, VH * 0.8), y = h0 - 16 - s * Math.min(100, Math.max(20, h0 - 14));
  ctx.drawImage(im, Math.round(x - im.width / 2), Math.round(y - im.height / 2));
}
// tres capas de montañas que se mueven al 8, 18 y 32 % de la cámara
let montanas = null, montanasDe = '';
function prepararMontanas() {
  const id = lugarDelAmbiente(), clave = id + ':' + ((LUGARES[id] && LUGARES[id].semilla) || 0);
  if (montanas && montanasDe === clave) return;
  montanasDe = clave;
  const rng = mulberry32(((LUGARES[id] && LUGARES[id].semilla) || 3) + 11);
  montanas = [0, 1, 2].map(k => {
    const alto = [46, 32, 20][k], n = 512, h = new Float32Array(n), f = [rng() * 6, rng() * 6, rng() * 6];
    for (let x = 0; x < n; x++) {
      const a = x / n * Math.PI * 2;
      h[x] = alto * (0.55 + 0.25 * Math.sin(a * (3 + k) + f[0]) + 0.15 * Math.sin(a * (7 + 2 * k) + f[1]) + 0.07 * Math.sin(a * 17 + f[2]));
    }
    return h;
  });
}
function dibujarMontanas(horizonte, cols, sol, camX) {
  prepararMontanas();
  const base = LUGARES[lugarDelAmbiente()], T0 = base && TIPOS[base.tipo];
  const roca = hexARgb(T0 && T0.prof ? T0.prof[0] : '#515870');
  const luz = sol.d * 0.6 + 0.4;
  [0, 1, 2].forEach(k => {
    const par = [0.08, 0.18, 0.32][k], h = montanas[k], lejania = [0.72, 0.5, 0.28][k];
    const col = enPaleta(mezclar(roca.map(v => v * luz), cols[2], lejania)), cima = enPaleta(mezclar(hexARgb(RAMP.nieve[3]), cols[2], lejania * 0.6));
    const y0 = horizonte + 4 + k * 3;
    for (let sx = 0; sx < VW; sx++) {
      const wx = Math.floor(sx + camX * camara.z * par), alto = h[((wx % 512) + 512) % 512] * Math.min(1.5, camara.z * 0.6);
      ctx.fillStyle = col; ctx.fillRect(sx, Math.round(y0 - alto), 1, Math.ceil(alto) + 2);
      if (k === 0 && alto > 30) { ctx.fillStyle = cima; ctx.fillRect(sx, Math.round(y0 - alto), 1, Math.round((alto - 30) * 0.5) + 1); } // nieve en las del fondo
    }
  });
}
let nubes = null;
function dibujarNubes(horizonte, sol, camX) {
  if (!nubes) {
    const rng = mulberry32(21);
    nubes = Array.from({ length: 6 }, () => ({ x: rng() * 700, y: 18 + rng() * 50, cv: hacerNube(rng) }));
  }
  ctx.globalAlpha = 0.5 + 0.5 * sol.d;
  for (const n of nubes) {
    const sx = ((n.x + tiempo * 3 - camX * camara.z * 0.1) % 760 + 760) % 760 - 80;
    const sy = horizonte - 60 - n.y;
    ctx.drawImage(n.cv, Math.round(sx), Math.round(sy));
  }
  ctx.globalAlpha = 1;
}
function hacerNube(rng) {
  const w = 30 + Math.floor(rng() * 24), h = 12, cvs = document.createElement('canvas');
  cvs.width = w; cvs.height = h;
  const x = cvs.getContext('2d'), bolas = Array.from({ length: 4 }, (_, i) => [6 + (i / 3) * (w - 12), 7 - rng() * 3, 4 + rng() * 3]);
  for (let yy = 0; yy < h; yy++) for (let xx = 0; xx < w; xx++) {
    let mejor = null;
    for (const [bx, by, br] of bolas) { const u = (xx - bx) / br, v = (yy - by) / br; if (u * u + v * v <= 1 && yy <= 9) { const l = -u * 0.5 - v * 0.8; if (mejor === null || l > mejor) mejor = l; } }
    if (mejor === null) continue;
    const i = clamp(Math.floor((mejor * 0.5 + 0.5) * 4 + (bayer(xx, yy) - 0.5) * 0.6) + 2, 1, 5);
    x.fillStyle = RAMP.nieve[i]; x.fillRect(xx, yy, 1, 1);
  }
  return cvs;
}

// ---------- la luz: celdas de 4 px que multiplican la escena ----------
const CELDA_LUZ = 4;
let luzCv = null, luzCtx = null, luzIm = null, luzR = new Float32Array(0), luzG = new Float32Array(0), luzB = new Float32Array(0), luzSol = new Uint8Array(0);
function luzAmbiente() {
  const c = climaDe(lugarDelAmbiente()), sol = solDe(c);
  let l = mezclar(LUZ_NOCHE, LUZ_DIA, sol.d);
  if (sol.d > 0.2 && sol.d < 0.8 && c.ciclo === 'normal') l = mezclar(l, [1, 0.62, 0.5], 0.35 * (1 - Math.abs(sol.d - 0.5) * 2)); // amanecer y atardecer
  const ev = clima.ev || clima.ultimo, f = clima.fuerza;
  if (ev === 'arena') l = mezclar(l, [l[0] * 0.85, l[1] * 0.7, l[2] * 0.5], f);
  if (ev === 'lluvia') l = mezclar(l, [l[0] * 0.62, l[1] * 0.68, l[2] * 0.8], f);
  if (ev === 'ceniza') l = mezclar(l, [l[0] * 0.8, l[1] * 0.55, l[2] * 0.5], f);
  return l;
}
function aplicarLuz(fuerza = 1) {
  if (!PLANO || MUNDO === 3 || fuerza <= 0) return;
  // con la cámara girada (al acercarse al planeta) hay que cubrir la diagonal de la pantalla
  const z = camara.z, diag = camara.ang ? Math.hypot(VW, VH) / z / 2 + 12 : 0;
  const mw = diag || VW / z / 2 + 12, mh = diag || VH / z / 2 + 12;
  const gx0 = Math.floor((camara.x - mw) / CELDA_LUZ), gy0 = Math.floor((camara.y - mh) / CELDA_LUZ);
  const gw = Math.ceil(mw * 2 / CELDA_LUZ) + 1, gh = Math.ceil(mh * 2 / CELDA_LUZ) + 1, n = gw * gh;
  if (luzR.length < n) { luzR = new Float32Array(n); luzG = new Float32Array(n); luzB = new Float32Array(n); luzSol = new Uint8Array(n); }
  if (!luzCv || luzCv.width !== gw || luzCv.height !== gh) {
    luzCv = document.createElement('canvas'); luzCv.width = gw; luzCv.height = gh; luzCtx = luzCv.getContext('2d'); luzIm = luzCtx.createImageData(gw, gh);
  }
  const amb = luzAmbiente(), solido = new Uint8Array(n);
  // el cielo ilumina las columnas abiertas hasta tocar el suelo; lava y cristales brillan
  for (let gx = 0; gx < gw; gx++) {
    const wx = (gx0 + gx) * CELDA_LUZ + 2;
    let cielo = true;
    // ¿hay suelo arriba del borde de la vista?
    for (let y = Math.max(0, (gy0) * CELDA_LUZ - 2); y >= 0 && cielo; y -= 3) if (solidoGato(tipo(wx, y))) cielo = false;
    for (let gy = 0; gy < gh; gy++) {
      const k = gy * gw + gx, wy = (gy0 + gy) * CELDA_LUZ + 2, t = tipo(wx, wy), op = (solidoGato(t) && t !== T_VIDRIO) || t === ANDAMIO || t === VIGA;
      solido[k] = op ? 1 : 0;
      if (op && t !== ANDAMIO) cielo = false;
      let r = 0, g = 0, b = 0;
      luzSol[k] = cielo && !op ? 1 : 0;
      if (cielo) { r = amb[0]; g = amb[1]; b = amb[2]; }
      if (t === LAVA) { r = Math.max(r, 1); g = Math.max(g, 0.42); b = Math.max(b, 0.12); }
      else if (t === CRISTAL) { r = Math.max(r, 0.1); g = Math.max(g, 0.4); b = Math.max(b, 0.38); }
      const lc = capas ? luzConstruccion(envolverX(wx), wy) : 0; // fachada al aire libre, interior en penumbra (construccion.js)
      if (lc) { r = Math.max(r, amb[0] * lc); g = Math.max(g, amb[1] * lc); b = Math.max(b, amb[2] * lc); if (lc === 1) luzSol[k] = 1; }
      luzR[k] = r; luzG[k] = g; luzB[k] = b;
    }
  }
  // luces que se mueven: el michi lleva una lucecita en el casco; los láseres y las explosiones
  const foco = (x, y, r, g, b) => {
    const gx = Math.floor(x / CELDA_LUZ) - gx0, gy = Math.floor(y / CELDA_LUZ) - gy0;
    if (gx < 0 || gy < 0 || gx >= gw || gy >= gh) return;
    const k = gy * gw + gx; luzR[k] = Math.max(luzR[k], r); luzG[k] = Math.max(luzG[k], g); luzB[k] = Math.max(luzB[k], b);
  };
  if (gato.visible) foco(gato.x, gato.y - 2, 1, 0.86, 0.66);
  for (const l of laseres) foco(l.x, l.y, 1, 0.35, 0.45);
  for (const b of bombas) if (b.t < 0.5) foco(b.x, b.y, 1, 0.72, 0.4);
  if (nave.descubierta && robot.panel && !vuelo) foco(robot.x, robot.y - 6, 0.55, 0.7, 0.9);
  const tor = torretaAqui(); if (tor && tor.activa) foco(tor.x, tor.y - 26, 0.35, 0.85, 0.95); // la esfera de la torreta (regen.js)
  for (const q of fuegos.keys()) foco((q % N) % W, ((q % N) / W) | 0, 1, 0.6, 0.25);
  // se propaga: pierde un 10 % por celda de aire y un 32 % dentro del terreno (dos pasadas, ida y vuelta)
  const paso = (k, j) => {
    const f = solido[k] ? 0.74 : 0.9;
    const r = luzR[j] * f, g = luzG[j] * f, b = luzB[j] * f;
    if (r > luzR[k]) luzR[k] = r; if (g > luzG[k]) luzG[k] = g; if (b > luzB[k]) luzB[k] = b;
  };
  for (let rep = 0; rep < 2; rep++) {
    for (let gy = 0; gy < gh; gy++) for (let gx = 0; gx < gw; gx++) { const k = gy * gw + gx; if (gx > 0) paso(k, k - 1); if (gy > 0) paso(k, k - gw); }
    for (let gy = gh - 1; gy >= 0; gy--) for (let gx = gw - 1; gx >= 0; gx--) { const k = gy * gw + gx; if (gx < gw - 1) paso(k, k + 1); if (gy < gh - 1) paso(k, k + gw); }
  }
  oscurecerAfuera(gx0, gy0, gw, gh); // dentro de un refugio, lo de afuera se apaga de a poco (construccion.js)
  // unos 20 niveles, con tramado entre uno y otro
  const p = new Uint32Array(luzIm.data.buffer);
  for (let gy = 0; gy < gh; gy++) for (let gx = 0; gx < gw; gx++) {
    const k = gy * gw + gx, d = luzSol[k] ? 0 : bayer(gx0 + gx, gy0 + gy) - 0.5; // al aire libre, luz pareja
    const q = v => Math.round(clamp(Math.floor(Math.min(1, v) * 20 + d) / 20, 0.035, 1) * 255);
    p[k] = (255 << 24 | q(luzB[k]) << 16 | q(luzG[k]) << 8 | q(luzR[k])) >>> 0;
  }
  luzCtx.putImageData(luzIm, 0, 0);
  ctx.save();
  ctx.globalCompositeOperation = 'multiply';
  ctx.imageSmoothingEnabled = false;
  ctx.globalAlpha = fuerza;
  ctx.drawImage(luzCv, gx0 * CELDA_LUZ, gy0 * CELDA_LUZ, gw * CELDA_LUZ, gh * CELDA_LUZ);
  ctx.restore();
  // halos sumados: los ojos del michi brillan en la oscuridad y los láseres dejan estela
  const oscuridad = (1 - Math.max(amb[0], amb[1], amb[2])) * fuerza;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  if (gato.visible && gato.vivo && oscuridad > 0.3) dibujarHalo(gato.x, gato.y - 1, 3, RAMP.oro[2], oscuridad * 0.5);
  for (const l of laseres) dibujarHalo(l.x, l.y, 3, RAMP.rojo[3], 0.5);
  ctx.restore();
}
function dibujarHalo(x, y, r, col, fuerza) {
  ctx.fillStyle = col;
  for (let yy = -r; yy <= r; yy++) for (let xx = -r; xx <= r; xx++) {
    const q = (xx * xx + yy * yy) / (r * r);
    if (q > 1 || bayer(xx + 8, yy + 8) > (1 - q) * fuerza) continue;
    ctx.fillRect(Math.round(x) + xx, Math.round(y) + yy, 1, 1);
  }
}

// ---------- los personajes: misma forma, más vida ----------
// parpadeo (los ojos se cierran un instante), respiración y rebote al andar
const SPR_CIEGO = {};
function spriteParpadeo(nombre) {
  if (SPR_CIEGO[nombre] !== undefined) return SPR_CIEGO[nombre];
  const f = SPRITES[nombre];
  SPR_CIEGO[nombre] = f && f.some(r => r.includes('y')) ? hacerSprite(f.map(r => r.replace(/y/g, 'k'))) : null;
  return SPR_CIEGO[nombre];
}
function animacionGato(spr) {
  const t = tiempo;
  const parpadea = (t % 3.7) < 0.13 || ((t + 1.1) % 7.3) < 0.1;
  let dy = 0;
  if (spr === 'quieto') dy = Math.sin(t * 2.4) > 0.55 ? 1 : 0; // respira
  else if (spr === 'caminaA' || spr === 'caminaB') dy = spr === 'caminaA' ? -1 : 0; // sube y baja al andar
  return { dy, ciego: parpadea ? spriteParpadeo(spr) : null };
}
