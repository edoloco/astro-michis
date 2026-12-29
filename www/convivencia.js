'use strict';
// ============================================================
//  LOS QUE ANDAN POR EL ESPACIO SE ENCUENTRAN ENTRE SÍ
//  · Las cucatrucas comen ratas: atacan a sus barcos, y si uno nos está
//    abordando suben a nuestra nave a comérselas (a ti no te hacen nada,
//    salvo que les dispares).
//  · Los comerciantes quieren los huevos de cucatruca: les disparan con su
//    láser verde, y ellas escapan de ellos. También disparan a los barcos de ratas.
//  Funciona igual volando que con la nave detenida (v es el viaje).
// ============================================================
const caraDeBarco = b => b.cara === undefined ? (b.vx < 0 ? -1 : 1) : b.cara;
const cucanaveViva = c => !c.fuera && c.fase !== 'vacia';
const barcoConRatas = b => !b.fuera && !b.abandonado && !b.huye && !b.cae;

function convivir(v, dt, detenida) {
  for (const b of v.barcos || []) { // hacia dónde miran (se ve solo el signo: gravedad.js)
    if (b.cara === undefined) b.cara = b.vx < 0 ? -1 : 1;
    if (Math.abs(b.vx) > 2) b.cara = clamp(b.cara + Math.sign(b.vx) * 3 * dt, -1, 1);
    else b.cara = clamp(b.cara + (b.cara < 0 ? -3 : 3) * dt, -1, 1);
  }
  for (const k of v.kioscos || []) { k.persigue = false; if (!k.remolca) dispararVendedor(v, k, k.x, k.y - 20, 300, dt); }
  const c = detenida && varado && varado.comerciante;
  if (c && c.fase === 'abierto' && !c.muerto) { const [x, y] = aEspacio(mx(c.x + c.w / 2), c.y); dispararVendedor(v, c, x, y, 210, dt); }
}

// ---------- los comerciantes ----------
function dispararVendedor(v, k, x, y, alcance, dt) {
  const cerca = (l, sirve, max) => { let m = null, dm = max; for (const o of l || []) { if (!sirve(o)) continue; const d = Math.hypot(o.x - x, o.y - y); if (d < dm) { dm = d; m = o; } } return m; };
  const cuca = cerca(v.cucanaves, cucanaveViva, alcance), o = cuca || cerca(v.barcos, barcoConRatas, 200);
  k.cdVerde = (k.cdVerde === undefined ? 0.8 : k.cdVerde) - dt;
  if (!o) return;
  const visible = Math.hypot(x - v.x, y - v.y) < 380;
  if (cuca) {
    cuca.huyeDe = [x, y];
    if (cuca.fase === 'pasa' || cuca.fase === 'duelo' || cuca.fase === 'come') espantar(cuca); // apenas lo ven, escapan
    if (visible && !k.avisoHuevos) { k.avisoHuevos = true; aviso('Comerciante: "¡Cucatrucas! ¡Sus huevos valen una fortuna!" Las ataca y ellas escapan', 3.5); }
    if (k.espera === undefined && k.fase === undefined && Math.hypot(k.x - v.x, k.y - v.y) < 500) { // el kiosko suelto las persigue un poco
      const d = Math.hypot(cuca.x - k.x, cuca.y - k.y) || 1;
      k.persigue = true;
      if (d > 90) { k.x += (cuca.x - k.x) / d * 40 * dt; k.y += (cuca.y - k.y) / d * 40 * dt; }
    }
  }
  if (k.cdVerde > 0) return;
  k.cdVerde = alAzar(1.1, 1.9);
  const t = Math.hypot(o.x - x, o.y - y) / 190;
  tiroCuca(v, { x, y }, Math.atan2(o.y + (o.vy || 0) * t - y, o.x + (o.vx || 0) * t - x) + alAzar(-0.07, 0.07), 190, { a: o, danio: 1, verde: true });
}
function espantar(c) {
  if (c.rival) { c.rival.duelo = false; c.rival = null; }
  c.miedo = 6;
  if (c.fase === 'para' || c.fase === 'ataca') { if (!c.enNave) retirarCucanave(c); } // recoge a las suyas antes de irse
  else if (!c.enNave) { c.fase = 'huye'; c.t = 0; }
}
// en plena pelea aguantan varios disparos verdes antes de arrancar
function sustoVerde(c) {
  if (c.fuera || c.fase === 'vacia') return;
  c.sustos = (c.sustos || 0) + 1;
  if (c.sustos < (c.enNave ? 7 : 4) || c.miedo > 0) return;
  espantar(c);
  if (Math.hypot(c.x - varadoOVuelo().x, c.y - varadoOVuelo().y) < 400) aviso('¡Las cucatrucas le tienen miedo al comerciante y escapan!', 3);
}
const varadoOVuelo = () => vuelo || (varado && varado.vuelo) || { x: 0, y: 0 };
function huirDelVendedor(c, dt) {
  const [x, y] = c.huyeDe || [c.x - Math.cos(c.rumbo), c.y - Math.sin(c.rumbo)], a = Math.atan2(c.y - y, c.x - x);
  c.rumbo = a; c.miedo -= dt;
  seguirA(c, Math.cos(a) * 95, Math.sin(a) * 95, dt);
  if (c.miedo <= 0) { c.miedo = 0; c.sustos = 0; c.fase = 'pasa'; }
}

