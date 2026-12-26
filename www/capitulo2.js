'use strict';
// ============================================================
//  CAPÍTULO 2: viaje por el campo de asteroides y planeta verde
// ============================================================

// ---------- guardar avance ----------
function hayGuardado() { try { return !!localStorage.getItem('am_partida') || localStorage.getItem('am_capitulo') === '2'; } catch (e) { return false; } }
function guardarAvance(cap) { try { localStorage.setItem('am_capitulo', String(cap)); } catch (e) { /* sin almacenamiento */ } }
function prepararPortada() {
  const g = hayGuardado();
  $('opciones-portada').classList.toggle('oculto', !g);
  $('empezar').classList.toggle('oculto', g);
  const d = g && leerPartida();
  const lugar = d ? nombreGuardado(d) : 'Planeta verde';
  $('b-continuar').textContent = 'Continuar: ' + lugar;
}
function continuarGuardado() {
  activarAudio();
  $('portada').classList.add('oculto');
  const d = leerPartida();
  if (d) continuarPartida(d); else empezarPlaneta2(true);
}
$('b-continuar').addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); if (e.pointerType === 'touch') mostrarTactil(); if (estado === 'portada') continuarGuardado(); });
$('b-nuevo').addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); if (e.pointerType === 'touch') mostrarTactil(); empezar(); });
document.addEventListener('DOMContentLoaded', prepararPortada);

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
//  VIAJE ESPACIAL: sin cortes, se pilota desde el asteroide hasta el planeta
// ============================================================
// Coordenadas del espacio: el centro del asteroide hogar es (0, 0).
// Solo un mundo tiene su terreno cargado a la vez: el que queda lejos se suelta de la memoria
// (queda una imagen para verlo de lejos) y el siguiente se genera al acercarse.
const PLANETA2 = { x: 2900, y: -260, r: 210 };
let vuelo = null;
let terreno = { x: 0, y: 0 }; // dónde está en el espacio el centro del terreno cargado
let terrenoCargado = true, terrenoDe = 'asteroide'; // cuál lugar está cargado
function vueloActivo() { return !!vuelo && (estado === 'vuelo' || estado === 'dialogo' || estado === 'gps'); }
const aLocal = (x, y) => PLANO ? espacioAPlano(x, y) : [x - terreno.x + CX, y - terreno.y + CY];
const aEspacio = (x, y) => PLANO ? planoAEspacio(x, y) : [x - CX + terreno.x, y - CY + terreno.y];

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
  return estilizarEsfera(c, r); // (cosmos.js)
}
// el planeta verde visto desde lejos (mientras no está cargado su terreno)
function hacerPlanetaLejano(r) {
  const n = r * 2 + 80, c = document.createElement('canvas');
  c.width = c.height = n;
  const x = c.getContext('2d'), m = n / 2;
  const g = x.createRadialGradient(m, m, r - 6, m, m, r + 40);
  g.addColorStop(0, 'rgba(150,215,255,.95)'); g.addColorStop(0.4, 'rgba(110,175,245,.6)'); g.addColorStop(1, 'rgba(90,140,230,0)');
  x.fillStyle = g; x.fillRect(0, 0, n, n);
  x.fillStyle = '#7a4a3a'; x.beginPath(); x.arc(m, m, r, 0, Math.PI * 2); x.fill();
  x.fillStyle = '#9a6a45'; x.beginPath(); x.arc(m, m, r - 2, 0, Math.PI * 2); x.arc(m, m, r * 0.6, 0, Math.PI * 2, true); x.fill();
  x.fillStyle = '#3b1f4f'; x.beginPath(); x.arc(m, m, 34, 0, Math.PI * 2); x.fill();
  x.strokeStyle = '#2fbf4a'; x.lineWidth = 4; x.beginPath(); x.arc(m, m, r - 1, 0, Math.PI * 2); x.stroke();
  const rng = mulberry32(7);
  for (let k = 0; k < 7; k++) { // lagos en la orilla
    const a = rng() * Math.PI * 2;
    x.fillStyle = '#29adff'; x.beginPath(); x.ellipse(m + Math.cos(a) * (r - 6), m + Math.sin(a) * (r - 6), 12, 7, a + Math.PI / 2, 0, Math.PI * 2); x.fill();
  }
  return c;
}

