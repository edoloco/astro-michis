'use strict';
// ============================================================
//  CAPÍTULO 2: viaje por el campo de asteroides y planeta verde
// ============================================================

// ---------- guardar avance ----------
function hayGuardado() { try { return localStorage.getItem('am_capitulo') === '2'; } catch (e) { return false; } }
function guardarAvance(cap) { try { localStorage.setItem('am_capitulo', String(cap)); } catch (e) { /* sin almacenamiento */ } }
function prepararPortada() {
  const g = hayGuardado();
  $('opciones-portada').classList.toggle('oculto', !g);
  $('empezar').classList.toggle('oculto', g);
}
function continuarGuardado() {
  activarAudio();
  $('portada').classList.add('oculto');
  empezarPlaneta2(true);
}
$('b-continuar').addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); if (e.pointerType === 'touch') mostrarTactil(); if (estado === 'portada') continuarGuardado(); });
$('b-nuevo').addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); if (e.pointerType === 'touch') mostrarTactil(); empezar(); });
prepararPortada();

// ---------- aviso de versión nueva ----------
const URL_APK = 'https://github.com/edoloco/astro-michis/releases/download/apk/AstroMichis.apk';
async function revisarActualizacion() {
  try {
    const local = await (await fetch('version.json', { cache: 'no-store' })).json();
    if (!local.build) return; // versión de desarrollo
    const r = await (await fetch('https://api.github.com/repos/edoloco/astro-michis/releases/tags/apk', { cache: 'no-store' })).json();
    const m = /build (\d+)/.exec(r.name || '');
    if (m && Number(m[1]) > Number(local.build)) $('b-actualizar').classList.remove('oculto');
  } catch (e) { /* sin internet: no pasa nada */ }
}
$('b-actualizar').addEventListener('pointerdown', e => {
  e.preventDefault(); e.stopPropagation();
  // la app abre el navegador del teléfono para descargar el APK nuevo
  window.location.href = URL_APK;
});
revisarActualizacion();

// ============================================================
//  VIAJE ESPACIAL
// ============================================================
let vuelo = null;
function vueloActivo() { return vuelo && (estado === 'vuelo' || (estado === 'dialogo' && vuelo.fase !== 'fin')); }

function hacerAsteroide(r, rng) {
  const n = Math.ceil(r) * 2 + 3, c = document.createElement('canvas');
  c.width = c.height = n;
  const x = c.getContext('2d'), m = n / 2;
  for (let yy = 0; yy < n; yy++) for (let xx = 0; xx < n; xx++) {
    const dx = xx + 0.5 - m, dy = yy + 0.5 - m, d = Math.hypot(dx, dy);
    if (d > r - rng() * 1.2) continue;
    const l = -(dx + dy) / (r * 1.4);
    x.fillStyle = rng() < 0.06 ? '#6b6b73' : l > 0.3 ? '#c8c9cd' : l > -0.1 ? '#a9aaaf' : l > -0.45 ? '#8a8b91' : '#5f5f66';
    x.fillRect(xx, yy, 1, 1);
  }
  return c;
}
function hacerPlanetaLejano(r) {
  const n = r * 2 + 40, c = document.createElement('canvas');
  c.width = c.height = n;
  const x = c.getContext('2d'), m = n / 2;
  const g = x.createRadialGradient(m, m, r * 0.9, m, m, r + 20);
  g.addColorStop(0, 'rgba(140,200,255,.8)'); g.addColorStop(1, 'rgba(140,200,255,0)');
  x.fillStyle = g; x.fillRect(0, 0, n, n);
  x.fillStyle = '#3aa335'; x.beginPath(); x.arc(m, m, r, 0, Math.PI * 2); x.fill();
  const rng = mulberry32(7);
  for (let k = 0; k < 14; k++) {
    x.fillStyle = k % 3 ? '#1d8fe0' : '#008751';
    x.beginPath(); x.arc(m + (rng() - 0.5) * r * 1.4, m + (rng() - 0.5) * r * 1.4, r * (0.08 + rng() * 0.18), 0, Math.PI * 2); x.fill();
  }
  x.globalCompositeOperation = 'destination-in';
  x.beginPath(); x.arc(m, m, r + 20, 0, Math.PI * 2); x.fill();
  return c;
}