// ---------- las cucatrucas buscan ratas ----------
function buscarRatas(v, c, dt, detenida) {
  if ((c.tBusca = (c.tBusca || 0) - dt) > 0) return;
  c.tBusca = 0.5;
  const V = detenida && varado, B = V && V.barco;
  if (B && B.fase === 'atracado' && !V.cucas && ratasParaComer() && Math.hypot(c.x - v.x, c.y - v.y) < 480) {
    c.vista = true; c.enojada = false; c.fase = 'caza';
    empezarPeleaCucas(V, v, c); // (cucanave.js)
    aviso('¡Las cucatrucas huelen a las ratas y vienen a comérselas!', 3.5);
    return;
  }
  const b = (v.barcos || []).find(o => barcoConRatas(o) && !o.duelo && !o.pelea && !(v.varar && v.varar.barco === o) && Math.hypot(o.x - c.x, o.y - c.y) < 420);
  if (b) {
    if (Math.hypot(b.x - v.x, b.y - v.y) < 400) aviso(b.arpon && b.arpon.estado === 'enganchado' ? '¡Las cucatrucas atacan al barco de las ratas y nos soltaron!' : '¡Las cucatrucas atacan al barco de las ratas!', 3);
    c.vista = true; empezarDuelo(c, b);
    return;
  }
  if ((v.flotantes || []).some(q => q.tipo === 'rata' && !q.muerto && q.t > 0 && Math.hypot(q.x - c.x, q.y - c.y) < 350)) { c.fase = 'come'; c.t = 0; }
}
function empezarDuelo(c, b) {
  Object.assign(c, { fase: 'duelo', rival: b, gana: Math.random() < 0.7, cdA: 1, cdB: 1.6, t: 0 });
  b.duelo = true; b.arpon = null;
}
function ratasParaComer() { return ratas.some(r => !r.fuera && !r.derrotada && r.estado !== 'timon'); }
// a quién persigue una cucatruca que está sobre la nave: a la rata más cercana, o a ti si las hiciste enojar
function blancoCuca(q) {
  let m = null, dm = 1e9;
  for (const r of ratas) {
    if (r.fuera || r.derrotada || r.espera > 0 || r.estado === 'timon' || r.estado === 'flota') continue;
    const d = Math.hypot(r.x - q.x, r.y - q.y) * 0.7; // las ratas les gustan más
    if (d < dm) { dm = d; m = r; }
  }
  if (gato.vivo && varado.cucas.c.enojada && Math.hypot(gato.x - q.x, gato.y - q.y) < dm) return gato;
  return m;
}
function comerRataABordo(q, r) {
  q.cd = Math.max(q.cd, 1.2); q.tCome = 1.2; q.golpeT = 0;
  r.fuera = true; r.derrotada = true;
  for (let k = 0; k < 14; k++) particula(r.x, r.y - 2, alAzar(-30, 30), alAzar(-30, 30), ['#c2c3c7', '#29adff', '#ff004d'][k % 3], 0.6);
  for (const k in r.botin) for (let j = 0; j < r.botin[k]; j++) soltarPepita(r.x, r.y, k, alAzar(-20, 20), alAzar(-20, 20));
  ruidoS(0.12, 0.12, 1200); setTimeout(() => ruidoS(0.12, 0.12, 900), 160);
  varado.comidas = (varado.comidas || 0) + 1;
  aviso('¡Ñam! Una cucatruca se comió a una rata', 2);
}
// la cucatruca que tiene cerca una rata (para que se defienda)
function cucaCercaDe(r) {
  const P = varado && varado.cucas;
  let m = null, dm = 42;
  if (P) for (const q of P.lista) { const d = Math.hypot(q.x - r.x, q.y - r.y); if (!q.muerta && d < dm) { dm = d; m = q; } }
  return m;
}

