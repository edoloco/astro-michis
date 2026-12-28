'use strict';
// ============================================================
//  MATERIALES Y COMIDA COLOCADOS EN EL MUNDO
//  Un material puesto es un mueble suelto con `item` (la clave del
//  inventario): cae, se apoya en repisas y mesas, y se recoge igual que los
//  objetos (recoger.js). Los disparos y el fuego lo cambian: el queso se
//  funde, el pez se cocina, el carbón arde e ilumina y la pólvora explota.
//  Lo que arde prende la madera que toca; el metal lo sostiene sin problema.
// ============================================================
const DIBUJO_COSA = {
  hierro: [['piedra', 'oro'], ['.kkkk.', 'k45B3k', 'k3BC2k', 'k2332k', '.kkkk.']],
  polvora: [['gris', 'oro'], ['..kk..', '.k43k.', '.k2Dk.', 'k4332k', 'kkkkkk']],
  carbon: [['gris'], ['.kkkk..', 'k2431k.', 'k43112k', 'k21134k', '.kkkkk.']],
  hojas: [['hierba'], ['..kkk.', '.k454k', 'k4543k', 'k543k.', 'kkkk..']],
  cristal: [['azul'], ['..kk..', '.k54k.', '.k54kk', 'k5k43k', 'k43k2k', 'kkkkkk']],
  oro: [['oro'], ['.kkkk.', 'k4543k', 'k5332k', 'k3221k', '.kkkk.']],
  litio: [['hierba', 'oro', 'hueso'], ['.kkk.', 'kkckk', 'k244k', 'k2D4k', 'k2D2k', 'k222k', 'kkkkk']],
  ramas: [['madera'], ['kkkkkkkk', 'k454443k', 'k343332k', 'kkkkkkkk']],
  cuerda: [['arena'], ['.kkkk.', 'k4242k', 'k2kk4k', 'k4242k', '.kkkk.']],
  fibra: [['hierba'], ['k4k4k', 'k343k', '.k3k.', 'k434k', 'k3k3k']],
  papel: [['hueso'], ['kkkkk', 'k554k', 'k225k', 'k544k', 'kkkkk']],
  quesoFundido: [['oro'], ['..4554..', '.4554543', '35443433']],
};
SPR.quesoFundido = dibujarItem(DIBUJO_COSA.quesoFundido[0], DIBUJO_COSA.quesoFundido[1]);
SPR_ITEM.quesoFundido = 'quesoFundido';
const COMIBLES = ['queso', 'quesoFundido', 'pescado', 'pezCocido', 'leche', 'catnip'];
const ARDE = { carbon: 180, ramas: 12, hojas: 5, papel: 4, fibra: 5, cuerda: 6, polvora: 0.25 }; // segundos encendido
const CON_CALOR = { queso: 'quesoFundido', pescado: 'pezCocido' }; // en qué se convierte con un disparo o junto al fuego (las frutas, en cocina.js)

// ---------- en la mano y en la mochila ----------
COMIDAS.quesoFundido = { nombre: 'queso fundido', vit: 45, frase: '¡Queso fundido! Estira y estira...' };
COSAS_REPISA.quesoFundido = ['quesoFundido', 'Queso fundido'];
USO_ITEM.quesoFundido = 'Se come: +45 de hambre.';
OBJETOS.quesoFundido = { nombre: 'Queso fundido', cant: () => inv.quesoFundido || 0, usar: () => comerDeLaMano('quesoFundido') };
for (const k of Object.keys(DIBUJO_COSA)) if (!OBJETOS[k]) OBJETOS[k] = { nombre: mayus(NOMBRE_ITEM[k]), cant: () => tengo(k), usar: () => { porColocar = nuevaCosa(k); }, aqui: () => MUNDO !== 3, material: true };
OBJETOS.huevo = { nombre: 'Huevo de cucatruca', cant: () => inv.huevo || 0, usar: () => { porColocar = nuevaCosa('huevo'); }, aqui: () => MUNDO !== 3, material: true };
// la comida se come con un toque de X y se coloca manteniéndolo
let usoLargo = null; // { k, t, comer }
for (const k of COMIBLES) { const comer = OBJETOS[k].usar; OBJETOS[k].usar = () => { if (MUNDO === 3) comer(); else usoLargo = { k, t: 0, comer }; }; }
function actualizarUsoLargo(dt) {
  if (!usoLargo) return;
  const u = usoLargo;
  if (!ent.usar) { usoLargo = null; u.comer(); }
  else if ((u.t += dt) >= 0.45) { usoLargo = null; porColocar = nuevaCosa(u.k); }
}

