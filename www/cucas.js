'use strict';
// ============================================================
//  LAS CUCATRUCAS (dibujos del usuario)
//  Bichos espaciales invasores. Viven en grupo en algunos planetas: corren
//  en cuatro patas, se paran y disparan láseres amarillos. Le quitan vida al
//  michi. Si te vencen despiertas en el último planeta seguro (sin
//  cucatrucas) y pierdes todo lo que hiciste desde entonces. Si les ganas,
//  dejan un huevo que el comerciante cambia por una botella de leche.
//  Se llevan mal con las ratas: le disparan a los barcos que pasan cerca.
// ============================================================
Object.assign(SPRITES, {
  cucaA: ['.......', '..D....', '..D...D', '..D..D.', '...DD..', '...yDy.', '...DD..', '.DDD...', 'DLDDDD.', 'LDDD...', 'LDDDDD.', '.D.D...', '.D.D...'],
  cucaB: ['.......', '..D....', '..D...D', '..D..D.', '...DD..', '...yDy.', '...DD..', '.DDD...', 'DLDDDD.', 'LDDD...', 'LDDDDD.', '..D....', '..D....'],
  cucaDispara: ['..........', '..D.......', '..D...D...', '..D..D....', '...DD.....', '...yDy....', '...DD.....', '.DDD...wwR', 'DLDDDDwwwR', 'LDDD...wwR', 'LDDDDD....', '.D.D......', '.D.D......'],
  cucaCorreA: ['...........', '......D....', '......D...D', '......D..D.', '.......DD..', '.DDDDD.yDy.', '.DDDDD.DD..', 'DDDDDDD....', '..D.D.D....', 'DD..D..D...'],
  cucaCorreB: ['............', '......D.....', '......D...D.', '......D..D..', '.......DD...', '.DDDDD.yDy..', '.DDDDD.DD...', 'DDDDDDD.....', '..D.D.D.....', '...D.D......'],
  huevoCuca: ['.LL.', 'DDDD', 'LLLL', 'DDDD', 'LLLL', 'DDDD', '.LL.'],
  leche: ['gggg', '....', '.gg.', '.gg.', 'g..c', 'c..c', 'gwwc', 'gwwc', 'cwwg', 'gcgg'],
});
for (const k of ['cucaA', 'cucaB', 'cucaDispara', 'cucaCorreA', 'cucaCorreB', 'huevoCuca', 'leche']) SPR[k] = hacerSprite(SPRITES[k]);

let cucas = [], balasCuca = [], huevos = [], cruces = [];
const CUCA_VIDA = 3;

// ¿en qué planetas viven? Uno de cada tres más o menos, nunca en el asteroide, el planeta verde ni las lunas.
// Se decide con un hash del id: no toca la secuencia del universo.
function tieneCucas(id) {
  const L = LUGARES && LUGARES[id];
  if (!L || id === 'asteroide' || id === 'verde' || L.luna || L.tipo === 'hogar') return false;
  let h = (semillas && semillas.universo) | 0;
  for (const ch of id) h = Math.imul(h ^ ch.charCodeAt(0), 2654435761) >>> 0;
  h = Math.imul(h ^ (h >>> 15), 2246822507) >>> 0;
  return h % 100 < 28;
}
function cucasVivasEn(id) { return tieneCucas(id) && !(mapa.cucasVencidas && mapa.cucasVencidas[id]); }

