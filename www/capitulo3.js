'use strict';
// ============================================================
//  CAPÍTULO 3: el mapa GPS, viajar entre lugares conocidos y guardar la partida
// ============================================================

// Los lugares del universo, en coordenadas del espacio (el asteroide hogar está en 0, 0).
// Cada partida tiene su propio universo, creado a partir de una semilla (ver universo.js).
const azar = () => (Math.random() * 1e9) | 0;
let semillas = { asteroide: azar(), verde: azar(), universo: azar() };
let LUGARES = generarUniverso(semillas.universo);

function mapaNuevo() {
  return { gps: false, listo: false, paso: 0, felicitado: false, volvio: false, destino: null, nombres: {}, visitados: ['asteroide'], vistos: ['asteroide'], revelado: [], ruta: [] };
}
let mapa = mapaNuevo();
let lugarActual = 'asteroide';
let reveladoSet = new Set();
// un lugar visto pero no visitado aún no tiene nombre
const nombreDe = id => mapa.nombres[id] || (mapa.visitados.includes(id) || LUGARES[id].vecino ? LUGARES[id].nombre0 : 'Lugar desconocido');

function reiniciarMapa() {
  mapa = mapaNuevo(); mapa.escalables = true; lugarActual = 'asteroide'; reveladoSet = new Set();
  semillas = { asteroide: azar(), verde: azar(), universo: azar() };
  LUGARES = generarUniverso(semillas.universo);
  revelarMapa(0, 0);
}
// el espacio del mapa está oscuro y se revela al pasar cerca (celdas de 250 px, radio de 700 px)
const CELDA_MAPA = 250, RADIO_VISTA = 700;
function revelarMapa(x, y) {
  const n = Math.ceil(RADIO_VISTA / CELDA_MAPA), ci = Math.floor(x / CELDA_MAPA), cj = Math.floor(y / CELDA_MAPA);
  for (let j = cj - n; j <= cj + n; j++) for (let i = ci - n; i <= ci + n; i++) {
    if (Math.hypot((i + 0.5) * CELDA_MAPA - x, (j + 0.5) * CELDA_MAPA - y) > RADIO_VISTA) continue;
    const k = i + ',' + j;
    if (!reveladoSet.has(k)) { reveladoSet.add(k); mapa.revelado.push(k); }
  }
  for (const id in LUGARES) {
    const L = LUGARES[id];
    if (mapa.vistos.includes(id) || Math.hypot(L.x - x, L.y - y) > RADIO_VISTA + L.r) continue;
    mapa.vistos.push(id);
    if (vuelo && mapa.gps) aviso('¡El GPS descubrió un lugar nuevo! Míralo en el mapa', 3);
  }
}
// el GPS va registrando el camino de la nave
function registrarRuta(x, y) {
  const r = mapa.ruta, u = r[r.length - 1];
  if (!u || Math.hypot(u[0] - x, u[1] - y) > 40) {
    r.push([Math.round(x), Math.round(y)]); if (r.length > 1500) r.splice(0, r.length - 1500);
    revelarMapa(x, y);
  }
}
function llegarA(id) {
  lugarActual = id;
  revelarMapa(LUGARES[id].x, LUGARES[id].y);
  if (!mapa.visitados.includes(id)) mapa.visitados.push(id);
  if (mapa.destino === id) mapa.destino = null;
  guardarPartida();
}
// sin mapa no se sale del planeta verde
function faltaMapa() {
  if (MUNDO === 1 && !mapa.gps) return '';
  if (!mapa.gps) return 'Sin mapa nos perderíamos en el espacio. Tráeme 50 HOJAS y construiré un GPS.';
  if (!mapa.listo) return 'Antes de despegar, aprende a usar el mapa.';
  return '';
}
function opcionesMapa(ops) {
  if (MUNDO === 2 && !mapa.gps) {
    ops.push({ n: 'Mejorar la nave: GPS', coste: costeFalta(50, inv.hojas || 0, 'hojas'), ok: () => (inv.hojas || 0) >= 50,
      motivo: () => `Necesito 50 hojas para construir el GPS. Tienes ${inv.hojas || 0}. Están bajo tierra.`,
      hacer: () => {
        inv.hojas -= 50; mapa.gps = true; mapa.paso = 1; SFX.comprar(); cerrarLista(); guardarPartida();
        decir([
          ['robot', '¡Bip bup! Con las hojas fabriqué papel especial y mejoré la nave: ¡ahora tiene GPS!'],
          ['robot', 'El GPS es un mapa que va registrando los lugares que visitamos y el camino que recorre la nave.'],
          ['robot', 'Te enseño a usarlo. Sin aprender esto no despegamos: ¡no quiero perderme en el espacio!'],
        ], () => abrirGps());
      } });
  } else if (mapa.gps && !mapa.listo) {
    ops.push({ n: 'Aprender a usar el mapa', coste: 'GPS', ok: () => true, hacer: () => { cerrarLista(); abrirGps(); } });
  } else if (mapa.gps) {
    ops.push({ n: 'Mapa', coste: mapa.destino ? 'destino: ' + nombreDe(mapa.destino) : 'sin destino', ok: () => true, hacer: () => { cerrarLista(); abrirGps(); } });
  }
}

