'use strict';
// ============================================================
//  LAS NAVES DE CUCATRUCAS Y EL LITIUM-MAX (dibujos del usuario)
//  Cruzan el espacio sin acercarse a nadie. A veces pelean con un barco de
//  ratas y, si lo revientan, se comen a las ratas que quedan flotando.
//  Si les das con el láser se detienen y sale la tripulación a atacarte: se
//  puede pelear volando o frenar y enfrentarlas sobre la nave. Al vencerlas
//  dejan un huevo de cucatruca y su nave queda vacía: al destruirla suelta el
//  litium-max. Con quién se pelean y de quién escapan está en convivencia.js.
//  Con 1000 de litium-max el Make-o-matic hace una batería que rinde un 50 % más.
//
//  v.cucanaves: las naves · v.tripCuca: las que salieron · v.tirosCuca: disparos.
//  Sobre la nave detenida, la pelea vive en varado.cucas.
// ============================================================
SPRITES.naveCuca = [
  '........kkkkkk.......', '......kkcwcwwwkk.....', '....kkceccccwccwkk...', '....kceecceccccck....', '...kceeeeeececccckk..',
  '..kkkkkkkkkkkkkkkkkk.', '..kffggggggggggggggk.', '..kffffffffffffggggk.', '..kffffffffffffffggk.', '..kfffffffffffffffgk.', '..kkkkkkkkkkkkkkkkkk.',
  '....kffffffffffffk...', '....kfffgfgggffggk...', '....kffgggkkgggggk...', '....kffggkwwkggggk...', '....kffgkccwwkgggk...', '....kffkcccwwckggk...', '....kffkcccccwkggk...',
  '....kffkeeccccckgk...', '....kffkececcckggk...', '....kffkeeecccckgk...', '....kfffkeecckgggk...', '....kgfffkeekggggk...', '....kgggffkkgggggk...', '....kggggfgggggggk...',
  '..kkkgggggggggggkkk..', '.kiiikgggkkkgggkiiik.', 'kiiiiikkkiiikkkiiiiik', 'kikkiikkiiiiikkikkiik', 'kiiiiikkikkiikkiiiiik', 'kikkiikkiiiiikkikkiik', 'kjjjjjkkikkiikkjjjjjk', '.kkkkk.kjjjjjk.kkkkk.', '........kkkkk........',
];
const MATERIAL_CUCANAVE = { f: ['rosa', 0], g: ['rosa', 1], i: ['rojo', 2], j: ['rojo', 3], c: ['azul', 3], e: ['azul', 1], w: ['hueso', 5] };
const CUCANAVE_HD = dibujoDetallado(SPRITES.naveCuca, MATERIAL_CUCANAVE, (x, y, rampa, base, i, D, costura) => costura ? CONTORNO : RAMP[rampa][i]); // (nave.js)
const AGUANTE_CUCANAVE = 14, LARGO_CUCANAVE = CUCANAVE_HD.h / 2;
const alAzar = (a, b) => a + Math.random() * (b - a);
// más allá de lo que alcanza a mostrar la cámara cuando más se aleja: nada aparece a la vista
const fueraDeVista = () => Math.hypot(VW, VH) / 2 / 0.45 + 60;

// ============================================================
//  EN EL VIAJE
// ============================================================
function nuevaCucanave(x, y, a) {
  return { x, y, vx: Math.cos(a) * 50, vy: Math.sin(a) * 50, ang: a, rumbo: a, fase: 'pasa', t: 0, golpes: 0, blanco: 0, porSalir: 3 + Math.floor(Math.random() * 2), litio: 60 + Math.floor(Math.random() * 31) };
}
function buscarCucanaves(v, dt) {
  if (v.tCucanave === undefined) v.tCucanave = alAzar(25, 45);
  if (v.fase !== 'volar' || v.rescate || !ratasPermitidas() || (v.tCucanave -= dt) > 0) return;
  v.tCucanave = alAzar(50, 85);
  pasarCucanave(v);
}
// aparece una desde fuera de la vista, sola o peleando con un barco de ratas
function pasarCucanave(v) {
  if (!v.cucanaves || v.cucanaves.some(cucanaveViva) || lugarCercano(v.x, v.y).s < 700) return;
  const sp = Math.hypot(v.vx, v.vy), a = (sp > 10 ? Math.atan2(v.vy, v.vx) : v.ang) + alAzar(-0.5, 0.5), d = fueraDeVista();
  const x = v.x + Math.cos(a) * d, y = v.y + Math.sin(a) * d;
  if (lugarCercano(x, y).s < 450) return;
  if (Math.random() < 0.5 && !v.barcos.some(b => !b.abandonado && !b.huye)) { ponerDuelo(v, x, y, a); return; }
  // cruza por delante, a un costado: no viene hacia nosotros
  const lado = Math.random() < 0.5 ? -1 : 1, px = v.x + v.vx * 6 - Math.sin(a) * lado * 150, py = v.y + v.vy * 6 + Math.cos(a) * lado * 150;
  v.cucanaves.push(nuevaCucanave(x, y, Math.atan2(py - y, px - x)));
}
// una nave de cucatrucas y un barco de ratas que ya venían peleando
function ponerDuelo(v, x, y, a) {
  const px = -Math.sin(a) * 60, py = Math.cos(a) * 60, c = nuevaCucanave(x + px, y + py, a + Math.PI / 2);
  const b = { x: x - px, y: y - py, vx: 0, vy: 0, golpes: 0, huye: false, blanco: 0, cdArpon: 4, duelo: true };
  empezarDuelo(c, b); // (convivencia.js)
  v.barcos.push(b); v.cucanaves.push(c);
  return c;
}
function tiroCuca(v, o, a, vel, extra) {
  v.tirosCuca.push(Object.assign({ x: o.x, y: o.y, vx: Math.cos(a) * vel, vy: Math.sin(a) * vel, t: 1.6 }, extra));
  if (Math.hypot(o.x - v.x, o.y - v.y) < 350) tono(extra.verde ? 1000 : extra.rata ? 1100 : 1400, 0.07, 'square', 0.025, extra.rata ? 500 : 700);
}
const cucanavesAtacando = v => !!v && (v.cucanaves || []).some(c => c.fase === 'para' || c.fase === 'ataca');