function iniciarVuelo() {
  const rng = mulberry32(99);
  // la nave sale de su agujero en el asteroide, con el Make-o-matic encima
  for (let y = 0; y < nave.h; y++) for (let x = 0; x < nave.w; x++) {
    const i = idx(nave.x0 + x, nave.y0 + y);
    if (T[i] === NAVE) quitarCelda(i);
  }
  terreno = { x: 0, y: 0 }; terrenoCargado = true; terrenoDe = 'asteroide';
  const p = aEspacio(nave.x0 + nave.w / 2, nave.y0 + nave.h / 2), cam = aEspacio(camara.x, camara.y);
  camara.x = cam[0]; camara.y = cam[1];
  vuelo = {
    x: p[0], y: p[1], vx: 0, vy: 0, ang: -Math.PI / 2, energia: 100, fase: 'salida', t: 0, giro: 0,
    balas: [], ast: [], part: [], tDisparo: 0, golpes: 0,
    asteroide: { x: 0, y: 0, r: R, img: null },
    planeta: { x: PLANETA2.x, y: PLANETA2.y, r: PLANETA2.r, img: estilizarEsfera(hacerPlanetaLejano(PLANETA2.r), PLANETA2.r), cargado: false },
  };
  for (let i = 0; i < 45; i++) { // menos asteroides: que se pueda viajar
    const r = 4 + rng() * 11;
    vuelo.ast.push({ x: 420 + rng() * 2000, y: -580 + rng() * 680, r, vx: (rng() - 0.5) * 14, vy: (rng() - 0.5) * 14, cv: hacerAsteroide(r, rng) });
  }
  gato.visible = false;
  $('hud').classList.add('oculto');
  $('hud-vuelo').classList.remove('oculto');
  $('pista').classList.add('oculto'); $('cartel').classList.add('oculto'); $('aviso').classList.add('oculto');
  etiquetasBotones('vuelo');
  estado = 'vuelo';
  SFX.motor();
  aviso('¡3, 2, 1... DESPEGUE!', 2.5);
}
function etiquetasBotones(modo) {
  const t = modo === 'vuelo' ? ['acelerar', 'frenar', 'disparar'] : ['cavar', 'saltar', nombreMano()];
  $('b-a').querySelector('small').textContent = t[0];
  $('b-b').querySelector('small').textContent = t[1];
  $('x-nombre').textContent = t[2];
}

function chispa(x, y, vx, vy, c, t) { if (vuelo.part.length < 500) vuelo.part.push({ x, y, vx, vy, c, t, t0: t }); }

// la nave abre su camino a través del asteroide al salir
function excavarConNave(gx, gy) {
  const [lx, ly] = aLocal(gx, gy);
  for (let y = Math.floor(ly - 15); y <= ly + 15; y++) for (let x = Math.floor(lx - 15); x <= lx + 15; x++) {
    if (!enMundo(x, y) || Math.hypot(x - lx, y - ly) > 14) continue;
    const i = idx(x, y);
    vis[i] = 1;
    if (T[i] === ROCA) {
      const b = rocas[bid[i] - 1];
      if (b && b.estado !== 'rota') { for (const [dx, dy] of b.celdas) { const xx = b.ox + dx, yy = b.oy + dy; if (enMundo(xx, yy) && bid[idx(xx, yy)] === b.id) quitarCelda(idx(xx, yy)); } b.estado = 'rota'; }
    } else if (T[i] >= TIERRA && T[i] !== NUCLEO) quitarCelda(i); else pintar(i);
  }
}
// suelta el asteroide de la memoria: queda solo una imagen para verlo de lejos
function soltarTerreno() {
  const v = vuelo, img = document.createElement('canvas');
  const fuente = PLANO ? imagenDisco() : mundoCv;
  if (!PLANO && sucio) { mctx.putImageData(imgMundo, 0, 0); sucio = false; }
  img.width = fuente.width; img.height = fuente.height;
  img.getContext('2d').drawImage(fuente, 0, 0);
  v.asteroide.img = img; v.asteroide.ox = terreno.x - (PLANO ? img.width / 2 : CX); v.asteroide.oy = terreno.y - (PLANO ? img.height / 2 : CY);
  W = H = N = 0;
  T = new Uint8Array(0); vis = new Uint8Array(0); dentro = new Uint8Array(0); ruido = new Uint8Array(0);
  colExtra = new Uint32Array(0); bid = new Int16Array(0);
  rocas = []; andamios = []; ramas = [];
  terrenoCargado = false; terrenoDe = null;
}
// genera el planeta verde cuando la nave se acerca
function cargarPlaneta() {
  const v = vuelo;
  if (v.planeta.cargado) return;
  if (terrenoCargado) soltarTerreno();
  generarMundo2(semillas.verde);
  terrenoDe = 'verde';
  terreno = { x: v.planeta.x, y: v.planeta.y }; terrenoCargado = true;
  restaurarCambios('verde'); // (regen.js)
  v.planeta.cargado = true;
}

