'use strict';
// ============================================================
//  LA VIDA DE LOS PLANETAS
//  Hierba alta (da hojas), luciérnagas de noche y terraformación: una
//  charca en contacto con la tierra la va cubriendo de pasto, después sale
//  hierba alta y llegan los peces. Cuando casi toda la superficie está
//  viva, el planeta forma su propia atmósfera.
//  Se guarda en mapa.vida[id] = { v: columnas vivas, h: matas nuevas,
//  p: peces nuevos, t: hora de la última visita, completa }
// ============================================================
const CON_VIDA = ['bosque', 'jungla', 'pantano', 'hongos', 'tundra', 'arcoiris']; // ya nacen vivos ('verde' es de bosque)
const META_VIDA = 0.6;            // cuánta superficie viva hace falta para que haya atmósfera
const TIEMPO_AIRE = 45;           // segundos que tarda en espesarse el aire
const VERDES = ['#00e436', '#3aa335', '#008751', '#2fbf4a'].map(rgb);
const ATM_NUEVA = [120, 190, 255];
let vidaAqui = null; // { id, verdes, matas, luci, charcas, natural, completa, aire, ... } del lugar cargado
const vidaLista = () => vidaAqui && vidaAqui.id === terrenoDe && vidaAqui.verdes.length === W && PLANO && MUNDO !== 3 ? vidaAqui : null;
function relojVida(dt) { if (estado === 'juego' || estado === 'vuelo') mapa.tVida = (mapa.tVida || 0) + dt; } // tiempo jugado: los planetas crecen también cuando no estás

// el suelo a cielo abierto de una columna, o -1 si hay un techo o un pozo hondo
function sueloAbierto(x) {
  const tope = CIELO + 45;
  for (let y = 0, i = idx(x, 0); y < tope; y++, i += W) {
    const t = T[i];
    if (t === VACIO || t === TUNEL || t === ANDAMIO) continue;
    return t > CRISTAL ? -1 : y;
  }
  return -1;
}
function pintarVerde(x, y) {
  for (let k = 0; k < 3; k++) {
    const i = idx(x, y + k);
    if (y + k >= H || !ES_TIERRA(T[i])) break;
    T[i] = PASTO; colExtra[i] = VERDES[ruido[i] & 3]; vis[i] = 1; pintar(i); repintarVecinas(i);
  }
}
function nuevaMata(x, y, crece, nueva) { return { x, y, h: 7 + Math.floor(hash2(x, 5) * 7), s: Math.floor(hash2(x, 9) * 6), crece, nueva, delante: hash2(x, 3) > 0.6 }; }