function actualizarCucanaves(v, dt, detenida = false) {
  if (!v.cucanaves) { v.cucanaves = []; v.tripCuca = []; v.tirosCuca = []; }
  $('h-energia').classList.toggle('litio', !!mapa.bateriaLitio);
  if (!detenida) buscarCucanaves(v, dt);
  convivir(v, dt, detenida); // (convivencia.js)
  for (const c of v.cucanaves) moverCucanave(v, c, dt, detenida);
  moverTripulacion(v, dt);
  moverTirosCuca(v, dt);
  v.cucanaves = v.cucanaves.filter(c => !c.fuera);
  v.tripCuca = v.tripCuca.filter(q => !q.fuera);
}
function seguirA(c, vx, vy, dt, k = 1.5) {
  const f = Math.min(1, k * dt);
  c.vx = lerp(c.vx, vx, f); c.vy = lerp(c.vy, vy, f);
  c.x += c.vx * dt; c.y += c.vy * dt;
}
function mirarHacia(c, a, dt) { c.ang += Math.atan2(Math.sin(a - c.ang), Math.cos(a - c.ang)) * Math.min(1, 2.5 * dt); }
function moverCucanave(v, c, dt, detenida) {
  c.t += dt; c.blanco -= dt;
  const dx = v.x - c.x, dy = v.y - c.y, d = Math.hypot(dx, dy) || 1;
  if (!c.vista && d < 330 && c.fase !== 'vacia') {
    c.vista = true;
    aviso(c.fase === 'duelo' ? '¡Una nave de cucatrucas pelea contra un barco de ratas!' : 'Una nave de cucatrucas. No te busca... pero si le disparas se detendrá a pelear', 3.5);
  }
  // los disparos de nuestra nave
  for (const l of v.balas || []) {
    if (l.t <= 0 || Math.hypot(l.x - c.x, l.y - c.y) > 27) continue;
    l.t = 0; golpearCucanave(v, c, l.x, l.y);
    if (c.fuera) return;
  }
  if (c.enNave) return; // está al lado de la nave detenida: la mueve acomodarCucanaves (convivencia.js)
  if (c.fase === 'vacia') { moverCucanaveVacia(v, c, dt); return; }
  const { id, s } = lugarCercano(c.x, c.y), L = LUGARES[id];
  if (c.fase === 'pasa') {
    if (s < 260) { const a = Math.atan2(c.y - L.y, c.x - L.x); c.rumbo += clamp(Math.atan2(Math.sin(a - c.rumbo), Math.cos(a - c.rumbo)), -1.2 * dt, 1.2 * dt); } // rodea los planetas
    seguirA(c, Math.cos(c.rumbo) * 50, Math.sin(c.rumbo) * 50, dt);
    if (d > 1500) c.fuera = true;
    else buscarRatas(v, c, dt, detenida); // (convivencia.js)
    if (c.enNave) return;
  } else if (c.fase === 'huye') huirDelVendedor(c, dt);
  else if (c.fase === 'duelo') moverDuelo(v, c, dt, d);
  else if (c.fase === 'come') comerRatas(v, c, dt);
  else if (c.fase === 'para') {
    seguirA(c, 0, 0, dt, 2.5);
    if (c.t > 1) { c.fase = 'ataca'; c.t = 0; c.tSale = 0; }
  } else if (c.fase === 'ataca') {
    seguirA(c, 0, 0, dt, 2);
    const cerca = lugarCercano(v.x, v.y);
    if (detenida) { if (c.t > 90) retirarCucanave(c); } // la nave está ocupada con otra visita: espera un rato
    else if (d > 650 || cerca.s < perfilDe(cerca.id).crece) { retirarCucanave(c); aviso('Las cucatrucas dejaron de perseguirte y vuelven a su nave', 2.5); }
    else if (c.porSalir > 0 && (c.tSale -= dt) <= 0) { // sale una por la cúpula
      c.tSale = 0.7; c.porSalir--;
      v.tripCuca.push({ de: c, x: c.x + Math.cos(c.ang) * LARGO_CUCANAVE, y: c.y + Math.sin(c.ang) * LARGO_CUCANAVE, vx: Math.cos(c.ang) * 40, vy: Math.sin(c.ang) * 40, hp: 2, cd: alAzar(1.5, 3), golpeT: 0, lado: Math.random() * Math.PI * 2 });
    }
  } else if (c.fase === 'recoge') {
    seguirA(c, 0, 0, dt, 2);
    if (!v.tripCuca.some(q => q.de === c) || c.t > 12) { c.fase = c.miedo > 0 ? 'huye' : 'pasa'; c.enojada = false; c.rumbo = Math.atan2(-dy, -dx); }
  }
  const sp = Math.hypot(c.vx, c.vy);
  if (sp > 8) {
    mirarHacia(c, Math.atan2(c.vy, c.vx), dt);
    if (Math.random() < 25 * dt) { // las tres turbinas
      const k = Math.floor(Math.random() * 3) - 1, ux = Math.cos(c.ang), uy = Math.sin(c.ang);
      chispaEn(v, c.x - ux * 32 - uy * k * 15, c.y - uy * 32 + ux * k * 15, c.vx * 0.4 - ux * 35, c.vy * 0.4 - uy * 35, k ? '#ffec27' : '#ffa300', 0.6);
    }
  }
}
function retirarCucanave(c) { c.fase = 'recoge'; c.t = 0; }

