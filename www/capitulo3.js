'use strict';
// ============================================================
//  CAPÍTULO 3: el mapa GPS, viajar entre lugares conocidos y guardar la partida
// ============================================================

// Los lugares del universo, en coordenadas del espacio (el asteroide hogar está en 0, 0)
const LUGARES = {
  asteroide: { x: 0, y: 0, r: 155, color: '#8f553b', nombre0: 'Asteroide hogar' },
  verde: { x: PLANETA2.x, y: PLANETA2.y, r: PLANETA2.r, color: '#2fbf4a', nombre0: 'Planeta verde' },
};
const MUNDO_DE = { asteroide: 1, verde: 2 };

function mapaNuevo() {
  return { gps: false, listo: false, paso: 0, felicitado: false, volvio: false, destino: null, nombres: {}, visitados: ['asteroide'], ruta: [] };
}
let mapa = mapaNuevo();
let lugarActual = 'asteroide';
let semillas = { asteroide: (Math.random() * 1e9) | 0, verde: (Math.random() * 1e9) | 0 };
const nombreDe = id => mapa.nombres[id] || LUGARES[id].nombre0;

function reiniciarMapa() {
  mapa = mapaNuevo(); lugarActual = 'asteroide';
  semillas = { asteroide: (Math.random() * 1e9) | 0, verde: (Math.random() * 1e9) | 0 };
}
// el GPS va registrando el camino de la nave
function registrarRuta(x, y) {
  const r = mapa.ruta, u = r[r.length - 1];
  if (!u || Math.hypot(u[0] - x, u[1] - y) > 40) { r.push([Math.round(x), Math.round(y)]); if (r.length > 600) r.splice(0, r.length - 600); }
}
function llegarA(id) {
  lugarActual = id;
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
    ops.push({ n: 'Mejorar la nave: GPS', coste: `50 hojas (tienes ${inv.hojas || 0})`, ok: () => (inv.hojas || 0) >= 50,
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
  gpsSel = mapa.paso === 1 ? lugarActual : (mapa.destino || mapa.visitados.find(id => id !== lugarActual) || lugarActual);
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
  if (mapa.paso === 3) return '¡Aprendiste! El mapa está listo. Cierra el mapa y ve a despegar.';
  return '';
}
function pintarGps() {
  $('gps-sel').textContent = nombreDe(gpsSel) + (gpsSel === lugarActual && !vuelo ? ' (estamos aquí)' : '') + (mapa.destino === gpsSel ? ' · destino' : '');
  $('gps-texto').textContent = textoTutorial() || (mapa.destino ? `Destino: ${nombreDe(mapa.destino)}. La flecha amarilla te guía.` : 'Toca un lugar del mapa para elegirlo.');
  $('gps-destino').classList.toggle('no', gpsSel === lugarActual && !vuelo);
  dibujarMapaGps();
}
// el mapa: marco gris, fondo negro, los lugares visitados y el camino de la nave
function dibujarMapaGps() {
  const w = gcv.width, h = gcv.height, c = gctx;
  c.fillStyle = '#000'; c.fillRect(0, 0, w, h);
  const rng = mulberry32(5);
  c.fillStyle = '#3a3f6b';
  for (let k = 0; k < 60; k++) c.fillRect((rng() * w) | 0, (rng() * h) | 0, 1, 1);
  const pts = mapa.visitados.map(id => LUGARES[id]);
  const extra = vuelo ? [[vuelo.x, vuelo.y]] : [];
  const xs = pts.map(p => p.x).concat(extra.map(p => p[0])), ys = pts.map(p => p.y).concat(extra.map(p => p[1]));
  let x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  const m = 600; x0 -= m; x1 += m; y0 -= m; y1 += m;
  const s = Math.min((w - 20) / (x1 - x0), (h - 20) / (y1 - y0));
  const ox = w / 2 - (x0 + x1) / 2 * s, oy = h / 2 - (y0 + y1) / 2 * s;
  const P = (x, y) => [ox + x * s, oy + y * s];
  gpsEsc = { ox, oy, s };
  // camino recorrido
  c.fillStyle = '#29adff';
  for (const [x, y] of mapa.ruta) { const [a, b] = P(x, y); c.fillRect(Math.round(a), Math.round(b), 1, 1); }
  if (mapa.ruta.length < 2 && pts.length > 1) { // sin camino guardado: línea entre lugares
    c.strokeStyle = '#29adff'; c.setLineDash([2, 2]); c.beginPath();
    pts.forEach((p, i) => { const [a, b] = P(p.x, p.y); i ? c.lineTo(a, b) : c.moveTo(a, b); }); c.stroke(); c.setLineDash([]);
  }
  c.font = 'bold 7px sans-serif'; c.textAlign = 'center';
  for (const id of mapa.visitados) {
    const L = LUGARES[id], [a, b] = P(L.x, L.y), r = Math.max(5, L.r * s);
    c.fillStyle = L.color; c.beginPath(); c.arc(a, b, r, 0, Math.PI * 2); c.fill();
    c.strokeStyle = '#1d2b53'; c.lineWidth = 1.5; c.stroke();
    if (id === 'verde') { c.fillStyle = '#29adff'; c.beginPath(); c.arc(a - r * 0.3, b - r * 0.2, r * 0.35, 0, Math.PI * 2); c.fill(); }
    if (mapa.destino === id) { c.strokeStyle = '#ffec27'; c.lineWidth = 1.5; c.beginPath(); c.arc(a, b, r + 4, 0, Math.PI * 2); c.stroke(); }
    if (gpsSel === id && Math.floor(tiempo * 3) % 2) { c.strokeStyle = '#fff'; c.lineWidth = 1; c.beginPath(); c.arc(a, b, r + 7, 0, Math.PI * 2); c.stroke(); }
    c.fillStyle = '#fff'; c.fillText(nombreDe(id), a, b + r + 10);
  }
  // dónde está el michi
  const yo = vuelo ? [vuelo.x, vuelo.y] : [LUGARES[lugarActual].x, LUGARES[lugarActual].y - LUGARES[lugarActual].r];
  const [ya, yb] = P(yo[0], yo[1]);
  c.drawImage(SPR.quieto, Math.round(ya - 4), Math.round(yb - 10));
  // marco gris como en el dibujo
  c.strokeStyle = '#c2c3c7'; c.lineWidth = 6; c.strokeRect(3, 3, w - 6, h - 6);
}
let gpsEsc = { ox: 0, oy: 0, s: 1 };
gcv.addEventListener('pointerdown', e => {
  e.preventDefault(); e.stopPropagation();
  const b = gcv.getBoundingClientRect(), x = (e.clientX - b.left) / b.width * gcv.width, y = (e.clientY - b.top) / b.height * gcv.height;
  let mejor = null, dm = 40;
  for (const id of mapa.visitados) {
    const L = LUGARES[id], d = Math.hypot(gpsEsc.ox + L.x * gpsEsc.s - x, gpsEsc.oy + L.y * gpsEsc.s - y);
    if (d < dm) { dm = d; mejor = id; }
  }
  if (mejor) { gpsSel = mejor; SFX.bip(); pintarGps(); }
});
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
  const ids = mapa.visitados;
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
  for (let i = 0; i < 80; i++) {
    const r = 4 + rng() * 11;
    ast.push({ x: 420 + rng() * 2000, y: -580 + rng() * 680, r, vx: (rng() - 0.5) * 14, vy: (rng() - 0.5) * 14, cv: hacerAsteroide(r, rng) });
  }
  return ast;
}
function liberarTerreno() {
  W = H = N = 0;
  T = new Uint8Array(0); vis = new Uint8Array(0); dentro = new Uint8Array(0); ruido = new Uint8Array(0);
  colExtra = new Uint32Array(0); bid = new Int16Array(0);
  rocas = []; andamios = []; ramas = []; arboles = []; peces = [];
  terrenoCargado = false; terrenoDe = null;
}
// genera el terreno de un lugar al acercarse (y suelta el anterior)
function cargarLugar(id) {
  if (terrenoDe === id) return;
  if (terrenoCargado) liberarTerreno();
  naveCaida = null;
  if (id === 'verde') generarMundo2(semillas.verde);
  else { MUNDO = 1; generarMundo(semillas.asteroide); }
  terreno = { x: LUGARES[id].x, y: LUGARES[id].y }; terrenoCargado = true; terrenoDe = id;
}
// la nave estacionada en (lx, ly) con el Make-o-matic y su panel al lado
function estacionarNave(lx, ly, cara) {
  const a = Math.atan2(ly - CY, lx - CX);
  if (MUNDO === 1) { // la nave ya no está enterrada: su hueco vuelve a ser tierra
    for (let i = 0; i < N; i++) if (T[i] === NAVE) { T[i] = TIERRA; pintar(i); }
  }
  naveCaida = { x: lx, y: ly, cara: cara || 1, parada: true };
  nave.descubierta = true; nave.reparada = 2;
  let lado = -1;
  if (MUNDO === 1) { const pr = superficie(a - 0.1); if (Math.hypot(pr[0] - mesa.x, pr[1] - mesa.y) < 45) lado = 1; }
  const pr = superficie(a + lado * 0.1), pp = superficie(a + lado * 0.135);
  robot.x = pr[0]; robot.y = pr[1]; robot.panel = pp;
  if (MUNDO === 2) { const pc = superficie(a - lado * 0.09); casa.x = pc[0]; casa.y = pc[1]; }
}
function ponerGatoJuntoANave() {
  const a = Math.atan2(naveCaida.y - CY, naveCaida.x - CX), lado = robot.x && Math.atan2(robot.y - CY, robot.x - CX) > a ? -1 : 1;
  const p = superficie(a + lado * 0.085), up = arribaLocal(p[0], p[1]);
  gato.x = p[0] + up[0] * 3; gato.y = p[1] + up[1] * 3;
  gato.vx = gato.vy = gato.vt = gato.vu = 0; gato.vivo = true; gato.visible = true;
}

function iniciarVueloLibre() {
  const origen = lugarActual, O = LUGARES[origen];
  const lx = naveCaida ? naveCaida.x : nave.x0 + nave.w / 2, ly = naveCaida ? naveCaida.y : nave.y0 + nave.h / 2;
  const up = arribaLocal(lx, ly), g = aEspacio(lx + up[0] * 8, ly + up[1] * 8), cam = aEspacio(camara.x, camara.y);
  camara.x = cam[0]; camara.y = cam[1];
  if (MUNDO === 1 && !naveCaida) for (let i = 0; i < N; i++) if (T[i] === NAVE) quitarCelda(i);
  vuelo = {
    libre: true, origen, x: g[0], y: g[1], vx: 0, vy: 0, ang: Math.atan2(up[1], up[0]), energia: 100, fase: 'salida', t: 0, giro: 0,
    balas: [], ast: hacerCampo(), part: [], tDisparo: 0, golpes: 0,
    imgs: { asteroide: hacerAsteroideLejano(LUGARES.asteroide.r), verde: hacerPlanetaLejano(LUGARES.verde.r) },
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
    v.ang += clamp(ent.x, -1, 1) * 3.2 * dt;
    if (ent.a && v.energia > 0) { v.vx += dir[0] * 120 * dt; v.vy += dir[1] * 120 * dt; v.energia -= 2.5 * dt; fuego(); }
    if (ent.b) { const f = Math.max(0, 1 - 3 * dt); v.vx *= f; v.vy *= f; }
    if (ent.usar && v.tDisparo <= 0 && v.energia > 2.5) {
      v.tDisparo = 0.22; v.energia -= 2.5;
      v.balas.push({ x: v.x + dir[0] * 18, y: v.y + dir[1] * 18, vx: dir[0] * 240 + v.vx, vy: dir[1] * 240 + v.vy, t: 1.3 });
      tono(900, 0.06, 'square', 0.04, 300);
    }
    v.energia = Math.min(100, v.energia + 1.5 * dt); // el panel solar recarga en el viaje
    const sp = Math.hypot(v.vx, v.vy);
    if (sp > 130) { v.vx *= 130 / sp; v.vy *= 130 / sp; }
    v.vx *= 1 - 0.12 * dt; v.vy *= 1 - 0.12 * dt;
    v.x += v.vx * dt; v.y += v.vy * dt;
    // el terreno del lugar cercano se genera al acercarse
    if (dCerca < 900 && terrenoDe !== cerca) cargarLugar(cerca);
    else if (terrenoCargado && dCerca > 1100) liberarTerreno();
    // al llegar a un lugar, la nave aterriza sola
    if (dCerca < 30 && terrenoDe === cerca && v.t > 2) {
      const [lx, ly] = aLocal(v.x, v.y), p = superficie(Math.atan2(ly - CY, lx - CX)), up = arribaLocal(p[0], p[1]);
      const rUp = Math.atan2(up[0], -up[1]);
      const cara = Math.cos(v.ang - camara.ang) < 0 ? -1 : 1;
      v.fase = 'aterrizaje'; v.t3 = 0; v.x0 = v.x; v.y0 = v.y; v.a0 = v.ang;
      v.dest = { id: cerca, lx: p[0], ly: p[1], cara, angF: cara < 0 ? rUp + Math.PI : rUp };
      const c = aEspacio(p[0] + Math.sin(rUp) * 8, p[1] - Math.cos(rUp) * 8); v.xf = c[0]; v.yf = c[1];
      aviso(`Aterrizando en ${nombreDe(cerca)}...`, 2);
    }
    if (dCerca < 14) { // no se atraviesan los planetas
      v.x = Lc.x + upC[0] * (Lc.r + 14); v.y = Lc.y + upC[1] * (Lc.r + 14);
      const vn = v.vx * upC[0] + v.vy * upC[1];
      if (vn < 0) { v.vx -= vn * upC[0] * 1.5; v.vy -= vn * upC[1] * 1.5; }
    }
  } else if (v.fase === 'aterrizaje') {
    v.t3 += dt;
    const k = Math.min(1, v.t3 / 1.8), e = k * k * (3 - 2 * k);
    v.x = lerp(v.x0, v.xf, e); v.y = lerp(v.y0, v.yf, e);
    const da = ((v.dest.angF - v.a0 + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
    v.ang = v.a0 + da * e;
    if (Math.random() < 0.7) chispa(v.x, v.y + 4, (Math.random() - 0.5) * 30, (Math.random() - 0.5) * 30, '#c2c3c7', 0.5);
    if (k >= 1) { aterrizarEnLugar(); return; }
  }
  actualizarCampo(v, dt);
  // cámara
  const k = Math.min(1, dt * 8);
  camara.x = lerp(camara.x, v.x, k); camara.y = lerp(camara.y, v.y, k);
  const zObj = v.fase === 'aterrizaje' ? ZOOM : v.fase === 'salida' ? lerp(ZOOM, 1.3, clamp(v.t / 2.5, 0, 1)) : 1.3;
  camara.z = lerp(camara.z, zObj, Math.min(1, dt * 1.5));
  girarCamara(dt, dCerca < 260 ? Math.atan2(upC[0], -upC[1]) : 0, 2);
}

function aterrizarEnLugar() {
  const d = vuelo.dest;
  vuelo = null;
  $('hud-vuelo').classList.add('oculto');
  const c = aLocal(camara.x, camara.y); camara.x = c[0]; camara.y = c[1];
  SFX.golpe(); camara.temblor = 0.3;
  estacionarNave(d.lx, d.ly, d.cara);
  nave.carga = 100;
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
  } else aviso(primera ? `¡Llegamos a un lugar nuevo: ${nombreDe(d.id)}!` : `Llegamos a ${nombreDe(d.id)}`, 3);
}

function dibujarVueloLibre() {
  const v = vuelo, z = camara.z;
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
    const L = LUGARES[id], im = v.imgs[id], d = Math.hypot(v.x - L.x, v.y - L.y) - L.r;
    ctx.drawImage(im, L.x - im.width / 2, L.y - im.height / 2);
    // de cerca se ve el terreno de verdad
    if (terrenoCargado && terrenoDe === id) {
      const a = 1 - clamp((d - 30) / 220, 0, 1);
      if (a > 0) { ctx.save(); ctx.globalAlpha = a; ctx.translate(terreno.x - CX, terreno.y - CY); dibujarTerreno(); ctx.restore(); }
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
  dibujarNaveConTripulacion(v.x, v.y, v.ang, v.giro);
  if (mapa.destino && v.fase === 'volar' && Math.floor(tiempo * 3) % 3) {
    const D = LUGARES[mapa.destino];
    dibujarFlecha(v.x, v.y, Math.atan2(D.y - v.y, D.x - v.x));
  }
  ctx.setTransform(1, 0, 0, 1, 0, 0);
}

// ============================================================
//  GUARDAR Y CONTINUAR LA PARTIDA
// ============================================================
function guardarPartida() {
  if (lugarActual !== 'verde' && !mapa.listo) return; // el primer capítulo no se guarda
  if (vuelo || estado === 'portada') return;
  const d = {
    v: 1, lugar: lugarActual, semillas, mapa, comioPez,
    inv: Object.assign({}, inv, { bolsa: undefined }),
    nave: { reparada: nave.reparada, carga: Math.floor(nave.carga), parada: !!(naveCaida && naveCaida.parada), x: naveCaida && naveCaida.x, y: naveCaida && naveCaida.y, cara: naveCaida && naveCaida.cara },
  };
  try { localStorage.setItem('am_partida', JSON.stringify(d)); localStorage.setItem('am_capitulo', '2'); } catch (e) { /* sin almacenamiento */ }
}
function leerPartida() { try { return JSON.parse(localStorage.getItem('am_partida') || 'null'); } catch (e) { return null; } }
function borrarPartida() { try { localStorage.removeItem('am_partida'); localStorage.removeItem('am_capitulo'); } catch (e) { /* nada */ } }
setInterval(() => { if (estado === 'juego') guardarPartida(); }, 15000);

function continuarPartida(d) {
  mapa = Object.assign(mapaNuevo(), d.mapa || {});
  semillas = d.semillas || semillas;
  lugarActual = d.lugar || 'verde';
  vuelo = null; despegue = null; particulas = []; bombas = [];
  if (!estrellas.length) { const rng = mulberry32(42); for (let i = 0; i < 90; i++) estrellas.push([rng() * 400, rng() * 260, rng() < 0.15 ? 2 : 1, rng()]); }
  if (terrenoCargado) liberarTerreno();
  cargarLugar(lugarActual);
  if (d.nave && d.nave.parada) estacionarNave(d.nave.x, d.nave.y, d.nave.cara);
  nave.descubierta = true;
  if (d.nave) { nave.reparada = d.nave.reparada; nave.carga = d.nave.carga; }
  Object.assign(inv, d.inv || {});
  inv.bolsa = { hierro: 0, polvora: 0, carbon: 0, hojas: 0 };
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