// ---------- la cosa puesta ----------
const cvCosa = {};
function imagenCosa(k, flip) {
  const c = k + (flip ? '-' : '');
  if (cvCosa[c]) return cvCosa[c];
  if (!flip) return cvCosa[c] = DIBUJO_COSA[k] ? dibujarItem(DIBUJO_COSA[k][0], DIBUJO_COSA[k][1]) : SPR[SPR_ITEM[k]];
  const im = imagenCosa(k), cv = document.createElement('canvas'), x = cv.getContext('2d');
  cv.width = im.width; cv.height = im.height; x.scale(-1, 1); x.drawImage(im, -im.width, 0);
  return cvCosa[c] = cv;
}
const formaCosa = {};
function formaDe(k) { // la silueta como dibujo de mueble: así cae y se apoya igual que los demás
  if (formaCosa[k]) return formaCosa[k];
  const im = imagenCosa(k), cv = document.createElement('canvas'), x = cv.getContext('2d', { willReadFrequently: true });
  cv.width = im.width; cv.height = im.height; x.drawImage(im, 0, 0);
  const p = x.getImageData(0, 0, im.width, im.height).data;
  let d = '';
  for (let i = 3; i < p.length; i += 4) d += p[i] ? 'M' : '.';
  return formaCosa[k] = { w: im.width, h: im.height, d };
}
function nuevaCosa(k) { return Object.assign({ n: nombreItem(k), item: k, suelto: true, dim: DENTRO, comp: '', x: 0, y: 0, flip: false, ab: true, cosas: {} }, formaDe(k)); }
function gastarCosa(k) { gastar(k, 1); if (!(tengo(k) > 0)) asegurarMano(); }
function recogerCosa(o) {
  quitarMuebles(m => m === o);
  const b = nave.descubierta || !(o.item in MATERIALES) ? inv : inv.bolsa;
  b[o.item] = (b[o.item] || 0) + 1;
  SFX.guardar(); aviso(`+1 ${o.n.toLowerCase()}`, 1.4);
}
function convertirCosa(o, k) {
  const pie = o.y + o.h, cx = o.x + o.w / 2, f = formaDe(k);
  Object.assign(o, f, { item: k, n: nombreItem(k), y: pie - f.h, x: Math.round(cx - f.w / 2), tRev: 0 });
}
const centroCosa = o => [envolverX(o.x + o.w / 2), o.y + o.h / 2];
function calentarCosa(o) { // un disparo, una explosión o el fuego de al lado; devuelve si le hizo algo
  if (o.fuego > 0) return false;
  const [x, y] = centroCosa(o), k = o.item;
  if (CON_CALOR[k]) {
    convertirCosa(o, CON_CALOR[k]);
    for (let i = 0; i < 8; i++) particula(x, y - 1, (Math.random() - 0.5) * 20, -8 - Math.random() * 14, i % 2 ? RAMP.oro[4] : RAMP.hueso[3], 0.7);
    tono(300, 0.2, 'sawtooth', 0.04, 120);
    return true;
  }
  if (!ARDE[k]) return false;
  o.fuego = ARDE[k];
  if (k !== 'polvora') ruidoS(0.25, 0.08, 700);
  return true;
}
function golpearCosa(o) { // un disparo
  const antes = o.item;
  if (!calentarCosa(o)) { if (!o.fuego) tono(1500, 0.05, 'square', 0.03, 800); return; }
  if (CON_CALOR[antes]) avisoCocido(o.item); // (cocina.js)
  else if (antes === 'carbon') aviso('¡El carbón se encendió! Quema la madera que toca: apóyalo en metal', 3);
}
function disparoACosa(x, y) { // lo que se colocó y lo que está en las repisas
  for (const o of muebles) {
    if (o.fuera || o.dim === FRENTE) continue;
    if (o.item) { if (tocaMueble(o, x - 1, y - 1, 3, 4)) { golpearCosa(o); return true; } continue; }
    if (o.comp !== 'repisa' || !o.cosas) continue;
    const r = ranurasDe(o);
    for (const k in o.cosas) {
      if (!r[k] || !CON_CALOR[o.cosas[k]] || Math.abs(difX(x, o.x + r[k][0])) > 3.5 || y > o.y + r[k][1] || y < o.y + r[k][1] - 5) continue;
      o.cosas[k] = CON_CALOR[o.cosas[k]]; tono(300, 0.2, 'sawtooth', 0.04, 120); avisoCocido(o.cosas[k]);
      return true;
    }
  }
  return false;
}
function apagarCosa(o) {
  const [x, y] = centroCosa(o);
  o.fuego = 0;
  for (let i = 0; i < 6; i++) particula(x, y - 2, (Math.random() - 0.5) * 10, -12, RAMP.gris[4], 0.8);
  ruidoS(0.3, 0.06, 2500);
}