function iniciarVuelo() {
  const rng = mulberry32(99);
  vuelo = {
    x: 0, y: 0, vx: 45, vy: 0, cara: 1, energia: 100, fase: 'volar', t: 0, giro: 0,
    balas: [], ast: [], part: [], tDisparo: 0, golpes: 0, destino: { x: 2650, y: -120 }, planeta: hacerPlanetaLejano(150),
  };
  for (let i = 0; i < 95; i++) {
    const r = 4 + rng() * 11;
    vuelo.ast.push({ x: 320 + rng() * 2100, y: (rng() - 0.5) * 520, r, vx: (rng() - 0.5) * 14, vy: (rng() - 0.5) * 14, cv: hacerAsteroide(r, rng) });
  }
  $('hud').classList.add('oculto');
  $('hud-vuelo').classList.remove('oculto');
  $('pista').classList.add('oculto'); $('cartel').classList.add('oculto'); $('aviso').classList.add('oculto');
  etiquetasBotones('vuelo');
  estado = 'vuelo';
  decir([
    ['robot', '¡Despegamos! Hay muchos planetas con recursos en el universo... pero no tengo un mapa espacial.'],
    ['robot', 'Eso sí, en mi memoria guardo un lugar donde seguro encontraremos más recursos. ¡Sigue la flecha amarilla!'],
    ['robot', `${tecla('A')}: acelerar hacia donde apuntes · ${tecla('B')}: frenar · ${tecla('X')}: disparar. ¡Cuidado con los asteroides!`],
  ], () => { estado = 'vuelo'; });
}
function etiquetasBotones(modo) {
  const t = modo === 'vuelo' ? ['acelerar', 'frenar', 'disparar'] : ['cavar', 'saltar', OBJETOS[inv.sel].nombre.toLowerCase()];
  $('b-a').querySelector('small').textContent = t[0];
  $('b-b').querySelector('small').textContent = t[1];
  $('x-nombre').textContent = t[2];
}

function chispa(x, y, vx, vy, c, t) { if (vuelo.part.length < 500) vuelo.part.push({ x, y, vx, vy, c, t, t0: t }); }