// ---------- en el planeta ----------
const envX = x => ((Math.round(x) % W) + W) % W;
const difX = (a, b) => { let d = a - b; if (PLANO && W) { d = ((d % W) + W * 1.5) % W - W / 2; } return d; };
function sueloEn(x) { return techo(envX(x))[1]; }
function prepararCucas(id) {
  cucas = []; balasCuca = []; huevos = [];
  if (!PLANO || MUNDO !== 2 || !cucasVivasEn(id)) return;
  // el nido queda lejos de donde está la nave, del otro lado del planeta
  const base = naveCaida ? naveCaida.x : W / 2, nx = envX(base + W / 2 + (Math.random() - 0.5) * W * 0.3);
  const n = 4 + Math.floor(Math.random() * 3);
  for (let i = 0; i < n; i++) {
    const x = envX(nx + (i - n / 2) * 9 + Math.random() * 4);
    cucas.push({ x, y: sueloEn(x), nx, hp: CUCA_VIDA, mira: Math.random() < 0.5 ? -1 : 1, estado: 'nido', t: Math.random() * 3, cd: 1 + Math.random() * 2, anim: Math.random(), golpeT: 0, vy: 0 });
  }
  cucas.nido = nx; cucas.lugar = id; cucas.avisadas = false;
}
function actualizarCucas(dt) {
  if (!cucas.length && !balasCuca.length && !huevos.length) return;
  const vivo = gato.vivo && estado === 'juego';
  for (const c of cucas) {
    if (c.muerta) continue;
    c.t += dt; c.cd -= dt; c.golpeT = Math.max(0, c.golpeT - dt);
    const dx = difX(gato.x, c.x), dy = gato.y - c.y, dist = Math.hypot(dx, dy);
    if (vivo && dist < 150 && c.estado === 'nido') {
      for (const o of cucas) if (!o.muerta) o.estado = 'caza';
      if (!cucas.avisadas) { cucas.avisadas = true; aviso('¡Cucatrucas! Bichos invasores que disparan láser. ¡Cuidado!', 3.5); tono(900, 0.15, 'square', 0.05, 1400); }
    }
    if (c.estado === 'caza' && (!vivo || dist > 280)) c.estado = 'nido';
    let vel = 0;
    if (c.estado === 'nido') { // dan vueltas cerca del nido
      const dn = difX(cucas.nido, c.x);
      if (Math.abs(dn) > 30) c.mira = Math.sign(dn);
      else if (Math.random() < dt * 0.4) c.mira = -c.mira;
      vel = Math.sin(c.t * 1.3 + c.anim * 6) > 0.2 ? 14 : 0;
      c.pose = vel ? 'corre' : 'parada';
    } else {
      c.mira = Math.sign(dx) || c.mira;
      if (Math.abs(dx) > 55 + c.anim * 25) { vel = 30; c.pose = 'corre'; }
      else {
        c.pose = c.tDisparo > 0 ? 'dispara' : 'parada';
        if (c.cd <= 0) dispararCuca(c, dx, dy);
      }
    }
    c.tDisparo = (c.tDisparo || 0) - dt;
    if (vel) {
      const nx = c.x + c.mira * vel * dt, ny = sueloEn(nx);
      if (ny - c.y > -6) { c.x = envX(nx); } else c.mira = -c.mira; // una pared muy alta: da la vuelta
      c.anim += dt * (vel / 10);
    }
    const suelo = sueloEn(c.x); // cae o se apoya en el suelo
    if (c.y < suelo) { c.vy += GRAV * dt; c.y = Math.min(suelo, c.y + c.vy * dt); } else { c.y = suelo; c.vy = 0; }
  }
  // sus láseres amarillos
  for (const b of balasCuca) {
    for (let k = 0; k < 3 && b.t > 0; k++) {
      b.x += b.vx * dt / 3; b.y += b.vy * dt / 3;
      if (solidoGato(tipo(envX(b.x), Math.floor(b.y)))) { b.t = 0; for (let j = 0; j < 3; j++) particula(b.x, b.y, (Math.random() - 0.5) * 30, (Math.random() - 0.5) * 30, '#ffec27', 0.3); break; }
      if (vivo && Math.abs(difX(b.x, gato.x)) < 3.5 && Math.abs(b.y - (gato.y - 3)) < 4) {
        b.t = 0;
        danarGato(1, 'cucas');
        gato.vu = 30;
        break;
      }
    }
    b.t -= dt;
  }
  balasCuca = balasCuca.filter(b => b.t > 0);
  // el huevo: cae al suelo y se recoge pasando encima
  for (const h of huevos) {
    const s = sueloEn(h.x);
    if (h.y < s) { h.vy = (h.vy || 0) + GRAV * dt; h.y = Math.min(s, h.y + h.vy * dt); }
    if (vivo && Math.abs(difX(h.x, gato.x)) < 6 && Math.abs(h.y - gato.y) < 8) {
      h.tomado = true; inv.huevo = (inv.huevo || 0) + 1; SFX.comprar();
      aviso('¡Un huevo de cucatruca! Un comerciante te lo cambia por una botella de leche', 3.5);
      guardarPartida();
    }
  }
  huevos = huevos.filter(h => !h.tomado);
}
function dispararCuca(c, dx, dy) {
  c.cd = 2.4 + Math.random() * 1.6; c.tDisparo = 0.35;
  const ox = c.x + c.mira * 9, oy = c.y - 4;
  let a = Math.atan2(gato.y - 3 - oy, difX(gato.x, ox)) + (Math.random() - 0.5) * 0.4;
  balasCuca.push({ x: ox, y: oy, vx: Math.cos(a) * 130, vy: Math.sin(a) * 130, t: 2.2 });
  tono(1400, 0.07, 'square', 0.03, 700);
}
// el láser del michi les pega
function laserACucas(l) {
  for (const c of cucas) {
    if (c.muerta || Math.abs(difX(l.x, c.x)) > 6 || l.y < c.y - 9 || l.y > c.y + 1) continue;
    c.hp--; c.golpeT = 0.25; c.estado = 'caza';
    for (let k = 0; k < 5; k++) particula(l.x, l.y, (Math.random() - 0.5) * 40, (Math.random() - 0.5) * 40, '#ab5236', 0.4);
    tono(500, 0.08, 'square', 0.05, 250);
    if (c.hp <= 0) matarCuca(c);
    else { c.x = envX(c.x + Math.sign(l.vx || 1) * 3); c.vy = -40; c.y -= 1; }
    return true;
  }
  return false;
}
function matarCuca(c) {
  c.muerta = true;
  ruidoS(0.3, 0.15, 800); tono(250, 0.25, 'sawtooth', 0.05, 60);
  for (let k = 0; k < 16; k++) particula(c.x, c.y - 4, (Math.random() - 0.5) * 60, (Math.random() - 0.5) * 60 - 15, k % 3 ? '#6b3e26' : '#ffec27', 0.8);
  if (cucas.some(o => !o.muerta)) return;
  // ¡grupo vencido! dejan un huevo
  (mapa.cucasVencidas = mapa.cucasVencidas || {})[cucas.lugar] = true;
  huevos.push({ x: c.x, y: c.y - 6, vy: -50 });
  aviso('¡Venciste a las cucatrucas! Dejaron un huevo...', 3);
  balasCuca = [];
}
function dibujarCucas() {
  dibujarCruces();
  if (MUNDO !== 2) return;
  for (const c of cucas) {
    if (c.muerta) continue;
    const corre = c.pose === 'corre', im = c.pose === 'dispara' ? SPR.cucaDispara : corre ? (Math.floor(c.anim * 4) % 2 ? SPR.cucaCorreA : SPR.cucaCorreB) : (Math.floor(c.t * 2) % 2 ? SPR.cucaA : SPR.cucaB);
    ctx.save();
    ctx.translate(Math.round(c.x), Math.round(c.y) + 1);
    if (c.mira < 0) ctx.scale(-1, 1);
    if (c.golpeT > 0 && Math.floor(tiempo * 20) % 2) ctx.globalAlpha = 0.4;
    ctx.drawImage(im, -4, -im.height);
    ctx.restore();
  }
  for (const b of balasCuca) {
    const s = Math.hypot(b.vx, b.vy) || 1, ux = b.vx / s, uy = b.vy / s;
    ctx.fillStyle = '#ffec27';
    for (let k = 0; k < 5; k++) ctx.fillRect(Math.round(b.x - ux * k), Math.round(b.y - uy * k), 1, 1);
    ctx.fillStyle = '#fff1e8'; ctx.fillRect(Math.round(b.x), Math.round(b.y), 1, 1);
  }
  for (const h of huevos) ctx.drawImage(SPR.huevoCuca, Math.round(h.x - 2), Math.round(h.y - 7 + (h.y >= sueloEn(h.x) ? Math.sin(tiempo * 4) * 0.5 : 0)));
}