// ---------- al cargar un lugar ----------
function prepararVida(id) {
  const L = LUGARES[id], g = (mapa.vida && mapa.vida[id]) || null, verdes = new Uint8Array(W);
  if (!L || !PLANO || id === 'construccion') { vidaAqui = null; return; }
  const v = vidaAqui = { id, verdes, matas: [], luci: [], charcas: [], natural: CON_VIDA.includes(L.tipo) || L.tipo === 'agua', completa: !!(g && g.completa), aire: 1, frac: 0, aviso: 0, t: 0, tRev: 0, pecesNuevos: [] };
  if (CON_VIDA.includes(L.tipo)) {
    for (let x = 0; x < W; x++) { const y = sueloAbierto(x); if (y >= 0 && T[idx(x, y)] === PASTO) verdes[x] = 1; }
    // las zonas de hierba alta salen de la semilla, con su propio azar
    const rng = mulberry32(((L.semilla || semillas.verde) ^ 0x3c6ef372) >>> 0), zonas = Math.max(2, Math.round(W / 230));
    for (let k = 0; k < zonas; k++) {
      let x = Math.floor(rng() * W);
      for (const fin = x + 26 + rng() * 50; x < fin; x += 4 + Math.floor(rng() * 4)) {
        const c = x % W, y = sueloAbierto(c);
        if (verdes[c] && !hayMata(v, c, 2)) v.matas.push(nuevaMata(c, y, 1, false));
      }
    }
  }
  if (g) {
    let x = 0;
    for (const e of (g.v || '').split(',')) { // tramos de columnas vivas: salto.largo
      if (!e) continue;
      const [a, n] = e.split('.').map(q => parseInt(q, 36));
      x += a;
      for (let k = 0; k < n && x < W; k++, x++) { const y = sueloAbierto(x); if (y >= 0 && ES_TIERRA(T[idx(x, y)])) { verdes[x] = 1; pintarVerde(x, y); } }
    }
    for (const c of g.h || []) { const y = sueloAbierto(c); if (y >= 0 && T[idx(c, y)] === PASTO && !hayMata(v, c, 1)) v.matas.push(nuevaMata(c, y, 1, true)); }
    for (const [px0, py0] of g.p || []) if (tipo(Math.floor(px0), Math.floor(py0)) === AGUA && peces.length < MAX_PECES && !peces.some(p => Math.abs(difX(p.x0, px0)) < 20)) { ponerPez(v, px0, py0); faltaPez(peces[peces.length - 1], (mapa.pescados && mapa.pescados[id]) || {}); }
  }
  revisarSuperficie(v);
  const pasos = g ? Math.min(900, Math.floor((mapa.tVida || 0) - (g.t || 0))) : 0; // lo que creció mientras no estabas
  for (let k = 0; k < pasos; k++) { if (k % 60 === 59) revisarSuperficie(v); crecerVida(v, true); }
  if (pasos > 0) revisarSuperficie(v);
  if (v.completa) v.aire = 1;
  v.aviso = Math.floor(v.frac / META_VIDA * 4);
}
const hayMata = (v, x, d) => v.matas.some(m => Math.abs(difX(m.x, x)) <= d);
function ponerPez(v, x, y) { peces.push({ x, y, vx: Math.random() < 0.5 ? 7 : -7, t: 0, x0: x, y0: y, espera: 0 }); v.pecesNuevos.push([x, y]); }
function anotarVida(id) {
  const v = vidaAqui;
  if (!v || v.id !== id || v.verdes.length !== W) return;
  if (v.natural && !v.matas.some(m => m.nueva) && !v.pecesNuevos.length) return; // nada propio que recordar
  const tramos = [];
  if (!CON_VIDA.includes(LUGARES[id].tipo)) for (let x = 0, ult = 0; x < W; x++) {
    if (!v.verdes[x]) continue;
    let n = 1; while (x + n < W && v.verdes[x + n]) n++;
    tramos.push((x - ult).toString(36) + '.' + n.toString(36)); ult = x = x + n;
  }
  if (!tramos.length && !v.pecesNuevos.length && !v.matas.some(m => m.nueva)) { if (mapa.vida) delete mapa.vida[id]; return; }
  if (!mapa.vida) mapa.vida = {};
  mapa.vida[id] = { v: tramos.join(','), h: v.matas.filter(m => m.nueva).map(m => m.x), p: v.pecesNuevos.map(p => p.map(Math.round)), t: Math.floor(mapa.tVida || 0), completa: v.completa || undefined };
}

