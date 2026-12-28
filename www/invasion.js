'use strict';
// ============================================================
//  INVASIONES DE CUCATRUCAS Y SU MIEDO AL FUEGO
//  De vez en cuando una nave de cucatrucas baja del cielo al planeta donde
//  estás, se posa y sale la tripulación a atacarte. Si el planeta está bien
//  iluminado y tiene fuego casi siempre se arrepienten y se van.
//  Si te marchas sin vencerlas, se quedan ahí hasta que vuelvas.
//  Al vencerlas dejan el huevo; la nave queda vacía: rómpela y suelta litium-max.
//  Ninguna cucatruca (tampoco las que viven en su planeta) se acerca al fuego.
//
//  mapa.invadidos[id] = { x, n, golpes, rota, litio }: n son las que quedan vivas.
// ============================================================
const MIEDO_FUEGO = 55, ALTO_POSADA = CUCANAVE_HD.h / 2, ALTO_DUDA = 34;
let invasion = null; // { x, y, t, fase: 'baja'|'posada'|'duda'|'sube', lado, porSalir, tSale, d }

// ---------- el fuego y las luces del planeta ----------
let fuegosVistos = [], tFuegos = -1, fuegosDe = null;
function fuegosAqui() { // focos de fuego, uno por zona de 8 px; se vuelve a mirar tres veces por segundo
  if (fuegosDe === T && Math.abs(tiempo - tFuegos) < 0.33) return fuegosVistos;
  const zonas = new Map(), poner = (x, y) => zonas.set((y >> 3) * 4096 + (x >> 3), { x, y });
  for (const q of fuegos.keys()) { const i = q % N; poner(i % W, (i / W) | 0); }
  for (const o of muebles) if (!o.fuera && (o.arde > 0 || (o.item && o.fuego > 0))) poner(Math.floor(envX(o.x + o.w / 2)), Math.floor(o.y + o.h / 2));
  tFuegos = tiempo; fuegosDe = T;
  return fuegosVistos = [...zonas.values()];
}
function fuegoMasCercano(x, y) {
  let mejor = null, dm = 1e9;
  for (const f of fuegosAqui()) { const d = Math.hypot(difX(f.x, x), f.y - y); if (d < dm) { dm = d; mejor = f; } }
  return { f: mejor, d: dm };
}
// hacia dónde escapa (-1 o 1), o 0 si no tiene fuego cerca. Tocarlo la quema
function miedoAlFuego(c, dt) {
  c.tMiedo = (c.tMiedo || 0) - dt;
  const { f, d } = fuegoMasCercano(c.x, c.y - 4);
  if (d < 6 && (c.tQuema = (c.tQuema || 0) - dt) <= 0) {
    c.tQuema = 1; c.hp--; c.golpeT = 0.25;
    for (let k = 0; k < 5; k++) particula(c.x, c.y - 5, alAzar(-12, 12), alAzar(-25, -8), k % 2 ? '#ffa300' : '#5f574f', 0.6);
    if (c.hp <= 0) { matarCuca(c); return 0; }
  }
  if (c.tMiedo > 0) return c.huyeA; // no cambia de idea a cada paso
  if (d >= MIEDO_FUEGO) return 0;
  c.tMiedo = 0.5; c.huyeA = -Math.sign(difX(f.x, c.x)) || (c.mira || 1);
  return c.huyeA;
}
function frenaElFuego(c, nx, ny) { // ¿ese paso la acerca demasiado a un fuego?
  const { f, d } = fuegoMasCercano(nx, ny - 4);
  return d < MIEDO_FUEGO + 5 && Math.abs(difX(f.x, nx)) < Math.abs(difX(f.x, c.x));
}
// de 0 a 1: la mitad por la luz (zonas alumbradas) y la mitad por el fuego
function proteccionDelPlaneta() {
  const zonas = new Set(), alumbra = (x, y) => zonas.add(Math.floor(y / 48) * 4096 + Math.floor(envX(x) / 48));
  for (const o of muebles) {
    if (o.item === 'botellaLuci') alumbra(o.x, o.y);
    else if (o.comp === 'repisa' && o.cosas) for (const k in o.cosas) if (o.cosas[k] === 'botellaLuci') alumbra(o.x, o.y);
  }
  const tor = torretaAqui(); if (tor && tor.activa) alumbra(tor.x, tor.y);
  const hogueras = [];
  for (const f of fuegosAqui()) { alumbra(f.x, f.y); if (!hogueras.some(h => Math.hypot(difX(h.x, f.x), h.y - f.y) < 40)) hogueras.push(f); }
  return 0.5 * Math.min(1, zonas.size / 5) + 0.5 * Math.min(1, hogueras.length * 0.6);
}