// ---------- la vida del michi ----------
function danarGato(n, causa) {
  if (!gato.vivo) return;
  if (estado !== 'juego' && causa === 'hambre') { inv.salud = Math.max(1, inv.salud - n); return; } // volando no se desmaya
  inv.salud = Math.max(0, inv.salud - n);
  saludDolor = 0.5;
  SFX.golpe(); camara.temblor = Math.max(camara.temblor || 0, 0.2);
  for (let k = 0; k < 6; k++) particula(gato.x, gato.y - 3, (Math.random() - 0.5) * 40, (Math.random() - 0.5) * 40, '#ff004d', 0.4);
  if (inv.salud <= 0) morir(causa);
}
function curarGato(n) {
  if (n <= 0) return;
  inv.salud = Math.min(SALUD_MAX, (inv.salud || 0) + n);
  for (let k = 0; k < 7; k++) cruces.push({ x: gato.x + (Math.random() - 0.5) * 16, y: gato.y - 2 - Math.random() * 8, vy: -8 - Math.random() * 8, t: 1.2 + Math.random() * 0.6, d: k * 0.08 });
}
function actualizarCruces(dt) {
  for (const c of cruces) { if (c.d > 0) { c.d -= dt; continue; } c.y += c.vy * dt; c.t -= dt; }
  cruces = cruces.filter(c => c.t > 0);
}
function dibujarCruces() {
  for (const c of cruces) {
    if (c.d > 0) continue;
    const x = Math.round(c.x), y = Math.round(c.y);
    ctx.globalAlpha = clamp(c.t / 0.5, 0, 1);
    ctx.fillStyle = '#003b1f'; ctx.fillRect(x - 2, y - 1, 5, 3); ctx.fillRect(x - 1, y - 2, 3, 5);
    ctx.fillStyle = '#00e436'; ctx.fillRect(x - 1, y, 3, 1); ctx.fillRect(x, y - 1, 1, 3);
  }
  ctx.globalAlpha = 1;
}
let saludDolor = 0, saludPintada = -1;
function pintarSalud() {
  const el = $('h-salud');
  const ver = !!inv.vitOn || inv.salud < SALUD_MAX || cucas.length > 0;
  el.classList.toggle('oculto', !ver);
  saludDolor = Math.max(0, saludDolor - 1 / 60);
  el.classList.toggle('dolor', saludDolor > 0 && Math.floor(tiempo * 10) % 2 === 0);
  const s = Math.ceil(inv.salud), parpadeo = s <= 2 && Math.floor(tiempo * 3) % 2 ? -s : s;
  if (parpadeo === saludPintada) return;
  saludPintada = parpadeo;
  el.querySelectorAll('i').forEach((b, i) => b.classList.toggle('vacio', parpadeo < 0 ? true : i >= s));
}
// después de morir por otra cosa (rocas, lava, hambre) se revive con algo de vida
function trasRevivir() {
  if (inv.salud <= 0) inv.salud = 5;
  inv.salud = Math.max(inv.salud, 3);
  inv.hambre0 = 0;
}