// ============================================================
//  PANTALLA DEL MAPA (GPS)
// ============================================================
let gpsPrev = 'juego', gpsSel = 'asteroide';
const gcv = $('gps-cv'), gctx = gcv.getContext('2d');
function abrirGps() {
  gpsPrev = estado === 'dialogo' ? 'juego' : estado;
  estado = 'gps';
  gpsSel = mapa.paso === 1 ? lugarActual : (mapa.destino || mapa.vistos.find(id => id !== lugarActual) || lugarActual);
  $('gps').classList.remove('oculto');
  $('hud').classList.add('oculto'); $('cartel').classList.add('oculto'); $('pista').classList.add('oculto');
  $('gps-nombre').classList.add('oculto');
  pintarGps();
}
function cerrarGps() {
  $('gps').classList.add('oculto');
  $('gps-nombre').classList.add('oculto');
  estado = gpsPrev;
  if (estado === 'juego') $('hud').classList.remove('oculto');
  guardarPartida();
  if (mapa.listo && !mapa.felicitado) {
    mapa.felicitado = true;
    decir([
      ['robot', '¡Perfecto, michi! Ya sabes usar el mapa. Cuando despeguemos, la flecha amarilla apuntará al destino marcado.'],
      ['robot', `En pleno vuelo puedes abrir el mapa con ${usaTactil ? 'el botón II' : 'Esc'}. ¡Volvamos al asteroide hogar!`],
    ]);
  }
}
function textoTutorial() {
  if (mapa.paso === 1) return `Paso 1: este es el lugar donde estamos. Toca «Poner nombre» y bautiza este planeta.`;
  if (mapa.paso === 2) return `Paso 2: toca el ${nombreDe('asteroide')} en el mapa y pulsa «Marcar destino».`;
  if (mapa.paso === 3 && !mapa.felicitado) return '¡Aprendiste! El mapa está listo. Cierra el mapa y ve a despegar.';
  return '';
}
function pintarGps() {
  $('gps-sel').textContent = nombreDe(gpsSel) + (gpsSel === lugarActual && !vuelo ? ' (estamos aquí)' : '') + (mapa.destino === gpsSel ? ' · destino' : '');
  $('gps-texto').textContent = textoTutorial() || (mapa.destino ? `Destino: ${nombreDe(mapa.destino)}. La flecha amarilla te guía.` : 'Toca un lugar del mapa para elegirlo.');
  $('gps-destino').classList.toggle('no', gpsSel === lugarActual && !vuelo);
  dibujarMapaGps();
}
// el mapa: marco gris, fondo negro; solo se ve el espacio explorado, los lugares vistos y el camino de la nave
function dibujarMapaGps() {
  const w = gcv.width, h = gcv.height, c = gctx;
  c.fillStyle = '#000'; c.fillRect(0, 0, w, h);
  const celdas = mapa.revelado.map(k => k.split(',').map(Number));
  const xs = celdas.map(([i]) => i * CELDA_MAPA).concat(celdas.map(([i]) => (i + 1) * CELDA_MAPA));
  const ys = celdas.map(([, j]) => j * CELDA_MAPA).concat(celdas.map(([, j]) => (j + 1) * CELDA_MAPA));
  if (vuelo) { xs.push(vuelo.x); ys.push(vuelo.y); }
  let x0 = Math.min(...xs, 0), x1 = Math.max(...xs, 0), y0 = Math.min(...ys, 0), y1 = Math.max(...ys, 0);
  const m = 200; x0 -= m; x1 += m; y0 -= m; y1 += m;
  const s = Math.min((w - 16) / (x1 - x0), (h - 16) / (y1 - y0)) * gpsZoom.z; // zoom con dos dedos (o la rueda)
  const ox = w / 2 - (x0 + x1) / 2 * s + gpsZoom.px, oy = h / 2 - (y0 + y1) / 2 * s + gpsZoom.py;
  const P = (x, y) => [ox + x * s, oy + y * s];
  gpsEsc = { ox, oy, s };
  // espacio explorado: un poco menos oscuro, con estrellas
  const lado = Math.ceil(CELDA_MAPA * s) + 1;
  for (const [i, j] of celdas) {
    const [a, b] = P(i * CELDA_MAPA, j * CELDA_MAPA);
    c.fillStyle = '#0d1130'; c.fillRect(Math.floor(a), Math.floor(b), lado, lado);
    const rr = mulberry32((i * 7919 + j * 104729) | 0);
    c.fillStyle = '#5b6ee1';
    for (let k = 0; k < 2; k++) c.fillRect(Math.floor(a + rr() * lado), Math.floor(b + rr() * lado), 1, 1);
  }
  // camino recorrido
  c.fillStyle = '#29adff';
  for (const [x, y] of mapa.ruta) { const [a, b] = P(x, y); c.fillRect(Math.round(a), Math.round(b), 1, 1); }
  c.font = 'bold 7px sans-serif'; c.textAlign = 'center';
  for (const id of mapa.vistos) {
    const L = LUGARES[id], [a, b] = P(L.x, L.y), r = Math.max(4, L.r * s), visto = mapa.visitados.includes(id) || !!L.vecino;
    c.fillStyle = L.color; c.beginPath(); c.arc(a, b, r, 0, Math.PI * 2); c.fill();
    c.strokeStyle = '#1d2b53'; c.lineWidth = 1.5; c.stroke();
    if (id === 'verde') { c.fillStyle = '#29adff'; c.beginPath(); c.arc(a - r * 0.3, b - r * 0.2, r * 0.35, 0, Math.PI * 2); c.fill(); }
    if (mapa.destino === id) { c.strokeStyle = '#ffec27'; c.lineWidth = 1.5; c.beginPath(); c.arc(a, b, r + 4, 0, Math.PI * 2); c.stroke(); }
    if (gpsSel === id && Math.floor(tiempo * 3) % 2) { c.strokeStyle = '#fff'; c.lineWidth = 1; c.beginPath(); c.arc(a, b, r + 7, 0, Math.PI * 2); c.stroke(); }
    c.fillStyle = visto ? '#fff' : '#8a8fb0'; c.fillText(visto || mapa.nombres[id] ? nombreDe(id) : '?', a, b + r + 9);
  }
  // dónde está el michi
  const yo = vuelo ? [vuelo.x, vuelo.y] : [LUGARES[lugarActual].x, LUGARES[lugarActual].y - LUGARES[lugarActual].r];
  const [ya, yb] = P(yo[0], yo[1]);
  c.drawImage(SPR.quieto, Math.round(ya - 4), Math.round(yb - 10));
  // marco gris como en el dibujo
  c.strokeStyle = '#c2c3c7'; c.lineWidth = 6; c.strokeRect(3, 3, w - 6, h - 6);
}
let gpsEsc = { ox: 0, oy: 0, s: 1 };
// zoom y arrastre del mapa: dos dedos acercan o alejan, un dedo lo mueve, un toque elige un lugar
const gpsZoom = { z: 1, px: 0, py: 0 }, gpsDedos = new Map();
let gpsGesto = null;
const enGps = e => { const b = gcv.getBoundingClientRect(); return [(e.clientX - b.left) / b.width * gcv.width, (e.clientY - b.top) / b.height * gcv.height]; };
function zoomGpsEn(mx, my, f) {
  const z0 = gpsZoom.z, z1 = clamp(z0 * f, 1, 10), k = z1 / z0, w = gcv.width, h = gcv.height;
  gpsZoom.px = (mx - w / 2) - ((mx - w / 2) - gpsZoom.px) * k; gpsZoom.py = (my - h / 2) - ((my - h / 2) - gpsZoom.py) * k;
  gpsZoom.z = z1;
  if (z1 === 1) { gpsZoom.px = gpsZoom.py = 0; }
  dibujarMapaGps();
}
gcv.addEventListener('pointerdown', e => {
  e.preventDefault(); e.stopPropagation();
  try { gcv.setPointerCapture(e.pointerId); } catch (er) { /* nada */ }
  gpsDedos.set(e.pointerId, enGps(e));
  if (gpsDedos.size === 1) gpsGesto = { tipo: 'toque', ini: enGps(e), movio: false };
  else if (gpsDedos.size === 2) { const [a, b] = [...gpsDedos.values()]; gpsGesto = { tipo: 'pinza', d: Math.hypot(a[0] - b[0], a[1] - b[1]) || 1 }; }
});
gcv.addEventListener('pointermove', e => {
  if (!gpsDedos.has(e.pointerId) || !gpsGesto) return;
  const ant = gpsDedos.get(e.pointerId), p = enGps(e);
  gpsDedos.set(e.pointerId, p);
  if (gpsGesto.tipo === 'pinza' && gpsDedos.size >= 2) {
    const [a, b] = [...gpsDedos.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]) || 1;
    zoomGpsEn((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, d / gpsGesto.d); gpsGesto.d = d;
  } else if (gpsGesto.tipo === 'toque') {
    if (Math.hypot(p[0] - gpsGesto.ini[0], p[1] - gpsGesto.ini[1]) > 4) gpsGesto.movio = true;
    if (gpsGesto.movio && gpsZoom.z > 1) { gpsZoom.px += p[0] - ant[0]; gpsZoom.py += p[1] - ant[1]; dibujarMapaGps(); }
  }
});
const soltarGps = e => {
  if (!gpsDedos.has(e.pointerId)) return;
  const p = gpsDedos.get(e.pointerId);
  gpsDedos.delete(e.pointerId);
  if (gpsGesto && gpsGesto.tipo === 'toque' && !gpsGesto.movio && e.type === 'pointerup') elegirEnGps(p[0], p[1]);
  if (!gpsDedos.size) gpsGesto = null;
  else if (gpsGesto && gpsGesto.tipo === 'pinza') gpsGesto = { tipo: 'toque', ini: [...gpsDedos.values()][0], movio: true }; // queda un dedo: arrastra
};
gcv.addEventListener('pointerup', soltarGps);
gcv.addEventListener('pointercancel', soltarGps);
gcv.addEventListener('wheel', e => { e.preventDefault(); const [x, y] = enGps(e); zoomGpsEn(x, y, e.deltaY < 0 ? 1.25 : 0.8); }, { passive: false });
function elegirEnGps(x, y) {
  let mejor = null, dm = 40;
  for (const id of mapa.vistos) {
    const L = LUGARES[id], d = Math.hypot(gpsEsc.ox + L.x * gpsEsc.s - x, gpsEsc.oy + L.y * gpsEsc.s - y);
    if (d < dm) { dm = d; mejor = id; }
  }
  if (mejor) { gpsSel = mejor; SFX.bip(); pintarGps(); }
}
function marcarDestino() {
  if (gpsSel === lugarActual && !vuelo) { SFX.no(); $('gps-texto').textContent = 'Ya estamos aquí. Elige otro lugar.'; return; }
  mapa.destino = gpsSel; SFX.comprar();
  if (mapa.paso === 2 && gpsSel === 'asteroide') { mapa.paso = 3; mapa.listo = true; }
  pintarGps(); guardarPartida();
}
function pedirNombre() {
  $('gps-nombre-de').textContent = LUGARES[gpsSel].nombre0;
  $('gps-input').value = mapa.nombres[gpsSel] || '';
  $('gps-nombre').classList.remove('oculto');
  setTimeout(() => $('gps-input').focus(), 50);
}
function confirmarNombre() {
  const t = $('gps-input').value.trim().slice(0, 18);
  if (t) mapa.nombres[gpsSel] = t;
  $('gps-input').blur();
  $('gps-nombre').classList.add('oculto');
  if (t) SFX.comprar();
  if (mapa.paso === 1 && t && gpsSel === lugarActual) { mapa.paso = 2; gpsSel = 'asteroide'; }
  pintarGps(); guardarPartida();
}
const clic = (id, f) => $(id).addEventListener('click', e => { e.stopPropagation(); f(); });
clic('gps-destino', marcarDestino);
clic('gps-nombre-b', pedirNombre);
clic('gps-cerrar', cerrarGps);
clic('gps-ok', confirmarNombre);
$('gps-input').addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') confirmarNombre(); });
$('gps-input').addEventListener('keyup', e => e.stopPropagation());
function actualizarGps() {
  if (!$('gps-nombre').classList.contains('oculto')) return; // escribiendo un nombre
  if (Math.floor(tiempo * 3) !== Math.floor((tiempo - 1 / 60) * 3)) dibujarMapaGps(); // parpadeo de la selección
  const ids = mapa.vistos;
  if (pulsado.abajo || pulsado.arriba || (Math.abs(ent.x) > 0.6 && !gpsMovido)) {
    const d = (pulsado.arriba || ent.x < 0) ? -1 : 1;
    gpsSel = ids[(ids.indexOf(gpsSel) + d + ids.length) % ids.length]; SFX.bip(); pintarGps();
  }
  gpsMovido = Math.abs(ent.x) > 0.6;
  if (pulsado.a) marcarDestino();
  else if (pulsado.b || pulsado.pausa) cerrarGps();
}
let gpsMovido = false;

