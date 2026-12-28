'use strict';
// ============================================================
//  EL EDITOR DE CONSTRUCCIÓN: como un programa de pixel art
//  lápiz, cubo, goma, mover la vista, malla, deshacer y rehacer.
//  ed.modo: 'paredes' (se dibuja sobre el mundo), 'dibujo' (el plano de un
//  objeto, en una mesa de dibujo), 'colocar' (un objeto armado que se pone
//  en el mundo) o 'mover' (elegir uno ya puesto).
//  Un dedo usa la herramienta; dos dedos mueven y acercan la vista.
// ============================================================
let ed = null;
const ANCHO_ESCOTILLA = 7;
const MESA_W = 40, MESA_H = 32, MAX_PLANOS = 40, ALCANCE_OBRA = 170;
const HERRAMIENTAS = { lapiz: 'Lápiz', cubo: 'Cubo de pintura', goma: 'Goma', mano: 'Mover la vista' };
const ICONOS = {
  lapiz: ['......kk', '.....kRRk', '....kyyRk', '...kyyyk.', '..kyyyk..', '.kLyyk...', '.kLLk....', '.kkk.....'],
  cubo: ['...kkk...', '..k...k..', '.kwwwwwk.', 'kBBBBBBBk', 'kgBBBBBgk', '.kgggggkB', '.kgggggkB', '..kkkkk.B'],
  goma: ['....kkkk.', '...kQQQQk', '..kQQQQQk', '.kwwQQQk.', 'kwwwwQk..', 'kwwwwk...', '.kkkk....'],
  mano: ['....k....', '...kwk...', '.k..w..k.', 'kwwwwwwwk', '.k..w..k.', '...kwk...', '....k....'],
  malla: ['w.w.w.w.w', 'wwwwwwwww', 'w.w.w.w.w', 'wwwwwwwww', 'w.w.w.w.w', 'wwwwwwwww', 'w.w.w.w.w'],
  deshacer: ['..w......', '.ww......', 'wwwwwww..', '.ww....w.', '..w....w.', '.......w.', '...wwww..'],
  rehacer: ['......w..', '......ww.', '..wwwwwww', '.w....ww.', '.w....w..', '.w.......', '..wwww...'],
  mas: ['...ww...', '...ww...', '...ww...', 'wwwwwwww', 'wwwwwwww', '...ww...', '...ww...', '...ww...'],
  menos: ['........', '........', '........', 'wwwwwwww', 'wwwwwwww', '........', '........', '........'],
};
function puedeConstruir() { return !!mapa.construir && PLANO && MUNDO !== 3 && !vuelo && estado === 'juego'; }
$('b-construir').addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); activarAudio(); if (puedeConstruir()) { SFX.bip(); abrirConstruir(); } });
addEventListener('keydown', e => {
  if (e.code === 'KeyB' && puedeConstruir()) abrirConstruir();
  else if (e.code === 'KeyR' && ed && !e.repeat) { if (ed.modo === 'colocar') { invertirMueble(ed.o); SFX.bip(); } else if (ed.modo === 'mover' && ed.sel) invertirElegido(); }
});

// ---------- el menú: ¿paredes u objetos? ----------
function abrirConstruir() {
  if (gato.sentado) gato.sentado = null;
  abrirLista('construir', '¿Qué vas a construir?', () => [
    { n: 'Paredes', coste: 'frente, dentro y atrás', ok: () => true, hacer: () => { cerrarLista(); abrirParedes(); } },
    { n: 'Dibujar un objeto nuevo', coste: 'se guarda como plano', ok: () => mapa.planos.length < MAX_PLANOS, motivo: () => 'Ya no caben más planos: borra alguno.', hacer: () => { cerrarLista(); abrirDibujo(null); } },
    ...mapa.planos.map(p => { const q = costoDibujo(p.d); return { n: 'Plano: ' + p.n, coste: textoCosto(q) + (faltaPara(q) ? ' · faltan ' + faltaPara(q) : ''), ok: () => true, hacer: () => abrirPlano(p) }; }),
    ...(muebles.length ? [{ n: 'Mover, invertir o desarmar objetos', coste: 'al desarmar recuperas el material', ok: () => true, hacer: () => { cerrarLista(); abrirMover(); } }] : []),
    { n: 'Cerrar', ok: () => true, hacer: () => cerrarLista() },
  ]);
  lista.foco = [gato.x, gato.y];
}
function abrirPlano(p) {
  const q = costoDibujo(p.d), que = p.comp === 'cerradura' ? 'cerradura (puerta)' : p.comp === 'escotilla' ? 'escotilla (puerta de techo o suelo)' : p.comp === 'tuberia' ? 'tubería' : p.comp || 'decoración';
  abrirLista('construir', `${p.n}: ${p.w} × ${p.h} píxeles, ${p.suelto ? 'suelto' : 'anclado ' + ['atrás', 'dentro', 'al frente'][p.dim]}, ${que}.`, () => [
    { n: 'Construir', coste: textoCosto(q), ok: () => !faltaPara(q), motivo: () => `Te faltan ${faltaPara(q)}. El Make-o-matic los hace con tablas, hierro y cristal.`, hacer: () => { cerrarLista(); abrirColocar(p, null); } },
    { n: 'Hacer y guardar en la mochila', coste: textoCosto(q), ok: () => !faltaPara(q), motivo: () => `Te faltan ${faltaPara(q)}.`, hacer: () => { pagar(q); aMochila({ n: p.n, w: p.w, h: p.h, d: p.d, suelto: p.suelto, comp: p.comp, dim: p.dim, bocas: p.bocas, x: 0, y: 0, cosas: {} }); guardarPartida(); decirEnPanel(`${p.n}: ya está en tu mochila. Llévalo en la mano y ponlo con ${tecla('X')}.`); } }, // (recoger.js)
    { n: 'Editar el dibujo', ok: () => true, hacer: () => { cerrarLista(); abrirDibujo(p); } },
    { n: 'Borrar plano', coste: 'no se puede deshacer', ok: () => true, hacer: () => { mapa.planos = mapa.planos.filter(o => o !== p); guardarPartida(); cerrarLista(); abrirConstruir(); } },
    { n: 'Volver', ok: () => true, hacer: () => { cerrarLista(); abrirConstruir(); } },
  ]);
  lista.foco = [gato.x, gato.y];
}

