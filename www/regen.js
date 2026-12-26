'use strict';
// ============================================================
//  LOS PLANETAS RECUERDAN LO QUE LES HICISTE
//  Sin torreta, cada planeta queda como lo dejaste: hoyos, túneles,
//  andamios, vigas y minerales sacados siguen así en la próxima visita.
//  Con una torreta de regeneración encendida (una por planeta), el
//  planeta vuelve a estar como nuevo cada vez que llegas.
//  Se guarda solo la diferencia con el terreno recién generado.
// ============================================================
let T0base = null, baseDe = null, baseMapa = null, rocas0 = [];
const CON_COLOR = t => t !== VACIO && t !== TUNEL && t !== TIERRA; // celdas puestas que guardan su color

// justo después de generar un lugar: se recuerda cómo era y se le aplica lo que le hiciste
function restaurarCambios(id) { restaurarTerreno(id); restaurarConstrucciones(id); } // (construccion.js)
function restaurarTerreno(id) {
  T0base = T.slice(); baseDe = id; baseMapa = mapa;
  rocas0 = rocas.map(b => [b.ox, b.oy]);
  const tor = torretaDe(id);
  if (tor && tor.activa) { if (mapa.cambios) delete mapa.cambios[id]; return; } // la torreta lo regeneró
  const c = mapa.cambios && mapa.cambios[id];
  if (!c) return;
  const tocadas = [];
  let i = 0;
  for (const e of (c.t || '').split(',')) {
    if (!e) continue;
    const [d, t, col] = e.split('.');
    i += parseInt(d, 36);
    if (i < 0 || i >= N) break;
    T[i] = parseInt(t, 36); bid[i] = 0;
    if (col !== undefined) colExtra[i] = parseInt(col, 36) >>> 0;
    if (T[i] === AGUA && typeof aguaAct !== 'undefined') aguaAct.add(i);
    if (T[i] === LAVA && typeof lavaAct !== 'undefined') lavaAct.add(i);
    tocadas.push(i);
  }
  // las rocas que se cayeron o que rompiste
  for (const r of c.r || []) {
    const b = rocas[r[0] - 1];
    if (!b) continue;
    if (r.length === 1) { b.estado = 'rota'; continue; }
    for (const [dx, dy] of b.celdas) { const x = b.ox + dx, y = b.oy + dy; if (enMundo(x, y) && bid[idx(x, y)] === b.id) { T[idx(x, y)] = dentro[idx(x, y)] ? TUNEL : VACIO; bid[idx(x, y)] = 0; tocadas.push(idx(x, y)); } }
    b.ox = r[1]; b.oy = r[2]; b.estado = 'quieta';
    estamparRoca(b);
  }
  if (c.a) andamios = c.a;
  // lo que ya habías visto sigue a la vista
  for (const k of tocadas) {
    const x = k % W, y = (k / W) | 0;
    for (let yy = y - 2; yy <= y + 2; yy++) for (let xx = x - 2; xx <= x + 2; xx++) if (enMundo(xx, yy)) vis[idx(xx, yy)] = 1;
  }
  for (const k of tocadas) { pintar(k); repintarVecinas(k); }
  if (typeof discoSucio !== 'undefined') discoSucio = true;
}
// anota (en el mapa, que se guarda con la partida) lo que cambió del lugar cargado
function anotarCambios() {
  const id = baseDe;
  if (!id || id !== terrenoDe || baseMapa !== mapa || !T0base || T0base.length !== T.length || MUNDO === 3) return;
  anotarConstrucciones(id); // lo construido se guarda aparte: la torreta no lo borra
  if (!mapa.cambios) mapa.cambios = {};
  const tor = torretaDe(id);
  if (tor && tor.activa) { delete mapa.cambios[id]; return; } // igual se va a regenerar
  const partes = [];
  let ult = 0;
  for (let i = 0; i < T.length; i++) {
    const t = T[i] > CRISTAL ? (dentro[i] ? TUNEL : VACIO) : T[i];
    if (t === T0base[i] || t === ROCA) continue; // las rocas se anotan aparte
    partes.push((i - ult).toString(36) + '.' + t.toString(36) + (CON_COLOR(t) ? '.' + (colExtra[i] >>> 0).toString(36) : ''));
    ult = i;
  }
  const r = [];
  rocas.forEach((b, k) => {
    if (b.estado === 'rota') r.push([b.id]);
    else if (rocas0[k] && (rocas0[k][0] !== b.ox || rocas0[k][1] !== b.oy)) r.push([b.id, b.ox, b.oy]);
  });
  if (!partes.length && !r.length && !andamios.length) { delete mapa.cambios[id]; return; }
  const txt = partes.join(',');
  if (txt.length > 400000) return; // demasiado: no cabe en la memoria del teléfono
  mapa.cambios[id] = { t: txt, r, a: andamios.length ? andamios : undefined };
}