// ---------- vencido por las cucatrucas: de vuelta al último planeta seguro ----------
let reinicioCucas = false;
function prepararReinicio() {
  let punto = null;
  try { punto = localStorage.getItem('am_punto'); } catch (e) { /* nada */ }
  if (!punto) return false;
  reinicioCucas = true; muerteT = 3.2;
  let nombre = 'el último planeta seguro';
  try { nombre = nombreGuardado(JSON.parse(punto)); } catch (e) { /* nada */ }
  aviso(`¡Las cucatrucas te vencieron! Despiertas en ${nombre}... y pierdes lo que hiciste desde entonces`, 3.2);
  return true;
}
function reiniciarTrasCucas() {
  if (!reinicioCucas) return false;
  reinicioCucas = false;
  try {
    const d = JSON.parse(localStorage.getItem('am_punto'));
    d.inv = Object.assign({}, d.inv, { salud: SALUD_MAX, hambre0: 0 });
    localStorage.setItem('am_partida', JSON.stringify(d));
    sessionStorage.setItem('am_auto', '1');
  } catch (e) { return false; }
  location.reload();
  return true;
}
document.addEventListener('DOMContentLoaded', () => {
  let auto = false;
  try { auto = sessionStorage.getItem('am_auto') === '1'; sessionStorage.removeItem('am_auto'); } catch (e) { /* nada */ }
  if (auto) setTimeout(() => { if (estado === 'portada' && leerPartida()) continuarGuardado(); }, 300);
});