// ============================================================
//  VIAJE LIBRE ENTRE LUGARES CONOCIDOS (con el mapa listo)
// ============================================================
function hacerAsteroideLejano(r) {
  const n = r * 2 + 6, c = document.createElement('canvas');
  c.width = c.height = n;
  const x = c.getContext('2d'), m = n / 2, rng = mulberry32(3);
  x.fillStyle = '#6b3f24'; x.beginPath(); x.arc(m, m, r, 0, Math.PI * 2); x.fill();
  x.fillStyle = '#8f553b'; x.beginPath(); x.arc(m, m, r - 3, 0, Math.PI * 2); x.fill();
  for (let k = 0; k < 26; k++) {
    const a = rng() * Math.PI * 2, d = rng() * (r - 18), rr = 3 + rng() * 9;
    x.fillStyle = '#a56a4c'; x.beginPath(); x.arc(m + Math.cos(a) * d + 1, m + Math.sin(a) * d + 1, rr + 1, 0, Math.PI * 2); x.fill();
    x.fillStyle = '#7a4630'; x.beginPath(); x.arc(m + Math.cos(a) * d, m + Math.sin(a) * d, rr, 0, Math.PI * 2); x.fill();
  }
  return c;
}
function hacerCampo() {
  const rng = mulberry32((Math.random() * 1e9) | 0), ast = [];
  for (let i = 0; i < 35; i++) {
    const r = 4 + rng() * 11;
    ast.push({ x: 420 + rng() * 2000, y: -580 + rng() * 680, r, vx: (rng() - 0.5) * 14, vy: (rng() - 0.5) * 14, cv: hacerAsteroide(r, rng) });
  }
  return ast;
}
function liberarTerreno() {
  anotarCambios(); // el planeta recuerda lo que le hiciste (regen.js)
  comidasSueltas = []; humos = []; cucas = []; balasCuca = []; huevos = [];
  W = H = N = 0;
  T = new Uint8Array(0); vis = new Uint8Array(0); dentro = new Uint8Array(0); ruido = new Uint8Array(0);
  colExtra = new Uint32Array(0); bid = new Int16Array(0);
  rocas = []; andamios = []; ramas = []; arboles = []; peces = []; pepitas = [];
  terrenoCargado = false; terrenoDe = null; PLANO = false;
}
// genera el terreno de un lugar al acercarse (y suelta el anterior)
function cargarLugar(id) {
  if (terrenoDe === id) return;
  if (terrenoCargado) liberarTerreno();
  naveCaida = null;
  if (id === 'verde') generarMundo2(semillas.verde);
  else if (id === 'asteroide') { MUNDO = 1; generarMundo(semillas.asteroide); }
  else generarPlanetaAleatorio(LUGARES[id]);
  terreno = { x: LUGARES[id].x, y: LUGARES[id].y }; terrenoCargado = true; terrenoDe = id;
  prepararCucas(id); // (cucas.js)
  restaurarCambios(id); // hoyos y minerales sacados siguen ahí, salvo con una torreta encendida (regen.js)
}
// la nave estacionada en (lx, ly) con el Make-o-matic y su panel al lado
function estacionarNave(lx, ly, cara) {
  const a = anguloDe(lx, ly);
  if (MUNDO === 1) { // la nave ya no está enterrada: su hueco vuelve a ser tierra
    for (let i = 0; i < N; i++) if (T[i] === NAVE) { T[i] = TIERRA; pintar(i); }
  }
  naveCaida = { x: lx, y: ly, cara: cara || 1, parada: true };
  nave.descubierta = true; nave.reparada = 2;
  let lado = -1;
  const k = 1 / R; // separaciones en píxeles de superficie (la nave mide 68 de ancho)
  if (MUNDO === 1) { const pr = superficie(a - 46 * k); if (Math.hypot(pr[0] - mesa.x, pr[1] - mesa.y) < 45) lado = 1; }
  const pr = superficie(a + lado * 46 * k), pp = superficie(a + lado * 54 * k);
  robot.x = pr[0]; robot.y = pr[1]; robot.panel = pp;
  if (MUNDO === 2) { const pc = superficie(a - lado * 44 * k); casa.x = pc[0]; casa.y = pc[1]; }
}
function ponerGatoJuntoANave() {
  const a = anguloDe(naveCaida.x, naveCaida.y), lado = robot.x && anguloDe(robot.x, robot.y) > a ? -1 : 1;
  const p = superficie(a + lado * 40 / R), up = arribaLocal(p[0], p[1]);
  gato.x = p[0] + up[0] * 3; gato.y = p[1] + up[1] * 3;
  gato.vx = gato.vy = gato.vt = gato.vu = 0; gato.vivo = true; gato.visible = true;
}

