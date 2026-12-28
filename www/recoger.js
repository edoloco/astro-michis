'use strict';
// ============================================================
//  RECOGER LO QUE SE COLOCÓ
//  Con A mantenido (sin mover el joystick) el michi guarda lo que tiene al
//  lado: andamios, vigas, la torreta y los objetos de los planos. Los objetos
//  quedan enteros en inv.muebles y aparecen en OBJETOS con claves 'obj:...',
//  así la mochila los muestra y se vuelven a poner con X.
// ============================================================
const T_RECOGER = 0.6, T_RECOGER_OTRO = 0.3; // lo que hay que mantener A, y cada pieza siguiente
let recoge = null; // { t, hecho, falta }
let quietoT = 0, porColocar = null, mueblesReg = null, nReg = -1, guardarLuego = false;

// ---------- los objetos en la mochila ----------
const claveMueble = o => 'obj:' + [o.n, o.comp, o.dim, o.suelto ? 1 : 0, o.d, ...(o.bocas || [])].join('|');
function registrarMuebles() { // OBJETOS refleja lo que hay en inv.muebles
  if (mueblesReg === inv.muebles && nReg === (inv.muebles || []).length) return;
  for (const k in OBJETOS) if (k.startsWith('obj:')) delete OBJETOS[k];
  for (const o of inv.muebles || []) {
    const k = claveMueble(o);
    if (OBJETOS[k]) continue;
    OBJETOS[k] = {
      nombre: o.n, cant: () => (inv.muebles || []).filter(m => claveMueble(m) === k).length, aqui: () => MUNDO !== 3,
      usar: () => { porColocar = inv.muebles.find(m => claveMueble(m) === k) || null; }, imagen: () => imagenMueble(o),
    };
  }
  mueblesReg = inv.muebles; nReg = (inv.muebles || []).length;
}
function guardarMueble(o) {
  if (o.item) { recogerCosa(o); return; } // (materiales.js)
  quitarMuebles(m => m === o);
  soltarCosas(o);
  aMochila(o);
  aviso(`${o.n} a la mochila`, 1.8);
}
function aMochila(o) {
  o.ab = true; o.vy = 0;
  if (!inv.muebles) inv.muebles = [];
  inv.muebles.push(o); registrarMuebles();
  if (!objetoUsable(inv.sel)) inv.sel = claveMueble(o);
  SFX.guardar();
}
function sacarDeMochila(o) { if (o.item) { gastarCosa(o.item); return; } inv.muebles = inv.muebles.filter(m => m !== o); registrarMuebles(); }

// ---------- andamios y vigas ----------
function despejarCelda(i) { T[i] = dentro[i] ? TUNEL : VACIO; pintar(i); repintarVecinas(i); if (MUNDO !== 3) despertarAgua(i); }
function celdasAndamio(a) {
  const up = ANCLA4[a.rot], der = [-up[1], up[0]], spr = SPRITES.andamio, r = [];
  for (let sy = 0; sy < spr.length; sy++) for (let sx = 0; sx < spr[sy].length; sx++) {
    if (spr[sy][sx] === '.') continue;
    const s = spr.length - 1 - sy, x = a.B[0] + der[0] * (sx - 3) + up[0] * s, y = a.B[1] + der[1] * (sx - 3) + up[1] * s;
    if (enMundo(x, y) && tipo(x, y) === ANDAMIO) r.push(idx(x, y));
  }
  return r;
}
function andamioCerca() { // el de más arriba de la pila que toca el michi, para que nada quede flotando
  const toca = a => Math.abs(difX(a.B[0], gato.x)) < 8 && Math.abs(a.B[1] - 4.5 - gato.y) < 9;
  let a = andamios.find(q => q.rot === 0 && toca(q) && celdasAndamio(q).length);
  for (let k = 0; a && k < 200; k++) {
    const sig = andamios.find(q => q.rot === 0 && Math.abs(difX(q.B[0], a.B[0])) <= 2 && Math.abs(q.B[1] - a.B[1] + 10) <= 2 && celdasAndamio(q).length);
    if (!sig) break;
    a = sig;
  }
  return a || null;
}
function recogerAndamio(a) {
  for (const i of celdasAndamio(a)) despejarCelda(i);
  andamios = andamios.filter(q => q !== a);
  inv.andamios++; SFX.viga(); aviso(`+1 andamio (tienes ${inv.andamios})`, 1.4);
}
// una viga son tres columnas (clara, travesaños y oscura): por el color se sabe cuál es cuál
const COL_VIGA = { [rgb('#b3a6d6')]: -1, [rgb('#9d8fc0')]: 0, [rgb('#7d6fa0')]: 1 };
const ladoViga = (x, y) => tipo(x, y) === VIGA ? COL_VIGA[colExtra[idx(x, y)]] : undefined;
function vigaCerca() { // las celdas de la viga más cercana
  const gx = Math.floor(gato.x), gy = Math.floor(gato.y);
  let cx = null, cy = 0, dm = 1e9;
  for (let y = gy - 5; y <= gy + 5; y++) for (let x = gx - 7; x <= gx + 7; x++) {
    const p = ladoViga(x, y), d = Math.abs(x - gx) + Math.abs(y - gy);
    if (p === undefined || d >= dm) continue;
    dm = d; cx = x + p; cy = y; // el lado claro (-1) queda a la derecha del centro
  }
  if (cx === null) return null;
  // el lado -1 está en x+1 y el lado 1 en x-1
  const fila = y => [-1, 0, 1].filter(p => ladoViga(cx - p, y) === p).map(p => idx(cx - p, y));
  const r = [...fila(cy)];
  for (const s of [-1, 1]) for (let y = cy + s, hueco = 0; hueco < 3 && enMundo(cx, y); y += s) { const f = fila(y); if (f.length) { hueco = 0; r.push(...f); } else hueco++; }
  return r.length ? { celdas: r, x: cx, y: cy } : null;
}
function recogerViga(v) {
  for (const i of v.celdas) despejarCelda(i);
  const ys = v.celdas.map(i => (i / W) | 0), y0 = Math.min(...ys), y1 = Math.max(...ys);
  despertarRocas(v.x, (y0 + y1) / 2, (y1 - y0) / 2 + 6); // si sujetaba una roca, ahora puede caer
  inv.vigas++; SFX.viga(); aviso(`+1 viga (tienes ${inv.vigas})`, 1.4);
}
function recogerTorreta() {
  delete mapa.torretas[terrenoDe];
  inv.torretas = (inv.torretas || 0) + 1; SFX.guardar(); aviso('Torreta a la mochila', 1.8);
}