// ---------- contra las ratas ----------
function moverDuelo(v, c, dt, d) {
  const b = c.rival;
  if (!b || b.fuera || b.huye || b.cae || b.abandonado) {
    if (b) b.duelo = false;
    c.rival = null; c.t = 0; c.fase = b && b.fuera ? 'come' : 'pasa';
    return;
  }
  // dan vueltas una alrededor del otro
  const mxd = (c.x + b.x) / 2, myd = (c.y + b.y) / 2, a = Math.atan2(c.y - b.y, c.x - b.x) + 0.5, x = Math.cos(a) * 62, y = Math.sin(a) * 62;
  seguirA(c, (mxd + x - c.x) * 0.8, (myd + y - c.y) * 0.8, dt);
  seguirA(b, (mxd - x - b.x) * 0.8, (myd - y - b.y) * 0.8, dt);
  b.blanco -= dt;
  if (d > 1500) { c.fuera = b.fuera = true; return; }
  if (d > 420) return; // la pelea se pone seria cuando hay quien la mire
  if ((c.cdA -= dt) <= 0) { c.cdA = alAzar(1, 1.8); tiroCuca(v, c, Math.atan2(b.y - c.y, b.x - c.x) + alAzar(-0.08, 0.08), 150, { a: b, danio: c.gana ? 1 : 0.5 }); }
  if ((c.cdB -= dt) <= 0) { c.cdB = alAzar(1, 1.8); tiroCuca(v, b, Math.atan2(c.y - b.y, c.x - b.x) + alAzar(-0.08, 0.08), 150, { a: c, danio: c.gana ? 0.5 : 1.2, rata: true }); }
}
// las cucatrucas comen ratas: van por las que quedaron flotando
function comerRatas(v, c, dt) {
  let f = null, dm = 450;
  for (const q of v.flotantes || []) { if (q.tipo !== 'rata' || q.muerto || q.t <= 0) continue; const d = Math.hypot(q.x - c.x, q.y - c.y); if (d < dm) { dm = d; f = q; } }
  if (!f) { seguirA(c, 0, 0, dt); if (c.t > 2) { c.fase = 'pasa'; c.rumbo = Math.atan2(c.y - v.y, c.x - v.x); } return; }
  c.t = 0;
  const vel = Math.min(70, 25 + dm);
  seguirA(c, (f.x - c.x) / (dm || 1) * vel, (f.y - c.y) / (dm || 1) * vel, dt, 3);
  if (dm > 26) return;
  f.muerto = true; f.t = 0;
  for (let k = 0; k < 14; k++) chispaEn(v, f.x, f.y, alAzar(-30, 30), alAzar(-30, 30), ['#c2c3c7', '#29adff', '#ff004d'][k % 3], 0.6);
  if (Math.hypot(c.x - v.x, c.y - v.y) < 350) {
    ruidoS(0.12, 0.12, 1200); setTimeout(() => ruidoS(0.12, 0.12, 900), 160);
    if (!v.avisoComen) { v.avisoComen = true; aviso('¡Ñam! Las cucatrucas se están comiendo a las ratas', 3); }
  }
}

