'use strict';
// ============================================================
//  LA PELEA EN LA TIENDA
//  Si llegan ratas mientras el comerciante está atracado, él pelea con su
//  láser verde. Algunas ratas van por él. Pueden llegar más ratas o caer
//  meteoritos. Según cómo vaya:
//  - Ganamos: el comerciante (o su kiosko, si cayó) da un premio.
//  - El comerciante queda muy herido: a veces huye y las ratas lo persiguen.
//      · Si lo atrapan, se llevan al comerciante, su nave y las alas de la nuestra.
//      · Si escapa (y aún tenemos alas), nos deja batería llena y la misión de
//        avisarle a otra tienda para que lo vayan a remolcar (se puede ver).
//  - Si el comerciante cae y las ratas ganan (se llevan el ala), se llevan su nave.
// ============================================================
const VIDA_VENDEDOR = 10;
function enPeleaTienda(c) { return c && c.hp !== undefined && !c.muerto && c.fase === 'abierto'; }
function actualizarPeleaTienda(c, dt) {
  if (c.hp === undefined) { c.hp = VIDA_VENDEDOR; c.tPelea = 0; c.refuerzo = Math.random() < 0.55; }
  c.tPelea += dt;
  const B = varado.barco;
  // a veces el barco manda una segunda tanda de ratas
  if (c.refuerzo && c.tPelea > 18 && B && B.fase === 'atracado' && B.puerta) {
    c.refuerzo = false;
    const n = 2 + Math.floor(Math.random() * 2), up = arribaLocal(B.puerta[0], B.puerta[1]);
    for (let i = 0; i < n; i++) ratas.push({ x: B.puerta[0] + up[0] * 3, y: B.puerta[1] + up[1] * 3, vt: 0, vu: 0, vx: 0, vy: 0, hp: 3, estado: 'camina', botin: {}, cd: 0, anim: Math.random(), mira: -1, golpeT: 0, espera: i * 1.2, giro: 0, vaTienda: i < 2 });
    aviso('¡Salen más ratas del barco!', 2.5); SFX.temblor();
  }
  // si el comerciante cayó y las ratas se llevaron el ala, también se llevan su nave
  if (c.muerto && nave.sinAlas) llevarseKiosko(c);
}
// una rata le pega al comerciante
function golpearComerciante(r, c) {
  r.cd = 1.5;
  c.hp--; c.golpeT = 0.3;
  SFX.golpe();
  for (let k = 0; k < 6; k++) particula(c.px, c.py - 3, (Math.random() - 0.5) * 40, (Math.random() - 0.5) * 40, RAMP.cian[3], 0.4);
  if (!c.avisoGolpe) { c.avisoGolpe = true; aviso('¡Las ratas atacan al comerciante! ¡Protégelo!', 2.5); }
  if (c.hp <= 0) { morirVendedor(c); return; }
  if (c.hp <= 3 && !c.decidio) { c.decidio = true; if (Math.random() < 0.65) huyeVendedor(c); }
}
function morirVendedor(c) {
  c.muerto = true;
  for (const r of ratas) r.vaTienda = false;
  aviso('¡Las ratas derribaron al comerciante! Si ganan, se llevarán su nave', 3.5);
  tono(300, 0.5, 'sawtooth', 0.05, 80);
}
// el kiosko se suelta (sus celdas desaparecen) y sale volando
function soltarKiosko(c, fase) {
  c.fase = fase; c.t = 0;
  for (const k of c.celdas) if (T[k] === NAVE) { T[k] = VACIO; pintar(k); }
  c.celdas = [];
  calcularCampo();
  for (const p of pepitas) p.quieta = false;
  if (estado === 'lista' && lista && lista.quien === 'comerciante') cerrarLista();
}
function huyeVendedor(c) {
  soltarKiosko(c, 'escapa');
  c.atrapado = Math.random() < 0.5;
  for (const r of ratas) { if (r.vaTienda) r.huye = true; r.vaTienda = false; }
  aviso('¡El comerciante huye en su kiosko! Las ratas salen tras él...', 3.5);
  tono(180, 0.8, 'sawtooth', 0.04, 420);
}
function llevarseKiosko(c) {
  if (c.fase !== 'abierto') return;
  soltarKiosko(c, 'robada');
  for (const r of ratas) if (!r.fuera && !r.derrotada) r.huye = true;
  aviso('Las ratas se llevan la nave del comerciante...', 3.5);
}
// el kiosko se aleja (y el barco de las ratas detrás, si lo persiguen)
function moverKioskoHuyendo(c, dt) {
  const dir = c.fase === 'escapa' ? 1 : -1;
  c.x -= (50 + 30 * c.t) * dt; c.y -= dir * 18 * dt * c.t;
  const B = varado.barco;
  if (c.t > 2.5 && B && B.fase === 'atracado' && (c.fase === 'robada' || c.atrapado)) { // van tras él, y suben las que quedaban
    zarparBarco(B);
    for (const r of ratas) if (!r.fuera && !r.derrotada && !r.de) { r.fuera = true; r.escapo = true; }
  }
  if (c.t > 5) {
    varado.comerciante = null;
    if (c.fase === 'robada') { nuevoEncuentro(varado, 25 + Math.random() * 10); return; }
    if (c.atrapado) {
      if (!nave.sinAlas) { arrancarAlas(); varado.tRemolque = 20 + Math.random() * 8; }
      for (const r of ratas) if (!r.fuera && !r.derrotada) r.huye = true;
      decir([['robot', '¡Las ratas atraparon al comerciante! Se llevaron su nave... y de pasada arrancaron nuestra ala.'], ['robot', 'Sin alas no podemos volar. Habrá que esperar a que pase alguien, o fabricar alas nuevas con hierro.']]);
      return;
    }
    // escapó: nos deja batería y una misión
    if (!nave.sinAlas) {
      nave.carga = 100;
      const v = varado.vuelo, a = Math.random() * Math.PI * 2, d = 700 + Math.random() * 400;
      mapa.vendedorPerdido = { x: Math.round(((v && v.x) || terreno.x) + Math.cos(a) * d), y: Math.round(((v && v.y) || terreno.y) + Math.sin(a) * d) };
      for (const r of ratas) if (!r.fuera && !r.derrotada) r.huye = true;
      decir([
        ['comerciante', '¡Michi! Escapé, pero mi kiosko quedó sin motor, flotando a la deriva...'],
        ['comerciante', 'Te dejé mis baterías de repuesto: tu nave quedó con carga llena.'],
        ['comerciante', 'Por favor, busca otra tienda y avísales dónde estoy para que me vengan a remolcar. ¡Te lo marco en el minimapa!'],
      ]);
      guardarPartida();
    } else nuevoEncuentro(varado, 25 + Math.random() * 10);
  }
}
// ganamos la pelea: premio de la tienda
function premioTienda() {
  const c = varado && varado.comerciante;
  if (!c || c.hp === undefined || c.premiado) return;
  c.premiado = true;
  const premios = [['baterias', 'baterías: carga llena'], ['catnip', 'un catnip'], ['queso', '2 quesos'], ['pescado', '2 pescados']];
  const [k, txt] = premios[Math.floor(Math.random() * premios.length)];
  if (k === 'baterias') nave.carga = 100;
  else inv[k] = (inv[k] || 0) + (k === 'catnip' ? 1 : 2);
  SFX.comprar();
  if (c.muerto) aviso(`En el kiosko del comerciante encontraste ${txt}`, 4);
  else { c.quedan = Math.max(c.quedan, 20); aviso(`Comerciante: "¡Ganamos, michi! Te regalo ${txt}. ¡Invita la casa!"`, 4.5); }
}