// ---------- charcas y crecimiento ----------
// busca el agua a cielo abierto, cuenta cuánta superficie está viva y saca las matas que perdieron su suelo
function revisarSuperficie(v) {
  const helado = LUGARES[v.id].tipo === 'helado', cs = [];
  let act = null, vivas = 0;
  for (let x = 0; x < W; x++) {
    const y = sueloAbierto(x), i = y < 0 ? -1 : idx(x, y), t = y < 0 ? -1 : T[i];
    if (t === AGUA && !(helado && T0base && T0base[i] === AGUA && T0base.length === N)) { // los lagos de hielo no cuentan
      let n = 0; while (n < 40 && T[i + n * W] === AGUA) n++;
      if (!act) cs.push(act = { x0: x, x1: x, n: 0, prof: 0, xp: x, y, suelo: false });
      if (!esConstruido(T[i + n * W])) act.suelo = true;
      act.x1 = x; act.n += n; if (n > act.prof) { act.prof = n; act.xp = x; act.y = y; }
      vivas++;
    } else {
      act = null;
      if (t !== PASTO) v.verdes[x] = 0;
      if (v.verdes[x]) vivas++;
    }
  }
  if (cs.length > 1 && cs[0].x0 === 0 && cs[cs.length - 1].x1 === W - 1) { const u = cs.pop(), p = cs[0]; p.x0 = u.x0 - W; p.n += u.n; p.suelo = p.suelo || u.suelo; if (u.prof > p.prof) { p.prof = u.prof; p.xp = u.xp; p.y = u.y; } } // la que cruza el borde
  v.charcas = cs.filter(c => c.suelo && c.n >= 16 && c.prof >= 2); // el agua de un estanque construido no toca la tierra: no da vida
  v.frac = vivas / W;
  v.matas = v.matas.filter(m => { const y = sueloAbierto(m.x); if (y < 0 || T[idx(m.x, y)] !== PASTO || Math.abs(y - m.y) > 6) return false; m.y = y; return true; });
}
const alcanceVida = c => Math.min(110, 25 + 5 * Math.sqrt(c.n));
function crecerVida(v, callado) { // un paso por segundo
  for (const c of v.charcas) {
    const R1 = alcanceVida(c);
    for (const s of [-1, 1]) {
      let saltos = Math.random() < 0.25 ? 1 : 0; // el borde avanza disparejo
      for (let d = 1; d <= R1; d++) {
        const x = envolverX(s < 0 ? c.x0 - d : c.x1 + d);
        if (v.verdes[x]) continue;
        const y = sueloAbierto(x);
        if (y < 0 || !ES_TIERRA(T[idx(x, y)]) || Math.abs(y - c.y) > 34) continue;
        if (saltos-- > 0) continue;
        v.verdes[x] = 1; pintarVerde(x, y);
        if (!callado) particula(x + 0.5, y - 1, (Math.random() - 0.5) * 6, -10, RAMP.hierba[5], 0.5);
        break;
      }
    }
    // hierba alta: en manchones, cerca del agua
    if (Math.random() < 0.14) {
      const d = 2 + Math.random() * R1 * 0.7, x = Math.floor(envolverX(Math.random() < 0.5 ? c.x0 - d : c.x1 + d)), y = sueloAbierto(x);
      if (y >= 0 && v.verdes[x] && hash2(x >> 4, 77) > 0.4 && T[idx(x, y)] === PASTO && !hayMata(v, x, 3) && v.matas.length < W / 9) v.matas.push(nuevaMata(x, y, callado ? 1 : 0, true));
    }
    // los peces llegan cuando la orilla ya está viva
    if (c.n >= 120 && c.prof >= 5 && peces.length < MAX_PECES && Math.random() < 0.003) {
      const orilla = [c.x0 - 3, c.x1 + 3].some(x => v.verdes[envolverX(x)]), hay = peces.some(p => envolverX(p.x0 - c.x0 + 2) <= c.x1 - c.x0 + 4); // uno por charca
      if (orilla && !hay) {
        ponerPez(v, c.xp + 0.5, c.y + Math.floor(c.prof / 2) + 0.5);
        if (!callado && Math.abs(difX(c.xp, gato.x)) < 120) { aviso('¡Llegó un pez a la charca!', 2.5); for (let k = 0; k < 8; k++) particula(c.xp, c.y - 1, (Math.random() - 0.5) * 30, -20 - Math.random() * 20, RAMP.azul[4], 0.5); }
      }
    }
  }
}
function actualizarVidaPlaneta(dt) {
  const v = vidaLista();
  if (!v) return;
  for (const m of v.matas) if (m.crece < 1) m.crece = Math.min(1, m.crece + dt / 50);
  if ((v.t += dt) >= 1) { v.t -= 1; crecerVida(v, false); }
  if ((v.tRev += dt) >= 4) { v.tRev = 0; revisarSuperficie(v); avanceVida(v); }
  if (v.completa && v.aire < 1) v.aire = Math.min(1, v.aire + dt / TIEMPO_AIRE);
  actualizarLuciernagas(v, dt);
}
function avanceVida(v) {
  if (v.natural || v.completa) return;
  if (v.frac >= META_VIDA) { completarVida(v); return; }
  const q = Math.floor(v.frac / META_VIDA * 4);
  if (q > v.aviso) { v.aviso = q; aviso(`Este lugar está cobrando vida: ${q * 25} % de lo que necesita`, 3.5); }
}
function completarVida(v) {
  const L = LUGARES[v.id], sinAire = !L.atm;
  v.completa = true; v.aire = sinAire ? 0 : 1;
  anotarVida(v.id); aplicarVidaALugares();
  atmosfera = L.atm; delete imgsLejanas[v.id];
  SFX.comprar(); guardarPartida();
  aviso(sinAire ? '¡Está lleno de vida! Mira el cielo: se está formando una atmósfera' : '¡Terraformado! Este planeta ahora está lleno de vida', 5);
}
// los lugares terraformados se ven y se comportan como planetas vivos desde el espacio, el mapa y el clima
function aplicarVidaALugares() {
  for (const id in mapa.vida || {}) {
    const L = LUGARES[id];
    if (!L || !mapa.vida[id].completa || L.vivo) continue;
    L.vivo = true; L.color = '#2fbf4a';
    if (!L.atm) { L.atm = ATM_NUEVA; L.nombre0 = L.nombre0.replace(' sin aire', ''); }
  }
}
function vestirDeVida(L, im) { // la imagen para verlo de lejos (universo.js); su atmósfera se dibuja aparte (llegada.js)
  if (!L.vivo) return im;
  const n = Math.max(im.width, L.r * 2 + 6), c = document.createElement('canvas'), x = c.getContext('2d'), m = n / 2;
  c.width = c.height = n;
  x.drawImage(im, Math.round(m - im.width / 2), Math.round(m - im.height / 2));
  x.strokeStyle = '#2fbf4a'; x.lineWidth = 5; x.beginPath(); x.arc(m, m, L.r - 2, 0, Math.PI * 2); x.stroke();
  return c;
}
// mientras el aire se espesa, el cielo nuevo va tapando las estrellas
let cieloTmp = null;
function dibujarCieloVivo() {
  dibujarCielo();
  const v = vidaLista();
  if (!v || !v.completa || v.aire >= 1) return;
  if (!cieloTmp) cieloTmp = document.createElement('canvas');
  cieloTmp.width = VW; cieloTmp.height = VH;
  cieloTmp.getContext('2d').drawImage(cv, 0, 0);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  dibujarEspacio(0.5, camXCont, camara.y);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalAlpha = v.aire; ctx.drawImage(cieloTmp, 0, 0); ctx.globalAlpha = 1;
}