function actualizarVuelo(dt) {
  const v = vuelo;
  v.t += dt;
  v.tDisparo -= dt;
  const ix = ent.x, iy = ent.y, hay = Math.hypot(ix, iy) > 0.3;
  const dir = hay ? [ix / Math.hypot(ix, iy), iy / Math.hypot(ix, iy)] : [v.cara, 0];
  if (v.fase === 'volar') {
    if (ent.a && v.energia > 0) {
      v.vx += dir[0] * 120 * dt; v.vy += dir[1] * 120 * dt; v.energia -= 4 * dt;
      if (Math.random() < 0.8) chispa(v.x - v.cara * 17, v.y + 3, -v.vx * 0.3 - v.cara * 30, (Math.random() - 0.5) * 20, ['#ffec27', '#ffa300', '#ff004d'][Math.floor(Math.random() * 3)], 0.35);
    }
    if (ent.b) { const f = Math.max(0, 1 - 3 * dt); v.vx *= f; v.vy *= f; }
    if (ent.usar && v.tDisparo <= 0 && v.energia > 0) {
      v.tDisparo = 0.22; v.energia -= 2.5;
      v.balas.push({ x: v.x + dir[0] * 16, y: v.y + dir[1] * 6, vx: dir[0] * 240 + v.vx, vy: dir[1] * 240 + v.vy, t: 1.3 });
      tono(900, 0.06, 'square', 0.04, 300);
    }
    v.energia -= 0.9 * dt;
    if (v.energia <= 0 || v.x > 1950) {
      v.energia = 0; v.fase = 'sinEnergia'; v.t2 = 0;
      aviso('Make-o-matic: ¡Nos quedamos sin energía!', 3); SFX.no();
      for (let k = 0; k < 9; k++) {
        const a = Math.random() * Math.PI * 2, d = 120 + Math.random() * 60, r = 6 + Math.random() * 7;
        v.ast.push({ x: v.x + Math.cos(a) * d, y: v.y + Math.sin(a) * d, r, vx: -Math.cos(a) * 55, vy: -Math.sin(a) * 55, cv: hacerAsteroide(r, Math.random), cazador: true });
      }
    }
  } else if (v.fase === 'sinEnergia') {
    v.t2 += dt;
    v.vx *= 1 - 0.5 * dt; v.vy *= 1 - 0.5 * dt;
    if (v.golpes >= 3 || v.t2 > 5) {
      v.fase = 'caida'; v.t3 = 0; v.x0 = v.x; v.y0 = v.y;
      aviso('¡Los asteroides rompieron la nave! ¡Caemos!', 3);
      SFX.boom();
    }
  } else if (v.fase === 'caida') {
    v.t3 += dt;
    const k = Math.min(1, v.t3 / 4), e = k * k;
    v.x = lerp(v.x0, v.destino.x - 150, e); v.y = lerp(v.y0, v.destino.y - 60, e);
    v.giro += dt * 5;
    if (Math.random() < 0.9) chispa(v.x, v.y, (Math.random() - 0.5) * 30, (Math.random() - 0.5) * 30, Math.random() < 0.5 ? '#5f5f66' : '#ffa300', 0.8);
    camara.temblor = 0.1;
    if (v.t3 > 4.3 && v.fase !== 'fin') { v.fase = 'fin'; empezarPlaneta2(false); return; }
  }
  const sp = Math.hypot(v.vx, v.vy);
  if (sp > 130) { v.vx *= 130 / sp; v.vy *= 130 / sp; }
  if (v.fase !== 'caida') {
    v.vx *= 1 - 0.12 * dt; v.vy *= 1 - 0.12 * dt;
    v.x += v.vx * dt; v.y += v.vy * dt;
  }
  if (Math.abs(v.vx) > 4) v.cara = Math.sign(v.vx);
  // asteroides
  for (const a of v.ast) {
    a.x += a.vx * dt; a.y += a.vy * dt;
    if (a.cazador && v.fase === 'sinEnergia') { const dx = v.x - a.x, dy = v.y - a.y, d = Math.hypot(dx, dy) || 1; a.vx += dx / d * 40 * dt; a.vy += dy / d * 40 * dt; }
    if (a.muerto || v.fase === 'caida') continue;
    const dx = a.x - v.x, dy = a.y - v.y, d = Math.hypot(dx, dy);
    if (d < a.r + 10) {
      a.muerto = true;
      for (let k = 0; k < 14; k++) chispa(a.x, a.y, (Math.random() - 0.5) * 80, (Math.random() - 0.5) * 80, '#a9aaaf', 0.6);
      v.vx -= dx / (d || 1) * 50; v.vy -= dy / (d || 1) * 50;
      camara.temblor = 0.3; SFX.golpe();
      if (v.fase === 'volar') v.energia -= 10; else v.golpes++;
    }
  }
  for (const b of v.balas) {
    b.x += b.vx * dt; b.y += b.vy * dt; b.t -= dt;
    for (const a of v.ast) {
      if (a.muerto || Math.hypot(a.x - b.x, a.y - b.y) > a.r + 1) continue;
      a.muerto = true; b.t = 0;
      for (let k = 0; k < 10; k++) chispa(a.x, a.y, (Math.random() - 0.5) * 70, (Math.random() - 0.5) * 70, k % 2 ? '#a9aaaf' : '#ffec27', 0.5);
      ruidoS(0.2, 0.12, 700);
      if (a.r > 8) for (let k = 0; k < 2; k++) {
        const r = a.r * 0.55;
        v.ast.push({ x: a.x, y: a.y, r, vx: a.vx + (Math.random() - 0.5) * 50, vy: a.vy + (Math.random() - 0.5) * 50, cv: hacerAsteroide(r, Math.random) });
      }
      break;
    }
  }
  v.balas = v.balas.filter(b => b.t > 0);
  v.ast = v.ast.filter(a => !a.muerto && Math.abs(a.x - v.x) < 1600);
  for (const p of v.part) { p.x += p.vx * dt; p.y += p.vy * dt; p.t -= dt; }
  v.part = v.part.filter(p => p.t > 0);
  v.energia = Math.max(0, v.energia);
  $('h-energia').style.width = v.energia + '%';
  camara.x = v.x; camara.y = v.y;
}