// ---------- el fuego de las cosas ----------
let tCosas = 0;
function actualizarCosas(dt) {
  if (!muebles.some(o => o.item)) return;
  const toca = (tCosas -= dt) <= 0;
  if (toca) tCosas = 0.4;
  const llueve = clima.ev === 'lluvia' || clima.ev === 'nieve', explotan = [];
  for (const o of muebles) {
    if (!o.item || o.fuera) continue;
    const [cx, cy] = centroCosa(o);
    if (!(o.fuego > 0)) { if (toca && !CON_CALOR[o.item] && fuegoAlLado(o)) calentarCosa(o); continue; }
    o.fuego -= dt;
    if (o.fuego <= 0) {
      o.fuera = true;
      if (o.item === 'polvora') explotan.push([cx, cy]); else for (let i = 0; i < 6; i++) particula(cx, cy, (Math.random() - 0.5) * 14, -6, RAMP.gris[3], 0.8);
      continue;
    }
    if (Math.random() < dt * 5) particula(cx + (Math.random() - 0.5) * o.w * 0.7, o.y - 2, (Math.random() - 0.5) * 6, -14 - Math.random() * 10, Math.random() < 0.7 ? RAMP.oro[2] : RAMP.gris[3], 0.6);
    if (gato.vivo && estado === 'juego' && !(gato.tQuema > 0) && Math.abs(difX(cx, gato.x)) < o.w / 2 + 2 && Math.abs(cy - gato.y) < 5) { gato.tQuema = 1.5; danarGato(1, 'fuego'); }
    if (!toca) continue;
    if (tipo(Math.floor(cx), Math.floor(cy)) === AGUA || (llueve && !bajoTecho(cx, o.y))) { apagarCosa(o); continue; }
    prenderLoQueToca(o);
  }
  if (muebles.some(o => o.fuera)) quitarMuebles(o => o.fuera);
  for (const [x, y] of explotan) explotar(x, y, 8);
}
function bajoTecho(x, y) { for (let yy = Math.floor(y) - 1; yy >= 0; yy--) if (solidoGato(tipo(Math.floor(x), yy))) return true; return false; }
function fuegoAlLado(o) { // llamas de la construcción pegadas, o algo encendido a menos de 3 píxeles o justo debajo
  for (const p of muebles) if (p !== o && p.item && p.fuego > 0 && tocaMueble(p, o.x - 3, o.y - 3, o.w + 6, o.h + 6)) return true;
  for (const p of muebles) if (p !== o && p.item && p.fuego > 0 && tocaMueble(o, p.x, p.y - ALTO_LLAMA, p.w, ALTO_LLAMA)) return true;
  if (fuegos.size) for (let y = o.y - 1; y <= o.y + o.h; y++) for (let x = o.x - 1; x <= o.x + o.w; x++) if (enMundo(x, y) && fuegos.has(DENTRO * N + idx(x, y))) return true;
  return false;
}
const ALTO_LLAMA = 10; // píxeles que sube la llama por encima de lo que arde
function prenderLoQueToca(o) { // la madera donde se apoya y la que alcanzan las llamas; nunca el metal
  const madera = [];
  cadaPixel(o, (x, y) => {
    for (const [a, b] of [[0, 1], [1, 0], [-1, 0], [0, -1]]) if (enMundo(x + a, y + b) && tipo(x + a, y + b) === T_MADERA) madera.push(idx(x + a, y + b));
    for (const p of muebles) if (!p.item && p.dim !== FRENTE && !p.fuera && !(p.arde > 0) && leerPx(letraMundo(p, x, y + 1))[0] === 1 && Math.random() < 0.2) p.arde = 1.5;
  });
  // la llama sube: quema la madera que tiene encima, sea pared u objeto, hasta que la tapa algo que no arde
  const llama = [];
  for (let cx = 0; cx < o.w; cx++) for (let y = o.y; y >= o.y - ALTO_LLAMA; y--) {
    const x = envolverX(o.x + cx);
    if (!enMundo(x, y)) break;
    const i = idx(x, y), t = T[i];
    if (solidoGato(t) && t !== T_MADERA) break;
    let tapa = false;
    for (const p of muebles) {
      if (p.item || p.fuera || p.dim === FRENTE && bajoTecho(x, y)) continue;
      const m = leerPx(letraMundo(p, x, y))[0];
      if (m === 1 && !(p.arde > 0)) p.arde = 1.5; else if (m > 1 && p.dim === DENTRO) tapa = true;
    }
    if (tapa) break;
    if (t === T_MADERA) madera.push(i);
    for (const k of [ATRAS, FRENTE]) if (hayConstr(k, i) === 1 && !bajoTecho(x, y)) llama.push([k, i]); // dentro de un refugio, la pared de atrás y la fachada no se prenden solas
  }
  for (let q = 0; q < 3 && llama.length; q++) { const [k, i] = llama[Math.floor(Math.random() * llama.length)]; prenderVivo(k, i, FUERZA_CARBON); }
  for (let k = 0; k < 3 && madera.length; k++) { const i = madera[Math.floor(Math.random() * madera.length)]; if (hayConstr(DENTRO, i)) prenderVivo(DENTRO, i, FUERZA_CARBON); else { const q = puertaEn(i); if (q && !(q.arde > 0)) q.arde = 1.5; } }
}
let focosCosas = [];
function quitarFocosCosas() { for (const q of focosCosas) fuegos.delete(q); focosCosas = []; }
function dibujarFuegoCosas() { // llamas sobre lo encendido, y su luz
  for (const o of muebles) {
    if (!o.item || !(o.fuego > 0)) continue;
    const debil = Math.min(1, 0.35 + o.fuego / 20), f = Math.floor(tiempo * 10);
    for (let cx = 0; cx < o.w; cx++) {
      const borde = Math.min(cx, o.w - 1 - cx), h = Math.round((1 + borde * 1.3 + hash2(cx + o.x, f) * 2.5) * debil);
      if (h < 1) continue;
      const x = Math.round(o.x) + cx, y = o.y + 2;
      ctx.fillStyle = RAMP.rojo[3]; ctx.fillRect(x, y - h, 1, h);
      if (h > 1) { ctx.fillStyle = RAMP.oro[2]; ctx.fillRect(x, y - h + 1, 1, h - 1); }
      if (h > 3) { ctx.fillStyle = RAMP.oro[4]; ctx.fillRect(x, y - 2, 1, 2); }
    }
    const lx = Math.floor(envolverX(o.x + o.w / 2)), v = debil * (0.92 + 0.08 * Math.sin(tiempo * 13 + o.x));
    if (typeof luzExtra === 'function') luzExtra(lx, o.y, v, v * 0.62, v * 0.28, Math.round(12 * debil)); // (ambiente.js)
    else if (enMundo(lx, o.y)) { const q = 3 * N + idx(lx, o.y); fuegos.set(q, 1); focosCosas.push(q); } // sin ella, un foco en «fuegos» que dura solo este cuadro
  }
}