// ---------- cuándo vienen ----------
// si queda encima de otra, da unos pasos atrás sin dejar de mirar al michi
function separarCuca(c, dt) {
  const i = cucas.indexOf(c);
  if (!cucas.some((o, k) => k < i && !o.muerta && Math.abs(difX(o.x, c.x)) < 9)) return;
  const nx = envX(c.x - c.mira * 16 * dt), ny = sueloEn(nx);
  if (Math.abs(ny - c.y) < 5 && !frenaElFuego(c, nx, ny)) { c.x = nx; if (c.pose === 'parada') { c.pose = 'camina'; c.anim += dt; } }
}
function invasoras() { return invasion && invasion.d && invasion.d.n > 0; }
function seLesOcurreInvadir(dt) {
  const L = LUGARES && LUGARES[terrenoDe];
  const vacia = invasion && invasion.fase === 'posada' && !invasoras(); // la nave vacía de la vez anterior no impide que vengan otras
  if ((invasion && !vacia) || !L || L.vecino || !ratasPermitidas() || !gato.vivo || cucasVivasEn(terrenoDe)) return;
  if (mapa.tInvasion === undefined) mapa.tInvasion = alAzar(300, 540);
  if ((mapa.tInvasion -= dt) > 0) return;
  if (vacia && Math.abs(difX(invasion.x, gato.x)) < VW / camara.z / 2 + 40) { mapa.tInvasion = 20; return; } // la estás viendo: esperan
  mapa.tInvasion = alAzar(420, 720);
  if (cucas.some(c => !c.muerta)) return;
  if (vacia) delete mapa.invadidos[terrenoDe];
  llegarInvasion(Math.random() < 0.85 * proteccionDelPlaneta());
}
function llegarInvasion(seArrepiente) {
  const x = seArrepiente ? null : lugarParaPosarse(), px = x === null ? envX(gato.x + alAzar(40, 120) * (Math.random() < 0.5 ? -1 : 1)) : x;
  const lado = Math.sign(difX(px, gato.x)) || 1;
  invasion = { x: px, y: Math.min(bordeDeArriba() - ALTO_POSADA - 40, sueloEn(px) - 260), t: 0, tSuelo: 0, fase: 'baja', lado, porSalir: 0, tSale: 1, golpes: 0, d: null };
  if (x === null) { invasion.duda = true; aviso('Una nave de cucatrucas se acerca al planeta...', 3); return; }
  const n = 3 + Math.floor(Math.random() * 3);
  cucas = []; cucas.nido = x; cucas.lugar = terrenoDe; cucas.avisadas = true;
  invasion.porSalir = n;
  invasion.d = (mapa.invadidos = mapa.invadidos || {})[terrenoDe] = { x: Math.round(x), n, golpes: 0, rota: false, litio: 60 + Math.floor(Math.random() * 31) };
  aviso(`¡Una nave de cucatrucas viene a invadir el planeta! Baja por la ${lado > 0 ? 'derecha' : 'izquierda'}. Le tienen miedo al fuego`, 4.5);
  tono(900, 0.15, 'square', 0.05, 1400);
}
const bordeDeArriba = () => camara.y - VH / camara.z / 2;
// un sitio parejo, a la vista si se puede, lejos del fuego, de tu nave y de lo construido
function lugarParaPosarse() {
  const evita = [];
  if (naveCaida) evita.push([naveCaida.x, 60]);
  if (robot.panel) evita.push([robot.x, 40]);
  const tor = torretaAqui(); if (tor) evita.push([tor.x, 40]);
  for (const w of naufragiosAqui()) evita.push([posNaufragio(w).p[0], 60]);
  for (const a of arboles) if (a.x !== undefined) evita.push([a.x, 22]);
  const orilla = VW / camara.z / 2; // primero donde se vea entera, después cerca y al final en cualquier parte
  for (let k = 0; k < 120; k++) {
    const x = Math.floor(k < 90 ? envX(gato.x + (k < 50 ? alAzar(60, Math.max(70, orilla - 22)) : alAzar(orilla, orilla + 110)) * (k % 2 ? 1 : -1)) : Math.random() * W);
    if (Math.abs(difX(x, gato.x)) < 60 || evita.some(([ex, r]) => Math.abs(difX(x, ex)) < r)) continue;
    let alto = 1e9, bajo = 0, libre = true;
    for (let a = -20; a <= 20 && libre; a += 4) {
      const wx = envX(x + a), s = sueloEn(wx), t = tipo(Math.floor(wx), s), sobre = tipo(Math.floor(wx), s - 1);
      if (t >= T_MADERA || t === ANDAMIO || t === VIGA || sobre === AGUA || sobre === LAVA) libre = false;
      alto = Math.min(alto, s); bajo = Math.max(bajo, s);
    }
    if (!libre || bajo - alto > (k < 90 ? 9 : 14) || fuegoMasCercano(x, alto).d < MIEDO_FUEGO + 40) continue;
    return x;
  }
  return null; // no hay dónde: se van
}
// al cargar un planeta que quedó invadido
function prepararInvasion(id) {
  invasion = null;
  if (mapa.tInvasion !== undefined) mapa.tInvasion = Math.max(mapa.tInvasion, 120); // recién llegado (o recién vencido) hay un respiro
  const d = mapa.invadidos && mapa.invadidos[id];
  if (!d) return;
  if (!d.rota) invasion = { x: d.x, y: sueloEn(d.x) - ALTO_POSADA, t: 0, tSuelo: 0, fase: 'posada', lado: 1, porSalir: 0, tSale: 0, golpes: d.golpes, d };
  else invasion = { x: d.x, fase: 'rota', porSalir: 0, d };
  cucas.nido = d.x; cucas.lugar = id; cucas.avisadas = false;
  for (let i = 0; i < d.n; i++) nuevaInvasora(envX(d.x + (i % 2 ? 1 : -1) * (24 + i * 9)), null);
}
function nuevaInvasora(x, y) {
  const c = { x: envX(x), y: y === null ? sueloEn(x) : y, nx: cucas.nido, hp: CUCA_VIDA, mira: Math.random() < 0.5 ? -1 : 1, estado: y === null ? 'nido' : 'caza', t: Math.random() * 3, cd: alAzar(1.5, 3), anim: Math.random(), golpeT: 0, vy: 0, invasora: true, sitio: 42 + cucas.length % 6 * 11 }; // cada una dispara desde su distancia, sin amontonarse
  cucas.push(c);
  return c;
}

