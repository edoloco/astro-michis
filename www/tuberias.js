'use strict';
// ============================================================
//  TUBERÍAS: objetos de metal que llevan agua de una boca a la otra
//  Al elegir el uso «Tubería» se vuelve al dibujo para marcar dos bocas:
//  cada una es un solo píxel de metal en una punta del tubo.
//  El agua va gota a gota y solo por gravedad: entra si su superficie está
//  tan alta como lo más alto del tubo y sale si la otra boca queda más abajo.
//  Ni se crea ni se pierde: cada gota es un píxel de agua que cambia de lugar.
//  o.bocas = [k, k]: posiciones en el dibujo (o.d), sin contar la inversión.
// ============================================================
const VEL_GOTA = 34;                 // píxeles por segundo dentro del tubo
const GOTAS_SEG = [3, 14];           // gotas por segundo: más mientras más desnivel hay
const LADO4 = [[0, -1], [1, 0], [-1, 0], [0, 1]];
const esTuberia = o => o.comp === 'tuberia';
const esMetalPx = ch => leerPx(ch)[0] === 2;

// ---------- el dibujo: qué puntas sirven y por dónde va el agua ----------
// una boca es una punta: metal que toca al resto del tubo por un solo píxel
function esPunta(w, h, metal, k) {
  const x = k % w, y = (k / w) | 0, hay = (a, b) => x + a >= 0 && x + a < w && y + b >= 0 && y + b < h && metal((y + b) * w + x + a);
  if (k < 0 || !metal(k)) return false;
  const lados = LADO4.filter(([a, b]) => hay(a, b)), esquinas = [[1, 1], [1, -1], [-1, 1], [-1, -1]].filter(([a, b]) => hay(a, b));
  if (lados.length > 1) return false;
  if (!lados.length) return esquinas.length === 1;
  return esquinas.every(([a, b]) => a === lados[0][0] || b === lados[0][1]); // una esquina suelta sería otro tubo pegado
}
// de una boca a la otra por el metal, subiendo lo menos posible; null si no están unidas
function caminoTubo(w, h, metal, a, b) {
  for (let tope = Math.min((a / w) | 0, (b / w) | 0); tope >= 0; tope--) {
    const de = new Map([[a, -1]]), cola = [a];
    for (let q = 0; q < cola.length && !de.has(b); q++) {
      const x = cola[q] % w, y = (cola[q] / w) | 0;
      for (const [dx, dy] of DIR8) {
        const nx = x + dx, ny = y + dy, j = ny * w + nx;
        if (nx < 0 || nx >= w || ny < tope || ny >= h || de.has(j) || !metal(j)) continue;
        de.set(j, cola[q]); cola.push(j);
      }
    }
    if (!de.has(b)) continue;
    const r = [];
    for (let j = b; j !== -1; j = de.get(j)) r.push(j);
    return { cel: r.reverse(), alto: tope }; // alto: la fila más alta por donde pasa
  }
  return null;
}
function porQueNoTubo(w, h, metal, bocas) { // por qué el dibujo no sirve de tubería (o '')
  if (!bocas || bocas.length !== 2) return 'Elige las dos bocas de la tubería: toca Tubería';
  if (!bocas.every(k => esPunta(w, h, metal, k))) return 'Cada boca debe ser un solo píxel, en una punta del tubo';
  return caminoTubo(w, h, metal, bocas[0], bocas[1]) ? '' : 'Las dos bocas tienen que estar unidas por metal';
}
const cvTubo = new WeakMap(); // lo que se calcula del dibujo y las gotas que van adentro (no se guarda)
function tuboDe(o) {
  let v = cvTubo.get(o);
  if (v && v.d === o.d && v.b === o.bocas) return v;
  const ok = o.bocas && o.bocas.length === 2 && o.bocas.every(k => esMetalPx(o.d[k]));
  v = { d: o.d, b: o.bocas, cam: ok ? caminoTubo(o.w, o.h, k => esMetalPx(o.d[k]), o.bocas[0], o.bocas[1]) : null, gotas: [], t: 0, sale: 0, rev: 0, flujo: null };
  cvTubo.set(o, v);
  return v;
}
const celdaTubo = (o, k) => { const cx = k % o.w; return [envolverX(o.x + (o.flip ? o.w - 1 - cx : cx)), o.y + ((k / o.w) | 0)]; };
function textoTubo(o) { // al colocarla: ¿va a correr el agua?
  const { cam } = tuboDe(o);
  if (!cam) return 'Está rota: el agua no pasa';
  const [a, b] = o.bocas.map(k => (k / o.w) | 0);
  if (a === b) return 'Las bocas quedan a la misma altura: el agua no baja';
  return cam.alto < Math.min(a, b) ? 'Tiene una subida: solo pasa si el agua está más alta que ella' : 'Cuesta abajo: el agua entra por la boca de arriba';
}