// ---------- la pared de atrás se quema en la misma proporción que lo de dentro ----------
// cuánto se extiende el fuego: el del carbón se lleva casi todo lo que alcanza, el del láser solo una parte
const FUERZA_CARBON = 0.72, FUERZA_LASER = 0.58;
let fuegoVivo = new Map(); // celda (como en fuegos) -> fuerza
function prenderVivo(k, i, f) { encender(k, i); const q = k * N + i; if (fuegos.has(q)) fuegoVivo.set(q, Math.max(f, fuegoVivo.get(q) || 0)); }
function prenderDisparo(x, y) { // el borde del hoyo que dejó el láser queda en llamas
  for (let b = -2; b <= 2; b++) for (let a = -2; a <= 2; a++) {
    if (!enMundo(x + a, y + b)) continue;
    const i = idx(x + a, y + b);
    if (hayConstr(DENTRO, i) === 1) prenderVivo(DENTRO, i, FUERZA_LASER);
    else { const p = T[i] === T_MADERA && puertaEn(i); if (p && !(p.arde > 0)) p.arde = 2; }
  }
}
function extenderVivo(k, i, f) {
  const x = i % W, y = (i / W) | 0;
  for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (enMundo(x + a, y + b) && Math.random() < f - b * 0.12 && (k === DENTRO || !bajoTecho(x + a, y + b))) { const j = idx(x + a, y + b); if (capas.m[k][j] === 1) prenderVivo(k, j, f); } // hacia arriba prende más
}
let fondos = [], deFondo = new Set(); // zonas en llamas { x, y, razon, debe } y celdas que arden por esto (no contagian)
function quemarFondo(x, y) { // se quemó una celda de «dentro»
  let z = fondos.find(f => Math.abs(difX(f.x, x)) < 45 && Math.abs(f.y - y) < 35);
  if (!z) { // cuánta pared de atrás hay por cada celda de dentro, al empezar el incendio
    let a = 0, d = 1;
    for (let yy = y - 40; yy <= y + 40; yy++) for (let xx = x - 50; xx <= x + 50; xx++) if (enMundo(xx, yy)) { const i = idx(xx, yy); if (capas.m[ATRAS][i]) a++; if (capas.m[DENTRO][i]) d++; }
    fondos.push(z = { x, y, razon: a / d, debe: 0 });
  }
  z.debe += z.razon;
  for (let r = 0; r <= 50 && z.debe >= 1; r++) for (let yy = y - r; yy <= y + r && z.debe >= 1; yy++) for (let xx = x - r; xx <= x + r && z.debe >= 1; xx += Math.abs(yy - y) === r ? 1 : Math.max(1, r * 2)) {
    if (!enMundo(xx, yy)) continue;
    const i = idx(xx, yy), q = ATRAS * N + i;
    if (capas.m[ATRAS][i] !== 1 || fuegos.has(q)) continue;
    encender(ATRAS, i, 0.4 + Math.random() * 1.2 + r * 0.03); deFondo.add(q); z.debe--;
  }
}