// ---------- la nave ----------
function moverInvasion(dt, saleGente) {
  const I = invasion;
  if (!I || I.fase === 'rota' || !PLANO || MUNDO !== 2) return;
  I.t += dt; I.blanco = (I.blanco || 0) - dt;
  if ((I.tSuelo -= dt) <= 0) { I.tSuelo = 0.4; I.suelo = 1e9; for (let a = -12; a <= 12; a += 4) I.suelo = Math.min(I.suelo, sueloEn(I.x + a)); }
  const meta = I.suelo - ALTO_POSADA, h = meta - I.y, motor = I.fase !== 'posada';
  if (I.fase === 'baja') {
    I.y += clamp(h * 0.7, 9, 95) * dt;
    if (I.duda ? h < ALTO_DUDA : I.y >= meta) {
      I.t = 0;
      if (I.duda) I.fase = 'duda';
      else { I.fase = 'posada'; I.y = meta; SFX.golpe(); camara.temblor = Math.max(camara.temblor || 0, 0.3); polvoDePosada(I, 26); }
    }
  } else if (I.fase === 'duda') { // se queda mirando y se va
    I.y += Math.sin(I.t * 5) * 4 * dt;
    if (I.t > 1.6) {
      I.fase = 'sube'; I.vy = 0;
      aviso(fuegosAqui().length ? '¡Las cucatrucas vieron el fuego y se fueron! Lo odian' : proteccionDelPlaneta() > 0 ? 'Las cucatrucas vieron tantas luces que prefirieron irse' : 'Las cucatrucas no encontraron dónde bajar y se fueron', 4);
    }
  } else if (I.fase === 'sube') {
    I.vy += 45 * dt; I.y -= I.vy * dt;
    if (I.y < bordeDeArriba() - 160 && h > 350) { invasion = null; return; }
  } else { // posada
    if (h > 0.5) I.y = Math.min(meta, I.y + 60 * dt); else I.y = meta; // le cavaron debajo
    if (saleGente && I.porSalir > 0 && I.t > 1 && (I.tSale -= dt) <= 0) { I.tSale = 1.1; saltarDeLaNave(I); }
  }
  if (!motor) return;
  const b = I.y + ALTO_POSADA - 2;
  for (let k = -1; k <= 1; k++) if (Math.random() < dt * 40) particula(envX(I.x + inclinadaX(I) + k * 7 + alAzar(-1, 1)), b, alAzar(-5, 5), alAzar(25, 55), Math.random() < 0.6 ? RAMP.oro[3] : RAMP.oro[1], 0.4);
  if (h < 60 && Math.random() < dt * 20) polvoDePosada(I, 1);
  if ((I.tRuido = (I.tRuido || 0) - dt) <= 0) { I.tRuido = 0.25; ruidoS(0.3, 0.05 * clamp(1 - Math.abs(difX(I.x, gato.x)) / 500, 0.2, 1), 260); }
}
const inclinadaX = I => I.fase === 'baja' || I.fase === 'duda' ? I.lado * Math.max(0, (I.suelo || 0) - ALTO_POSADA - I.y - (I.duda ? ALTO_DUDA : 0)) * 0.3 : 0; // baja en diagonal
function polvoDePosada(I, n) { for (let k = 0; k < n; k++) { const s = Math.random() < 0.5 ? -1 : 1; particula(envX(I.x + s * alAzar(4, 16)), (I.suelo || I.y + ALTO_POSADA) - 1, s * alAzar(10, 45), alAzar(-14, -2), k % 2 ? RAMP.gris[3] : RAMP.tierra[3], 0.7); } }
function saltarDeLaNave(I) {
  I.porSalir--;
  const c = nuevaInvasora(I.x + (I.porSalir % 2 ? 7 : -7), I.y + 14), d = I.porSalir % 2 ? 1 : -1;
  c.vy = -45; c.mira = d; c.tSalta = 0.55; // cae al lado de la nave
  tono(700, 0.06, 'square', 0.03, 1100);
}
function actualizarInvasion(dt) { // una vez por cuadro, jugando en el suelo
  if (!PLANO || MUNDO !== 2) return;
  seLesOcurreInvadir(dt);
  moverInvasion(dt, true);
  if (invasion && invasion.d && invasion.d.n <= 0 && invasion.fase === 'rota') { delete mapa.invadidos[cucas.lugar]; invasion = null; }
}
// la última que quedaba (cucas.js): dejan el huevo y la nave vacía
function finInvasion() {
  mapa.tInvasion = Math.max(mapa.tInvasion || 0, alAzar(420, 720));
  aviso(invasion.fase === 'rota' ? '¡Rechazaste la invasión de cucatrucas! Dejaron un huevo...' : '¡Rechazaste la invasión! Dejaron un huevo. Su nave quedó vacía: destrúyela para sacarle el litium-max', 4.5);
}
function golpearNaveInvasora(x, y, danio) {
  const I = invasion;
  I.golpes += danio; I.blanco = 0.12;
  if (I.d) I.d.golpes = I.golpes;
  for (let k = 0; k < 6; k++) particula(x, y, alAzar(-35, 35), alAzar(-35, 35), k % 2 ? '#c65f83' : '#ffa300', 0.5);
  tono(260, 0.08, 'square', 0.05, 120);
  if (I.golpes >= AGUANTE_CUCANAVE) reventarNaveInvasora();
}
function reventarNaveInvasora() {
  const I = invasion, d = I.d, x = envX(I.x + inclinadaX(I));
  SFX.boom(); camara.temblor = Math.max(camara.temblor || 0, 0.5);
  for (let k = 0; k < 70; k++) { const a = Math.random() * Math.PI * 2, s = 15 + Math.random() * 80; particula(x + alAzar(-10, 10), I.y + alAzar(-28, 28), Math.cos(a) * s, Math.sin(a) * s - 15, ['#ffec27', '#ffa300', '#c65f83', '#87345c', '#5a94de'][k % 5], alAzar(0.6, 1.3)); }
  I.x = x;
  for (let q = d ? d.litio : 60; q > 0; q -= 15) soltarPepita(envX(x + alAzar(-12, 12)), I.y + alAzar(-5, 15), 'litio', alAzar(-25, 25), alAzar(-45, -15), Math.min(15, q));
  if (!d) { invasion = null; aviso('¡Destruiste la nave de las cucatrucas! Soltó su litium-max', 3); return; }
  while (I.porSalir > 0) saltarDeLaNave(I);
  I.fase = 'rota'; d.rota = true;
  aviso(d.n > 0 ? '¡Su nave explotó! Faltan las cucatrucas' : '¡Destruiste la nave de las cucatrucas! Soltó su litium-max', 3);
}
function laserANaveInvasora(l) {
  const I = invasion;
  if (!I || I.fase === 'rota' || MUNDO !== 2 || Math.abs(difX(l.x, I.x + inclinadaX(I))) > 13 || Math.abs(l.y - I.y) > ALTO_POSADA) return false;
  golpearNaveInvasora(l.x, l.y, 1);
  return true;
}
function explosionNaveInvasora(bx, by, rad) {
  const I = invasion;
  if (!I || I.fase === 'rota' || MUNDO !== 2) return;
  const dx = Math.max(0, Math.abs(difX(bx, I.x + inclinadaX(I))) - 13), dy = Math.max(0, Math.abs(by - I.y) - ALTO_POSADA);
  if (Math.hypot(dx, dy) < rad + 4) golpearNaveInvasora(bx, by, DANIO_BOMBA);
}
function dibujarNaveInvasora() {
  const I = invasion;
  if (!I || I.fase === 'rota') return;
  const dx = inclinadaX(I), motor = I.fase !== 'posada';
  if (motor) luzExtra(envX(I.x + dx), I.y + ALTO_POSADA, 0.95, 0.6, 0.25, 12); // (ambiente.js)
  if (I.blanco > 0 && Math.floor(tiempo * 30) % 2) return;
  ctx.save();
  ctx.translate(Math.round(I.x + dx), Math.round(I.y) + (motor ? 0 : 2)); // posada, las patas se hunden un poco
  ctx.rotate(clamp(dx / 260, -0.35, 0.35));
  ctx.drawImage(CUCANAVE_HD.cv, -CUCANAVE_HD.w / 2, -ALTO_POSADA);
  if (I.golpes > 0) grietasCucanave(I); // (cucanave.js)
  if (motor) for (let k = -1; k <= 1; k++) { const l = 4 + Math.floor(hash2(k + 5, Math.floor(tiempo * 14)) * 6); ctx.fillStyle = RAMP.oro[2]; ctx.fillRect(k * 14 - 2, ALTO_POSADA - 1, 4, l); ctx.fillStyle = RAMP.oro[4]; ctx.fillRect(k * 14 - 1, ALTO_POSADA - 1, 2, l - 3); }
  ctx.restore();
}