// ---------- la torreta de regeneración ----------
const COSTE_TORRETA = { cristal: 4, ramas: 10, cuerda: 4, hierro: 3 };
const NOMBRE_COSTE = { cristal: 'cristal', ramas: 'tablas', cuerda: 'cuerda', hierro: 'hierro' };
function torretaDe(id) { return (mapa && mapa.torretas && mapa.torretas[id]) || null; }
function torretaAqui() { return MUNDO !== 3 && terrenoDe ? torretaDe(terrenoDe) : null; }
function opcionTorreta(ops) {
  if (MUNDO === 3) return;
  const falta = Object.keys(COSTE_TORRETA).filter(k => (inv[k] || 0) < COSTE_TORRETA[k]);
  ops.push({
    n: 'Torreta de regeneración',
    coste: Object.keys(COSTE_TORRETA).map(k => `${COSTE_TORRETA[k]} ${NOMBRE_COSTE[k]}`).join(' + ') + (falta.length ? ' · te faltan ' + falta.map(k => `${COSTE_TORRETA[k] - (inv[k] || 0)} ${NOMBRE_COSTE[k]}`).join(', ') : ''),
    ok: () => !falta.length,
    pista: () => (inv.cristal || 0) > 0 || (inv.torretas || 0) > 0, // aparece en la lista apenas tienes cristal
    motivo: () => 'Para la torreta me faltan ' + falta.map(k => `${COSTE_TORRETA[k] - (inv[k] || 0)} ${NOMBRE_COSTE[k]}`).join(', ') + '.',
    hacer: () => {
      for (const k in COSTE_TORRETA) inv[k] -= COSTE_TORRETA[k];
      inv.torretas = (inv.torretas || 0) + 1; inv.sel = 'torreta';
      SFX.comprar();
      decirEnPanel(`¡Torreta de regeneración lista! Ponla con ${tecla('X')} en el planeta que quieras. Mientras esté encendida, ese planeta estará como nuevo cada vez que vuelvas. Solo cabe una por planeta.`);
    },
  });
}
function ponerTorreta() {
  if (MUNDO === 3 || !terrenoDe) return;
  if (!(inv.torretas > 0)) return;
  if (torretaAqui()) { SFX.no(); aviso('Este planeta ya tiene su torreta. Solo cabe una por planeta', 2.5); return; }
  // va apoyada en suelo firme (no en el agua): se busca el suelo justo bajo el michi
  const x = Math.round(gato.x);
  let y = Math.round(gato.y) - 2;
  while (y < Math.round(gato.y) + 6 && !solidoGato(tipo(x, y)) && tipo(x, y) !== AGUA) y++;
  const firme = solidoGato(tipo(x, y)) && [-4, 4].every(dx => [-1, 0, 1, 2].some(dy => solidoGato(tipo(x + dx, y + dy))));
  if (!firme) { SFX.no(); aviso(tipo(x, y) === AGUA ? 'En el agua no se puede: ponla en tierra firme' : 'Ponla sobre suelo firme y parejo', 2.5); return; }
  if (!mapa.torretas) mapa.torretas = {};
  mapa.torretas[terrenoDe] = { x, y, activa: true };
  inv.torretas--;
  SFX.comprar();
  for (let k = 0; k < 20; k++) particula(gato.x, gato.y - 20, (Math.random() - 0.5) * 60, (Math.random() - 0.5) * 60, RAMP.cian[3], 0.6);
  aviso('¡Torreta instalada y encendida! Este planeta se regenerará en cada visita', 3.5);
  guardarPartida();
}
function cercaTorreta() { const t = torretaAqui(); return !!t && Math.hypot(gato.x - t.x, gato.y - t.y) < 14; }
function alternarTorreta() {
  const t = torretaAqui();
  if (!t) return;
  t.activa = !t.activa;
  SFX.bip();
  aviso(t.activa ? 'Torreta encendida: el planeta se regenerará en tu próxima visita' : 'Torreta apagada: el planeta quedará como lo dejes', 3);
  guardarPartida();
}
// una antena tesla: base de metal, poste con bobinas de cobre y una esfera que chispea cuando está encendida
let sprTorreta = null;
function hacerSpriteTorreta(on) {
  const w = 15, h = 30, c = document.createElement('canvas');
  c.width = w; c.height = h;
  const x = c.getContext('2d'), m = 7;
  const px = (xx, yy, col) => { x.fillStyle = col; x.fillRect(xx, yy, 1, 1); };
  // base (de 23 a 29)
  for (let yy = 23; yy < 30; yy++) for (let xx = 1; xx < 14; xx++) {
    const ancho = 6 - Math.floor((29 - yy) * 0.5);
    if (Math.abs(xx - m) > ancho) continue;
    const borde = Math.abs(xx - m) === ancho || yy === 29;
    px(xx, yy, borde ? CONTORNO : xx < m - 1 ? RAMP.piedra[4] : xx < m + 2 ? RAMP.piedra[3] : RAMP.piedra[2]);
  }
  // poste
  for (let yy = 7; yy < 23; yy++) for (let xx = m - 1; xx <= m + 1; xx++) px(xx, yy, xx === m - 1 ? RAMP.gris[4] : xx === m ? RAMP.gris[3] : RAMP.gris[2]);
  // bobinas de cobre
  for (const [yy, r] of [[19, 4], [15, 3], [11, 2]]) {
    for (let xx = m - r; xx <= m + r; xx++) {
      px(xx, yy, xx === m - r || xx === m + r ? CONTORNO : xx < m ? RAMP.oro[3] : RAMP.oro[2]);
      px(xx, yy + 1, xx === m - r || xx === m + r ? CONTORNO : RAMP.oro[1]);
    }
  }
  // esfera
  for (let yy = 0; yy < 8; yy++) for (let xx = m - 4; xx <= m + 4; xx++) {
    const u = (xx - m) / 3.6, v = (yy - 3.5) / 3.6, q = u * u + v * v;
    if (q > 1.15) continue;
    if (q > 0.78) { px(xx, yy, CONTORNO); continue; }
    const l = -u * 0.6 - v * 0.7;
    const R = on ? RAMP.cian : RAMP.piedra;
    px(xx, yy, R[clamp(Math.round(3 + l * 2 + (bayer(xx, yy) - 0.5) * 0.6), 1, 5)]);
  }
  return c;
}
function dibujarTorreta() {
  const t = torretaAqui();
  if (!t) return;
  if (!sprTorreta) sprTorreta = { on: hacerSpriteTorreta(true), off: hacerSpriteTorreta(false) };
  const im = t.activa ? sprTorreta.on : sprTorreta.off;
  { // (ya se dibuja dentro de dibujarEnvuelto, con la escena)
    ctx.drawImage(im, t.x - 7, t.y - 30);
    if (!t.activa) return;
    // rayitos que saltan de la esfera
    if (Math.random() < 0.5) {
      let x = t.x, y = t.y - 26;
      const a = Math.random() * Math.PI * 2;
      ctx.fillStyle = Math.random() < 0.5 ? RAMP.cian[4] : RAMP.hueso[5];
      for (let k = 0; k < 7; k++) {
        x += Math.cos(a) * 1.6 + (Math.random() - 0.5) * 2; y += Math.sin(a) * 1.6 + (Math.random() - 0.5) * 2;
        ctx.fillRect(Math.round(x), Math.round(y), 1, 1);
      }
    }
  }
}
if (window.AM) Object.defineProperties(window.AM, Object.getOwnPropertyDescriptors({ ponerTorreta, alternarTorreta, anotarCambios, restaurarCambios }));