// ---------- el comerciante perdido y su rescate (en el viaje) ----------
// avisarle a otra tienda
function opcionAvisarVendedor(ops) {
  const p = mapa.vendedorPerdido;
  if (!p || p.avisado) return;
  ops.unshift({ n: 'Avisar del comerciante perdido', coste: 'te lo agradecerán', ok: () => true,
    hacer: () => {
      p.avisado = true;
      inv.oro = (inv.oro || 0) + 4; SFX.comprar();
      decirEnPanel('¡Mi compañero! Gracias, michi: salgo ahora mismo a remolcarlo. Toma 4 de oro. Si me sigues, verás el rescate.');
      guardarPartida();
    } });
}
// en el viaje: el kiosko perdido flota quieto; una tienda avisada va a buscarlo y se lo lleva remolcado
function actualizarVendedorPerdido(v, dt) {
  const p = mapa.vendedorPerdido;
  if (!p || !v || v.fase !== 'volar') return;
  if (p.avisado && !p.rescate) {
    const a = Math.atan2(p.y - v.y, p.x - v.x) + (Math.random() - 0.5);
    p.rescate = { x: v.x - Math.cos(a) * 160, y: v.y - Math.sin(a) * 160, fase: 'va', t: 0 };
    aviso('La tienda sale a buscar al comerciante perdido: ¡síguela!', 3);
  }
  const R0 = p.rescate;
  if (!R0) return;
  R0.t += dt;
  if (R0.fase === 'va') {
    const dx = p.x - R0.x, dy = p.y - R0.y, d = Math.hypot(dx, dy) || 1;
    R0.x += dx / d * 75 * dt; R0.y += dy / d * 75 * dt;
    if (d < 40) { R0.fase = 'remolca'; R0.t = 0; if (Math.hypot(v.x - p.x, v.y - p.y) < 500) aviso('¡Lo encontraron! Se lo llevan remolcado', 3); }
  } else {
    const ang = R0.ang === undefined ? (R0.ang = Math.random() * Math.PI * 2) : R0.ang;
    R0.x += Math.cos(ang) * 35 * dt; R0.y += Math.sin(ang) * 35 * dt;
    const dx = R0.x - p.x, dy = R0.y - p.y, d = Math.hypot(dx, dy) || 1;
    if (d > 45) { p.x += dx / d * (d - 45); p.y += dy / d * (d - 45); }
    if (R0.t > 40) mapa.vendedorPerdido = null; // ya se fueron
  }
}
function dibujarVendedorPerdido(v) {
  const p = mapa.vendedorPerdido;
  if (!p || !v || Math.hypot(p.x - v.x, p.y - v.y) > 600) return;
  const im = KIOSKO_HD.cv;
  // el kiosko perdido, un poco ladeado y echando chispas
  ctx.save(); ctx.translate(Math.round(p.x), Math.round(p.y)); ctx.rotate(0.35 + Math.sin(tiempo * 0.7) * 0.05);
  ctx.drawImage(im, -im.width / 2, -im.height / 2);
  ctx.restore();
  if (Math.random() < 0.08) chispaEn(v, p.x + (Math.random() - 0.5) * 30, p.y + (Math.random() - 0.5) * 20, (Math.random() - 0.5) * 20, (Math.random() - 0.5) * 20, '#ffa300', 0.5);
  const R0 = p.rescate;
  if (R0) {
    ctx.drawImage(im, Math.round(R0.x - im.width / 2), Math.round(R0.y - im.height / 2 + Math.sin(tiempo * 2) * 1.5));
    if (R0.fase === 'remolca') { ctx.strokeStyle = '#c2c3c7'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(R0.x, R0.y); ctx.lineTo(p.x, p.y); ctx.stroke(); }
  }
  marcarFuera(v, p.x, p.y, '#66dcc0');
}
if (window.AM) Object.defineProperties(window.AM, Object.getOwnPropertyDescriptors({ golpearComerciante, huyeVendedor, morirVendedor, premioTienda }));