// ---------- abrir y cerrar ----------
function abrirEditor(e) {
  ed = Object.assign({ h: 'lapiz', color: { m: 1 }, malla: true, hechos: [], rehechos: [], neto: [0, 0, 0, 0], usado: {}, msg: '', msgT: 0, cam: { x: gato.x, y: gato.y - 8, z: 4 }, camAntes: { x: camara.x, y: camara.y, z: camara.z } }, e);
  estado = 'editor';
  pista(''); cartel(''); $('aviso').classList.add('oculto'); avisoT = 0;
  $('hud').classList.add('oculto'); $('editor').classList.remove('oculto');
  armarBotones();
}
function cerrarEditor() {
  Object.assign(camara, ed.camAntes);
  ed = null; dedos.clear(); trazo = null; gesto = null;
  $('editor').classList.add('oculto'); $('ed-guardar').classList.add('oculto'); $('hud').classList.remove('oculto');
  estado = 'juego';
}
function abrirParedes() {
  asegurarCapas();
  abrirEditor({ modo: 'paredes', capa: DENTRO, antes: alcanceMichi() });
  decirEd(vistos.editor ? '' : 'Dibuja con un dedo. Con dos dedos mueves y acercas la vista'); vistos.editor = true;
}
function abrirDibujo(p) {
  const m = new Uint8Array(MESA_W * MESA_H), c = new Uint8Array(MESA_W * MESA_H);
  if (p) { const x0 = (MESA_W - p.w) >> 1, y0 = MESA_H - 4 - p.h; for (let y = 0; y < p.h; y++) for (let x = 0; x < p.w; x++) { const q = leerPx(p.d[y * p.w + x]), i = (Math.max(0, y0) + y) * MESA_W + x0 + x; m[i] = q[0]; c[i] = q[1]; } }
  const bocas0 = p && p.bocas && p.bocas.map(q => (Math.max(0, MESA_H - 4 - p.h) + ((q / p.w) | 0)) * MESA_W + ((MESA_W - p.w) >> 1) + q % p.w);
  abrirEditor({ modo: 'dibujo', m, c, plano: p, bocas0, cam: { x: MESA_W / 2, y: MESA_H - 14, z: 6 } });
}
function abrirColocar(p, viejo, mochila) { // mochila: el objeto ya estaba hecho y guardado (recoger.js)
  const o = viejo || { n: p.n, w: p.w, h: p.h, d: p.d, suelto: p.suelto, comp: p.comp, dim: p.dim, bocas: p.bocas, flip: false, ab: true, cosas: {} };
  if (!viejo) { o.x = Math.round(gato.x + (gato.miraLocal[0] < 0 ? -o.w - 6 : 6)); o.y = Math.round(gato.y + 3 - o.h); }
  abrirEditor({ modo: 'colocar', o, viejo: viejo && { x: o.x, y: o.y, flip: o.flip }, mochila, h: 'colocar' });
  decirEd('Arrástralo hasta su lugar');
}
function abrirMover() { abrirEditor({ modo: 'mover', h: 'elegir', sel: null }); decirEd('Toca un objeto para elegirlo'); }
function decirEd(t, dur = 3.5) { if (ed) { ed.msg = t; ed.msgT = dur; pintarTextoEd(); } }

// ---------- el lienzo: el mundo (con sus capas) o la mesa de dibujo ----------
const enMesa = () => ed.modo === 'dibujo';
function celdaEd(x, y) { // el número de la celda en (x, y), o -1 si queda fuera
  if (enMesa()) return x >= 0 && y >= 0 && x < MESA_W && y < MESA_H ? y * MESA_W + x : -1;
  return enMundo(x, y) && Math.abs(difX(x, gato.x)) <= ALCANCE_OBRA ? idx(x, y) : -1;
}
const matEd = i => enMesa() ? ed.m[i] : capas.m[ed.capa][i];
const colEd = i => enMesa() ? ed.c[i] : capas.c[ed.capa][i];
function escribirEd(k, i, m, c) { if (enMesa()) { ed.m[i] = m; ed.c[i] = c; } else ponerCelda(k, i, m, c); }
function libreEd(i) { // ¿se puede construir ahí?
  if (enMesa()) return true;
  const t = T[i];
  if (t !== VACIO && t !== TUNEL && t < T_MADERA) return false;
  if (ed.capa !== DENTRO) return true;
  if (t >= T_MADERA && !hayConstr(DENTRO, i)) return false; // la hoja de una puerta cerrada
  const x = i % W, y = (i / W) | 0, dx = Math.round(difX(x, Math.floor(gato.x - 3)));
  return !(dx >= 0 && dx < 6 && y >= Math.floor(gato.y - 3) - 4 && y < Math.floor(gato.y - 3) + 6); // ni encima del michi
}
const quedaMat = m => enMesa() ? 1e9 : tengo(MAT[m].id) - ed.neto[m];
const quedaPig = c => enMesa() || c < 2 ? 1e9 : pigmentoQueda(c) - (ed.usado[c] || 0);