// ---------- agujeros: el tubo tapa el hoyo de un píxel por donde cruza una pared ----------
let sellos = new Map(); // celda -> tubería
function soltarSellos(o) { // o = una, o todas si falta
  for (const [i, p] of sellos) if (!o || p === o) { sellos.delete(i); if (T[i] === T_METAL && !hayConstr(DENTRO, i)) despejarCelda(i); }
}
function sellarAgujeros() {
  const van = new Map(), firme = (x, y) => enMundo(x, y) && solidoGato(tipo(x, y)) && !sellos.has(idx(x, y));
  for (const o of muebles) if (esTuberia(o) && !o.fuera && !o.vy) cadaPixel(o, (x, y, m, c) => {
    if (enMundo(x, y) && ((firme(x, y - 1) && firme(x, y + 1)) || (firme(x - 1, y) && firme(x + 1, y)))) van.set(idx(x, y), [o, m, c]);
  });
  for (const [i] of [...sellos]) if (!van.has(i) || T[i] !== T_METAL) { sellos.delete(i); if (T[i] === T_METAL && !hayConstr(DENTRO, i)) despejarCelda(i); }
  for (const [i, [o, m, c]] of van) {
    if (sellos.has(i)) { sellos.set(i, o); continue; }
    if (m !== 2 || !esHueco(T[i])) continue;
    T[i] = T_METAL; colExtra[i] = pxConstr(m, c, FRENTE); vis[i] = 1; pintar(i); sellos.set(i, o);
  }
}
function romperSello(i) { // una explosión alcanzó el tapón (construccion.js)
  const o = sellos.get(i);
  if (!o) return false;
  sellos.delete(i); romperPixel(o, i % W, (i / W) | 0);
  return true;
}