// ============================================================
//  HIERBA ALTA
// ============================================================
const matasEnZona = r => { const v = vidaLista(); return v ? v.matas.filter(m => m.crece > 0.6 && Math.abs(difX(m.x, gato.x)) < r && Math.abs(m.y - gato.y - 3) < 9) : []; };
function hierbaCerca() { return Math.hypot(ent.x, ent.y) < 0.3 && !gato.enEsc && matasEnZona(7).length > 0; } // quieto, para no estorbar al cavar
function cortarHierba() {
  const ms = matasEnZona(9);
  if (!ms.length) return;
  for (const m of ms) { m.crece = 0.1; for (let k = 0; k < 4; k++) particula(m.x, m.y - 5, (Math.random() - 0.5) * 30, -15 - Math.random() * 15, RAMP.hierba[2 + k % 4], 0.6); }
  inv.bolsa.hojas = (inv.bolsa.hojas || 0) + ms.length;
  SFX.rama(); aviso(`+${ms.length} ${ms.length > 1 ? 'hojas' : 'hoja'}`, 1.4);
}
const cvMatas = {};
function dibujoMata(rampa, s, inc) { // un manojo de 7 x 15: hojas curvas de distinto largo, con alguna espiga
  const c = rampa + s + ':' + inc;
  if (cvMatas[c]) return cvMatas[c];
  const im = document.createElement('canvas'), x = im.getContext('2d'), R1 = RAMP[rampa];
  im.width = 13; im.height = 15;
  for (let b = 0; b < 5; b++) {
    const largo = 7 + Math.floor(hash2(b, s) * 8), curva = (hash2(b + 9, s) - 0.5) * 5 + inc * 1.4, x0 = 4 + b, espiga = hash2(b, s + 31) > 0.72;
    for (let k = 0; k < largo; k++) {
      const u = k / 14, tono = k > largo - 3 ? 4 : k < 3 ? 1 : 2 + (b + s) % 2;
      x.fillStyle = espiga && k > largo - 4 ? RAMP.arena[3] : R1[Math.min(R1.length - 1, tono)];
      x.fillRect(Math.round(x0 + curva * u * u), 14 - k, 1, 1);
    }
  }
  return cvMatas[c] = im;
}
function dibujarMatas(delante) {
  const v = vidaLista();
  if (!v) return;
  const lejos = VW / camara.z / 2 + 12;
  for (const m of v.matas) {
    if (m.delante !== delante || Math.abs(difX(m.x, camara.x)) > lejos) continue;
    const dg = difX(m.x, gato.x), roce = Math.abs(dg) < 6 && Math.abs(gato.y - m.y) < 12 && Math.abs(gato.vt || 0) > 5 ? Math.sign(dg || 1) * 1.6 : 0; // se aparta al pasar
    const inc = clamp(Math.round(Math.sin(tiempo * 1.4 + m.x * 0.12) * 1.3 + (clima.fuerza > 0 ? clima.viento * clima.fuerza : 0) + roce), -2, 2);
    const tt = tonoDe(colExtra[idx(m.x, m.y)]), im = dibujoMata(['hierba', 'rosa', 'nieve', 'azul'].includes(tt.rampa) ? tt.rampa : 'hierba', m.s, inc);
    const h = Math.max(1, Math.round((m.h + 1) * m.crece));
    ctx.drawImage(im, 0, 15 - (m.h + 1), 13, h, m.x - 6, m.y - h + 1, 13, h); // al crecer, las puntas asoman primero
  }
}