// un cambio: [capa, celda, material y color antes, material y color después]
function contarEd(q, s) {
  const [, , m0, c0, m1, c1] = q;
  ed.neto[m0] -= s; ed.neto[m1] += s;
  if (c1 >= 2 && c1 !== c0) ed.usado[c1] = (ed.usado[c1] || 0) + s;
}
function cambiarEd(i, m, c) {
  const m0 = matEd(i), c0 = colEd(i);
  if (m0 === m && c0 === c) return;
  const q = [enMesa() ? 0 : ed.capa, i, m0, c0, m, c];
  escribirEd(q[0], i, m, c); contarEd(q, 1); trazo.cambios.push(q);
}
function usarEn(i, borrar) { // lápiz o goma en una celda; devuelve false si se acabó el material
  if (i < 0) return true;
  if (borrar) { if (matEd(i)) cambiarEd(i, 0, 0); return true; }
  if (ed.color.m) {
    const m = ed.color.m;
    if (matEd(i) === m || !libreEd(i)) return true;
    if (quedaMat(m) <= 0) { faltaMat(m); return false; }
    cambiarEd(i, m, 0); return true;
  }
  const c = ed.color.c; // pintura: solo tiñe madera o metal ya puestos
  const m = matEd(i);
  if (!sePinta(m)) { trazo[m ? 'vidrio' : 'vacio'] = true; return true; }
  if (colEd(i) === c) return true;
  if (quedaPig(c) <= 0) { decirEd('Se acabó ese pigmento. Picto-Miau vende más'); return false; }
  cambiarEd(i, m, c); return true;
}
const NO_VIDRIO = 'La pintura no se pega al vidrio: tiñe madera y metal', NO_VACIO = 'Primero arma la pared y después la pintas';
function faltaMat(m) { decirEd(`Se acabó tu ${MAT[m].nombre}. El Make-o-matic hace más con ${['', 'tablas', 'hierro', 'cristal'][m]}`); if (!trazo || !trazo.aviso) SFX.no(); if (trazo) trazo.aviso = true; }
function cubo(x, y) {
  const i0 = celdaEd(x, y);
  if (i0 < 0) return;
  const pinta = !ed.color.m, m0 = matEd(i0), c0 = colEd(i0);
  if (pinta && !sePinta(m0)) { decirEd(m0 ? NO_VIDRIO : NO_VACIO); SFX.no(); return; }
  if (!pinta && m0 === ed.color.m) return;
  if (!libreEd(i0) && !m0) { SFX.no(); return; }
  // se expande desde el toque por las celdas iguales, primero las más cercanas
  const vistas = new Set([i0]), cola = [[x, y]], area = [];
  for (let k = 0; k < cola.length; k++) {
    const [a, b] = cola[k], i = celdaEd(a, b);
    area.push(i);
    if (!m0 && !enMesa() && (Math.abs(a - x) > 90 || Math.abs(b - y) > 60) || area.length > 6000) { decirEd('El contorno está abierto: ciérralo antes de rellenar'); SFX.no(); return; }
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const j = celdaEd(a + dx, b + dy);
      if (j < 0) { if (!m0) { decirEd('El contorno está abierto: ciérralo antes de rellenar'); SFX.no(); return; } continue; }
      if (vistas.has(j) || matEd(j) !== m0 || (sePinta(m0) && colEd(j) !== c0)) continue;
      if (!m0 && !enMesa() && (esMuro(j) || !libreEd(j))) continue; // el relleno se detiene en la tierra y en las paredes
      vistas.add(j); cola.push([a + dx, b + dy]);
    }
  }
  let faltan = 0;
  for (const i of area) {
    if (pinta) { if (quedaPig(ed.color.c) <= 0) { decirEd('Se acabó ese pigmento. Picto-Miau vende más'); break; } cambiarEd(i, m0, ed.color.c); }
    else if (quedaMat(ed.color.m) <= 0) faltan++; else cambiarEd(i, ed.color.m, 0);
  }
  if (faltan) { faltaMat(ed.color.m); decirEd(`Faltaron ${faltan} píxeles de ${MAT[ed.color.m].nombre} para rellenarlo`); }
  else SFX.viga();
}
const esMuro = i => ed.capa === ATRAS && hayConstr(DENTRO, i) > 0; // la pared de atrás se rellena entre las paredes de dentro
function deshacer(atras) {
  const de = atras ? ed.hechos : ed.rehechos, a = atras ? ed.rehechos : ed.hechos, t = de.pop();
  if (!t) { SFX.no(); return; }
  if (atras) for (let k = t.length - 1; k >= 0; k--) { const q = t[k]; escribirEd(q[0], q[1], q[2], q[3]); contarEd(q, -1); }
  else for (const q of t) { escribirEd(q[0], q[1], q[4], q[5]); contarEd(q, 1); }
  a.push(t); SFX.bip(); pintarTextoEd(); pintarMateriales();
}