function dibujarNaveConTripulacion(x, y, cara, giro) {
  const n = SPR.naveLado;
  ctx.save();
  ctx.translate(Math.round(x), Math.round(y));
  ctx.rotate(giro);
  ctx.scale(cara, 1);
  const ox = -17, oy = -10;
  ctx.drawImage(n, ox, oy);
  ctx.drawImage(SPR.quieto, ox + 10, oy + 1 - 10); // el michi arriba de la nave
  ctx.drawImage(SPR.makeomatic, ox + 1, oy + 13 - 6); // y el Make-o-matic sobre el ala
  ctx.restore();
}
function dibujarFlecha(x, y, ang) {
  ctx.save();
  ctx.translate(x, y); ctx.rotate(ang);
  ctx.fillStyle = '#ffec27'; ctx.strokeStyle = '#000'; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(30, 0); ctx.lineTo(20, -7); ctx.lineTo(20, -3); ctx.lineTo(12, -3); ctx.lineTo(12, 3); ctx.lineTo(20, 3); ctx.lineTo(20, 7); ctx.closePath();
  ctx.fill(); ctx.stroke();
  ctx.restore();
}
function dibujarVuelo() {
  const v = vuelo, z = 1.3;
  dibujarFondo(1);
  let tx = 0, ty = 0;
  if (camara.temblor > 0) { camara.temblor -= 1 / 60; tx = (Math.random() - 0.5) * 4; ty = (Math.random() - 0.5) * 4; }
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.translate(VW / 2 + tx, VH / 2 + ty);
  ctx.scale(z, z);
  ctx.translate(-Math.round(v.x), -Math.round(v.y));
  const pl = v.planeta;
  ctx.drawImage(pl, v.destino.x - pl.width / 2, v.destino.y - pl.height / 2);
  for (const a of v.ast) ctx.drawImage(a.cv, Math.round(a.x - a.cv.width / 2), Math.round(a.y - a.cv.height / 2));
  ctx.fillStyle = '#ffec27';
  for (const b of v.balas) {
    const a = Math.atan2(b.vy, b.vx);
    ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(a);
    ctx.fillStyle = '#ff004d'; ctx.fillRect(-5, -1, 7, 3);
    ctx.fillStyle = '#ffec27'; ctx.fillRect(-3, -0.5, 6, 2);
    ctx.restore();
  }
  for (const p of v.part) { ctx.globalAlpha = clamp(p.t / p.t0 * 1.5, 0, 1); ctx.fillStyle = p.c; ctx.fillRect(Math.round(p.x), Math.round(p.y), 1, 1); }
  ctx.globalAlpha = 1;
  dibujarNaveConTripulacion(v.x, v.y, v.cara, v.giro);
  if (v.fase === 'volar' && Math.floor(tiempo * 3) % 3) dibujarFlecha(v.x, v.y, Math.atan2(v.destino.y - v.y, v.destino.x - v.x));
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  if (v.fase === 'caida' && v.t3 > 3) { ctx.fillStyle = `rgba(255,255,255,${clamp((v.t3 - 3) / 1.2, 0, 1)})`; ctx.fillRect(0, 0, VW, VH); }
}

// ============================================================
//  PLANETA VERDE
// ============================================================
let arboles = [], naveCaida = null, arbolSel = null;