// ---------- el agua en cada boca ----------
// la superficie del agua a la que pertenece la celda i: { y, altos: [celdas con aire encima] }
function superficieDe(i0) {
  const filas = [], vistas = new Set([i0]), altos = [];
  const poner = i => { const y = (i / W) | 0; (filas[y] = filas[y] || []).push(i); };
  let y = (i0 / W) | 0, tope = y;
  poner(i0);
  for (let n = 0; n < 3000 && y < H; n++) { // siempre lo más alto primero
    if (!filas[y] || !filas[y].length) { if (altos.length) break; y++; continue; }
    const i = filas[y].pop(), x = i % W;
    if (y < tope) tope = y;
    if (i >= W && esHueco(T[i - W])) altos.push(i);
    if (altos.length >= 90) break;
    for (const [dx, dy] of LADO4) {
      if (!enMundo(x + dx, y + dy)) continue;
      const j = idx(x + dx, y + dy);
      if (T[j] === AGUA && !vistas.has(j)) { vistas.add(j); poner(j); }
    }
    if (filas[y - 1] && filas[y - 1].length) y--;
  }
  const y1 = altos.reduce((m, i) => Math.min(m, (i / W) | 0), H);
  return altos.length ? { y: y1, altos: altos.filter(i => ((i / W) | 0) === y1) } : { y: tope, altos };
}
function alrededorBoca(o, n) { // las celdas de una boca: la de enfrente, ella misma y las demás que no son tubo
  const { cam } = tuboDe(o), k = o.bocas[n], [x, y] = celdaTubo(o, k), [vx, vy] = celdaTubo(o, n ? cam.cel[cam.cel.length - 2] : cam.cel[1]);
  const dx = Math.round(difX(x, vx)), dy = y - vy, r = [];
  for (const [a, b] of [[dx, dy], [0, 0], [0, 1], [1, 0], [-1, 0], [0, -1]]) {
    if (!enMundo(x + a, y + b)) continue;
    if ((a || b) && letraMundo(o, envolverX(x + a), y + b) !== '.') continue;
    const j = idx(x + a, y + b);
    if (!r.includes(j)) r.push(j);
  }
  return r;
}
// la última capa de agua se junta a un lado del fondo: si el suelo es parejo, igual llega a la boca
function aguaPorElFondo(cels) {
  for (const i of cels) {
    if (!esHueco(T[i]) || i + W >= N || esHueco(T[i + W])) continue;
    const x = i % W, y = (i / W) | 0;
    for (const d of [-1, 1]) for (let k = 1; k < 90; k++) {
      const j = idx(x + d * k, y);
      if (T[j] === AGUA) return j;
      if (!esHueco(T[j]) || esHueco(T[j + W])) break;
    }
  }
  return undefined;
}
function mirarBoca(o, n) { // { y, cels, agua: superficie o null }
  const cels = alrededorBoca(o, n), i = cels.find(j => T[j] === AGUA);
  return { y: celdaTubo(o, o.bocas[n])[1], cels, agua: i === undefined ? null : superficieDe(i) };
}
function empalme(o, n) { // la tubería que sigue donde termina esta: [tubería, su boca] si baja desde ahí
  const [x, y] = celdaTubo(o, o.bocas[n]);
  for (const p of muebles) {
    if (p === o || !esTuberia(p) || p.fuera) continue;
    const { cam } = tuboDe(p);
    if (!cam) continue;
    for (const m of [0, 1]) {
      const [px, py] = celdaTubo(p, p.bocas[m]);
      if (Math.abs(difX(px, x)) > 1 || Math.abs(py - y) > 1) continue;
      if (cam.alto + p.y >= py && celdaTubo(p, p.bocas[1 - m])[1] > py) return [p, m];
    }
  }
  return null;
}
const llenoTubo = v => v.gotas.length >= Math.max(3, v.cam.cel.length >> 1);
function salidaDe(o, n, b) { // dónde cae una gota que sale por la boca n: { tubo } o { i }, o null si no hay lugar
  const e = empalme(o, n);
  if (e) return llenoTubo(tuboDe(e[0])) ? null : { tubo: e };
  if (b.agua) { const l = b.agua.altos.filter(i => T[i] === AGUA && esHueco(T[i - W])); return l.length ? { i: l[(Math.random() * l.length) | 0] - W } : null; }
  const i = b.cels.find(j => esHueco(T[j]));
  return i === undefined ? null : { i };
}
function flujoDe(o) { // hacia dónde corre ahora: { de, a, caida } o null
  const v = tuboDe(o);
  if (!v.cam) return null;
  const alto = o.y + v.cam.alto, B = [mirarBoca(o, 0), mirarBoca(o, 1)];
  let mejor = null;
  for (const de of [0, 1]) {
    const e = B[de], s = B[1 - de];
    if (!e.agua) { const i = aguaPorElFondo(e.cels); if (i !== undefined) e.fondo = superficieDe(i); }
    const agua = e.agua || e.fondo;
    if (!agua || agua.y > alto || !salidaDe(o, 1 - de, s)) continue; // el agua no alcanza a pasar por la parte más alta
    const nivel = s.agua && s.agua.y <= s.y ? s.agua.y - 1 : s.y; // con la salida sumergida, hasta que los dos lados se igualan
    const caida = nivel - agua.y;
    if (caida > 0 && (!mejor || caida > mejor.caida)) mejor = { de, a: 1 - de, caida, agua };
  }
  return mejor;
}
function tomarGota(f) { // saca un píxel de la superficie
  while (f.agua.altos.length) {
    const i = f.agua.altos.splice((Math.random() * f.agua.altos.length) | 0, 1)[0];
    if (T[i] !== AGUA) continue;
    vaciarCelda(i); aguaSucia.add(i);
    for (const [dx, dy] of LADO4) { const x = i % W + dx, y = ((i / W) | 0) + dy; if (enMundo(x, y) && T[idx(x, y)] === AGUA) { porNivelar[AGUA].add(idx(x, y)); break; } }
    return true;
  }
  return false;
}
let tSellos = 0, salidas = []; // salidas: { x, y, t } donde hace poco cayó una gota
function actualizarTuberias(dt) {
  if ((tSellos -= dt) <= 0) { tSellos = 0.4; if (sellos.size || muebles.some(esTuberia)) sellarAgujeros(); }
  for (const s of salidas) s.t -= dt;
  salidas = salidas.filter(s => s.t > 0);
  for (const o of muebles) {
    if (!esTuberia(o) || o.fuera) continue;
    const v = tuboDe(o);
    if (!v.cam) continue;
    if ((v.rev -= dt) <= 0) { v.rev = 0.2; v.flujo = flujoDe(o); }
    const f = v.flujo;
    if (f && (v.t -= dt) <= 0 && !llenoTubo(v)) {
      v.t = 1 / clamp(2.5 * Math.sqrt(f.caida), ...GOTAS_SEG);
      if (tomarGota(f)) v.gotas.push({ s: 0, a: f.a }); else v.rev = 0;
    }
    if (!v.gotas.length) continue;
    const fin = v.cam.cel.length - 1, queda = [];
    let turno = [true, true]; // por cada boca sale a lo más una gota por paso
    for (const g of v.gotas) {
      g.s = Math.min(fin, g.s + VEL_GOTA * dt);
      if (g.s >= fin && turno[g.a]) {
        turno[g.a] = false;
        if (soltarGota(o, g.a)) continue;
      }
      queda.push(g);
    }
    v.gotas = queda;
  }
}
function soltarGota(o, n) {
  const s = salidaDe(o, n, mirarBoca(o, n));
  if (!s) return false;
  if (s.tubo) { tuboDe(s.tubo[0]).gotas.push({ s: 0, a: 1 - s.tubo[1] }); return true; }
  ponerAgua(s.i);
  const [x, y] = celdaTubo(o, o.bocas[n]), q = salidas.find(p => p.x === x && p.y === y);
  if (q) q.t = 3; else salidas.push({ x, y, t: 3 });
  if (Math.random() < 0.2 && Math.hypot(difX(x, gato.x), y - gato.y) < 70) tono(900 + Math.random() * 500, 0.05, 'sine', 0.03, 1700);
  return true;
}
function ponerAgua(i) { T[i] = AGUA; vis[i] = 1; pintar(i); aguaSucia.add(i); aguaAct.add(i); porNivelar[AGUA].add(i); }
function vaciarTubo(o) { // al sacarla o romperse, lo que iba adentro cae ahí mismo
  const v = cvTubo.get(o);
  if (!v || !v.cam) return;
  for (const g of v.gotas) { const c = v.cam.cel, [x, y] = celdaTubo(o, c[Math.round(g.a ? g.s : c.length - 1 - g.s)]); if (enMundo(x, y) && esHueco(T[idx(x, y)])) ponerAgua(idx(x, y)); }
  v.gotas = []; v.flujo = null;
}
// un hoyo o estanque que se está llenando no se seca aunque todavía tenga un solo píxel de agua (liquidos.js)
function llenandose(i) {
  const x = i % W, y = (i / W) | 0;
  if (!salidas.some(s => y >= s.y && Math.abs(difX(x, s.x)) < 90)) return false;
  for (const d of [-1, 1]) for (let k = 1; ; k++) {
    const j = idx(x + d * k, y), t = T[j];
    if (t !== AGUA && !esHueco(t)) break;
    if (k > 90 || (esHueco(t) && y + 1 < H && esHueco(T[j + W]))) return false; // campo abierto: ahí sí se la bebe la tierra
  }
  return true;
}
function dibujarGotas(o) { // las gotas se ven pasar por el tubo (construccion.js)
  const v = cvTubo.get(o);
  if (!v || !v.cam || !v.gotas.length) return;
  const c = v.cam.cel;
  for (const g of v.gotas) {
    const k = c[clamp(Math.round(g.a ? g.s : c.length - 1 - g.s), 0, c.length - 1)], cx = k % o.w;
    ctx.fillStyle = RAMP.azul[4]; ctx.fillRect(o.x + (o.flip ? o.w - 1 - cx : cx), o.y + ((k / o.w) | 0), 1, 1);
  }
}