// ---------- dedos ----------
const dedos = new Map();
let trazo = null, gesto = null;
const lienzoEd = $('ed-lienzo');
const enPantalla = e => { const b = cv.getBoundingClientRect(); return [(e.clientX - b.left) / b.width * VW, (e.clientY - b.top) / b.height * VH]; };
const aCelda = ([sx, sy]) => [Math.floor(ed.cam.x + (sx - VW / 2) / ed.cam.z), Math.floor(ed.cam.y + (sy - VH / 2) / ed.cam.z)];
function moverVista(dx, dy) {
  ed.cam.x -= dx / ed.cam.z; ed.cam.y -= dy / ed.cam.z;
  if (enMesa()) { ed.cam.x = clamp(ed.cam.x, 0, MESA_W); ed.cam.y = clamp(ed.cam.y, 0, MESA_H); }
  else { ed.cam.x = clamp(ed.cam.x, gato.x - ALCANCE_OBRA, gato.x + ALCANCE_OBRA); ed.cam.y = clamp(ed.cam.y, 10, H - 5); }
}
function zoomEd(z, sx = VW / 2, sy = VH / 2) {
  const z0 = ed.cam.z, z1 = clamp(z, 2, 12);
  ed.cam.x += (sx - VW / 2) * (1 / z0 - 1 / z1); ed.cam.y += (sy - VH / 2) * (1 / z0 - 1 / z1);
  ed.cam.z = z1; moverVista(0, 0);
}
function empezarTrazo(p) {
  trazo = { cambios: [], ant: aCelda(p), sigue: true };
  const [x, y] = trazo.ant;
  if (ed.h === 'cubo') cubo(x, y); else trazo.sigue = usarEn(celdaEd(x, y), ed.h === 'goma');
}
function seguirTrazo(p) {
  if (!trazo || ed.h === 'cubo') return;
  let [x, y] = trazo.ant; const [x1, y1] = aCelda(p);
  const dx = Math.abs(x1 - x), dy = Math.abs(y1 - y), sx = Math.sign(x1 - x), sy = Math.sign(y1 - y);
  let er = dx - dy;
  while ((x !== x1 || y !== y1) && trazo.sigue) { const e2 = 2 * er; if (e2 > -dy) { er -= dy; x += sx; } if (e2 < dx) { er += dx; y += sy; } trazo.sigue = usarEn(celdaEd(x, y), ed.h === 'goma'); }
  trazo.ant = [x1, y1];
}
function terminarTrazo(cancelar) {
  if (!trazo) return;
  const t = trazo; trazo = null;
  if (cancelar) { for (let k = t.cambios.length - 1; k >= 0; k--) { const q = t.cambios[k]; escribirEd(q[0], q[1], q[2], q[3]); contarEd(q, -1); } }
  else if (t.cambios.length) { ed.hechos.push(t.cambios); if (ed.hechos.length > 200) ed.hechos.shift(); ed.rehechos = []; if (!t.aviso) ed.msgT = 0; ed.malT = 0; }
  else if (t.vidrio) decirEd(NO_VIDRIO);
  else if (t.vacio) decirEd(NO_VACIO);
  pintarTextoEd(); pintarMateriales();
}
lienzoEd.addEventListener('pointerdown', e => {
  if (!ed) return;
  e.preventDefault();
  try { lienzoEd.setPointerCapture(e.pointerId); } catch (er) { /* nada */ }
  const p = enPantalla(e);
  dedos.set(e.pointerId, p);
  if (dedos.size === 2) { // segundo dedo: no era un trazo, es mover y acercar
    terminarTrazo(true);
    if (ed.eligeBocas && ed.bocasAntes) { ed.eligeBocas = ed.bocasAntes; ed.bocasAntes = null; armarBotones(); }
    const [a, b] = [...dedos.values()]; gesto = { pinza: Math.hypot(a[0] - b[0], a[1] - b[1]) || 1, z: ed.cam.z, c: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2] };
    return;
  }
  if (dedos.size > 2 || gesto) return;
  if (ed.modo === 'colocar') { const [x, y] = aCelda(p); if (!tocaMueble(ed.o, x - 1, y - 1, 3, 3)) { ed.o.x = envolverX(x - (ed.o.w >> 1)); ed.o.y = y - (ed.o.h >> 1); } gesto = { arrastra: [x, y], x: ed.o.x, y: ed.o.y }; pintarTextoEd(); return; }
  if (ed.modo === 'mover') { elegirMueble(...aCelda(p)); return; }
  if (ed.eligeBocas) { ed.bocasAntes = null; tocarBoca(...aCelda(p)); return; } // (tuberias.js)
  if (ed.h === 'mano') { gesto = { mano: p }; return; }
  empezarTrazo(p);
});
lienzoEd.addEventListener('pointermove', e => {
  if (!ed || !dedos.has(e.pointerId)) return;
  const p = enPantalla(e);
  dedos.set(e.pointerId, p);
  if (gesto && gesto.pinza && dedos.size >= 2) {
    const [a, b] = [...dedos.values()], c = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], d = Math.hypot(a[0] - b[0], a[1] - b[1]) || 1;
    moverVista(c[0] - gesto.c[0], c[1] - gesto.c[1]); gesto.c = c;
    const z = Math.round(gesto.z * d / gesto.pinza); if (z !== ed.cam.z) zoomEd(z, c[0], c[1]);
  } else if (gesto && gesto.mano) { moverVista(p[0] - gesto.mano[0], p[1] - gesto.mano[1]); gesto.mano = p; }
  else if (gesto && gesto.arrastra) { const [x, y] = aCelda(p); ed.o.x = envolverX(gesto.x + x - gesto.arrastra[0]); ed.o.y = clamp(gesto.y + y - gesto.arrastra[1], 0, H - ed.o.h); pintarTextoEd(); }
  else if (trazo) seguirTrazo(p);
});
function soltarDedo(e) {
  if (!dedos.delete(e.pointerId) || !ed) return;
  if (trazo) terminarTrazo(false);
  if (!dedos.size) gesto = null;
}
lienzoEd.addEventListener('pointerup', soltarDedo);
lienzoEd.addEventListener('pointercancel', soltarDedo);
lienzoEd.addEventListener('wheel', e => { if (!ed) return; e.preventDefault(); const [x, y] = enPantalla(e); zoomEd(ed.cam.z + (e.deltaY < 0 ? 1 : -1), x, y); }, { passive: false });

