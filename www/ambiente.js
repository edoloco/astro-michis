'use strict';
// ============================================================
//  AMBIENTE: cielo, montañas, luz, día y noche, climas y animaciones
//  (estilo «Detallado»: la luz se calcula en celdas de 4 px, se
//  suaviza y multiplica la escena; el cielo es un degradado con tramado)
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
  const clave = id + ':' + (L.semilla || 0) + ':' + L.tipo + (L.vivo ? ':v' : ''); // cada universo tiene sus propios planetas p0, p1...
  if (cacheClima[clave]) return cacheClima[clave];
  let c;
  if (id === 'asteroide') c = { ciclo: 'normal', periodo: 360, desfase: 0.3, eventos: [], aire: !!L.atm, montanas: false };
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
  if (L.vivo) c.eventos = ['lluvia']; // lleno de vida: ni arena ni ceniza (vidaplaneta.js)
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
    if (tipoEv === 'lluvia' && ES_TIERRA(t)) filtrarGota(p.x, p.y); // la tierra absorbe (lluvia.js)
    if ((t !== VACIO && t !== undefined) || p.y > arriba + VH / camara.z + 30 || p.x < vx0 - 40 || p.x > vx0 + ancho + 40) p.fuera = true;
  }
  clima.part = clima.part.filter(p => !p.fuera);
  if (clima.part.length > 400) clima.part.length = 400;
  mojarConLluvia(dt); // (lluvia.js)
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
function coloresCielo(c, sol, aire = atmosfera) {
  if (!c.aire) return CIELO_COLORES.espacio.map(hexARgb);
  if (c.cielo) return c.cielo.map(hexARgb);
  const n = CIELO_COLORES.noche.map(hexARgb), d = CIELO_COLORES.dia.map(hexARgb), m = (sol.sube ? CIELO_COLORES.alba : CIELO_COLORES.tarde).map(hexARgb);
  let cols;
  if (sol.d >= 0.75) cols = d.map((v, i) => mezclar(m[i], v, (sol.d - 0.75) / 0.25));
  else if (sol.d >= 0.35) cols = m.map((v, i) => mezclar(m[i], v, 1));
  else cols = n.map((v, i) => mezclar(v, m[i], sol.d / 0.35));
  // el color del aire del planeta tiñe el cielo de día
  if (aire) cols = cols.map((v, i) => mezclar(v, aire, 0.25 * sol.d * (i === 0 ? 0.5 : 1)));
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
// desde la nave (llegada.js): limite = hasta qué fila de la pantalla llega este cielo (más arriba está la atmósfera) y astros = cuánto se ven sol, luna y estrellas
function dibujarCielo({ limite = 0, astros = 1 } = {}) {
  const z = camara.z, c = climaDe(lugarDelAmbiente()), sol = solDe(c), camX = camaraXContinua();
  if (!c.aire) { // sin atmósfera: el mismo espacio que se ve al volar, con el sol
    const horizonte = VH / 2 + (CIELO + 6 - camara.y) * z;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    if (!vuelo) dibujarEspacio(0.5, camX, camara.y);
    ctx.globalAlpha = astros;
    if (c.ciclo !== 'noche') dibujarAstro(sol.fase, horizonte, true);
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#0d0916'; ctx.fillRect(0, Math.round(horizonte) - 1, VW, VH);
    return;
  }
  const cols = coloresCielo(c, sol), clave = cols.map(enPaleta).join();
  if (clave !== cieloClave) { cieloClave = clave; cieloCv = hacerCielo(cols); }
  const horizonte = VH / 2 + (CIELO + 6 - camara.y) * z; // en pantalla
  const esc = Math.max(1, Math.round(z * 0.6)), alto = 160 * esc, top = horizonte - alto; // siempre ampliado por un número entero
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  if (limite >= VH) return;
  ctx.save();
  if (limite > 0) { ctx.beginPath(); ctx.rect(0, Math.round(limite), VW, VH); ctx.clip(); }
  ctx.fillStyle = enPaleta(cols[0]); ctx.fillRect(0, 0, VW, VH);
  for (let x = -((((camX * z * 0.05) % (64 * esc)) + 64 * esc) % (64 * esc)) - 64 * esc; x < VW; x += 64 * esc) ctx.drawImage(cieloCv, Math.round(x), Math.round(top), 64 * esc, alto);
  ctx.fillStyle = enPaleta(cols[2]); ctx.fillRect(0, Math.round(horizonte) - 1, VW, VH);
  ctx.restore();
  ctx.globalAlpha = astros;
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
  ctx.globalAlpha = 1;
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

// ---------- la luz: se calcula en celdas de 4 px, se suaviza y multiplica la escena ----------
// Hay dos luces que se reparten por separado y luego se suman: la del cielo (una sola
// intensidad, teñida con el color del ambiente) y la de las lámparas (michi, fuego, lava, láser...).
const CELDA_LUZ = 4, MARGEN_LUZ = 48; // el margen evita que una luz aparezca de golpe al entrar en la pantalla
const LUZ_MINIMA = [0.045, 0.045, 0.07]; // la oscuridad más cerrada: azulada, nunca negro puro
let luzCv = null, luzCtx = null, luzIm = null, luzSol = new Uint8Array(0);
let luzR = new Float32Array(0), luzG = luzR, luzB = luzR, luzCielo = luzR, luzPaso = luzR, luzTmp = luzR;
let lucesExtra = [];
// una luz para este cuadro (hay que pedirla en cada cuadro, antes de aplicarLuz); halo = radio del resplandor en píxeles
function luzExtra(x, y, r, g, b, halo = 0) { if (lucesExtra.length < 400) lucesExtra.push([x, y, r, g, b, halo]); }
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
// reparte la luz a las celdas vecinas, también en diagonal para que los halos salgan redondos.
// luzPaso[j] es lo que deja pasar la celda j: el aire casi todo, el terreno menos
function repartirLuz(v, gw, gh, aire) {
  const RAIZ2 = Math.SQRT2, orto = new Float32Array(2), diag = new Float32Array(2);
  orto[0] = aire; orto[1] = aire * 0.84;
  for (let i = 0; i < 2; i++) diag[i] = Math.pow(orto[i], RAIZ2);
  for (let rep = 0; rep < 2; rep++) {
    for (let gy = 0; gy < gh; gy++) for (let gx = 0; gx < gw; gx++) {
      const k = gy * gw + gx; let m = v[k], q;
      if (gx > 0 && (q = v[k - 1] * orto[luzPaso[k - 1]]) > m) m = q;
      if (gy > 0) {
        if ((q = v[k - gw] * orto[luzPaso[k - gw]]) > m) m = q;
        if (gx > 0 && (q = v[k - gw - 1] * diag[luzPaso[k - gw - 1]]) > m) m = q;
        if (gx < gw - 1 && (q = v[k - gw + 1] * diag[luzPaso[k - gw + 1]]) > m) m = q;
      }
      v[k] = m;
    }
    for (let gy = gh - 1; gy >= 0; gy--) for (let gx = gw - 1; gx >= 0; gx--) {
      const k = gy * gw + gx; let m = v[k], q;
      if (gx < gw - 1 && (q = v[k + 1] * orto[luzPaso[k + 1]]) > m) m = q;
      if (gy < gh - 1) {
        if ((q = v[k + gw] * orto[luzPaso[k + gw]]) > m) m = q;
        if (gx < gw - 1 && (q = v[k + gw + 1] * diag[luzPaso[k + gw + 1]]) > m) m = q;
        if (gx > 0 && (q = v[k + gw - 1] * diag[luzPaso[k + gw - 1]]) > m) m = q;
      }
      v[k] = m;
    }
  }
}
// promedio con las vecinas (1-2-1 a lo ancho y a lo alto); el cielo abierto no se oscurece junto al suelo
function suavizarLuz(v, gw, gh) {
  const t = luzTmp;
  for (let gy = 0; gy < gh; gy++) for (let gx = 0; gx < gw; gx++) { const k = gy * gw + gx; t[k] = (v[gx ? k - 1 : k] + 2 * v[k] + v[gx < gw - 1 ? k + 1 : k]) / 4; }
  for (let gy = 0; gy < gh; gy++) for (let gx = 0; gx < gw; gx++) {
    const k = gy * gw + gx, m = (t[gy ? k - gw : k] + 2 * t[k] + t[gy < gh - 1 ? k + gw : k]) / 4;
    if (!luzSol[k] || m > v[k]) v[k] = m;
  }
}
const tapaCielo = t => t !== T_VIDRIO && t !== ANDAMIO && solidoGato(t);
// El mapa se calcula un cuadro sí y otro no (para los teléfonos modestos) y se dibuja en todos
let luzMapa = null, luzCuadro = 0; // { T, gx0, gy0, gw, gh, halos }
const cercaDeCamara = x => camara.x + difX(x, camara.x); // el mundo da la vuelta
function calcularLuz() {
  // con la cámara girada (al acercarse al planeta) hay que cubrir la diagonal de la pantalla
  const z = camara.z, diag = camara.ang ? Math.hypot(VW, VH) / z / 2 : 0;
  const mw = (diag || VW / z / 2) + MARGEN_LUZ, mh = (diag || VH / z / 2) + MARGEN_LUZ;
  const gx0 = Math.floor((camara.x - mw) / CELDA_LUZ), gy0 = Math.floor((camara.y - mh) / CELDA_LUZ);
  const gw = Math.ceil(mw * 2 / CELDA_LUZ) + 1, gh = Math.ceil(mh * 2 / CELDA_LUZ) + 1, n = gw * gh, a = luzMapa;
  const extras = lucesExtra; lucesExtra = [];
  if (++luzCuadro % 2 && a && a.T === T && a.gw === gw && a.gh === gh && Math.abs(a.gx0 - gx0) < 4 && Math.abs(a.gy0 - gy0) < 4) return;
  if (luzR.length < n) { [luzR, luzG, luzB, luzCielo, luzTmp] = [0, 0, 0, 0, 0].map(() => new Float32Array(n)); luzPaso = new Uint8Array(n); luzSol = new Uint8Array(n); }
  if (!luzCv || luzCv.width !== gw || luzCv.height !== gh) {
    luzCv = document.createElement('canvas'); luzCv.width = gw; luzCv.height = gh; luzCtx = luzCv.getContext('2d'); luzIm = luzCtx.createImageData(gw, gh);
  }
  const amb = luzAmbiente();
  // el cielo ilumina las columnas abiertas hasta tocar el suelo; lava y cristales brillan
  for (let gx = 0; gx < gw; gx++) {
    const wx = (gx0 + gx) * CELDA_LUZ + 2;
    let cielo = true;
    // ¿hay suelo arriba del borde de la vista?
    for (let y = Math.min(H, gy0 * CELDA_LUZ) - 1; y >= 0 && cielo; y--) if (tapaCielo(tipo(wx, y))) cielo = false;
    for (let gy = 0; gy < gh; gy++) {
      const k = gy * gw + gx, wy = (gy0 + gy) * CELDA_LUZ + 2, t = tipo(wx, wy);
      for (let y = wy - 2; y < wy + 2 && cielo; y++) if (tapaCielo(tipo(wx, y))) cielo = false; // píxel a píxel: un techo fino también da sombra
      luzPaso[k] = tapaCielo(t) || t === ANDAMIO ? 1 : 0;
      luzSol[k] = cielo ? 1 : 0;
      luzR[k] = luzG[k] = luzB[k] = 0;
      if (t === LAVA) { luzR[k] = 1; luzG[k] = 0.5; luzB[k] = 0.2; }
      else if (t === CRISTAL && esLitio(idx(wx, wy))) { luzR[k] = 0.25; luzG[k] = 0.5; luzB[k] = 0.15; } // (cucanave.js)
      else if (t === CRISTAL) { luzR[k] = 0.2; luzG[k] = 0.44; luzB[k] = 0.42; }
      const lc = capas ? luzConstruccion(envolverX(wx), wy) : 0; // fachada al aire libre, interior en penumbra (construccion.js)
      if (lc === 1) luzSol[k] = 1;
      luzCielo[k] = cielo ? 1 : lc;
    }
  }
  // lámparas: se reparten entre las cuatro celdas más cercanas, así la luz se desliza al moverse en vez de saltar
  const foco = (x, y, r, g, b) => {
    const fx = cercaDeCamara(x) / CELDA_LUZ - gx0 - 0.5, fy = y / CELDA_LUZ - gy0 - 0.5, cx = Math.floor(fx), cy = Math.floor(fy);
    for (let gy = cy; gy <= cy + 1; gy++) for (let gx = cx; gx <= cx + 1; gx++) {
      if (gx < 0 || gy < 0 || gx >= gw || gy >= gh) continue;
      const k = gy * gw + gx, f = Math.pow(0.88, Math.hypot(gx - fx, gy - fy));
      luzR[k] = Math.max(luzR[k], r * f); luzG[k] = Math.max(luzG[k], g * f); luzB[k] = Math.max(luzB[k], b * f);
    }
  };
  const halos = []; // [x, y, radio, color, fuerza]: el resplandor que se suma encima
  const oscuridad = 1 - Math.max(amb[0], amb[1], amb[2]);
  if (gato.visible) { foco(gato.x, gato.y - 2, 0.97, 0.82, 0.62); if (gato.vivo && oscuridad > 0.3) halos.push([gato.x, gato.y - 1, 10, RAMP.oro[1], oscuridad * 0.14]); }
  for (const l of laseres) foco(l.x, l.y, 1, 0.35, 0.45);
  for (const b of bombas) if (b.t < 0.5) { foco(b.x, b.y, 1, 0.72, 0.4); halos.push([b.x, b.y, 12, RAMP.oro[2], 0.5]); }
  if (nave.descubierta && robot.panel && !vuelo) foco(robot.x, robot.y - 6, 0.5, 0.62, 0.8);
  const tor = torretaAqui(); if (tor && tor.activa) { foco(tor.x, tor.y - 26, 0.35, 0.85, 0.95); halos.push([tor.x, tor.y - 26, 10, RAMP.cian[2], 0.4]); } // la esfera de la torreta (regen.js)
  // el fuego: las llamas que están juntas forman una sola luz, que tiembla
  const hogueras = new Map();
  for (const q of fuegos.keys()) {
    const i = q % N, x = i % W, y = (i / W) | 0, c = (y >> 3) * W + (x >> 3), h = hogueras.get(c);
    if (h) { h[0] += x; h[1] += y; h[2]++; } else hogueras.set(c, [x, y, 1]);
  }
  for (const [c, h] of hogueras) {
    const x = h[0] / h[2] + 0.5, y = h[1] / h[2], f = 0.9 + 0.06 * Math.sin(tiempo * 9 + c) + 0.04 * Math.sin(tiempo * 23 + c * 2);
    foco(x, y, f, 0.68 * f, 0.32 * f); halos.push([x, y - 1, 13 + Math.min(5, h[2] / 3), RAMP.oro[1], 0.42 * f]);
  }
  for (const [x, y, r, g, b, halo] of extras) { foco(x, y, r, g, b); if (halo) halos.push([x, y, halo, rgbAHex([r * 200, g * 200, b * 200]), 0.5]); }
  repartirLuz(luzCielo, gw, gh, 0.9);
  for (const v of [luzR, luzG, luzB]) repartirLuz(v, gw, gh, 0.88);
  // las lámparas caen en curva (centro parejo, borde que se desvanece) y se suman a la del cielo sin quemar
  for (let k = 0; k < n; k++) {
    const c = luzCielo[k], r = luzR[k], g = luzG[k], b = luzB[k];
    luzR[k] = 1 - (1 - amb[0] * c) * (1 - r * r * (3 - 2 * r));
    luzG[k] = 1 - (1 - amb[1] * c) * (1 - g * g * (3 - 2 * g));
    luzB[k] = 1 - (1 - amb[2] * c) * (1 - b * b * (3 - 2 * b));
  }
  oscurecerAfuera(gx0, gy0, gw, gh); // dentro de un refugio, lo de afuera se apaga de a poco (construccion.js)
  for (const v of [luzR, luzG, luzB]) suavizarLuz(v, gw, gh);
  const p = luzIm.data;
  for (let k = 0, j = 0; k < n; k++, j += 4) {
    p[j] = Math.max(LUZ_MINIMA[0], luzR[k]) * 255; p[j + 1] = Math.max(LUZ_MINIMA[1], luzG[k]) * 255; p[j + 2] = Math.max(LUZ_MINIMA[2], luzB[k]) * 255; p[j + 3] = 255;
  }
  luzCtx.putImageData(luzIm, 0, 0);
  luzMapa = { T, gx0, gy0, gw, gh, halos };
}
function aplicarLuz(fuerza = 1) {
  if (!PLANO || MUNDO === 3 || fuerza <= 0) { lucesExtra = []; return; }
  calcularLuz();
  const { gx0, gy0, gw, gh, halos } = luzMapa;
  ctx.save();
  ctx.globalCompositeOperation = 'multiply';
  ctx.imageSmoothingEnabled = true; // al ampliarla se funde entre celda y celda: ni bloques ni tramado
  ctx.globalAlpha = fuerza;
  ctx.drawImage(luzCv, gx0 * CELDA_LUZ, gy0 * CELDA_LUZ, gw * CELDA_LUZ, gh * CELDA_LUZ);
  ctx.restore();
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (const [x, y, r, col, f] of halos) dibujarHalo(cercaDeCamara(x), y, r, col, f * fuerza);
  for (const l of laseres) dibujarHalo(cercaDeCamara(l.x), l.y, 7, RAMP.rojo[3], 0.6 * fuerza);
  ctx.restore();
}
// resplandor redondo que se desvanece hacia el borde (un dibujo por color, ampliado al radio pedido)
const cacheHalo = new Map();
function spriteHalo(col) {
  let c = cacheHalo.get(col);
  if (c) return c;
  const n = 32, m = n / 2, [r, g, b] = hexARgb(col);
  c = document.createElement('canvas'); c.width = c.height = n;
  const x = c.getContext('2d'), im = x.createImageData(n, n), d = im.data;
  for (let yy = 0; yy < n; yy++) for (let xx = 0; xx < n; xx++) {
    const q = Math.min(1, ((xx - m + 0.5) ** 2 + (yy - m + 0.5) ** 2) / (m * m)), j = (yy * n + xx) * 4;
    d[j] = r; d[j + 1] = g; d[j + 2] = b; d[j + 3] = Math.pow(1 - q, 1.6) * 255;
  }
  x.putImageData(im, 0, 0);
  if (cacheHalo.size > 60) cacheHalo.clear();
  cacheHalo.set(col, c);
  return c;
}
function dibujarHalo(x, y, r, col, fuerza) {
  const a = ctx.globalAlpha, s = ctx.imageSmoothingEnabled, m = r + 0.5;
  ctx.globalAlpha = a * clamp(fuerza, 0, 1); ctx.imageSmoothingEnabled = true;
  ctx.drawImage(spriteHalo(col), x - m, y - m, m * 2, m * 2);
  ctx.globalAlpha = a; ctx.imageSmoothingEnabled = s;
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