function actualizarVuelo(dt) {
  if (vuelo.libre) { actualizarVueloLibre(dt); return; }
  const v = vuelo, P = v.planeta;
  registrarRuta(v.x, v.y);
  v.t += dt;
  v.tDisparo -= dt;
  const dir = [Math.cos(v.ang), Math.sin(v.ang)];
  const fuego = (k = 0.8) => {
    v.tFuego = tiempo; // la turbina brilla (cosmos.js)
    if (Math.random() < k) chispa(v.x - dir[0] * 16 + (Math.random() - 0.5) * 4, v.y - dir[1] * 16 + (Math.random() - 0.5) * 4,
      v.vx * 0.5 - dir[0] * 60 + (Math.random() - 0.5) * 20, v.vy * 0.5 - dir[1] * 60 + (Math.random() - 0.5) * 20,
      ['#ffec27', '#ffa300', '#ff004d'][Math.floor(Math.random() * 3)], 0.35);
  };
  const dPlaneta = Math.hypot(v.x - P.x, v.y - P.y);
  if (v.fase === 'salida') {
    // la nave sale sola del asteroide; después la pilotas tú
    if (v.t > 1) v.vy = Math.max(v.vy - 80 * dt, -90);
    v.x += v.vx * dt; v.y += v.vy * dt;
    if (terrenoCargado && MUNDO === 1) excavarConNave(v.x, v.y);
    camara.temblor = v.t < 3 ? 0.12 : 0;
    fuego(1);
    if (Math.hypot(v.x - v.asteroide.x, v.y - v.asteroide.y) > v.asteroide.r + 40) {
      v.fase = 'volar';
      decir([
        ['robot', '¡Estamos en el espacio! Hay muchos planetas con recursos... pero no tengo un mapa espacial.'],
        ['robot', 'Eso sí, en mi memoria guardo un lugar donde seguro encontraremos más recursos. ¡Sigue la flecha amarilla!'],
        ['robot', `Joystick: girar la nave · ${tecla('A')}: acelerar · ${tecla('B')}: frenar · ${tecla('X')}: disparar. ¡Cuidado con los asteroides!`],
      ], () => { estado = 'vuelo'; });
    }
  } else if (v.fase === 'volar' || v.fase === 'sinEnergia') {
    // controles tipo tanque: el joystick gira la nave, A empuja hacia donde apunta
    v.ang += clamp(ent.x, -1, 1) * 3.2 * dt;
    if (v.fase === 'volar') {
      if (ent.a && v.energia > 0) { v.vx += dir[0] * 120 * dt; v.vy += dir[1] * 120 * dt; fuego(); v.energia -= 4 * dt; } // solo gasta al acelerar
      if (ent.b) { const f = Math.max(0, 1 - 3 * dt); v.vx *= f; v.vy *= f; }
      if (ent.usar && v.tDisparo <= 0 && v.energia > 0) {
        v.tDisparo = 0.22; v.energia -= 1.5;
        v.balas.push({ x: v.x + dir[0] * 34, y: v.y + dir[1] * 34, vx: dir[0] * 240 + v.vx, vy: dir[1] * 240 + v.vy, t: 1.3 });
        tono(900, 0.06, 'square', 0.04, 300);
      }
      if (v.energia <= 0 || dPlaneta < P.r + 650) {
        v.energia = 0; v.fase = 'sinEnergia'; v.t2 = 0;
        aviso('Make-o-matic: ¡Nos quedamos sin energía!', 3); SFX.no();
        for (let k = 0; k < 9; k++) {
          const a = Math.random() * Math.PI * 2, d = 120 + Math.random() * 60, r = 6 + Math.random() * 7;
          v.ast.push({ x: v.x + Math.cos(a) * d, y: v.y + Math.sin(a) * d, r, vx: -Math.cos(a) * 55, vy: -Math.sin(a) * 55, cv: hacerAsteroide(r, Math.random), cazador: true });
        }
      }
    } else {
      v.t2 += dt;
      v.vx *= 1 - 0.5 * dt; v.vy *= 1 - 0.5 * dt;
      if (v.golpes >= 3 || v.t2 > 5) {
        cargarPlaneta(); // por si aún no estaba cargado
        const [lx, ly] = [naveCaida.x, naveCaida.y], up = arribaEspacio(lx, ly), g = aEspacio(lx, ly);
        const rf = Math.atan2(up[0], -up[1]) + 0.28;
        v.fase = 'caida'; v.t3 = 0; v.x0 = v.x; v.y0 = v.y;
        v.xf = g[0] + Math.sin(rf) * 8; v.yf = g[1] - Math.cos(rf) * 8; // donde queda la nave estrellada
        v.T = clamp(Math.hypot(v.xf - v.x, v.yf - v.y) / 260, 4, 9);
        aviso('¡Los asteroides rompieron la nave! ¡Caemos!', 3);
        SFX.boom();
      }
    }
    // al acercarse al planeta se genera su terreno; el asteroide lejano se suelta de la memoria
    if (terrenoCargado && MUNDO === 1 && Math.hypot(v.x - v.asteroide.x, v.y - v.asteroide.y) > v.asteroide.r + 450) soltarTerreno();
    if (!P.cargado && dPlaneta < P.r + 900) cargarPlaneta();
    const sp = Math.hypot(v.vx, v.vy);
    if (sp > 130) { v.vx *= 130 / sp; v.vy *= 130 / sp; }
    v.vx *= 1 - 0.12 * dt; v.vy *= 1 - 0.12 * dt;
    v.x += v.vx * dt; v.y += v.vy * dt;
    // no se puede atravesar el asteroide
    const A = v.asteroide, da = Math.hypot(v.x - A.x, v.y - A.y);
    if (da < A.r + 14) {
      const nx = (v.x - A.x) / da, ny = (v.y - A.y) / da, vn = v.vx * nx + v.vy * ny;
      v.x = A.x + nx * (A.r + 14); v.y = A.y + ny * (A.r + 14);
      if (vn < 0) { v.vx -= vn * nx * 1.5; v.vy -= vn * ny * 1.5; }
    }
  } else if (v.fase === 'caida') {
    v.t3 += dt;
    const k = Math.min(1, v.t3 / v.T), e = k * k;
    const px = v.xf - v.x0, py = v.yf - v.y0, l = Math.hypot(px, py) || 1, ond = Math.sin(k * Math.PI) * Math.min(120, l * 0.25);
    v.x = lerp(v.x0, v.xf, e) - py / l * ond; v.y = lerp(v.y0, v.yf, e) + px / l * ond;
    v.giro += dt * 6 * (1 - k);
    if (Math.random() < 0.9) chispa(v.x, v.y, (Math.random() - 0.5) * 30, (Math.random() - 0.5) * 30, Math.random() < 0.5 ? '#5f5f66' : '#ffa300', 0.8);
    camara.temblor = 0.1;
    if (k >= 1) { estrellarseEnPlaneta(); return; }
  }
  actualizarCampo(v, dt);
  // cámara: sigue a la nave; cerca de un planeta, "abajo" vuelve a ser su centro
  const k = Math.min(1, dt * 8);
  camara.x = lerp(camara.x, v.x, k); camara.y = lerp(camara.y, v.y, k);
  let zObj = 1.3, angObj = 0;
  if (v.fase === 'salida') { zObj = lerp(ZOOM, 1.3, clamp((v.t - 1) / 2.5, 0, 1)); const up = [v.x - v.asteroide.x, v.y - v.asteroide.y]; angObj = Math.atan2(up[0], -up[1]); }
  if (v.fase === 'caida') {
    const kk = v.t3 / v.T, up = [v.x - P.x, v.y - P.y];
    if (kk > 0.45) angObj = Math.atan2(up[0], -up[1]);
    if (kk > 0.7) zObj = kk > 0.85 ? ZOOM_CAMBIO : ZOOM; // muy cerca al tocar el suelo: no se nota el paso a plano
  }
  camara.z = lerp(camara.z, zObj, Math.min(1, dt * 1.5));
  girarCamara(dt, angObj, 2);
}
// asteroides, disparos y chispas del viaje
function actualizarCampo(v, dt) {
  for (const a of v.ast) {
    a.x += a.vx * dt; a.y += a.vy * dt;
    if (a.cazador && v.fase === 'sinEnergia') { const dx = v.x - a.x, dy = v.y - a.y, d = Math.hypot(dx, dy) || 1; a.vx += dx / d * 40 * dt; a.vy += dy / d * 40 * dt; }
    if (a.muerto || v.fase === 'caida' || v.fase === 'salida') continue;
    const dx = a.x - v.x, dy = a.y - v.y, d = Math.hypot(dx, dy);
    if (d < a.r + 16) {
      a.muerto = true;
      for (let k = 0; k < 14; k++) chispa(a.x, a.y, (Math.random() - 0.5) * 80, (Math.random() - 0.5) * 80, '#a9aaaf', 0.6);
      v.vx -= dx / (d || 1) * 50; v.vy -= dy / (d || 1) * 50;
      camara.temblor = 0.3; SFX.golpe();
      if (v.fase === 'volar' && v.libre) { // en los viajes libres los choques dañan el casco
        v.casco = (v.casco === undefined ? 100 : v.casco) - 20;
        danarGato(1, 'asteroide'); // el golpe también lo siente el michi (cucas.js)
        if (v.casco <= 0) destruirNave(v, '¡Los asteroides destrozaron la nave!');
      } else if (v.fase === 'volar') v.energia -= 10; else v.golpes++;
      if (v.libre) v.energia = Math.max(v.energia, 0);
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
  v.ast = v.ast.filter(a => !a.muerto && Math.abs(a.x - v.x) < 2600);
  for (const p of v.part) { p.x += p.vx * dt; p.y += p.vy * dt; p.t -= dt; }
  v.part = v.part.filter(p => p.t > 0);
  v.energia = Math.max(0, v.energia);
  $('h-energia').style.width = v.energia + '%';
  if (v.libre) $('h-casco').style.width = Math.max(0, v.casco === undefined ? 100 : v.casco) + '%';
  $('fila-casco').classList.toggle('oculto', !v.libre);
}

// la nave choca contra el planeta verde: sin cortes, se sigue jugando ahí mismo
function estrellarseEnPlaneta() {
  vuelo = null;
  $('hud-vuelo').classList.add('oculto');
  const c = aLocal(camara.x, camara.y); camara.x = c[0]; camara.y = c[1];
  SFX.boom(); camara.temblor = 0.6;
  for (let k = 0; k < 50; k++) {
    const a = Math.random() * Math.PI * 2, s = 20 + Math.random() * 70;
    particula(naveCaida.x, naveCaida.y - 6, Math.cos(a) * s, Math.sin(a) * s, ['#ffec27', '#ffa300', '#ff004d', '#5f5f66', '#8a8b91'][k % 5], 0.8 + Math.random() * 0.6);
  }
  prepararLlegada(false);
}

function dibujarNaveConTripulacion(x, y, ang, giro) {
  const n = sprNave(); // sin alas si las ratas se las llevaron (alas.js)
  ctx.save();
  ctx.translate(Math.round(x), Math.round(y));
  ctx.rotate(ang + giro);
  if (Math.cos(ang - camara.ang) < 0) ctx.scale(1, -1); // apuntando a la izquierda en pantalla: se voltea para que la tripulación vaya arriba
  // la nave se dibuja al doble, igual que cuando queda varada y el michi camina en ella (solo cambia el zoom)
  const ox = -n.width / 2, oy = -n.height / 2;
  ctx.drawImage(n, ox, oy);
  ctx.drawImage(SPR.quieto, ox + 22, oy + 2 - 10); // el michi arriba de la nave
  ctx.drawImage(SPR.makeomatic, ox + 4, oy + 24 - 6); // y el Make-o-matic sobre el ala
  ctx.restore();
}
function dibujarFlecha(x, y, ang) {
  ctx.save();
  ctx.translate(x, y); ctx.rotate(ang);
  ctx.fillStyle = '#ffec27'; ctx.strokeStyle = '#000'; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(34, 0); ctx.lineTo(24, -7); ctx.lineTo(24, -3); ctx.lineTo(16, -3); ctx.lineTo(16, 3); ctx.lineTo(24, 3); ctx.lineTo(24, 7); ctx.closePath();
  ctx.fill(); ctx.stroke();
  ctx.restore();
}
function dibujarVuelo() {
  if (vuelo.libre) { dibujarVueloLibre(); return; }
  const v = vuelo, z = camara.z, P = v.planeta, A = v.asteroide;
  dibujarFondo(1);
  if (sucio && terrenoCargado) { mctx.putImageData(imgMundo, 0, 0); sucio = false; }
  let tx = 0, ty = 0;
  if (camara.temblor > 0) { camara.temblor -= 1 / 60; tx = (Math.random() - 0.5) * 4; ty = (Math.random() - 0.5) * 4; }
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.translate(VW / 2 + tx, VH / 2 + ty);
  ctx.scale(z, z);
  ctx.rotate(-camara.ang);
  ctx.translate(-camara.x, -camara.y);
  // planeta verde: de lejos su imagen; al final de la caída aparece su terreno real
  ctx.drawImage(P.img, P.x - P.img.width / 2, P.y - P.img.height / 2);
  if (terrenoCargado && MUNDO === 2 && v.fase === 'caida') {
    ctx.save();
    ctx.globalAlpha = clamp((v.t3 / v.T - 0.55) / 0.35, 0, 1);
    dibujarTerrenoEspacio();
    ctx.restore();
  }
  // asteroide hogar: su terreno mientras está cargado, después una imagen
  if (terrenoCargado && MUNDO === 1) {
    dibujarTerrenoEspacio();
  } else if (A.img) ctx.drawImage(A.img, A.ox, A.oy);
  for (const a of v.ast) ctx.drawImage(a.cv, Math.round(a.x - a.cv.width / 2), Math.round(a.y - a.cv.height / 2));
  for (const b of v.balas) {
    const a = Math.atan2(b.vy, b.vx);
    ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(a);
    ctx.fillStyle = '#ff004d'; ctx.fillRect(-5, -1, 7, 3);
    ctx.fillStyle = '#ffec27'; ctx.fillRect(-3, -0.5, 6, 2);
    ctx.restore();
  }
  for (const p of v.part) { ctx.globalAlpha = clamp(p.t / p.t0 * 1.5, 0, 1); ctx.fillStyle = p.c; ctx.fillRect(Math.round(p.x), Math.round(p.y), 1, 1); }
  ctx.globalAlpha = 1;
  dibujarNaveConTripulacion(v.x, v.y, v.ang, v.giro);
  halosEspacio(v); // luces de la turbina, disparos y explosiones (cosmos.js)
  if (v.fase === 'volar' && Math.floor(tiempo * 3) % 3) dibujarFlecha(v.x, v.y, Math.atan2(P.y - v.y, P.x - v.x));
  ctx.setTransform(1, 0, 0, 1, 0, 0);  if (v.fase === 'volar') dibujarMinimapa(v); // (cosmos.js)
}

// ============================================================
//  PLANETA VERDE
// ============================================================
let arboles = [], naveCaida = null, arbolSel = null, peces = [], comioPez = false;

function generarMundo2(semilla) {
  MUNDO = 2;
  atmosfera = [120, 190, 255];
  prepararMundo(210, 34);
  const rng = mulberry32(semilla);
  rocas = []; andamios = []; ramas = []; arboles = []; peces = []; aguaAct = new Set(); lavaAct = new Set();
  const ac = -Math.PI / 2 + 0.1; // donde cae la nave: junto a un lago
  const C = s => rgb(s);
  const pasto = ['#00e436', '#3aa335', '#008751', '#2fbf4a'].map(C);
  const tierraS = ['#9a6a45', '#8f603e', '#a3714a'].map(C), tierraP = ['#7a4a3a', '#704436', '#82503e'].map(C);
  const nuc = ['#3b1f4f', '#2f1840', '#1f0f2b', '#6a3d8c'].map(C);
  const reffDe = a => R + 3 * Math.sin(a * 5) + 2 * Math.sin(a * 11 + 2);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = idx(x, y);
    ruido[i] = (rng() * 256) | 0;
    const [d, a] = polarDe(x, y);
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
  const enAnillo = (dmin, dmax) => { const a = rng() * Math.PI * 2, d = dmin + rng() * (dmax - dmin); return dePolar(a, d); };
  // lagos en la superficie
  const agua = ['#29adff', '#1d8fe0', '#3fb8ff'].map(C);
  for (const ang of [ac + 0.32, -Math.PI / 2 + 0.75, -Math.PI / 2 - 0.75, 0.4, Math.PI - 0.3]) {
    const s = reffDe(ang), [cx, cy] = dePolar(ang, s - 2), [fx, fy] = dePolar(ang, s - 8);
    peces.push({ x: fx, y: fy, vx: 7, t: 0, x0: 0, y0: 0, espera: 0 });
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
  for (let k = 0; k < 40; k++) { const [x, y] = enAnillo(R * 0.45, R - 12); mancha(x, y, 3 + rng() * 1.6, HOJAS, hojas); }
  for (let k = 0; k < 10; k++) { const [x, y] = enAnillo(R_NUCLEO + 8, R * 0.6); mancha(x, y, 2.6 + rng() * 1.2, POLVORA, polvora); }
  for (let k = 0; k < 9; k++) { const [x, y] = enAnillo(R_NUCLEO + 10, R * 0.55); mancha(x, y, 4 + rng() * 4, LAVA, lava); }
  // vetas cerca del lugar del choque para empezar
  mancha(...dePolar(ac + 0.02, R - 22), 3.4, HIERRO, hierro);
  mancha(...dePolar(ac - 0.2, R - 30), 3.4, CARBON, carbon);
  // rocas
  let intentos = 0;
  while (rocas.length < 22 && intentos++ < 500) {
    const a = rng() * Math.PI * 2, d = R_NUCLEO + 14 + rng() * (R - R_NUCLEO - 34);
    const [rx0, ry0] = dePolar(a, d);
    crearRoca(Math.round(rx0), Math.round(ry0), 4 + rng() * 6, 3 + rng() * 5, rng, false);
  }
  // nave estrellada, Make-o-matic y panel
  const pn = superficie(ac);
  naveCaida = { x: pn[0], y: pn[1] };
  nave.w = SPRITES.naveLado[0].length; nave.h = SPRITES.naveLado.length;
  nave.x0 = pn[0] - nave.w / 2; nave.y0 = pn[1] - nave.h;
  nave.descubierta = true; nave.carga = 0; nave.reparada = 0;
  const pr = superficie(ac - 48 / R), pp = superficie(ac - 58 / R);
  robot.x = pr[0]; robot.y = pr[1]; robot.panel = pp;
  const pc = superficie(ac + 40 / R); // el michi aparece entre la nave y el lago
  casa.x = pc[0]; casa.y = pc[1];
  // árboles
  let ia = 0;
  while (arboles.length < 16 && ia++ < 400) {
    const ang = rng() * Math.PI * 2, p = superficie(ang);
    const debajo = tipo(...debajoDe(p));
    if (debajo === AGUA) continue;
    if ([naveCaida, robot, { x: pp[0], y: pp[1] }, casa, ...peces].some(o => Math.hypot(o.x - p[0], o.y - p[1]) < 22)) continue;
    if (arboles.some(o => Math.hypot(o.x - p[0], o.y - p[1]) < 16)) continue;
    arboles.push({ x: p[0], y: p[1], cd: 0 });
  }
  for (const p of peces) { p.x0 = p.x; p.y0 = p.y; }
  peces = peces.filter(p => tipo(Math.floor(p.x), Math.floor(p.y)) === AGUA);
  for (let i = 0; i < N; i++) pintar(i);
}

// al continuar una partida guardada: el planeta se genera de nuevo
function empezarPlaneta2(desdeGuardado) {
  vuelo = null;
  generarMundo2(semillas.verde);
  terreno = { x: PLANETA2.x, y: PLANETA2.y }; terrenoCargado = true; terrenoDe = 'verde';
  restaurarCambios('verde'); // desde ahora el planeta verde recuerda lo que le hagas (regen.js)
  prepararLlegada(desdeGuardado);
  camara.x = gato.x; camara.y = gato.y; camara.z = ZOOM;
  const up = arribaLocal(gato.x, gato.y); camara.ang = Math.atan2(up[0], -up[1]);
}
function prepararLlegada(desdeGuardado) {
  $('hud-vuelo').classList.add('oculto');
  // en el choque se perdió casi todo; el Make-o-matic rescató 2 andamios
  Object.assign(inv, { bolsa: { hierro: 0, polvora: 0, carbon: 0, hojas: 0 }, hierro: 0, polvora: 0, carbon: 0, hojas: 0, fibra: 0, papel: 0, vigas: 0, bombas: 0, ramas: 0, cuerda: 0, andamios: 2, sel: 'andamio', pxHierro: 0, pxPolvora: 0, pxCarbon: 0, pxHojas: 0 });
  bombas = []; despegue = null; comioPez = false;
  aparecerEnCasa();
  if (PLANO) { camara.x = gato.x; camara.y = gato.y; camara.ang = 0; } // en el mundo plano, arriba es arriba
  llegarA('verde');
  $('hud').classList.remove('oculto');
  etiquetasBotones('juego');
  guardarAvance(2);
  estado = 'juego';
  decir(desdeGuardado ? [
    ['robot', 'Seguimos en el planeta verde. Necesito HIERRO y CARBÓN para reparar la nave.'],
  ] : [
    ['robot', '¡Uf! Los asteroides destrozaron la nave y caímos en este planeta.'],
    ['michi', '¡Qué lindo! Hay pasto, agua y árboles... ¡Y en el lago nada un PEZ! ¡Tengo tanta hambre!'],
    ['robot', 'Tiene atmósfera y sol, así que el panel solar cargará igual. Para reparar la nave necesito HIERRO y CARBÓN.'],
    ['robot', 'Bajo tierra también hay pólvora, hojas... y LAVA. ¡No la toques o te quemarás! Y si cavas bajo un lago, el agua se escurre.'],
    ['robot', 'En el choque perdimos casi todo. Rescaté 2 andamios. De los árboles puedes sacar tablas y yo te hago más.'],
  ], () => aviso(desdeGuardado ? 'Busca hierro y carbón bajo tierra' : '¡Atrapa el pez del lago!', 3));
}

// ---------- agua y lava: cada celda es una partícula que cae hacia el centro ----------
// La lava cae más lento. Si la lava toca el agua, se enfría y se vuelve piedra (y el agua se evapora).
let aguaAct = new Set(), lavaAct = new Set(), tAgua = 0, tLava = 0;
const DIR8 = [[1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]];
const COL_PIEDRA = ['#4a4a55', '#5f5f66', '#3a3a44'].map(rgb);
function despertarAgua(i) { // despierta el agua y la lava vecinas
  const x = i % W, y = (i / W) | 0;
  for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
    if (!enMundo(x + dx, y + dy)) continue;
    const j = idx(x + dx, y + dy);
    if (T[j] === AGUA) aguaAct.add(j); else if (T[j] === LAVA) lavaAct.add(j);
  }
}
function actualizarAgua(dt) {
  if (aguaAct.size) {
    tAgua += dt;
    let pasos = 0;
    while (tAgua >= 1 / 45 && pasos < 3) { tAgua -= 1 / 45; pasos++; aguaAct = pasoFluido(AGUA, aguaAct); }
    if (pasos === 3) tAgua = 0;
  } else tAgua = 0;
  if (lavaAct.size) {
    tLava += dt;
    if (tLava >= 1 / 9) { tLava = 0; lavaAct = pasoFluido(LAVA, lavaAct); }
  } else tLava = 0;
}
function vaciarCelda(i) { T[i] = dentro[i] ? TUNEL : VACIO; vis[i] = 1; pintar(i); despertarAgua(i); }
// lava + agua = piedra
function enfriar(iLava, iAgua) {
  T[iLava] = PIEDRA; colExtra[iLava] = COL_PIEDRA[ruido[iLava] % 3]; vis[iLava] = 1; pintar(iLava);
  vaciarCelda(iAgua);
  const x = iAgua % W, y = (iAgua / W) | 0;
  for (let k = 0; k < 3; k++) particula(x, y, (Math.random() - 0.5) * 20, (Math.random() - 0.5) * 20, '#ebedfc', 0.6); // vapor
  if (Math.random() < 0.2) ruidoS(0.15, 0.04, 2500);
}
function pasoFluido(tf, act) {
  const otro = tf === AGUA ? LAVA : AGUA, nuevo = new Set();
  const d2 = PLANO ? i => -((i / W) | 0) : i => { const x = i % W - CX, y = ((i / W) | 0) - CY; return x * x + y * y; };
  const lista = [...act].sort((a, b) => d2(a) - d2(b)); // primero las de más abajo
  const guardar = (t, j) => { if (t === tf) nuevo.add(j); else if (t === otro) (tf === AGUA ? lavaAct : aguaAct).add(j); };
  for (const i of lista) {
    if (T[i] !== tf) continue;
    const x = i % W, y = (i / W) | 0;
    // ¿toca el otro fluido?
    let mezcla = -1;
    for (const [dx, dy] of DIR8) { if (!enMundo(x + dx, y + dy)) continue; const j = idx(x + dx, y + dy); if (T[j] === otro) { mezcla = j; break; } }
    if (mezcla >= 0) { if (tf === LAVA) enfriar(i, mezcla); else enfriar(mezcla, i); continue; }
    const gx = CX - (x + 0.5), gy = CY - (y + 0.5), r0 = PLANO ? -y : Math.hypot(gx, gy);
    const k = PLANO ? 2 : Math.round(Math.atan2(gy, gx) / (Math.PI / 4)) & 7; // dirección hacia el centro (o hacia abajo en el mundo plano)
    const s = Math.random() < 0.5 ? 1 : -1;
    const cand = [k, (k + s) & 7, (k - s) & 7, (k + 2 * s) & 7, (k - 2 * s) & 7];
    for (let c = 0; c < 5; c++) {
      const [dx, dy] = DIR8[cand[c]], nx = x + dx, ny = y + dy;
      if (!enMundo(nx, ny)) continue;
      const j = idx(nx, ny), t = T[j];
      if (t !== TUNEL && t !== VACIO) continue;
      if (c >= 3 && (PLANO ? -ny : Math.hypot(CX - (nx + 0.5), CY - (ny + 0.5))) > r0 - 0.05) continue; // de lado solo si baja
      T[j] = tf; colExtra[j] = colExtra[i]; vis[j] = 1;
      T[i] = dentro[i] ? TUNEL : VACIO; vis[i] = 1;
      pintar(i); pintar(j);
      nuevo.add(j);
      // despertar a los vecinos de la celda que quedó libre
      for (let ddy = -1; ddy <= 1; ddy++) for (let ddx = -1; ddx <= 1; ddx++) {
        if (!enMundo(x + ddx, y + ddy)) continue;
        const v = idx(x + ddx, y + ddy); guardar(T[v], v);
      }
      break;
    }
  }
  return nuevo;
}

// ---------- peces ----------
function actualizarPeces(dt) {
  for (const p of peces) {
    if (p.comido) { // vuelve a aparecer un pez después de un rato
      if ((p.espera -= dt) <= 0 && tipo(Math.floor(p.x0), Math.floor(p.y0)) === AGUA) { p.comido = false; p.x = p.x0; p.y = p.y0; }
      continue;
    }
    p.t += dt;
    const up = arribaLocal(p.x, p.y), der = [-up[1], up[0]];
    if (tipo(Math.floor(p.x), Math.floor(p.y)) === AGUA) {
      const nx = p.x + der[0] * p.vx * dt, ny = p.y + der[1] * p.vx * dt, sg = Math.sign(p.vx);
      const adelante = tipo(Math.floor(nx + der[0] * sg * 4), Math.floor(ny + der[1] * sg * 4));
      if (adelante !== AGUA || Math.random() < dt * 0.3) p.vx = -p.vx; else { p.x = nx; p.y = ny; }
    } else {
      // sin agua: cae hacia el centro y da saltitos
      const nx = p.x - up[0] * 30 * dt, ny = p.y - up[1] * 30 * dt;
      if (!solidoGato(tipo(Math.floor(nx), Math.floor(ny)))) { p.x = nx; p.y = ny; }
    }
    if (gato.vivo && Math.hypot(p.x - gato.x, p.y - gato.y) < 7) comerPez(p);
  }
}
function comerPez(p) {
  p.comido = true; p.espera = 90;
  SFX.comprar();
  alimentar(35); // la primera comida enciende la barra de vitalidad (vida.js)
  for (let k = 0; k < 16; k++) particula(p.x, p.y, (Math.random() - 0.5) * 50, (Math.random() - 0.5) * 50, k % 2 ? '#ffa300' : '#29adff', 0.7);
  if (!comioPez) {
    comioPez = true;
    decir([
      ['michi', '¡Ñam ñam! ¡Un pez fresquito! ¡Por fin comí algo rico!'],
      ['robot', 'Bip bup. Con la panza llena se excava mejor. ¡Ahora a buscar hierro y carbón!'],
    ]);
  } else aviso('¡Ñam! Michi se comió otro pez', 2);
}
function dibujarPeces() {
  for (const p of peces) {
    if (p.comido) continue;
    const up = arribaLocal(p.x, p.y);
    ctx.save();
    ctx.translate(Math.round(p.x), Math.round(p.y));
    ctx.rotate(Math.atan2(up[0], -up[1]));
    if (p.vx > 0) ctx.scale(-1, 1);
    ctx.drawImage(SPR.pez, -3, -1 + Math.round(Math.sin(p.t * 3) * 0.6));
    ctx.restore();
  }
}

function dibujarAtmosfera() {
  // cielo celeste cerca del suelo que se oscurece hacia el espacio
  if (!atmosfera) return; // planetas sin aire: cielo negro
  const [a, b, c] = atmosfera, g = ctx.createRadialGradient(CX, CY, R - 10, CX, CY, R + 170);
  g.addColorStop(0, `rgb(${a + 30},${b + 25},${Math.min(255, c + 10)})`);
  g.addColorStop(0.3, `rgb(${a},${b},${c})`);
  g.addColorStop(0.6, `rgba(${a * 0.6 | 0},${b * 0.6 | 0},${c * 0.85 | 0},.8)`);
  g.addColorStop(1, 'rgba(40,50,110,0)');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(CX, CY, R + 170, 0, Math.PI * 2); ctx.fill();
}
function dibujarPlaneta2() {
  for (const a of arboles) dibujarEnSuperficie(a.cd > 0 ? SPR.arbolPelado : SPR.arbol, a.x, a.y);
  dibujarPeces();
  dibujarNaveSuelo();
}
// la nave en el suelo: estrellada (inclinada y echando humo) o estacionada
function dibujarNaveSuelo() {
  if (naveCaida && !despegue && !vuelo) {
    const up = arribaLocal(naveCaida.x, naveCaida.y), im = sprNave();
    ctx.save();
    ctx.translate(Math.round(naveCaida.x), Math.round(naveCaida.y));
    ctx.rotate(Math.atan2(up[0], -up[1]) + (nave.reparada < 2 ? 0.28 : 0));
    ctx.scale(naveCaida.cara || 1, 1);
    ctx.drawImage(im, -im.width / 2, -im.height + 6); // ya viene al doble, como en el espacio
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
  aviso('+2 tablas', 1.4);
}
function textoPista2() {
  for (const a of arboles) if (a.cd > 0) a.cd -= 0.25; // (se llama cada 0,25 s)
  if (!comioPez && peces.some(p => !p.comido)) return '¡Atrapa el pez del lago! Métete al agua';
  if (inv.bolsa.hierro || inv.bolsa.carbon || inv.bolsa.polvora || inv.bolsa.hojas) return 'Lleva lo que encontraste al Make-o-matic';
  if (nave.sinAlas) return `Junta ${COSTE_ALAS} de hierro: el Make-o-matic hará alas nuevas`;
  if (nave.reparada >= 2 && nave.carga >= 100) return '¡La nave está lista! Ve al Make-o-matic para despegar';
  if (nave.rotaLibre) return 'Junta 6 minerales y llévalos al Make-o-matic para reparar la nave';
  if (nave.reparada < 2 && !inv.hierro && !inv.carbon) return 'Busca hierro y carbón bajo tierra';
  return '';
}

// para las pruebas automáticas
if (window.AM) Object.defineProperties(window.AM, Object.getOwnPropertyDescriptors({ iniciarVuelo, empezarPlaneta2, generarMundo2, cargarPlaneta, despertarAgua, get vuelo() { return vuelo; }, get arboles() { return arboles; }, get peces() { return peces; }, get aguaAct() { return aguaAct; }, get terrenoCargado() { return terrenoCargado; }, get comioPez() { return comioPez; } }));