// ---------- contra nosotros ----------
function golpearCucanave(v, c, x, y) {
  c.golpes++; c.blanco = 0.15;
  for (let k = 0; k < 6; k++) chispaEn(v, x, y, alAzar(-30, 30), alAzar(-30, 30), k % 2 ? '#c65f83' : '#ffa300', 0.5);
  tono(260, 0.08, 'square', 0.05, 120);
  if (c.golpes >= AGUANTE_CUCANAVE) { reventarCucanave(v, c); return; }
  if (c.fase === 'vacia' || c.miedo > 0) return; // no queda nadie, o están escapando de un comerciante
  if (c.enNave) { enojarCucas(c); return; }
  if (c.fase === 'para' || c.fase === 'ataca') return;
  c.enojada = true;
  if (c.rival) { c.rival.duelo = false; c.rival = null; }
  c.fase = 'para'; c.t = 0; c.vista = true;
  aviso('¡La nave de las cucatrucas se detuvo y salen a atacarte! Pelea volando o frena para enfrentarlas', 4);
  tono(900, 0.15, 'square', 0.05, 1400);
}
// habían venido por las ratas, pero las atacaste
function enojarCucas(c) {
  if (c.enojada || c.fuera) return;
  c.enojada = true; c.fase = 'ataca'; c.t = 0;
  aviso('¡Hiciste enojar a las cucatrucas! Ahora también van por ti', 3);
  tono(900, 0.15, 'square', 0.05, 1400);
}
function moverTripulacion(v, dt) {
  for (const q of v.tripCuca) {
    q.cd -= dt; q.golpeT -= dt; q.lado += dt * 0.5;
    const vuelve = q.de.fase !== 'ataca' && !q.de.fuera;
    const o = vuelve ? q.de : { x: v.x + Math.cos(q.lado) * 72, y: v.y + Math.sin(q.lado) * 72 };
    const dx = o.x - q.x, dy = o.y - q.y, d = Math.hypot(dx, dy) || 1, vel = Math.min(95, d * 1.5);
    seguirA(q, dx / d * vel, dy / d * vel, dt, 2);
    if (Math.random() < 14 * dt) chispaEn(v, q.x, q.y + 6, -q.vx * 0.3, 20, '#ffa300', 0.3);
    if (vuelve) { if (d < 22) { q.fuera = true; q.de.porSalir++; } continue; }
    const dn = Math.hypot(v.x - q.x, v.y - q.y);
    if (dn > 800) { q.fuera = true; if (q.de.fuera) continue; q.de.porSalir++; continue; }
    if (dn < 150 && q.cd <= 0 && v.fase === 'volar' && !v.rescate) {
      q.cd = alAzar(2, 3.5);
      tiroCuca(v, q, Math.atan2(v.y + v.vy * dn / 260 - q.y, v.x + v.vx * dn / 260 - q.x) + alAzar(-0.15, 0.15), 130, { nave: true });
    }
    for (const l of v.balas || []) {
      if (l.t <= 0 || Math.hypot(l.x - q.x, l.y - q.y) > 10) continue;
      l.t = 0; q.golpeT = 0.25; q.vx += l.vx * 0.2; q.vy += l.vy * 0.2;
      for (let k = 0; k < 6; k++) chispaEn(v, q.x, q.y, alAzar(-30, 30), alAzar(-30, 30), '#ab5236', 0.4);
      if (--q.hp > 0) { tono(500, 0.08, 'square', 0.05, 250); continue; }
      q.fuera = true; ruidoS(0.3, 0.15, 800);
      for (let k = 0; k < 16; k++) chispaEn(v, q.x, q.y, alAzar(-35, 35), alAzar(-35, 35), k % 3 ? '#6b3e26' : '#ffec27', 0.8);
      if (!q.de.porSalir && !v.tripCuca.some(o2 => o2.de === q.de && !o2.fuera)) vencerCucanave(v, q.de);
      break;
    }
  }
}
function moverTirosCuca(v, dt) {
  for (const b of v.tirosCuca) {
    b.x += b.vx * dt; b.y += b.vy * dt; b.t -= dt;
    if (b.a && !b.a.fuera && Math.hypot(b.x - b.a.x, b.y - b.a.y) < 24) { // del duelo
      b.t = 0; b.a.golpes += b.danio; b.a.blanco = 0.15;
      for (let k = 0; k < 5; k++) chispaEn(v, b.x, b.y, alAzar(-25, 25), alAzar(-25, 25), b.verde ? '#00e436' : b.rata ? '#ff004d' : '#ffec27', 0.5);
      if (b.a.porSalir !== undefined) { // le dieron a una nave de cucatrucas
        if (b.a.golpes >= AGUANTE_CUCANAVE) reventarCucanave(v, b.a, b.verde ? 'comerciante' : 'ratas');
        else if (b.verde) sustoVerde(b.a); // (convivencia.js)
      }
      else if (b.a.golpes >= GOLPES_EXPLOTAR) explotarBarcoVuelo(v, b.a); // (espacio.js)
    } else if (b.nave && v === vuelo && v.fase === 'volar' && !v.rescate && Math.hypot(b.x - v.x, b.y - v.y) < 18) {
      b.t = 0; SFX.golpe(); camara.temblor = Math.max(camara.temblor || 0, 0.15);
      for (let k = 0; k < 6; k++) chispaEn(v, b.x, b.y, alAzar(-30, 30), alAzar(-30, 30), '#ffec27', 0.4);
      v.casco = Math.max(0, (v.casco === undefined ? 100 : v.casco) - 4);
      if (v.casco <= 0) destruirNave(v); // (ratas.js)
    }
  }
  v.tirosCuca = v.tirosCuca.filter(b => b.t > 0);
}
function chispasCucanave(v, c, cerca = v === vuelo || c.enNave) {
  if (cerca) { SFX.boom(); camara.temblor = 0.5; }
  for (let k = 0; k < 70; k++) {
    const a = Math.random() * Math.PI * 2, s = 15 + Math.random() * 80;
    chispaEn(v, c.x, c.y, Math.cos(a) * s, Math.sin(a) * s, ['#ffec27', '#ffa300', '#c65f83', '#87345c', '#5a94de'][k % 5], 0.6 + Math.random() * 0.6);
  }
}
// deja el botín flotando en el espacio, en paquetes
function soltarBotinCuca(v, c, litio, huevo) {
  if (!v.flotantes) v.flotantes = [];
  const poner = o => v.flotantes.push(Object.assign({ x: c.x + alAzar(-8, 8), y: c.y + alAzar(-8, 8), vx: alAzar(-14, 14), vy: alAzar(-14, 14), giro: 0, vgiro: alAzar(-1, 1), t: 180 }, o));
  for (let q = litio; q > 0; q -= 15) poner({ tipo: 'mineral', k: 'litio', n: Math.min(15, q) });
  if (huevo) poner({ tipo: 'huevo', vgiro: 0.5 });
}
// la nave explota con el litium-max que traía; si aún quedan cucatrucas, siguen peleando
function reventarCucanave(v, c, quien) { // quien: 'ratas', 'comerciante' o nadie (fuiste tú)
  if (c.fuera) return;
  const vacia = c.fase === 'vacia', pelea = c.fase === 'para' || c.fase === 'ataca', cerca = Math.hypot(c.x - v.x, c.y - v.y) < 450;
  chispasCucanave(v, c);
  c.fuera = true;
  if (c.rival) { c.rival.duelo = false; c.rival = null; }
  if (c.enNave) { // junto a la nave detenida
    botinEnNave(c, c.litio, false);
    aviso(vacia ? '¡Destruiste la nave de las cucatrucas! Soltó su litium-max' : '¡Su nave explotó! Faltan las cucatrucas', 3);
    return;
  }
  soltarBotinCuca(v, c, pelea || vacia ? c.litio : Math.ceil(c.litio / 2), quien === 'comerciante' && !pelea && !vacia);
  c.litio = 0;
  if (vacia) { if (cerca) aviso('¡Destruiste la nave de las cucatrucas! Recoge el litium-max que soltó', 3.5); return; }
  if (!pelea) { if (cerca) aviso(quien === 'comerciante' ? '¡El comerciante destruyó la nave de las cucatrucas! Quedó un huevo flotando: llévaselo a cambio de leche' : quien === 'ratas' ? '¡Las ratas destruyeron la nave de las cucatrucas! Quedó litium-max flotando' : '¡Nave de cucatrucas destruida! Quedó litium-max flotando', 3.5); return; }
  while (c.porSalir > 0) { c.porSalir--; v.tripCuca.push({ de: c, x: c.x + alAzar(-12, 12), y: c.y + alAzar(-12, 12), vx: alAzar(-40, 40), vy: alAzar(-40, 40), hp: 2, cd: alAzar(1.5, 3), golpeT: 0, lado: Math.random() * 6 }); }
  aviso('¡Su nave explotó! Faltan las cucatrucas que salieron', 3);
  c.fase = 'ataca';
  if (!v.tripCuca.some(q => q.de === c && !q.fuera)) vencerCucanave(v, c);
}
// cayó la última: dejan el huevo; la nave no se destruye sola, queda vacía a la deriva
function vencerCucanave(v, c) {
  soltarBotinCuca(v, c, 0, true);
  if (c.fuera) { aviso('¡Venciste a las cucatrucas! Quedó un huevo flotando: pasa a recogerlo', 4); return; }
  vaciarCucanave(c);
  aviso('¡Venciste a las cucatrucas! Dejaron un huevo. Su nave quedó vacía: destrúyela para sacarle el litium-max', 4.5);
}
function vaciarCucanave(c) { c.fase = 'vacia'; c.t = 0; c.porSalir = 0; c.enojada = false; c.miedo = 0; }