function generarMundo2(semilla) {
  MUNDO = 2;
  prepararMundo(210, 34);
  const rng = mulberry32(semilla);
  rocas = []; andamios = []; ramas = []; arboles = [];
  const C = s => rgb(s);
  const pasto = ['#00e436', '#3aa335', '#008751', '#2fbf4a'].map(C);
  const tierraS = ['#9a6a45', '#8f603e', '#a3714a'].map(C), tierraP = ['#7a4a3a', '#704436', '#82503e'].map(C);
  const nuc = ['#3b1f4f', '#2f1840', '#1f0f2b', '#6a3d8c'].map(C);
  const reffDe = a => R + 3 * Math.sin(a * 5) + 2 * Math.sin(a * 11 + 2);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = idx(x, y);
    ruido[i] = (rng() * 256) | 0;
    const dx = x + 0.5 - CX, dy = y + 0.5 - CY, d = Math.hypot(dx, dy), a = Math.atan2(dy, dx);
    const reff = reffDe(a) + (rng() - 0.5) * 0.6;
    if (d > reff) continue;
    dentro[i] = 1;
    const r = ruido[i];
    if (d < R_NUCLEO + 1.5 * Math.sin(a * 5 + 2)) { T[i] = NUCLEO; colExtra[i] = nuc[r < 18 ? 3 : r % 3]; }
    else if (d > reff - 3) { T[i] = PASTO; colExtra[i] = pasto[r & 3]; }
    else { T[i] = TIERRA; colExtra[i] = (d > R * 0.6 ? tierraS : tierraP)[r % 3]; }
    if (d > reff - 16) vis[i] = 1; // la superficie se ve desde el principio
  }
  const mancha = (cx, cy, r, t, cols) => {
    for (let y = Math.floor(cy - r); y <= cy + r; y++) for (let x = Math.floor(cx - r); x <= cx + r; x++) {
      if (!enMundo(x, y)) continue;
      const i = idx(x, y);
      if (T[i] === TIERRA && Math.hypot(x - cx, y - cy) < r - rng() * 0.9) { T[i] = t; if (cols) colExtra[i] = cols[ruido[i] % cols.length]; }
    }
  };
  const enAnillo = (dmin, dmax) => { const a = rng() * Math.PI * 2, d = dmin + rng() * (dmax - dmin); return [CX + Math.cos(a) * d, CY + Math.sin(a) * d]; };
  // lagos en la superficie
  const agua = ['#29adff', '#1d8fe0', '#3fb8ff'].map(C);
  for (const ang of [-Math.PI / 2 + 0.55, -Math.PI / 2 - 0.75, 0.4, Math.PI - 0.3]) {
    const s = reffDe(ang), cx = CX + Math.cos(ang) * (s - 2), cy = CY + Math.sin(ang) * (s - 2);
    for (let y = Math.floor(cy - 16); y <= cy + 16; y++) for (let x = Math.floor(cx - 16); x <= cx + 16; x++) {
      if (!enMundo(x, y)) continue;
      const i = idx(x, y);
      if (dentro[i] && T[i] !== NUCLEO && Math.hypot(x - cx, (y - cy) * 1.2) < 14) { T[i] = AGUA; colExtra[i] = agua[ruido[i] % 3]; vis[i] = 1; }
    }
  }
  const hierro = ['#b8573a', '#d98b5a', '#e8e8e8'].map(C), polvora = ['#2c2c34', '#4a4a55', '#15151a'].map(C);
  const carbon = ['#1a1a1f', '#2b2b30', '#45454d', '#101014'].map(C), hojas = ['#5a7d2a', '#7a9a3a', '#4a6a20', '#8a7a3a'].map(C);
  const lava = ['#ff6a00', '#ffa300', '#ff004d', '#ffec27'].map(C);
  for (let k = 0; k < 34; k++) { const [x, y] = enAnillo(R_NUCLEO + 10, R - 12); mancha(x, y, 2.4 + rng() * 1.6, HIERRO, hierro); }
  for (let k = 0; k < 26; k++) { const [x, y] = enAnillo(R_NUCLEO + 8, R - 30); mancha(x, y, 2.6 + rng() * 1.8, CARBON, carbon); }
  for (let k = 0; k < 16; k++) { const [x, y] = enAnillo(R * 0.5, R - 14); mancha(x, y, 2.5 + rng() * 1.2, HOJAS, hojas); }
  for (let k = 0; k < 10; k++) { const [x, y] = enAnillo(R_NUCLEO + 8, R * 0.6); mancha(x, y, 2.6 + rng() * 1.2, POLVORA, polvora); }
  for (let k = 0; k < 9; k++) { const [x, y] = enAnillo(R_NUCLEO + 10, R * 0.55); mancha(x, y, 4 + rng() * 4, LAVA, lava); }
  // vetas cerca del lugar del choque para empezar
  const ac = -Math.PI / 2 + 0.1;
  mancha(CX + Math.cos(ac + 0.12) * (R - 22), CY + Math.sin(ac + 0.12) * (R - 22), 3.4, HIERRO, hierro);
  mancha(CX + Math.cos(ac - 0.2) * (R - 30), CY + Math.sin(ac - 0.2) * (R - 30), 3.4, CARBON, carbon);
  // rocas
  let intentos = 0;
  while (rocas.length < 22 && intentos++ < 500) {
    const a = rng() * Math.PI * 2, d = R_NUCLEO + 14 + rng() * (R - R_NUCLEO - 34);
    crearRoca(Math.round(CX + Math.cos(a) * d), Math.round(CY + Math.sin(a) * d), 4 + rng() * 6, 3 + rng() * 5, rng, false);
  }
  // nave estrellada, Make-o-matic y panel
  const pn = superficie(ac);
  naveCaida = { x: pn[0], y: pn[1] };
  nave.w = SPRITES.naveLado[0].length; nave.h = SPRITES.naveLado.length;
  nave.x0 = pn[0] - nave.w / 2; nave.y0 = pn[1] - nave.h;
  nave.descubierta = true; nave.carga = 0; nave.reparada = 0;
  const pr = superficie(ac - 0.13), pp = superficie(ac - 0.18);
  robot.x = pr[0]; robot.y = pr[1]; robot.panel = pp;
  const pc = superficie(ac - 0.26);
  casa.x = pc[0]; casa.y = pc[1];
  // árboles
  let ia = 0;
  while (arboles.length < 16 && ia++ < 400) {
    const ang = rng() * Math.PI * 2, p = superficie(ang);
    const debajo = tipo(Math.floor(CX + (p[0] - CX) * 0.97), Math.floor(CY + (p[1] - CY) * 0.97));
    if (debajo === AGUA) continue;
    if ([naveCaida, robot, { x: pp[0], y: pp[1] }, casa].some(o => Math.hypot(o.x - p[0], o.y - p[1]) < 22)) continue;
    if (arboles.some(o => Math.hypot(o.x - p[0], o.y - p[1]) < 16)) continue;
    arboles.push({ x: p[0], y: p[1], cd: 0 });
  }
  for (let i = 0; i < N; i++) pintar(i);
}