function iniciarVueloLibre() {
  recentrarGiro(); // (giro.js)
  mapa.ruta = []; // el mapa muestra solo el último recorrido
  const origen = lugarActual, O = LUGARES[origen];
  const lx = naveCaida ? naveCaida.x : nave.x0 + nave.w / 2, ly = naveCaida ? naveCaida.y : nave.y0 + nave.h / 2;
  const up = arribaLocal(lx, ly), g = aEspacio(lx + up[0] * 8, ly + up[1] * 8), cam = aEspacio(camara.x, camara.y), upE = arribaEspacio(lx, ly);
  camara.x = cam[0]; camara.y = cam[1];
  camara.ang = Math.atan2(upE[0], -upE[1]); // la cámara ya mira con el suelo abajo: no gira al despegar
  if (PLANO) discoSucio = true; // desde el espacio se ve lo que cavaste
  if (MUNDO === 1 && !naveCaida) for (let i = 0; i < N; i++) if (T[i] === NAVE) quitarCelda(i);
  vuelo = {
    libre: true, origen, x: g[0], y: g[1], vx: 0, vy: 0, ang: Math.atan2(upE[1], upE[0]), energia: Math.min(100, nave.carga), fase: 'salida', t: 0, giro: 0,
    balas: [], ast: hacerCampo(), part: [], tDisparo: 0, golpes: 0, casco: 100,
  };
  naveCaida = null;
  gato.visible = false;
  $('hud').classList.add('oculto');
  $('hud-vuelo').classList.remove('oculto');
  $('pista').classList.add('oculto'); $('cartel').classList.add('oculto');
  etiquetasBotones('vuelo');
  estado = 'vuelo';
  SFX.motor();
  aviso(mapa.destino ? `Rumbo a ${nombreDe(mapa.destino)}: ¡sigue la flecha!` : `¡Despegue! Marca un destino en el mapa (${usaTactil ? 'II' : 'Esc'})`, 3.5);
}