// ---------- terminar ----------
function cancelarEd() {
  if (trazo) terminarTrazo(true);
  if (ed.modo === 'paredes') { while (ed.hechos.length) { const t = ed.hechos.pop(); for (let k = t.length - 1; k >= 0; k--) escribirEd(...t[k].slice(0, 4)); } }
  if (ed.modo === 'colocar' && ed.viejo && ed.o.flip !== ed.viejo.flip) invertirMueble(ed.o);
  if (ed.modo === 'colocar' && ed.viejo && !ed.mochila) { Object.assign(ed.o, ed.viejo); muebles.push(ed.o); if (esPuerta(ed.o) && !ed.o.ab) cerrarHoja(ed.o); refrescarFrente(); }
  cerrarEditor();
}
function aceptarEd() {
  if (trazo) terminarTrazo(false);
  if (ed.modo === 'paredes') {
    if (!ed.hechos.length) { cerrarEditor(); return; }
    const mal = encerradas(ed.antes);
    if (mal.length) { ed.mal = new Set(); for (const i of mal) for (let b = 0; b < ALTO_PASO; b++) for (let a = 0; a < 6; a++) ed.mal.add(idx(i % W + a, ((i / W) | 0) + b)); ed.malT = 4; SFX.no(); decirEd('Quedaría cerrado: deja un paso de 6 × 10 para el michi. Después lo cierras con una puerta', 5); return; }
    pagar({ mat: ed.neto, tinte: ed.usado });
    const primera = !mapa.refugio; mapa.refugio = true;
    SFX.comprar(); cerrarEditor(); guardarPartida();
    aviso(primera ? '¡Tu primera construcción! Constructo Cat estaría orgulloso' : '¡Construido!', 2.5);
  } else if (ed.modo === 'dibujo') abrirGuardar();
  else if (ed.modo === 'colocar') {
    const o = ed.o, no = porQueNo(o);
    if (no) { SFX.no(); decirEd(no); return; }
    if (!ed.viejo) pagar(costoDibujo(o.d));
    if (ed.mochila) sacarDeMochila(o);
    o.vy = 0; o.tRev = 0; muebles.push(o);
    if (esPuerta(o)) { if (o.ab === undefined) o.ab = true; if (!o.ab) cerrarHoja(o); }
    refrescarFrente(); SFX.comprar(); cerrarEditor(); guardarPartida();
    aviso(esPuerta(o) ? `${o.n}: ábrela y ciérrala con ${tecla('A')}` : o.comp === 'montable' ? `Acércate y siéntate con ${tecla('A')}` : o.item === 'carbon' ? 'Dispárale con el láser para encenderlo. Apóyalo en metal' : o.item === 'queso' ? 'Dispárale con el láser para fundirlo' : o.comp === 'recostable' ? `Acércate y recuéstate con ${tecla('A')}` : esTuberia(o) ? textoTubo(o) : o.comp === 'escalable' ? 'Sube y baja con el joystick' : o.comp === 'repisa' ? `Pon cosas en tu ${o.n.toLowerCase()} con ${tecla('A')}` : `¡Listo! ${o.n}`, 2.5);
  }
}
function porQueNo(o) { // por qué no se puede poner ahí (o '' si se puede)
  let choca = false, sujeto = false, enFrente = 0, n = 0;
  cadaPixel(o, (x, y) => {
    n++;
    if (!enMundo(x, y)) { choca = true; return; }
    const t = tipo(x, y), i = idx(x, y);
    if (hayConstr(FRENTE, i)) enFrente++;
    if (o.dim === FRENTE) { if (solidoGato(t) && t < T_MADERA) choca = true; return; }
    if (!esPuerta(o) && solidoGato(t)) choca = true;
    if (hayConstr(ATRAS, i)) sujeto = true;
    if (esTuberia(o) && muebles.some(q => q !== o && esTuberia(q) && tocaMueble(q, x - 1, y - 1, 3, 3) && [-1, 0, 1].some(b => [-1, 0, 1].some(a => letraMundo(q, envolverX(x + a), y + b) !== '.')))) sujeto = true; // un tramo se sujeta del otro
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (solidoGato(tipo(x + a, y + b))) sujeto = true;
  });
  if (esPuerta(o)) { const hoja = celdasPuerta(o); if (!hoja.length || hoja.filter(([i]) => solidoGato(T[i])).length > hoja.length * 0.3) /* un escalón del suelo se perdona */ return `La línea de cierre de la ${esEscotilla(o) ? 'escotilla' : 'puerta'} choca con algo`; }
  if (choca) return 'Aquí choca con una pared o con el suelo';
  if (o.suelto) return '';
  if (o.dim === FRENTE) return enFrente > n * 0.4 ? '' : 'Va anclado al frente: ponlo sobre una fachada';
  return sujeto ? '' : 'Va anclado: tiene que tocar una pared, el suelo o la pared de atrás';
}
function elegirMueble(x, y) {
  ed.sel = [...muebles].reverse().find(o => tocaMueble(o, x, y, 1, 1)) || [...muebles].reverse().find(o => tocaMueble(o, x - 2, y - 2, 5, 5)) || null;
  if (ed.sel) SFX.bip();
  decirEd(ed.sel ? ed.sel.n : 'Toca un objeto para elegirlo'); armarBotones();
}
function sacarElegido() { const o = ed.sel, ab = o.ab; quitarMuebles(m => m === o); o.ab = ab; return o; }
function moverElegido() { const o = sacarElegido(); cerrarEditor(); abrirColocar(null, o); }
function invertirElegido() { // sin moverlo de su sitio; si en espejo no cabe, queda como estaba
  const o = ed.sel, cerrada = esPuerta(o) && !o.ab;
  if (cerrada) abrirHoja(o);
  invertirMueble(o);
  const no = porQueNo(o);
  if (no) invertirMueble(o);
  if (cerrada && (no || !michiEstorba(o))) cerrarHoja(o); // si el michi quedó en medio, queda abierta
  refrescarFrente();
  if (no) { SFX.no(); decirEd('Invertido no cabe ahí: ' + no.charAt(0).toLowerCase() + no.slice(1)); return; }
  SFX.bip(); guardarPartida();
}
function recogerElegido() {
  const o = ed.sel;
  guardarMueble(o); ed.sel = null; guardarPartida();
  if (!muebles.length) { cerrarEditor(); aviso(`${o.n} a la mochila`, 2); return; }
  decirEd(`${o.n} a la mochila`); armarBotones();
}
function desarmarElegido() {
  if (ed.sel.item) { recogerElegido(); return; } // un material no se desarma
  const o = sacarElegido(), q = costoDibujo(o.d);
  soltarCosas(o); pagar({ mat: q.mat.map(v => -v), tinte: {} }); // vuelve el material, la pintura no
  SFX.viga(); ed.sel = null; guardarPartida();
  if (!muebles.length) { cerrarEditor(); aviso(`Recuperaste ${textoCosto({ mat: q.mat, tinte: {} })}`, 2.5); return; }
  decirEd(`Recuperaste ${textoCosto({ mat: q.mat, tinte: {} })}`); armarBotones();
}