// ============================================================
//  ELEGIR LAS BOCAS en la mesa de dibujo (editor.js)
//  ed.eligeBocas: celdas de la mesa ya elegidas, mientras se eligen
// ============================================================
const metalMesa = k => ed.m[k] === 2;
const COL_BOCA = ['#ff004d', '#5b6ee1']; // rojo y azul
function elegirBocas() {
  const antes = (ed.g.bocas || []).filter(k => esPunta(MESA_W, MESA_H, metalMesa, k));
  ed.eligeBocas = antes; ed.bocasAntes = null;
  $('ed-guardar').classList.add('oculto');
  armarBotones();
  decirEd('Toca las dos puntas del tubo por donde entra y sale el agua', 6);
}
function tocarBoca(x, y) {
  let mejor = -1, dm = 1.6, metal = false; // el dedo es grueso: vale la punta más cercana
  for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) {
    const k = celdaEd(x + a, y + b), d = Math.hypot(a, b);
    if (k < 0 || !metalMesa(k)) continue;
    if (!a && !b) metal = true;
    if (d < dm && esPunta(MESA_W, MESA_H, metalMesa, k)) { dm = d; mejor = k; }
  }
  if (mejor < 0) { SFX.no(); decirEd(metal ? 'Ahí no: la boca debe ser un solo píxel, en una punta del tubo' : 'Toca una punta de metal', 4); return; }
  const s = ed.eligeBocas;
  ed.bocasAntes = [...s];
  if (s.includes(mejor)) ed.eligeBocas = s.filter(k => k !== mejor);
  else if (s.length === 2) { SFX.no(); decirEd('Ya hay dos bocas. Toca una para quitarla'); return; }
  else ed.eligeBocas = [...s, mejor];
  SFX.bip();
  const n = ed.eligeBocas.length;
  if (n === 2) {
    const no = porQueNoTubo(MESA_W, MESA_H, metalMesa, ed.eligeBocas);
    if (no) { ed.eligeBocas = ed.bocasAntes; SFX.no(); decirEd(no, 4); } else decirEd('¡Listo! Toca Usar estas bocas', 5);
  } else decirEd(n ? 'Ahora toca la otra punta' : 'Toca las dos puntas del tubo', 5);
  armarBotones();
}
function terminarBocas(ok) {
  if (ok) {
    if (ed.eligeBocas.length !== 2) { SFX.no(); decirEd('Faltan bocas: toca las dos puntas del tubo'); return; }
    ed.g.comp = 'tuberia'; ed.g.bocas = ed.eligeBocas;
  }
  ed.eligeBocas = null; SFX.bip();
  armarBotones(); $('ed-guardar').classList.remove('oculto'); pintarGuardar();
}
function dibujarBocasMesa() { // con la cámara de la mesa puesta
  if (!ed.eligeBocas) return;
  const g = 1 / ed.cam.z;
  for (let k = 0; k < ed.m.length; k++) if (metalMesa(k) && !ed.eligeBocas.includes(k) && esPunta(MESA_W, MESA_H, metalMesa, k)) { // las puntas que sirven parpadean
    ctx.globalAlpha = 0.45 + 0.4 * Math.sin(tiempo * 6); ctx.fillStyle = '#00e436'; ctx.fillRect(k % MESA_W + g, ((k / MESA_W) | 0) + g, 1 - 2 * g, 1 - 2 * g);
  }
  ctx.globalAlpha = 1;
  ed.eligeBocas.forEach((k, n) => { ctx.fillStyle = COL_BOCA[n]; ctx.fillRect(k % MESA_W, (k / MESA_W) | 0, 1, 1); });
}
if (window.AM) Object.defineProperties(window.AM, Object.getOwnPropertyDescriptors({ tuboDe, flujoDe, esPunta, caminoTubo, sellarAgujeros, get sellos() { return sellos; } }));