function actualizarVueloLibre(dt) {
  const v = vuelo;
  v.t += dt; v.tDisparo -= dt;
  const dir = [Math.cos(v.ang), Math.sin(v.ang)];
  const fuego = (k = 0.8) => {
    v.tFuego = tiempo; // la turbina brilla (cosmos.js)
    if (Math.random() < k) chispa(v.x - dir[0] * 16 + (Math.random() - 0.5) * 4, v.y - dir[1] * 16 + (Math.random() - 0.5) * 4,
      v.vx * 0.5 - dir[0] * 60 + (Math.random() - 0.5) * 20, v.vy * 0.5 - dir[1] * 60 + (Math.random() - 0.5) * 20,
      ['#ffec27', '#ffa300', '#ff004d'][Math.floor(Math.random() * 3)], 0.35);
  };
  // el lugar más cercano
  let cerca = null, dCerca = 1e9;
  for (const id in LUGARES) { const L = LUGARES[id], d = Math.hypot(v.x - L.x, v.y - L.y) - L.r; if (d < dCerca) { dCerca = d; cerca = id; } }
  const Lc = LUGARES[cerca], upC = [(v.x - Lc.x) / (dCerca + Lc.r), (v.y - Lc.y) / (dCerca + Lc.r)];
  if (v.fase === 'salida') {
    // la nave se eleva sola desde el suelo
    const O = LUGARES[v.origen], d = Math.hypot(v.x - O.x, v.y - O.y), u = [(v.x - O.x) / d, (v.y - O.y) / d];
    const sp = Math.min(70, 15 + v.t * 40);
    v.vx = u[0] * sp; v.vy = u[1] * sp;
    v.x += v.vx * dt; v.y += v.vy * dt;
    fuego(1);
    if (d > O.r + 45) v.fase = 'volar';
  } else if (v.fase === 'volar') {
    registrarRuta(v.x, v.y);
    if (v.rescate) pilotoRescate(v, dt, Lc); // tras chocar con las ratas, el Make-o-matic pilotea (ratas.js)
    else {
      v.ang += clamp(Math.abs(ent.x) > 0.15 ? ent.x : ent.x + giroVolante(), -1, 1) * 3.2 * dt; // también con el giroscopio (giro.js)
      // la energía solo se gasta con los propulsores encendidos
      if (ent.a && v.energia > 0) { v.vx += dir[0] * 120 * dt; v.vy += dir[1] * 120 * dt; fuego(); v.energia -= 6 * dt; }
    }
    if (v.energia <= 0 && !v.rescate) {
      // sin energía lejos de todo: la nave queda varada hasta que el panel solar la cargue (ratas.js)
      if (dCerca > 150) { pedirVarado(v, 'sinEnergia'); return; }
      if (!v.avisoSin) { v.avisoSin = true; aviso('¡Sin energía! El panel solar da una reserva mínima para aterrizar', 3); SFX.no(); }
      v.energia = Math.min(3, Math.max(0, v.energia) + 0.4 * dt);
    }
    if (ent.b && !v.rescate) { const f = Math.max(0, 1 - 3 * dt); v.vx *= f; v.vy *= f; }
    // frenar hasta quedar quieto lejos de todo: la nave se detiene igual que cuando se acaba la batería
    if (ent.b && !v.rescate && !v.remolque && dCerca > 150 && Math.hypot(v.vx, v.vy) < 4 && !(v.barcos || []).some(b => b.arpon)) {
      v.tFreno = (v.tFreno || 0) + dt;
      if (v.tFreno > 0.8) { v.tFreno = 0; pedirVarado(v, 'frenado'); return; }
    } else v.tFreno = 0;
    if (ent.usar && v.tDisparo <= 0 && v.energia > 1.5) {
      v.tDisparo = 0.22; v.energia -= 1.5;
      v.balas.push({ x: v.x + dir[0] * 34, y: v.y + dir[1] * 34, vx: dir[0] * 240 + v.vx, vy: dir[1] * 240 + v.vy, t: 1.3 });
      tono(900, 0.06, 'square', 0.04, 300);
    }
    const sp = Math.hypot(v.vx, v.vy);
    if (sp > 130) { v.vx *= 130 / sp; v.vy *= 130 / sp; }
    v.vx *= 1 - 0.12 * dt; v.vy *= 1 - 0.12 * dt;
    v.x += v.vx * dt; v.y += v.vy * dt;
    // el terreno del lugar cercano se genera al acercarse
    if (dCerca < 900 && terrenoDe !== cerca) cargarLugar(cerca);
    else if (terrenoCargado && dCerca > 1100) liberarTerreno();
    // al llegar a un lugar, la nave aterriza sola
    if (dCerca < 30 && terrenoDe === cerca && v.t > 2) {
      const [lx, ly] = aLocal(v.x, v.y), p = superficie(anguloLibre(anguloDe(lx, ly))), up = arribaEspacio(p[0], p[1]), upL = arribaLocal(p[0], p[1]);
      const rUp = Math.atan2(up[0], -up[1]);
      const cara = Math.cos(v.ang - camara.ang) < 0 ? -1 : 1;
      v.fase = 'aterrizaje'; v.t3 = 0; v.x0 = v.x; v.y0 = v.y; v.a0 = v.ang;
      const conAire = !!(LUGARES[cerca].atm || cerca === 'verde');
      v.dest = { id: cerca, lx: p[0], ly: p[1], cara, angF: cara < 0 ? rUp + Math.PI : rUp, T: 3.5, aire: conAire }; // con atmósfera: se entra de a poco, entre nubes (cosmos.js)
      const c = aEspacio(p[0] + upL[0] * 8, p[1] + upL[1] * 8); v.xf = c[0]; v.yf = c[1];
      const nom = mapa.nombres[cerca] || LUGARES[cerca].nombre0;
      aviso(conAire ? `Entrando en la atmósfera: ${nom}...` : `Aterrizando: ${nom}...`, 2.5);
    }
    if (dCerca < 14) { // no se atraviesan los planetas
      v.x = Lc.x + upC[0] * (Lc.r + 14); v.y = Lc.y + upC[1] * (Lc.r + 14);
      const vn = v.vx * upC[0] + v.vy * upC[1];
      if (vn < 0) { v.vx -= vn * upC[0] * 1.5; v.vy -= vn * upC[1] * 1.5; }
    }
  } else if (v.fase === 'nivelar') {
    // antes de quedar quieta, la nave se endereza y frena: después solo se acerca la cámara (ratas.js)
    const obj = Math.cos(v.ang) >= 0 ? 0 : Math.PI, da = ((obj - v.ang + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
    v.ang += clamp(da, -2.5 * dt, 2.5 * dt);
    const f = Math.max(0, 1 - 3 * dt); v.vx *= f; v.vy *= f;
    v.x += v.vx * dt; v.y += v.vy * dt;
    v.tNivel = (v.tNivel || 0) + dt;
    if ((Math.abs(da) < 0.02 && Math.hypot(v.vx, v.vy) < 5) || v.tNivel > 2.5) { v.ang = obj; const q = v.varar; v.varar = null; v.tNivel = 0; if (q.barco) v.barcos = v.barcos.filter(o => o !== q.barco); vararNave(q.tipo, q.barco); return; }
  } else if (v.fase === 'aterrizaje') {
    v.t3 += dt;
    const k = Math.min(1, v.t3 / (v.dest.T || 3)), e = k * k * (3 - 2 * k);
    v.x = lerp(v.x0, v.xf, e); v.y = lerp(v.y0, v.yf, e);
    const da = ((v.dest.angF - v.a0 + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
    v.ang = v.a0 + da * e;
    if (Math.random() < 0.7) chispa(v.x, v.y + 4, (Math.random() - 0.5) * 30, (Math.random() - 0.5) * 30, '#c2c3c7', 0.5);
    if (k >= 1) { aterrizarEnLugar(); return; }
  }
  actualizarBarcosVuelo(v, dt);
  if (!vuelo) return; // nos abordaron las ratas (ratas.js)
  actualizarFlotantes(v, dt, true); // nos abordaron las ratas (ratas.js)
  actualizarCampo(v, dt);
  // cámara
  const k = Math.min(1, dt * 8);
  camara.x = lerp(camara.x, v.x, k); camara.y = lerp(camara.y, v.y, k);
  // al aterrizar y despegar la cámara se acerca muchísimo a la nave: el planeta pasa de redondo a plano sin que se note
  // al aterrizar la cámara llega al zoom del suelo y al despegar vuelve al del espacio (sin trucos: cerca se ve el mundo plano)
  const zObj = v.fase === 'aterrizaje' ? ZOOM : v.fase === 'salida' ? lerp(ZOOM, 1.3, clamp((v.t - 0.6) / 2.5, 0, 1)) : 1.3;
  camara.z = lerp(camara.z, zObj, Math.min(1, dt * (v.fase === 'aterrizaje' ? 3 : 1.5)));
  girarCamara(dt, dCerca < 260 ? Math.atan2(upC[0], -upC[1]) : giroOn && v.fase === 'volar' ? v.ang : 0, giroOn && dCerca >= 260 ? 5 : 2); // con giroscopio la nave queda fija y gira el fondo
}

function aterrizarEnLugar() {
  const vuelo0 = vuelo, d = vuelo.dest;
  vuelo = null;
  $('hud-vuelo').classList.add('oculto');
  const c = aLocal(camara.x, camara.y); camara.x = c[0]; camara.y = c[1];
  if (PLANO) camara.ang = 0; // en el mundo plano, arriba es arriba
  SFX.golpe(); camara.temblor = 0.3;
  const energia = vuelo0.energia;
  estacionarNave(d.lx, d.ly, d.cara);
  if ((vuelo0.rescate && !vuelo0.remolque) || vuelo0.casco <= 0) { nave.reparada = 0; nave.rotaLibre = true; } // con el casco roto (aunque nos remolquen) // la nave llegó destrozada
  nave.carga = Math.max(0, energia); // al llegar, el panel solar vuelve a cargar la batería
  ponerGatoJuntoANave();
  particulas = []; bombas = []; despegue = null;
  $('hud').classList.remove('oculto');
  etiquetasBotones('juego');
  estado = 'juego';
  const primera = !mapa.visitados.includes(d.id);
  llegarA(d.id);
  if (d.id === 'asteroide' && !mapa.volvio) {
    mapa.volvio = true; guardarPartida();
    decir([
      ['michi', `¡Volvimos a casa! ¡Mi ${nombreDe('asteroide')}!`],
      ['robot', 'El GPS registró todo el camino. Ahora podemos viajar entre los lugares que conocemos.'],
      ['robot', 'Marca un destino en el mapa y sigue la flecha amarilla. ¡Hay muchos planetas por descubrir!'],
    ]);
  } else if (vuelo0.remolque) {
    decir([
      ['robot', `El comerciante nos dejó en ${nombreDe(d.id)}. ¡Qué amable! (y qué caro...)`],
      ['robot', `Sin alas no podemos volar. Tráeme ${COSTE_ALAS} de hierro y fabrico alas nuevas.`],
      ...(nave.rotaLibre ? [['robot', 'Y el casco sigue roto: también necesito 6 minerales de cualquier tipo para repararlo.']] : []),
    ]);
  } else if (vuelo0.milagro) { // salvamento de emergencia: se aclara el blanco y el Make-o-matic cuenta
    fundido.objetivo = 0; fundido.vel = 0.7;
    setTimeout(() => decir([
      ['robot', `¡Bip... bup! ¿Michi? ¿Estás bien? ¡Nos salvamos de milagro!`],
      ['robot', `Logré un aterrizaje de emergencia en ${nombreDe(d.id)}, pero la nave quedó destrozada.`],
      ['robot', 'Tráeme 6 minerales de cualquier tipo y los transmuto en piezas nuevas.'],
    ]), 1500);
  } else if (vuelo0.rescate) {
    decir([
      ['robot', `Aterrizamos en ${nombreDe(d.id)}. La nave quedó destrozada por el choque.`],
      ['robot', 'Tráeme 6 minerales de cualquier tipo y los transmuto en piezas nuevas.'],
    ]);
  } else aviso(primera ? `¡Llegamos a un lugar nuevo: ${nombreDe(d.id)}!` : `Llegamos a ${nombreDe(d.id)}`, 3);
}

const imgsLejanas = {};
function dibujarVueloLibre() {
  const v = vuelo, z = camara.z;
  if (vistaPlana(v)) { dibujarVueloPlano(v); return; } // cerca del suelo: el planeta desenrollado (cosmos.js)
  dibujarFondo(1);
  if (sucio && terrenoCargado) { mctx.putImageData(imgMundo, 0, 0); sucio = false; }
  let tx = 0, ty = 0;
  if (camara.temblor > 0) { camara.temblor -= 1 / 60; tx = (Math.random() - 0.5) * 4; ty = (Math.random() - 0.5) * 4; }
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.translate(VW / 2 + tx, VH / 2 + ty);
  ctx.scale(z, z);
  ctx.rotate(-camara.ang);
  ctx.translate(-camara.x, -camara.y);
  for (const id in LUGARES) {
    const L = LUGARES[id], d = Math.hypot(v.x - L.x, v.y - L.y) - L.r;
    if (d > 700) continue; // fuera de la pantalla
    if (!imgsLejanas[id]) imgsLejanas[id] = hacerImagenLejana(L);
    const im = imgsLejanas[id];
    ctx.drawImage(im, L.x - im.width / 2, L.y - im.height / 2);
    // de cerca se ve el terreno de verdad
    if (terrenoCargado && terrenoDe === id) {
      const a = 1 - clamp((d - 30) / 220, 0, 1);
      if (a > 0) { ctx.save(); ctx.globalAlpha = a; dibujarTerrenoEspacio(); ctx.restore(); }
    }
  }
  for (const a of v.ast) ctx.drawImage(a.cv, Math.round(a.x - a.cv.width / 2), Math.round(a.y - a.cv.height / 2));
  for (const b of v.balas) {
    ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(Math.atan2(b.vy, b.vx));
    ctx.fillStyle = '#ff004d'; ctx.fillRect(-5, -1, 7, 3);
    ctx.fillStyle = '#ffec27'; ctx.fillRect(-3, -0.5, 6, 2);
    ctx.restore();
  }
  for (const p of v.part) { ctx.globalAlpha = clamp(p.t / p.t0 * 1.5, 0, 1); ctx.fillStyle = p.c; ctx.fillRect(Math.round(p.x), Math.round(p.y), 1, 1); }
  ctx.globalAlpha = 1;
  dibujarBarcosVuelo(v);
  dibujarFlotantes(v); // (espacio.js)
  dibujarNaveConTripulacion(v.x, v.y, v.ang, v.giro);
  halosEspacio(v); // luces de la turbina, disparos y explosiones (cosmos.js)
  if (mapa.destino && v.fase === 'volar' && Math.floor(tiempo * 3) % 3) {
    const D = LUGARES[mapa.destino];
    dibujarFlecha(v.x, v.y, Math.atan2(D.y - v.y, D.x - v.x));
  }
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  if (v.fase !== 'aterrizaje') dibujarMinimapa(v); // (cosmos.js)
}

// ============================================================
//  GUARDAR Y CONTINUAR LA PARTIDA
// ============================================================
function guardarPartida() {
  if (lugarActual !== 'verde' && !mapa.listo) return; // el primer capítulo no se guarda
  if (vuelo || estado === 'portada' || MUNDO === 3) return; // varados en el espacio no se guarda
  anotarCambios();
  const d = {
    v: 2, lugar: lugarActual, semillas, mapa, comioPez,
    inv: Object.assign({}, inv, { bolsa: undefined }),
    nave: { reparada: nave.reparada, rotaLibre: !!nave.rotaLibre, sinAlas: !!nave.sinAlas, carga: Math.floor(nave.carga), parada: !!(naveCaida && naveCaida.parada), x: naveCaida && naveCaida.x, y: naveCaida && naveCaida.y, cara: naveCaida && naveCaida.cara },
  };
  try {
    const j = JSON.stringify(d);
    localStorage.setItem('am_partida', j); localStorage.setItem('am_capitulo', '2');
    if (!cucasVivasEn(lugarActual)) localStorage.setItem('am_punto', j); // el último planeta seguro (cucas.js)
  } catch (e) { /* sin almacenamiento */ }
}
// el universo de la partida guardada (las partidas antiguas reciben uno nuevo)
function prepararUniverso(sem) {
  LUGARES = generarUniverso(sem.universo);
  for (const k in imgsLejanas) delete imgsLejanas[k];
  reveladoSet = new Set(mapa.revelado);
  if (!mapa.revelado.length) { for (const [x, y] of mapa.ruta) revelarMapa(x, y); for (const id of mapa.visitados) revelarMapa(LUGARES[id].x, LUGARES[id].y); }
  for (const id of mapa.visitados) if (!mapa.vistos.includes(id)) mapa.vistos.push(id);
}
function nombreGuardado(d) {
  if (d.mapa && d.mapa.nombres && d.mapa.nombres[d.lugar]) return d.mapa.nombres[d.lugar];
  const U = d.semillas && d.semillas.universo ? generarUniverso(d.semillas.universo) : universoBase();
  return U[d.lugar] ? U[d.lugar].nombre0 : 'Planeta verde';
}
function leerPartida() { try { return JSON.parse(localStorage.getItem('am_partida') || 'null'); } catch (e) { return null; } }
function borrarPartida() { try { localStorage.removeItem('am_punto'); localStorage.removeItem('am_partida'); localStorage.removeItem('am_capitulo'); } catch (e) { /* nada */ } }
setInterval(() => { if (estado === 'juego') guardarPartida(); }, 15000);

function continuarPartida(d) {
  mapa = Object.assign(mapaNuevo(), d.mapa || {});
  actualizarEscaleras(mapa); // (construccion.js)
  semillas = Object.assign({}, semillas, d.semillas || {});
  prepararUniverso(semillas);
  lugarActual = d.lugar || 'verde';
  vuelo = null; despegue = null; particulas = []; bombas = [];
  if (!estrellas.length) { const rng = mulberry32(42); for (let i = 0; i < 90; i++) estrellas.push([rng() * 400, rng() * 260, rng() < 0.15 ? 2 : 1, rng()]); }
  if (terrenoCargado) liberarTerreno();
  cargarLugar(lugarActual);
  if (d.nave && d.nave.parada) {
    let nx = d.nave.x, ny = d.nave.y;
    if (!(d.v >= 2) && PLANO) { // partidas guardadas antes de desenrollar los planetas: el punto venía en el mundo redondo
      const c0 = Math.ceil(R * 2 + 60) / 2;
      [nx, ny] = superficie(Math.atan2(ny - c0, nx - c0));
    }
    estacionarNave(nx, ny, d.nave.cara);
  }
  nave.descubierta = true;
  if (d.nave) { nave.reparada = d.nave.reparada; nave.carga = d.nave.carga; nave.rotaLibre = !!d.nave.rotaLibre; nave.sinAlas = !!d.nave.sinAlas; }
  Object.assign(inv, { madera: 0, metal: 0, vidrio: 0, pigmentos: {}, tablasOk: false, muebles: [] }, d.inv || {});
  if (!inv.tablasOk) { inv.ramas = (inv.ramas || 0) + (inv.madera || 0); inv.madera = 0; inv.tablasOk = true; } // la madera de los naufragios ahora son tablas
  inv.bolsa = { hierro: 0, polvora: 0, carbon: 0, hojas: 0, cristal: 0, oro: 0 };
  varado = null; ratas = []; pepitas = [];
  inv.pxHierro = inv.pxPolvora = inv.pxCarbon = inv.pxHojas = 0;
  comioPez = !!d.comioPez;
  corteT = 1;
  if (naveCaida && naveCaida.parada) ponerGatoJuntoANave(); else aparecerEnCasa();
  camara.x = gato.x; camara.y = gato.y; camara.z = ZOOM;
  const up = arribaLocal(gato.x, gato.y); camara.ang = Math.atan2(up[0], -up[1]);
  $('hud').classList.remove('oculto'); $('hud-vuelo').classList.add('oculto');
  etiquetasBotones('juego');
  estado = 'juego';
  aviso(`Seguimos en ${nombreDe(lugarActual)}`, 2.5);
}

// para las pruebas automáticas
if (window.AM) Object.assign(window.AM, { LUG: () => LUGARES, abrirGps, cargarLugar, mapa: () => mapa, generarPlanetaAleatorio });