// ---------- guardar un plano: nombre, física, capa y comportamiento ----------
const OPC = {
  fisica: [['suelto', 'Suelto', 'Cae al suelo, como una silla'], ['anclado', 'Anclado', 'Queda fijo donde lo pongas, como un cuadro']],
  dim: [[ATRAS, 'Atrás', 'Colgado en la pared del fondo'], [DENTRO, 'Dentro', 'Junto al michi'], [FRENTE, 'Frente', 'En la fachada, como una ventana']],
  comp: [['', 'Ninguno', ''], ['montable', 'Montable', 'El michi se sienta en él'], ['recostable', 'Recostable', 'Una cama: el michi se acuesta y duerme'], ['escalable', 'Escalable', 'Se sube y se baja con el joystick, como un andamio'], ['repisa', 'Repisa', 'Guarda cosas en sus huecos y encima'], ['cerradura', 'Cerradura', 'Es una puerta: cerrada se ve solo su última línea de la derecha'], ['escotilla', 'Escotilla', 'Una puerta para techos y suelos: cerrada se ve solo su última línea de abajo. Invertida, cierra arriba'], ['tuberia', 'Tubería', 'Lleva agua cuesta abajo, gota a gota, de una boca a la otra']],
};
function recorteMesa() {
  let x0 = 99, y0 = 99, x1 = -1, y1 = -1;
  for (let y = 0; y < MESA_H; y++) for (let x = 0; x < MESA_W; x++) if (ed.m[y * MESA_W + x]) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  if (x1 < 0) return null;
  let d = '';
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) d += letraPx(ed.m[y * MESA_W + x], ed.c[y * MESA_W + x]);
  return { w: x1 - x0 + 1, h: y1 - y0 + 1, d, x0, y0 };
}
function abrirGuardar() {
  const r = recorteMesa();
  if (!r) { SFX.no(); decirEd('Todavía no has dibujado nada'); return; }
  const p = ed.plano, g0 = ed.g;
  ed.g = { r, fisica: p && !p.suelto ? 'anclado' : 'suelto', dim: p ? p.dim : DENTRO, comp: p ? p.comp : '', bocas: ed.g ? ed.g.bocas : ed.bocas0 }; // bocas: celdas de la mesa (tuberias.js)
  if (g0) Object.assign(ed.g, { fisica: g0.fisica, dim: g0.dim, comp: g0.comp }); // lo ya elegido no se pierde al volver a dibujar
  if (ed.g.comp === 'tuberia' && !/[MÀ-ÿ]/.test(r.d)) ed.g.comp = '';
  if (!g0) $('ed-nombre').value = p ? p.n : '';
  $('ed-guardar').classList.remove('oculto');
  pintarGuardar();
}
function pintarGuardar() {
  const g = ed.g;
  if (esPuerta(g) || esTuberia(g)) g.fisica = 'anclado';
  if (g.comp || g.fisica === 'suelto') { if (g.comp !== 'repisa' || g.fisica === 'suelto' || g.dim === FRENTE) g.dim = DENTRO; }
  for (const k in OPC) {
    const f = $('ed-op-' + k); f.innerHTML = '';
    for (const [v, n] of OPC[k]) {
      if (v === 'tuberia' && !/[MÀ-ÿ]/.test(g.r.d)) continue; // solo con metal
      const b = document.createElement('button'), no = (k === 'dim' && v !== DENTRO && (g.fisica === 'suelto' || (g.comp && !(g.comp === 'repisa' && v === ATRAS)))) || (k === 'fisica' && v === 'suelto' && (esPuerta(g) || esTuberia(g)));
      b.textContent = n; b.className = 'ed-op' + (g[k] === v ? ' sel' : '') + (no ? ' no' : '');
      b.addEventListener('click', () => { if (no) { SFX.no(); return; } if (v === 'tuberia') { SFX.bip(); elegirBocas(); return; } g[k] = v; SFX.bip(); pintarGuardar(); });
      f.appendChild(b);
    }
  }
  const nota = [OPC.fisica, OPC.dim, OPC.comp].map((l, k) => (l.find(o => o[0] === g[['fisica', 'dim', 'comp'][k]]) || [])[2]).filter((t, k) => t && !(k === 1 && (g.fisica === 'suelto' || g.comp)));
  $('ed-nota').textContent = nota.join('. ') + '. Cuesta ' + textoCosto(costoDibujo(g.r.d)) + '.';
}
function guardarPlano() {
  const g = ed.g, n = $('ed-nombre').value.trim().slice(0, 18);
  if (!n) { SFX.no(); $('ed-nota').textContent = 'Ponle un nombre a tu objeto.'; $('ed-nombre').focus(); return; }
  if (g.comp === 'repisa' && !ranurasDe(g.r).length) { SFX.no(); $('ed-nota').textContent = 'Para ser repisa necesita una tabla de 4 píxeles o más, con 4 libres encima.'; return; }
  if (g.comp === 'cerradura' && g.r.h < ALTO_MICHI) { SFX.no(); $('ed-nota').textContent = `Una puerta debe medir al menos ${ALTO_MICHI} píxeles de alto, como el michi.`; return; }
  if (g.comp === 'escotilla' && g.r.w < ANCHO_ESCOTILLA) { SFX.no(); $('ed-nota').textContent = `Una escotilla debe medir al menos ${ANCHO_ESCOTILLA} píxeles de ancho para que pase el michi.`; return; }
  if (g.comp === 'recostable' && camaDe(g.r).n < 8) { SFX.no(); $('ed-nota').textContent = 'Para recostarse necesita una superficie pareja de 8 píxeles o más de ancho.'; return; }
  if (g.comp === 'tuberia') { const no = porQueNoTubo(MESA_W, MESA_H, metalMesa, g.bocas); if (no) { SFX.no(); $('ed-nota').textContent = no + '.'; return; } }
  const p = { n, w: g.r.w, h: g.r.h, d: g.r.d, suelto: g.fisica === 'suelto', dim: g.dim, comp: g.comp };
  if (g.comp === 'tuberia') p.bocas = g.bocas.map(q => (((q / MESA_W) | 0) - g.r.y0) * g.r.w + q % MESA_W - g.r.x0);
  const k = ed.plano ? mapa.planos.indexOf(ed.plano) : -1;
  if (k >= 0) mapa.planos[k] = p; else mapa.planos.push(p);
  $('ed-nombre').blur(); SFX.comprar(); cerrarEditor(); guardarPartida(); abrirPlano(p);
}
$('ed-g-ok').addEventListener('click', guardarPlano);
$('ed-g-no').addEventListener('click', () => $('ed-guardar').classList.add('oculto'));
$('ed-nombre').addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') $('ed-nombre').blur(); });
$('ed-nombre').addEventListener('keyup', e => e.stopPropagation());