function empezarPlaneta2(desdeGuardado) {
  generarMundo2((Math.random() * 1e9) | 0);
  vuelo = null;
  $('hud-vuelo').classList.add('oculto');
  // en el choque se perdió casi todo; el Make-o-matic rescató 2 andamios
  Object.assign(inv, { bolsa: { hierro: 0, polvora: 0, carbon: 0, hojas: 0 }, hierro: 0, polvora: 0, carbon: 0, hojas: 0, vigas: 0, bombas: 0, ramas: 0, cuerda: 0, andamios: 2, sel: 'andamio', pxHierro: 0, pxPolvora: 0, pxCarbon: 0, pxHojas: 0 });
  particulas = []; bombas = []; despegue = null;
  aparecerEnCasa();
  camara.x = gato.x; camara.y = gato.y; camara.z = ZOOM;
  const up = arribaLocal(gato.x, gato.y); camara.ang = Math.atan2(up[0], -up[1]);
  $('hud').classList.remove('oculto');
  etiquetasBotones('juego');
  guardarAvance(2);
  estado = 'juego';
  decir(desdeGuardado ? [
    ['robot', 'Seguimos en el planeta verde. Necesito HIERRO y CARBÓN para reparar la nave.'],
  ] : [
    ['robot', '¡Uf! Los asteroides destrozaron la nave y caímos en este planeta.'],
    ['michi', '¡Qué lindo! Hay pasto, agua y árboles... ¿habrá algo rico para comer?'],
    ['robot', 'Tiene atmósfera y sol, así que el panel solar cargará igual. Para reparar la nave necesito HIERRO y CARBÓN.'],
    ['robot', 'Bajo tierra también hay pólvora, hojas... y LAVA. ¡No la toques o te quemarás!'],
    ['robot', 'En el choque perdimos casi todo. Rescaté 2 andamios. De los árboles puedes sacar ramas y yo te hago más.'],
  ], () => aviso('Busca hierro y carbón bajo tierra', 3));
}