// ============================================================
//  LUCIÉRNAGAS
// ============================================================
const LUZ_LUCI = [0.62, 0.72, 0.24];
function esDeNoche() { const c = climaDe(lugarDelAmbiente()); return c.aire && solDe(c).d < 0.35; }
function actualizarLuciernagas(v, dt) {
  const noche = esDeNoche(), llueve = clima.ev === 'lluvia' || clima.ev === 'nieve';
  if (noche && !llueve && v.luci.length < 14 && Math.random() < dt * 2.5) { // salen de la hierba alta de los alrededores
    const ms = v.matas.filter(m => m.crece > 0.6 && Math.abs(difX(m.x, gato.x)) < 200);
    if (v.luci.length < ms.length * 0.7) { const m = ms[Math.floor(Math.random() * ms.length)]; v.luci.push(nuevaLuciernaga(m.x, m.y - 4)); }
  }
  for (const l of v.luci) {
    l.t += dt;
    const sale = noche && !llueve || l.libre > 0;
    if (l.libre > 0) l.libre -= dt;
    l.br = clamp(l.br + (sale ? dt : -dt) / 2, 0, 1);
    if (!sale && l.br <= 0 || Math.abs(difX(l.x, gato.x)) > 320) { l.fuera = true; continue; }
    if ((l.giro -= dt) <= 0) { l.giro = 0.8 + Math.random() * 1.8; const a = Math.random() * Math.PI * 2; l.ax = Math.cos(a) * 9 + (l.x0 - l.x) * 0.12; l.ay = Math.sin(a) * 6; }
    l.vx += (l.ax - l.vx) * dt * 1.6; l.vy += (l.ay - l.vy) * dt * 1.6;
    let alto = 0; while (alto < 30 && !solidoGato(tipo(Math.floor(l.x), Math.floor(l.y) + alto)) && tipo(Math.floor(l.x), Math.floor(l.y) + alto) !== AGUA) alto++;
    if (alto < 5) l.vy -= 30 * dt; else if (alto > 22) l.vy += 20 * dt;
    const nx = l.x + l.vx * dt, ny = l.y + l.vy * dt;
    if (solidoGato(tipo(Math.floor(nx), Math.floor(ny)))) { l.vx = -l.vx; l.vy = -Math.abs(l.vy); l.giro = 0; } else { l.x = nx; l.y = ny; }
  }
  v.luci = v.luci.filter(l => !l.fuera);
}
function nuevaLuciernaga(x, y) { return { x, y, x0: x, vx: 0, vy: -4, ax: 0, ay: -4, giro: 0.5, t: Math.random() * 9, br: 0, libre: 0 }; }
const brilloLuci = l => l.br * (0.55 + 0.45 * Math.sin(l.t * 2.6));
function dibujarLuciernagas() {
  const v = vidaLista();
  if (!v) return;
  for (const l of v.luci) {
    const x = Math.floor(envolverX(l.x)), y = Math.floor(l.y), b = brilloLuci(l);
    ctx.globalAlpha = l.br;
    ctx.fillStyle = RAMP.tierra[1]; ctx.fillRect(x, y, 1, 1);
    ctx.fillStyle = b > 0.6 ? RAMP.oro[4] : b > 0.25 ? RAMP.hierba[5] : RAMP.hierba[3]; ctx.fillRect(x + (l.vx > 0 ? -1 : 1), y, 1, 1);
  }
  ctx.globalAlpha = 1;
}
function luzVida() { // antes de aplicarLuz: luciérnagas sueltas y embotelladas
  if (MUNDO === 3 || !PLANO) return;
  const v = vidaLista(), poner = (x, y, f, halo) => luzExtra(x, y, LUZ_LUCI[0] * f, LUZ_LUCI[1] * f, LUZ_LUCI[2] * f, halo);
  if (v) for (const l of v.luci) { const b = Math.round(brilloLuci(l) * 3) / 3; if (b > 0) poner(l.x, l.y, b * 0.8, 2 + 3 * b); }
  const dia = solDe(climaDe(lugarDelAmbiente())).d > 0.6, late = Math.sin(tiempo * 1.7) > 0 ? 1 : 0;
  const lampara = (x, y) => poner(x, y, 1.25, dia && alAireLibre(x, y) ? 3 : 11 + late);
  if (inv.sel === 'botellaLuci' && inv.botellaLuci > 0 && gato.visible) lampara(gato.x + (gato.miraLocal[0] < 0 ? -5 : 5), gato.y - 2);
  for (const o of muebles) {
    if (o.item === 'botellaLuci') lampara(o.x + o.w / 2, o.y + 3);
    else if (o.comp === 'repisa' && o.cosas) { const r = ranurasDe(o); for (const k in o.cosas) if (o.cosas[k] === 'botellaLuci' && r[k]) lampara(o.x + r[k][0], o.y + r[k][1] - 3); }
  }
}
function luciernagaEn(x, y, r) { // la más cercana a un punto
  const v = vidaLista();
  let mejor = null, dm = r;
  if (v) for (const l of v.luci) { const d = Math.hypot(difX(l.x, x), l.y - y); if (d < dm && l.br > 0.2) { dm = d; mejor = l; } }
  return mejor;
}
function embotellar(l) {
  vidaAqui.luci = vidaAqui.luci.filter(q => q !== l);
  for (let k = 0; k < 6; k++) particula(l.x, l.y, (Math.random() - 0.5) * 20, (Math.random() - 0.5) * 20, RAMP.hierba[5], 0.5);
  tono(1300, 0.08, 'triangle', 0.06, 1900);
  llenar('botella', 'botellaLuci', 1);
}
function atraparLuciernaga() { // X con la botella vacía y una luciérnaga al lado: la caza al vuelo
  const l = luciernagaEn(gato.x, gato.y - 3, 14);
  if (!l) return false;
  embotellar(l); guardarPartida();
  return true;
}
function soltarLuciernaga(x, y) { const v = vidaLista(); if (v) { const l = nuevaLuciernaga(x, y); l.br = 1; l.libre = 25; v.luci.push(l); } }
if (window.AM) Object.defineProperties(window.AM, Object.getOwnPropertyDescriptors({ get vida() { return vidaAqui; }, prepararVida, crecerVida, revisarSuperficie, sueloAbierto, set reloj(r) { reloj = r; } }));