// ---------- el comerciante cambia huevos por leche ----------
function opcionHuevo(ops) {
  if (!(inv.huevo > 0)) return;
  ops.unshift({ n: `Cambiar huevo de cucatruca × ${inv.huevo}`, coste: 'por una botella de leche', ok: () => inv.huevo > 0,
    hacer: () => { inv.huevo--; inv.leche = (inv.leche || 0) + 1; SFX.comprar(); decirEnPanel('¡Un huevo de cucatruca! Qué rareza... Toma, una botella de leche: llena el hambre y la vida al 100 %.'); guardarPartida(); } });
}

// ---------- en el viaje: las cucatrucas le disparan a los barcos de ratas que pasan cerca ----------
function cucasContraRatas(v, dt) {
  if (!v.barcos || !v.barcos.length || typeof LUGARES === 'undefined') return;
  v.rayosCuca = (v.rayosCuca || []).filter(r => (r.t -= dt) > 0);
  for (const b of v.barcos) {
    if (b.fuera || b.abandonado) continue;
    let pl = null;
    for (const id in LUGARES) { const L = LUGARES[id]; if (Math.hypot(b.x - L.x, b.y - L.y) < L.r + 220 && cucasVivasEn(id)) { pl = L; break; } }
    if (!pl) continue;
    b.cdCuca = (b.cdCuca === undefined ? 0.6 : b.cdCuca) - dt;
    if (b.cdCuca > 0) continue;
    b.cdCuca = 0.9 + Math.random() * 0.8;
    const a = Math.atan2(b.y - pl.y, b.x - pl.x) + (Math.random() - 0.5) * 0.5, x0 = pl.x + Math.cos(a) * pl.r, y0 = pl.y + Math.sin(a) * pl.r;
    v.rayosCuca.push({ x0, y0, x1: b.x + (Math.random() - 0.5) * 16, y1: b.y + (Math.random() - 0.5) * 10, t: 0.25 });
    b.golpes = (b.golpes || 0) + 1; b.blanco = 0.15;
    for (let k = 0; k < 4; k++) chispaEn(v, b.x, b.y, (Math.random() - 0.5) * 50, (Math.random() - 0.5) * 50, '#ffec27', 0.4);
    if (!v.avisoCucas && Math.hypot(b.x - v.x, b.y - v.y) < 400) { v.avisoCucas = true; aviso('¡Las cucatrucas del planeta le disparan al barco de las ratas! Se llevan pésimo', 3.5); }
    if (b.golpes >= GOLPES_EXPLOTAR) explotarBarcoVuelo(v, b);
    else if (b.golpes >= GOLPES_HUIR && !b.huye) { b.huye = true; b.arpon = null; }
  }
}
function dibujarRayosCuca(v) {
  for (const r of v.rayosCuca || []) {
    ctx.globalAlpha = clamp(r.t / 0.25, 0, 1);
    ctx.strokeStyle = '#ffec27'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(r.x0, r.y0); ctx.lineTo(r.x1, r.y1); ctx.stroke();
  }
  ctx.globalAlpha = 1;
}