// ============================================================
//  CON LA NAVE DETENIDA: suben al casco a pelear con el michi
// ============================================================
// las que están (o vienen) contra ti; si solo suben a comer ratas cuentan mientras estén sobre la nave
function cucasABordo() { return MUNDO === 3 && !!varado && !!varado.cucas && (varado.cucas.c.enojada || varado.cucas.lista.length > 0); }
function cucanavesDetenida(V, dt) {
  const v = V.vuelo;
  actualizarCucanaves(v, dt, true);
  if (!V.cucas) { // da lo mismo quién más esté enganchado: pelean igual
    const c = v.cucanaves.find(o => o.fase === 'ataca' && !o.enNave && !(o.miedo > 0)), q = !c && v.tripCuca.find(o => o.de.fuera);
    if (c || q) empezarPeleaCucas(V, v, c || q.de);
  }
  acomodarCucanaves(V, v, dt); // (convivencia.js)
  if (V.cucas) pelearEnNave(V, v, dt);
}
function empezarPeleaCucas(V, v, c) {
  V.cucas = { c, lista: [], tSale: 1.2 };
  if (!c.fuera) c.enNave = true;
  for (const q of v.tripCuca) { if (q.de !== c) continue; const [x, y] = aLocal(q.x, q.y); q.fuera = true; subirCuca(V, x, y); }
  v.tripCuca = v.tripCuca.filter(q => !q.fuera);
  if (c.enojada) inv.sel = 'laser';
}
// cada una vuela con su propulsor hasta un punto del casco
function subirCuca(V, x, y) {
  const n = V.cucas.sitio = (V.cucas.sitio || 0) + 1, p = techo(mx(CX + (n % 2 ? alAzar(8, 28) : alAzar(-30, -16)))); // unas a cada lado
  V.cucas.lista.push({ x, y, vu: 0, hp: CUCA_VIDA, estado: 'jet', obj: [p[0], p[1] - 4], cd: alAzar(2.5, 5), mira: -1, anim: Math.random(), golpeT: 0, tq: 0, tj: 9 });
}
function pelearEnNave(V, v, dt) {
  const P = V.cucas, c = P.c;
  // se van si las espanta el comerciante, o si vinieron por las ratas y ya no quedan
  const seVan = !c.fuera && (c.miedo > 0 || (!c.enojada && !ratasParaComer()));
  if (c.fuera) while (c.porSalir > 0) { c.porSalir--; const [x, y] = aLocal(c.x, c.y); subirCuca(V, x + alAzar(-10, 10), y + alAzar(-10, 10)); }
  else if (!seVan && c.porSalir > 0 && c.dSitio < 60 && (P.tSale -= dt) <= 0) { P.tSale = 1.3; c.porSalir--; const [x, y] = aLocal(c.x, c.y - LARGO_CUCANAVE); subirCuca(V, x, y); }
  for (const q of P.lista) if (!q.muerta) { if (seVan) volverCuca(q, c, dt); else moverCucaNave(q, dt); }
  P.lista = P.lista.filter(q => !q.muerta && !q.dentro);
  if (P.lista.length) return;
  if (seVan && c.porSalir > 0) { // todas adentro: siguen su camino
    V.cucas = null; c.enNave = c.quieta = false; c.t = 0;
    c.rumbo = Math.atan2(c.y - v.y, c.x - v.x); c.fase = c.miedo > 0 ? 'huye' : 'pasa'; c.enojada = false; c.tBusca = 6;
    if (c.fase === 'pasa') aviso('Ya no quedan ratas: las cucatrucas siguen su camino', 2.5);
    return;
  }
  if (c.porSalir > 0) return;
  // ¡vencidas! dejan el huevo; su nave queda vacía junto a la nuestra
  V.cucas = null;
  const queda = !c.fuera;
  botinEnNave(c, 0, true);
  if (queda) vaciarCucanave(c);
  nuevoEncuentro(V, 20 + Math.random() * 10); // (ratas.js)
  SFX.comprar();
  aviso(queda ? '¡Las cucatrucas cayeron! Recoge el huevo. Su nave quedó vacía: dispárale para destruirla y sacar el litium-max' : '¡Venciste a las cucatrucas! Recoge el huevo y el litium-max', 4.5);
}
function volverCuca(q, c, dt) { // de vuelta a su nave con el propulsor
  const [x, y] = aLocal(c.x, c.y), dx = x - q.x, dy = y - q.y, d = Math.hypot(dx, dy) || 1, up = arribaLocal(q.x, q.y);
  q.estado = 'jet'; q.pose = 'parada'; q.golpeT -= dt; q.mira = Math.sign(dx * -up[1] + dy * up[0]) || q.mira;
  q.x += dx / d * 60 * dt; q.y += dy / d * 60 * dt;
  if (Math.random() < 0.5) particula(q.x - up[0] * 2, q.y - up[1] * 2, alAzar(-10, 10), alAzar(-10, 10), '#ffa300', 0.3);
  if (d < 14) { q.dentro = true; c.porSalir++; }
}
function botinEnNave(c, litio, huevo) { // el campo del casco los atrae
  const [x, y] = aLocal(c.x, c.y), a = Math.atan2(CY - y, CX - x), tirar = (k, n) => soltarPepita(x + alAzar(-8, 8), y + alAzar(-8, 8), k, Math.cos(a) * 25 + alAzar(-14, 14), Math.sin(a) * 25 - 12 + alAzar(-14, 14), n);
  for (let q = litio; q > 0; q -= 15) tirar('litio', Math.min(15, q));
  if (huevo) tirar('huevo', 1);
  if (litio) c.litio = 0;
}
function moverCucaNave(q, dt) {
  q.cd -= dt; q.golpeT -= dt; q.tDisparo = (q.tDisparo || 0) - dt;
  const up = arribaLocal(q.x, q.y), der = [-up[1], up[0]];
  if (q.estado === 'jet') {
    const dx = q.obj[0] - q.x, dy = q.obj[1] - q.y, d = Math.hypot(dx, dy) || 1;
    q.x += dx / d * 42 * dt; q.y += dy / d * 42 * dt; q.tj -= dt; q.mira = Math.sign(dx * der[0] + dy * der[1]) || q.mira; q.pose = 'parada';
    if (Math.random() < 0.5) particula(q.x - up[0] * 2, q.y - up[1] * 2, alAzar(-10, 10), alAzar(-10, 10), '#ffa300', 0.3);
    if ((d < 5 || q.tj <= 0) && !chocaGato(q.x, q.y)) { q.estado = 'camina'; q.vu = 0; q.tq = 0; }
    else if (d < 2) q.obj = [q.obj[0] + up[0] * 3, q.obj[1] + up[1] * 3]; // el sitio estaba ocupado: un poco más arriba
    return;
  }
  const bl = blancoCuca(q), gx = bl ? bl.x - q.x : 0, gy = bl ? bl.y - q.y : 0, dist = bl ? Math.hypot(gx, gy) : 1e9, da = gx * der[0] + gy * der[1]; // (convivencia.js)
  q.tCome = (q.tCome || 0) - dt;
  if (bl && bl !== gato && dist < 9 && q.tCome <= 0) { comerRataABordo(q, bl); return; }
  const tiro = bl && (bl === gato || dist > 24) && dist < 60 && aTiro(q.x + up[0] * 4, q.y + up[1] * 4, bl.x + up[0] * 2, bl.y + up[1] * 2); // a las ratas les dispara de lejos y las muerde de cerca
  let vt = 0;
  if (tiro) {
    q.mira = Math.sign(da) || q.mira; q.pose = q.tDisparo > 0 ? 'dispara' : 'parada'; q.tq = 0;
    if (q.cd <= 0) {
      q.cd = alAzar(3.2, 5.2); q.tDisparo = 0.35;
      const ox = q.x + up[0] * 4 + der[0] * q.mira * 7, oy = q.y + up[1] * 4 + der[1] * q.mira * 7, a = Math.atan2(bl.y + up[1] * 2 - oy, bl.x + up[0] * 2 - ox) + alAzar(-0.18, 0.18);
      balasRata.push({ x: ox, y: oy, vx: Math.cos(a) * 125, vy: Math.sin(a) * 125, t: 1.6, cuca: true, mansa: !varado.cucas.c.enojada }); // (cucas.js)
      tono(1400, 0.07, 'square', 0.03, 700);
    }
  } else if (bl) {
    const corre = dist > 50;
    if (Math.abs(da) > 2) q.mira = Math.sign(da);
    vt = q.mira * (corre ? 38 : 22); q.pose = corre ? 'corre' : 'camina'; q.anim += dt * (corre ? 5 : 2.5);
    if ((q.tq += dt) > 3.5) { q.estado = 'jet'; q.tj = 3; const u = arribaLocal(bl.x, bl.y); q.obj = [bl.x + u[0] * 12 - u[1] * 14 * q.mira, bl.y + u[1] * 12 + u[0] * 14 * q.mira]; } // no la alcanza a pie: vuela
  } else q.pose = 'parada';
  // no se amontonan: se apartan del michi y entre ellas
  const junta = tiro && dist < 22 ? [gx, gy] : tiro && varado.cucas.lista.filter(o => o !== q && !o.muerta).map(o => [o.x - q.x, o.y - q.y]).find(o => Math.hypot(o[0], o[1]) < 9);
  if (junta) { vt = -(Math.sign(junta[0] * der[0] + junta[1] * der[1]) || (q.hp + q.anim) % 1 - 0.5) * 24; if (!(q.tDisparo > 0)) { q.pose = 'camina'; q.anim += dt * 2.5; } }
  const suelo = chocaGato(q.x - up[0] * 1.2, q.y - up[1] * 1.2);
  q.vu = suelo && q.vu <= 0 ? 0 : Math.max(q.vu - GRAV * dt, -120);
  if (vt && !moverCuerpo(q, der, vt * dt, suelo, up) && suelo) q.vu = 55;
  if (!moverCuerpo(q, up, q.vu * dt, false, up)) q.vu = 0;
}
function golpearCucaNave(q, vx, vy, danio = 1, quien) { // quien: 'ratas', 'comerciante' o nadie (fuiste tú)
  if (q.muerta) return;
  if (!quien) enojarCucas(varado.cucas.c); else if (quien === 'comerciante') sustoVerde(varado.cucas.c); // (convivencia.js)
  q.hp -= danio; q.golpeT = 0.25;
  if (q.hp > 0) {
    tono(500, 0.08, 'square', 0.05, 250);
    for (let k = 0; k < 5; k++) particula(q.x, q.y, alAzar(-20, 20), alAzar(-20, 20), '#ab5236', 0.4);
    const up = arribaLocal(q.x, q.y), der = [-up[1], up[0]];
    if (q.estado === 'camina') { moverCuerpo(q, der, Math.sign(vx * der[0] + vy * der[1]) * 4, true, up); q.vu = 35; }
    return;
  }
  q.muerta = true;
  ruidoS(0.3, 0.15, 800); tono(250, 0.25, 'sawtooth', 0.05, 60);
  for (let k = 0; k < 16; k++) particula(q.x, q.y - 2, alAzar(-30, 30), alAzar(-30, 30), k % 3 ? '#6b3e26' : '#ffec27', 0.8);
}
// el láser del michi: a las que subieron y a cualquier nave de cucatrucas que tenga a tiro
function laserACucanave(l) {
  const V = varado, v = V && V.vuelo;
  if (MUNDO !== 3 || !v) return false;
  if (V.cucas) for (const q of V.cucas.lista) {
    if (q.muerta || Math.hypot(q.x - l.x, q.y - 3 - l.y) > 6.5) continue;
    golpearCucaNave(q, l.vx, l.vy, 1, l.verde ? 'comerciante' : undefined); return true;
  }
  if (l.verde) return false;
  for (const b of v.barcos || []) { // los barcos que esperan o pelean cerca también reciben
    const p = b.fuera || b === gato.nave ? null : posNave(b); // (gravedad.js)
    if (!p || !tocaNave(p, l.x, l.y)) continue;
    const [x, y] = aEspacio(l.x, l.y);
    golpearBarcoVuelo(v, b, x, y); // (espacio.js)
    return true;
  }
  for (const c of v.cucanaves || []) {
    if (c.fuera) continue;
    const p = posNave(c);
    if (!p || !tocaNave(p, l.x, l.y)) continue;
    golpearCucanave(v, c, ...aEspacio(l.x, l.y));
    return true;
  }
  return false;
}
function explosionCucasNave(bx, by, rad) {
  const V = varado, v = V && V.vuelo;
  if (V && V.cucas) for (const q of V.cucas.lista) if (Math.hypot(q.x - bx, q.y - by) < rad + 6) golpearCucaNave(q, q.x - bx, q.y - by, 9);
  for (const c of (v && v.cucanaves) || []) { // un explosivo vale por 10 disparos
    const p = posNave(c);
    if (!p || distanciaANave(p, bx, by) > rad + 4) continue;
    c.golpes += DANIO_BOMBA - 1; golpearCucanave(v, c, ...aEspacio(bx, by));
  }
}