function dibujarAtmosfera() {
  // cielo celeste cerca del suelo que se oscurece hacia el espacio
  const g = ctx.createRadialGradient(CX, CY, R - 10, CX, CY, R + 170);
  g.addColorStop(0, 'rgb(150,215,255)');
  g.addColorStop(0.3, 'rgb(110,185,250)');
  g.addColorStop(0.6, 'rgba(70,120,220,.8)');
  g.addColorStop(1, 'rgba(40,50,110,0)');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(CX, CY, R + 170, 0, Math.PI * 2); ctx.fill();
}
function dibujarPlaneta2() {
  for (const a of arboles) dibujarEnSuperficie(a.cd > 0 ? SPR.arbolPelado : SPR.arbol, a.x, a.y);
  if (naveCaida && !despegue) {
    const up = arribaLocal(naveCaida.x, naveCaida.y), im = SPR.naveLado;
    ctx.save();
    ctx.translate(Math.round(naveCaida.x), Math.round(naveCaida.y));
    ctx.rotate(Math.atan2(up[0], -up[1]) + (nave.reparada < 2 ? 0.28 : 0));
    ctx.drawImage(im, -Math.floor(im.width / 2), -im.height + 3);
    ctx.restore();
    if (nave.reparada < 2 && Math.random() < 0.3) {
      particula(naveCaida.x + up[0] * 12, naveCaida.y + up[1] * 12, up[0] * 40 + (Math.random() - 0.5) * 8, up[1] * 40 + (Math.random() - 0.5) * 8, Math.random() < 0.5 ? '#5f5f66' : '#8a8b91', 0.9);
    }
  }
}
function arbolCerca() {
  arbolSel = arboles.find(a => a.cd <= 0 && Math.hypot(a.x - gato.x, a.y - gato.y) < 12) || null;
  return !!arbolSel;
}
function recogerArbol() {
  if (!arbolSel) return;
  arbolSel.cd = 30; inv.ramas += 2; SFX.rama();
  aviso('+2 ramas', 1.4);
}
function textoPista2() {
  for (const a of arboles) if (a.cd > 0) a.cd -= 0.25; // (se llama cada 0,25 s)
  if (inv.bolsa.hierro || inv.bolsa.carbon || inv.bolsa.polvora || inv.bolsa.hojas) return 'Lleva lo que encontraste al Make-o-matic';
  if (nave.reparada >= 2 && nave.carga >= 100) return '¡La nave está lista! Ve al Make-o-matic para despegar';
  if (nave.reparada < 2 && !inv.hierro && !inv.carbon) return 'Busca hierro y carbón bajo tierra';
  return '';
}

// para las pruebas automáticas
if (window.AM) Object.defineProperties(window.AM, Object.getOwnPropertyDescriptors({ iniciarVuelo, empezarPlaneta2, generarMundo2, get vuelo() { return vuelo; }, get arboles() { return arboles; } }));