// ---------- botones ----------
function botonEd(donde, { icono, texto, titulo, sel, no, clase }, f) {
  const b = document.createElement('button');
  b.className = 'ed-b' + (sel ? ' sel' : '') + (no ? ' no' : '') + (clase ? ' ' + clase : '');
  if (titulo) b.setAttribute('aria-label', titulo);
  if (icono) b.appendChild(hacerSprite(ICONOS[icono]));
  if (texto) b.appendChild(document.createTextNode(texto));
  b.addEventListener('click', e => { e.stopPropagation(); if (ed) f(); });
  $(donde).appendChild(b);
  return b;
}
function armarBotones() {
  for (const id of ['ed-izq', 'ed-capas', 'ed-fin']) $(id).innerHTML = '';
  const dibuja = (ed.modo === 'paredes' || ed.modo === 'dibujo') && !ed.eligeBocas;
  if (dibuja) {
    for (const k in HERRAMIENTAS) botonEd('ed-izq', { icono: k, titulo: HERRAMIENTAS[k], sel: ed.h === k }, () => { ed.h = k; SFX.bip(); decirEd(HERRAMIENTAS[k], 1.2); armarBotones(); });
    botonEd('ed-izq', { icono: 'deshacer', titulo: 'Deshacer' }, () => deshacer(true));
    botonEd('ed-izq', { icono: 'rehacer', titulo: 'Rehacer' }, () => deshacer(false));
  }
  botonEd('ed-izq', { icono: 'malla', titulo: 'Malla', sel: ed.malla }, () => { ed.malla = !ed.malla; SFX.bip(); armarBotones(); });
  botonEd('ed-izq', { icono: 'mas', titulo: 'Acercar' }, () => zoomEd(ed.cam.z + 1));
  botonEd('ed-izq', { icono: 'menos', titulo: 'Alejar' }, () => zoomEd(ed.cam.z - 1));
  if (ed.modo === 'paredes') for (const k of [FRENTE, DENTRO, ATRAS]) botonEd('ed-capas', { texto: NOMBRE_CAPA[k], sel: ed.capa === k }, () => { ed.capa = k; SFX.bip(); decirEd(['La pared del fondo', 'Paredes de los lados y techo: el michi choca con ellas', 'La fachada: desaparece cuando el michi entra'][k], 2.5); armarBotones(); });
  if (ed.modo === 'mover' && ed.sel) { botonEd('ed-capas', { texto: 'Mover' }, moverElegido); botonEd('ed-capas', { texto: 'Invertir' }, invertirElegido); botonEd('ed-capas', { texto: 'Recoger' }, recogerElegido); botonEd('ed-capas', { texto: 'Desarmar' }, desarmarElegido); }
  if (ed.eligeBocas) {
    botonEd('ed-fin', { texto: 'Volver', clase: 'rojo' }, () => terminarBocas(false));
    botonEd('ed-fin', { texto: 'Usar estas bocas', clase: 'verde', no: ed.eligeBocas.length !== 2 }, () => terminarBocas(true));
    pintarMateriales(); pintarTextoEd();
    return;
  }
  botonEd('ed-fin', { texto: ed.modo === 'mover' ? 'Listo' : 'Cancelar', clase: 'rojo' }, () => { SFX.bip(); cancelarEd(); });
  if (ed.modo === 'colocar' && ed.accion) botonEd('ed-fin', { texto: ed.accion, clase: 'verde' }, hacerAccionEd); // baldes y botellas (liquidos.js)
  if (ed.modo === 'colocar' && !RECIPIENTES[ed.o.item]) botonEd('ed-fin', { texto: 'Invertir' }, () => { invertirMueble(ed.o); SFX.bip(); pintarTextoEd(); });
  if (ed.modo !== 'mover') botonEd('ed-fin', { texto: ed.modo === 'dibujo' ? 'Guardar' : ed.modo === 'colocar' ? 'Colocar' : 'Construir', clase: 'verde' }, aceptarEd);
  pintarMateriales(); pintarTextoEd();
}
function pintarMateriales() {
  const c = $('ed-der');
  c.classList.toggle('oculto', !(ed.modo === 'paredes' || ed.modo === 'dibujo') || !!ed.eligeBocas);
  const y = c.scrollTop;
  c.innerHTML = '';
  const chip = (col, texto, sel, f, no) => {
    const b = document.createElement('button'); b.className = 'ed-chip' + (sel ? ' sel' : '') + (no ? ' no' : '');
    const i = document.createElement('i'); i.style.background = col; b.appendChild(i);
    const s = document.createElement('span'); s.textContent = texto; b.appendChild(s);
    b.addEventListener('click', () => { f(); if (ed.h === 'goma' || ed.h === 'mano') ed.h = 'lapiz'; SFX.bip(); armarBotones(); }); c.appendChild(b);
  };
  const k = enMesa() ? FRENTE : ed.capa;
  for (let m = 1; m <= 3; m++) chip(hexConstr(m, 0, k), enMesa() ? MAT[m].nombre : `${MAT[m].nombre} ${Math.max(0, quedaMat(m))}`, ed.color.m === m, () => { ed.color = { m }; }, quedaMat(m) <= 0);
  const pig = PIGMENTOS.map((p, q) => q + 2).filter(q => pigmentoQueda(q) > 0);
  const t = document.createElement('div'); t.className = 'ed-tit'; t.textContent = pig.length ? 'Pintar madera o metal' : 'Pigmentos: en la tienda de Picto-Miau'; c.appendChild(t);
  if (pig.length) chip(hexConstr(1, 0, k), 'sin pintar', ed.color.c === 0, () => { ed.color = { c: 0 }; });
  for (const q of pig) chip(hexConstr(1, q, k), enMesa() ? pigmentoDe(q).nombre : `${pigmentoDe(q).nombre} ${quedaPig(q)}`, ed.color.c === q, () => { ed.color = { c: q }; }, quedaPig(q) <= 0);
  c.scrollTop = y;
}
function pintarTextoEd() {
  if (!ed) return;
  let t = ed.msgT > 0 ? ed.msg : '';
  const ac = ed.modo === 'colocar' ? accionRecipiente(ed.o) : null, ofrece = ac && ac.n || '';
  if (ofrece !== (ed.accion || '')) { ed.accion = ofrece; armarBotones(); return; } // el botón aparece solo donde hay algo que guardar o vaciar
  if (ed.modo === 'colocar') { const no = porQueNo(ed.o); t = ac && ac.txt || no || (ed.msgT > 0 && ed.msg) || (ed.o.suelto ? 'Al soltarlo caerá hasta el suelo' : esTuberia(ed.o) ? textoTubo(ed.o) : 'Aquí queda bien'); }
  if (!t && ed.eligeBocas) t = `Bocas de la tubería: ${ed.eligeBocas.length} de 2`;
  if (!t && ed.modo === 'dibujo') { const r = recorteMesa(); t = r ? `${r.w} × ${r.h} · ${textoCosto(costoDibujo(r.d))}` : 'Mesa de dibujo: el michi está de referencia'; }
  if (!t && ed.modo === 'paredes') { const p = [1, 2, 3].filter(m => ed.neto[m]).map(m => `${ed.neto[m] > 0 ? 'usas' : 'recuperas'} ${Math.abs(ed.neto[m])} ${MAT[m].nombre}`); t = p.join(' · ') || NOMBRE_CAPA[ed.capa]; }
  $('ed-texto').textContent = t;
}
function actualizarEditor(dt) {
  if (!ed) return;
  if (ed.msgT > 0 && (ed.msgT -= dt) <= 0) pintarTextoEd();
  if (ed.malT > 0) ed.malT -= dt;
  if (!$('ed-guardar').classList.contains('oculto')) return;
  const paso = 60 * dt; // teclado y mando: mover la vista o el objeto
  if (ed.modo === 'colocar') { if (pulsado.arriba) ed.o.y--; if (pulsado.abajo) ed.o.y++; const l = Math.abs(ent.x) > 0.5 ? Math.sign(ent.x) : 0; if (l && l !== ed.lx) ed.o.x = envolverX(ed.o.x + l); ed.lx = l; if (l || pulsado.arriba || pulsado.abajo) pintarTextoEd(); if (pulsado.a && ed.accion) { hacerAccionEd(); return; } }
  else if (ent.x || ent.y) moverVista(-ent.x * paso * 2, -ent.y * paso * 2);
  if (pulsado.pausa) { if (ed.eligeBocas) terminarBocas(false); else cancelarEd(); return; }
  if (!enMesa()) { camara.x = Math.round(ed.cam.x * ed.cam.z) / ed.cam.z; camara.y = Math.round(ed.cam.y * ed.cam.z) / ed.cam.z; camara.z = ed.cam.z; camara.ang = 0; }
}