// ============================================================
//  DIBUJO
// ============================================================
function poseCuca(q) { return q.pose === 'dispara' ? SPR.cucaDispara : q.pose === 'corre' ? (Math.floor(q.anim) % 2 ? SPR.cucaCorreA : SPR.cucaCorreB) : q.pose === 'camina' ? (Math.floor(q.anim) % 2 ? SPR.cucaA : SPR.cucaB) : SPR.cucaA; }
function dibujarCucanaves(v, cuales, conTodo) { // en coordenadas del espacio
  for (const c of v.cucanaves || []) {
    if (!cuales(c)) continue;
    if (c.blanco > 0 && Math.floor(tiempo * 30) % 2) continue;
    ctx.save(); ctx.translate(Math.round(c.x), Math.round(c.y)); ctx.rotate(c.ang + Math.PI / 2);
    ctx.drawImage(CUCANAVE_HD.cv, -CUCANAVE_HD.w / 2, -CUCANAVE_HD.h / 2);
    if (c.golpes > 0) grietasCucanave(c);
    ctx.restore();
    if (v === vuelo && Math.hypot(c.x - v.x, c.y - v.y) < 480) marcarFuera(v, c.x, c.y, RAMP.rosa[2]); // (ratas.js)
  }
  if (!conTodo) return;
  for (const q of v.tripCuca || []) {
    if (q.golpeT > 0 && Math.floor(tiempo * 20) % 2) continue;
    const im = q.cd < 0.3 ? SPR.cucaDispara : SPR.cucaA;
    ctx.save(); ctx.translate(Math.round(q.x), Math.round(q.y)); ctx.rotate(camara.ang);
    if (Math.cos(camara.ang) * (v.x - q.x) + Math.sin(camara.ang) * (v.y - q.y) < 0) ctx.scale(-1, 1);
    ctx.drawImage(im, -4, -6); ctx.restore();
  }
  for (const b of v.tirosCuca || []) {
    ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(Math.atan2(b.vy, b.vx));
    ctx.fillStyle = b.verde ? RAMP.hierba[4] : b.rata ? RAMP.rojo[3] : RAMP.oro[3]; ctx.fillRect(-5, -1, 7, 2); ctx.fillStyle = RAMP.hueso[5]; ctx.fillRect(0, -1, 2, 1);
    ctx.restore();
  }
}
// se va rajando y tiznando con los golpes, para saber cuánto le falta
function grietasCucanave(c) {
  const rng = mulberry32(c.sem || (c.sem = 1 + Math.floor(Math.random() * 1e6))), n = Math.ceil(clamp(c.golpes / AGUANTE_CUCANAVE, 0, 1) * 9);
  for (let i = 0; i < n; i++) {
    let x = Math.round((rng() - 0.5) * 20), y = Math.round(-14 + rng() * 34);
    for (let k = 0; k < 4 + i / 2; k++) { ctx.fillStyle = '#000'; ctx.fillRect(x, y, 2, 1); ctx.fillStyle = RAMP.rosa[0]; ctx.fillRect(x + 1, y + 1, 1, 1); x += rng() < 0.5 ? -1 : 1; y += rng() < 0.7 ? 1 : 0; }
  }
}
function dibujarCucasNave() { // sobre la nave detenida
  if (!varado || !varado.cucas) return;
  for (const q of varado.cucas.lista) {
    if (q.golpeT > 0 && Math.floor(tiempo * 20) % 2) continue;
    const up = arribaLocal(q.x, q.y), im = poseCuca(q);
    ctx.save(); ctx.translate(Math.round(q.x), Math.round(q.y)); ctx.rotate(Math.atan2(up[0], -up[1]));
    if (q.mira < 0) ctx.scale(-1, 1);
    ctx.drawImage(im, -4, 4 - im.height); ctx.restore();
  }
}