// ---------- la nave de las cucatrucas, junto a la nuestra ----------
// cada una tiene su sitio: a la derecha, o arriba o abajo si el barco de las ratas ocupa ese lado
function acomodarCucanaves(V, v, dt) {
  const alto = filasNave().length, ocupado = V.barco && V.barco.fase !== 'parte';
  const sitios = [...(ocupado ? [] : [[CX + 68, CY - 2]]), [CX - 14, CY - alto - 44], [CX - 6, CY + alto + 46]];
  let n = 0;
  for (const c of v.cucanaves) {
    if (!c.enNave || c.fuera) continue;
    const [sx, sy] = sitios[Math.min(n++, sitios.length - 1)], [hx, hy] = aEspacio(mx(sx), sy + Math.sin(tiempo * 1.5) * 1.5), d = Math.hypot(hx - c.x, hy - c.y), vel = Math.min(80, d * 1.6);
    c.dSitio = d; c.quieta = d < 6; c.huyeDe = c.huyeDe || null;
    seguirA(c, (hx - c.x) / (d || 1) * vel, (hy - c.y) / (d || 1) * vel, dt, 4);
    mirarHacia(c, -Math.PI / 2, dt);
    if (c.fase !== 'vacia' && Math.random() < 0.3) { const k = Math.floor(Math.random() * 3) - 1; chispaEn(v, c.x + k * 15 * -Math.sin(c.ang), c.y + 32, alAzar(-4, 4), 25, '#ffec27', 0.35); }
  }
}
// sin nadie adentro queda a la deriva hasta que la destruyas (o caiga en un planeta)
function moverCucanaveVacia(v, c, dt) {
  const { id, s } = lugarCercano(c.x, c.y), L = LUGARES[id], d = Math.hypot(L.x - c.x, L.y - c.y) || 1, g = s < 700 ? 10 : 0;
  c.vx = c.vx * (1 - 0.1 * dt) + (L.x - c.x) / d * g * dt; c.vy = c.vy * (1 - 0.1 * dt) + (L.y - c.y) / d * g * dt;
  c.x += c.vx * dt; c.y += c.vy * dt; c.ang += 0.12 * dt;
  if (Math.random() < 3 * dt) chispaEn(v, c.x + alAzar(-10, 10), c.y, alAzar(-3, 3), -8, '#5f5f66', 1.2);
  const lejos = Math.hypot(c.x - v.x, c.y - v.y);
  if (lejos > 2500) c.fuera = true;
  if (s < 12) { c.fuera = true; chispasCucanave(v, c, lejos < 450); if (lejos < 450) aviso(`La nave vacía de las cucatrucas se quemó al caer en ${nombreDe(id)}`, 3); }
}
// al despegar, cada una se queda donde estaba
function soltarCucanaves(V) {
  const v = V && V.vuelo;
  if (!v) return;
  if (V.cucas) { V.cucas.c.porSalir += V.cucas.lista.length; V.cucas = null; }
  for (const c of v.cucanaves || []) {
    if (!c.enNave) continue;
    c.enNave = c.quieta = false;
    if (c.fase !== 'vacia') { c.fase = c.enojada ? 'ataca' : 'pasa'; c.t = 0; c.tSale = 1; }
  }
}