// ---------- mantener A ----------
function objetoAlLado(cerca) { // { q, nombre, tomar } de lo que se recogería ahora
  if (MUNDO === 3 || !PLANO || !gato.vivo || (cerca && cerca !== 'mueble' && cerca !== 'torreta')) return null;
  const mueble = o => o.item && o.fuego > 0 ? { q: 'fuego', verbo: 'apagar', nombre: o.n.toLowerCase(), tomar: () => apagarCosa(o) } : ({ q: 'mueble', nombre: o.n.toLowerCase(), tomar: () => guardarMueble(o) });
  if (cerca === 'mueble') { const o = muebleCerca(); return o ? mueble(o) : null; }
  if (cerca === 'torreta') return { q: 'torreta', nombre: 'torreta', tomar: recogerTorreta };
  const a = andamioCerca();
  if (a) return { q: 'andamio', nombre: 'andamio', tomar: () => recogerAndamio(a) };
  const v = vigaCerca();
  if (v) return { q: 'viga', nombre: 'viga', tomar: () => recogerViga(v) };
  const o = [...muebles].sort((p, q) => p.y - q.y).find(m => !m.fuera && tocaMueble(m, Math.floor(gato.x - 5), Math.floor(gato.y - 7), 10, 12));
  return o ? mueble(o) : null;
}
function actualizarRecoger(dt, cerca) { // devuelve el texto del cartel (o '')
  registrarMuebles();
  actualizarUsoLargo(dt); // (materiales.js)
  const quieto = Math.hypot(ent.x, ent.y) < 0.3;
  quietoT = quieto ? quietoT + dt : 0;
  if (!ent.a || !quieto) { recoge = null; if (guardarLuego) { guardarLuego = false; guardarPartida(); } }
  else if (pulsado.a) recoge = { t: 0, falta: T_RECOGER, q: null };
  const ob = quietoT > 0.25 || recoge ? objetoAlLado(cerca) : null;
  if (recoge) {
    if (!ob || (recoge.q && recoge.q !== ob.q)) recoge.t = 0; // después de andamios no sigue con un mueble sin querer
    else if ((recoge.t += dt) >= recoge.falta) {
      ob.tomar(); guardarLuego = true;
      if (ob.q === 'andamio' || ob.q === 'viga') Object.assign(recoge, { t: 0, falta: T_RECOGER_OTRO, q: ob.q }); else recoge = null;
      mapa.recogio = (mapa.recogio || 0) + 1;
      return '';
    }
  }
  if (!ob) return '';
  if (cerca) return ` · mantén ${tecla('A')}: recoger`;
  if (quietoT < 0.7 || (ob.q !== 'mueble' && (mapa.recogio || 0) >= 8)) return ''; // cuando ya se sabe, el cartel no estorba al trepar
  return `Mantén ${tecla('A')}: ${ob.verbo || 'recoger'} ${ob.nombre}`;
}
function colocarDeMochila() { // X con un objeto en la mano: se abre la vista para ubicarlo
  const o = porColocar;
  porColocar = null;
  if (!o || !PLANO || MUNDO === 3 || estado !== 'juego') return false;
  gato.sentado = null;
  o.x = Math.round(gato.x + (gato.miraLocal[0] < 0 ? -o.w - 6 : 6)); o.y = Math.round(gato.y + 3 - o.h);
  if (RECIPIENTES[o.item]) ubicarRecipiente(o); // (liquidos.js)
  abrirColocar(null, o, true);
  return true;
}
function dibujarRecoger() { // una barrita sobre el michi mientras se mantiene A
  if (!recoge || estado !== 'juego' || recoge.t < 0.12) return;
  const x = Math.round(gato.x) - 5, y = Math.round(gato.y) - 13;
  ctx.fillStyle = CONTORNO; ctx.fillRect(x, y, 11, 3);
  ctx.fillStyle = RAMP.oro[3]; ctx.fillRect(x + 1, y + 1, Math.round(9 * Math.min(1, recoge.t / recoge.falta)), 1);
}