// ============================================================
//  LITIUM-MAX
//  Bajo tierra es un cristal de otro color: así se cava, se guarda y se
//  recuerda igual que los demás minerales sin gastar otro tipo de celda.
//  Cada píxel vale 1.
// ============================================================
const LITIO_BATERIA = 1000, RINDE_LITIO = 1.5;
const COLOR_LITIO = ['#008751', '#00a85a', '#00e436', '#ffec27'].map(rgb), ES_LITIO = new Set(COLOR_LITIO);
const esLitio = i => T[i] === CRISTAL && ES_LITIO.has(colExtra[i]);
function mineralEn(i) { return esLitio(i) ? 'litio' : PX_MINERAL[T[i]]; }
const cvLitio = dibujarSprLitio();
function dibujarSprLitio() { // la pila del dibujo: 3 x 5 píxeles
  const cv = document.createElement('canvas'); cv.width = 3; cv.height = 5;
  const c = cv.getContext('2d'), P = { g: RAMP.hueso[2], d: RAMP.hierba[2], l: RAMP.hierba[4], y: RAMP.oro[3] };
  ['.g.', 'dll', 'dyl', 'dyd', 'ddd'].forEach((f, y) => [...f].forEach((k, x) => { if (P[k]) { c.fillStyle = P[k]; c.fillRect(x, y, 1, 1); } }));
  return cv;
}
// vetas escasas en los asteroides de roca y en algunas lunas, con su propio azar (el resto del lugar no cambia)
function sembrarLitio(L) {
  if (L.tipo !== 'roca' && L.tipo !== 'luna') return;
  const rng = mulberry32((L.semilla ^ 0x4c69744d) >>> 0), n = L.tipo === 'roca' ? 1 + Math.floor(rng() * 3) : rng() < 0.35 ? 1 : 0;
  for (let k = 0; k < n; k++) {
    const x0 = Math.floor(rng() * W), s = techo(x0)[1], y0 = Math.round(s + (k === 0 ? 8 : 14 + rng() * (R - R_NUCLEO - 28))), r = 2.4 + rng() * 1.2;
    for (let y = Math.floor(y0 - r); y <= y0 + r; y++) for (let x = Math.floor(x0 - r); x <= x0 + r; x++) {
      if (!enMundo(x, y) || Math.hypot(x - x0, y - y0) > r - rng() * 0.8) continue;
      const i = idx(x, y);
      if (T[i] === TIERRA || T[i] === PIEDRA) { T[i] = CRISTAL; colExtra[i] = COLOR_LITIO[Math.floor(rng() * 4)]; }
    }
  }
}
function sumarLitio(n) {
  inv.bolsa.litio = (inv.bolsa.litio || 0) + n;
  SFX.comprar();
  const total = (inv.litio || 0) + inv.bolsa.litio;
  aviso(mapa.bateriaLitio ? `+${n} litium-max` : mapa.vioLitio ? `+${n} litium-max (${total} de ${LITIO_BATERIA})` : `+${n} LITIUM-MAX: con ${LITIO_BATERIA} el Make-o-matic mejora la batería de la nave`, mapa.vioLitio ? 2 : 4);
  mapa.vioLitio = true;
}
function sumarHuevo() {
  inv.huevo = (inv.huevo || 0) + 1; SFX.comprar();
  aviso('¡Un huevo de cucatruca! Un comerciante te lo cambia por una botella de leche', 3.5);
}
// lo que se recoge distinto de los demás minerales; devuelve si lo recogió
function recogerEspecial(k, n) {
  if (k === 'litio') sumarLitio(n || 1); else if (k === 'huevo') sumarHuevo(); else return false;
  return true;
}
// con la batería de litium-max cada carga rinde un 50 % más
const gastoNave = e => mapa.bateriaLitio ? e / RINDE_LITIO : e;

if (window.AM) Object.defineProperties(window.AM, Object.getOwnPropertyDescriptors({ nuevaCucanave, ponerDuelo, CUCANAVE_HD, sembrarLitio, gastoNave }));