// ---------- dibujo ----------
function fachadaVisibleEditor() { return !(ed && ((ed.modo === 'paredes' && ed.capa !== FRENTE) || (ed.modo === 'colocar' && ed.o.dim !== FRENTE) || ed.modo === 'mover' && !(ed.sel && ed.sel.dim === FRENTE) && muebles.some(o => o.dim !== FRENTE))); }
function mallaEd(x0, y0, x1, y1) {
  const g = 1 / ed.cam.z;
  for (let x = Math.floor(x0); x <= x1; x++) { ctx.globalAlpha = x % BLOQUE ? 0.1 : 0.26; ctx.fillStyle = '#ffffff'; ctx.fillRect(x, y0, g, y1 - y0); }
  for (let y = Math.floor(y0); y <= y1; y++) { ctx.globalAlpha = y % BLOQUE ? 0.1 : 0.26; ctx.fillStyle = '#ffffff'; ctx.fillRect(x0, y, x1 - x0, g); }
  ctx.globalAlpha = 1;
}
function dibujarEditorMundo() { // encima de la escena, con la cámara puesta
  if (!ed || enMesa()) return;
  const mw = VW / camara.z / 2 + 1, mh = VH / camara.z / 2 + 1, x0 = Math.floor(camara.x - mw), x1 = Math.ceil(camara.x + mw), y0 = Math.max(0, Math.floor(camara.y - mh)), y1 = Math.min(H, Math.ceil(camara.y + mh));
  if (ed.modo === 'paredes' && ed.capa === ATRAS) { // la pared de atrás que queda tapada por las de dentro se marca con un punto
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { const i = idx(x, y); if (capas.m[ATRAS][i] && capas.m[DENTRO][i]) { ctx.fillStyle = hexConstr(capas.m[ATRAS][i], capas.c[ATRAS][i], ATRAS); ctx.fillRect(x + 0.25, y + 0.25, 0.5, 0.5); } }
  }
  if (ed.malla && camara.z >= 3) mallaEd(x0, y0, x1, y1);
  if (ed.malT > 0 && Math.floor(tiempo * 6) % 2) { ctx.fillStyle = '#ff004d'; ctx.globalAlpha = 0.4; for (const i of ed.mal) { const x = i % W; for (const o of [-W, 0, W]) if (x + o >= x0 && x + o < x1) ctx.fillRect(x + o, (i / W) | 0, 1, 1); } ctx.globalAlpha = 1; }
  const cerca = x => camara.x + difX(x, camara.x);
  if (ed.modo === 'colocar') {
    const o = ed.o, x = Math.round(cerca(o.x + o.w / 2) - o.w / 2), mal = !ed.accion && porQueNo(o), im = imagenMueble(o);
    ctx.globalAlpha = 0.9; ctx.drawImage(im, x, o.y); ctx.globalAlpha = 1;
    if (esPuerta(o)) { ctx.fillStyle = '#ffec27'; ctx.globalAlpha = 0.6 + 0.3 * Math.sin(tiempo * 6); if (esEscotilla(o)) ctx.fillRect(x, filaPuerta(o), o.w, 1); else ctx.fillRect(o.flip ? x : x + o.w - 1, o.y, 1, o.h); ctx.globalAlpha = 1; } // la línea que queda al cerrar
    const cubo = siluetaCubo(o); // el bloque de tierra que se va a sacar o a dejar (liquidos.js)
    if (cubo) { ctx.fillStyle = '#ffec27'; ctx.globalAlpha = 0.35 + 0.1 * Math.sin(tiempo * 6); for (const [a, b] of cubo) ctx.fillRect(Math.round(cerca(a + 0.5) - 0.5), b, 1, 1); ctx.globalAlpha = 1; }
    ctx.strokeStyle = mal ? '#ff004d' : '#00e436'; ctx.lineWidth = 0.5; ctx.strokeRect(x - 0.5, o.y - 0.5, o.w + 1, o.h + 1);
  }
  if (ed.modo === 'mover') for (const o of muebles) { const x = Math.round(cerca(o.x + o.w / 2) - o.w / 2); ctx.strokeStyle = o === ed.sel ? '#ffec27' : 'rgba(255,255,255,.45)'; ctx.lineWidth = 0.5; ctx.strokeRect(x - 0.5, o.y - 0.5, o.w + 1, o.h + 1); }
}
function dibujarEditorPantalla() { // la mesa de dibujo tapa el mundo
  if (!ed || !enMesa()) return;
  const z = ed.cam.z;
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1;
  ctx.fillStyle = RAMP.gris[0]; ctx.fillRect(0, 0, VW, VH);
  ctx.setTransform(z, 0, 0, z, Math.round(VW / 2 - ed.cam.x * z), Math.round(VH / 2 - ed.cam.y * z));
  ctx.fillStyle = RAMP.azul[1]; ctx.fillRect(0, 0, MESA_W, MESA_H);
  ctx.globalAlpha = 0.35; ctx.drawImage(SPR.quieto, 1, MESA_H - 14); ctx.globalAlpha = 1; // el michi, para comparar el tamaño
  ctx.fillStyle = RAMP.azul[0]; ctx.fillRect(0, MESA_H - 4, MESA_W, 4);
  for (let i = 0; i < ed.m.length; i++) if (ed.m[i]) { ctx.globalAlpha = ed.m[i] === 3 ? 0.7 : 1; ctx.fillStyle = hexConstr(ed.m[i], ed.c[i], FRENTE); ctx.fillRect(i % MESA_W, (i / MESA_W) | 0, 1, 1); }
  ctx.globalAlpha = 1;
  if (ed.malla) mallaEd(0, 0, MESA_W, MESA_H);
  dibujarBocasMesa(); // (tuberias.js)
  ctx.setTransform(1, 0, 0, 1, 0, 0);
}
