// ============================================================
//  ESPACIO CONTINUO: el barco de las ratas se puede destruir,
//  lo que flota queda en el espacio, el viaje sigue "en pausa"
//  mientras la nave está varada y los barcos que caen en un
//  planeta quedan como naufragios con su tesoro.
// ============================================================
const GOLPES_HUIR = 6, GOLPES_EXPLOTAR = 12, DANIO_BARCO_ATRACADO = 30;

// chispas de un viaje que puede no ser el activo (vuelo es null mientras la nave está varada)
function chispaEn(v, x, y, vx, vy, c, t) { if (v.part.length < 500) v.part.push({ x, y, vx, vy, c, t, t0: t }); }

// ---------- disparos al barco en vuelo ----------
function balasABarco(v, b) {
  for (const l of v.balas || []) {
    if (l.t <= 0 || Math.hypot(l.x - b.x, l.y - b.y) > 30) continue;
    l.t = 0;
    if (golpearBarcoVuelo(v, b, l.x, l.y)) return true;
  }
  return false;
}
function golpearBarcoVuelo(v, b, x, y) { // devuelve si explotó
  b.golpes = (b.golpes || 0) + 1; b.blanco = 0.15;
  for (let k = 0; k < 6; k++) chispaEn(v, x, y, (Math.random() - 0.5) * 60, (Math.random() - 0.5) * 60, k % 2 ? '#ab5236' : '#ffa300', 0.5);
  tono(260, 0.08, 'square', 0.05, 120);
  if (b.golpes >= GOLPES_EXPLOTAR) { explotarBarcoVuelo(v, b); return true; }
  if (b.golpes >= GOLPES_HUIR && !b.abandonado && !b.huye) { b.huye = true; b.arpon = null; aviso('¡El barco de las ratas está muy dañado! Un poco más y explota', 2.5); }
  return false;
}
function explotarBarcoVuelo(v, b) {
  b.fuera = true; b.arpon = null;
  if (v === vuelo) { SFX.boom(); camara.temblor = 0.5; }
  for (let k = 0; k < 70; k++) {
    const a = Math.random() * Math.PI * 2, s = 15 + Math.random() * 80;
    chispaEn(v, b.x, b.y, Math.cos(a) * s, Math.sin(a) * s, ['#ffec27', '#ffa300', '#ff004d', '#ab5236', '#6b3e26'][k % 5], 0.6 + Math.random() * 0.6);
  }
  if (!v.flotantes) v.flotantes = [];
  const al = s => (Math.random() - 0.5) * s;
  if (!b.abandonado) { // las ratas salen girando al vacío
    const n = 2 + Math.floor(Math.random() * 3);
    for (let i = 0; i < n; i++) v.flotantes.push({ tipo: 'rata', x: b.x + al(10), y: b.y + al(8), vx: b.vx * 0.3 + al(40), vy: b.vy * 0.3 + al(40), giro: Math.random() * 6, vgiro: al(6), t: 150 });
  }
  const nc = cofresDe(b), ac = Math.random() * Math.PI * 2; // el de bonificación y el escondido salen cada uno por su lado (abordaje.js)
  for (let i = 0; i < nc; i++) { const a = ac + i * Math.PI * 2 / nc; v.flotantes.push({ tipo: 'tesoro', x: b.x + Math.cos(a) * 8, y: b.y + Math.sin(a) * 8, vx: b.vx * 0.3 + Math.cos(a) * 9, vy: b.vy * 0.3 + Math.sin(a) * 9, giro: 0, vgiro: al(1.5), t: 180 }); }
  for (let i = 0; i < 10; i++) v.flotantes.push({ tipo: 'tabla', x: b.x + al(16), y: b.y + al(10), vx: b.vx * 0.3 + al(50), vy: b.vy * 0.3 + al(50), giro: Math.random() * 6, vgiro: al(8), t: 120 + Math.random() * 40, c: ['#ab5236', '#6b3e26', '#5f574f'][i % 3], l: 2 + (i % 3) });
  aviso(nc > 1 ? '¡Barco de ratas destruido! Recoge los dos cofres que quedaron flotando' : nc ? '¡Barco destruido! Salió el cofre escondido: recógelo' : '¡Barco de ratas destruido!', 3);
}

// ---------- lo que flota en el espacio ----------
function actualizarFlotantes(v, dt, recoger) {
  if (!v.flotantes || !v.flotantes.length) return;
  for (const f of v.flotantes) {
    f.x += f.vx * dt; f.y += f.vy * dt; f.giro += f.vgiro * dt; f.t -= dt;
    f.vx *= 1 - 0.05 * dt; f.vy *= 1 - 0.05 * dt;
    // con la nave detenida, lo que flota no se aleja demasiado: queda a tiro del láser
    if (!recoger && f.tipo !== 'tabla' && !f.muerto) {
      const dx = v.x - f.x, dy = v.y - f.y, d = Math.hypot(dx, dy) || 1;
      if (d > 130) { f.vx += dx / d * 6 * dt; f.vy += dy / d * 6 * dt; f.vx *= 1 - 0.3 * dt; f.vy *= 1 - 0.3 * dt; }
      if (f.t < 20) f.t = 20; // y no desaparece mientras no la recojas o la destruyas
    }
    if (f.tipo !== 'tabla') for (const l of v.balas || []) { // el láser de la nave también les pega
      if (l.t > 0 && f.t > 0 && !f.muerto && Math.hypot(l.x - f.x, l.y - f.y) < (f.tipo === 'mineral' || f.tipo === 'huevo' ? 0 : 7)) { l.t = 0; golpearFlotante(v, f, l.vx, l.vy); }
    }
    if ((f.tipo === 'huevo' || f.k === 'litio') && recoger) { // (cucanave.js)
      if (v.fase === 'volar' && Math.hypot(f.x - v.x, f.y - v.y) < 28) { f.t = 0; recogerEspecial(f.k || 'huevo', f.n); }
    } else if (f.tipo === 'mineral' && recoger && v.fase === 'volar' && Math.hypot(f.x - v.x, f.y - v.y) < 26) {
      f.t = 0; inv.bolsa[f.k] = (inv.bolsa[f.k] || 0) + 1; SFX.hierro();
      aviso(`+1 ${MATERIALES[f.k]} a la mochila`, 1.5);
    }
    if (f.tipo === 'tesoro' && recoger && v.fase === 'volar' && !v.rescate && Math.hypot(f.x - v.x, f.y - v.y) < 28) {
      f.t = 0;
      const partes = premiosTesoro(k => { inv.bolsa[k] = (inv.bolsa[k] || 0) + 1; }, Math.random() < 0.6);
      SFX.comprar();
      aviso(`¡Tesoro recogido! ${partes.join(', ')} a la mochila`, 3.5);
    }
  }
  v.flotantes = v.flotantes.filter(f => f.t > 0 && !f.muerto && Math.hypot(f.x - v.x, f.y - v.y) < 3000);
}
// un láser (de la nave o del michi) le pega a algo que flota: la rata revienta, el cofre se rompe y suelta su botín
function golpearFlotante(v, f, vx, vy) {
  const al = s => (Math.random() - 0.5) * s;
  if (f.muerto) return;
  if (f.tipo === 'rata') {
    f.t = 0; f.muerto = true; ruidoS(0.3, 0.15, 900);
    for (let k = 0; k < 12; k++) chispaEn(v, f.x, f.y, al(70), al(70), k % 2 ? '#c2c3c7' : '#29adff', 0.6);
    if (Math.random() < 0.5) v.flotantes.push({ tipo: 'mineral', k: ['hierro', 'carbon', 'oro'][Math.floor(Math.random() * 3)], x: f.x, y: f.y, vx: f.vx + al(20), vy: f.vy + al(20), giro: 0, vgiro: al(4), t: 90 });
    return;
  }
  if (f.tipo === 'tesoro') {
    f.t = 0; f.muerto = true; ruidoS(0.3, 0.2, 600); SFX.golpe();
    for (let k = 0; k < 14; k++) chispaEn(v, f.x, f.y, al(70), al(70), k % 2 ? '#ab5236' : '#ffec27', 0.6);
    for (let k = 0; k < 10; k++) v.flotantes.push({ tipo: 'tabla', x: f.x + al(6), y: f.y + al(6), vx: f.vx + al(50), vy: f.vy + al(50), giro: Math.random() * 6, vgiro: al(8), t: 60, c: ['#ab5236', '#6b3e26', '#ffec27'][k % 3], l: 2 });
    premiosTesoro(k => v.flotantes.push({ tipo: 'mineral', k, x: f.x, y: f.y, vx: f.vx + al(30), vy: f.vy + al(30), giro: 0, vgiro: al(4), t: 120 }), Math.random() < 0.6);
    if (v === vuelo || MUNDO === 3) aviso('¡El cofre se rompió! Su botín quedó flotando: pasa a recogerlo', 3);
  }
}
const COLOR_MINERAL = { hierro: '#c2c3c7', carbon: '#3b3b3b', polvora: '#ff004d', cristal: '#66dcc0', hojas: '#00e436', oro: '#ffec27' };
function dibujarFlotantes(v) {
  if (!v.flotantes) return;
  for (const f of v.flotantes) {
    ctx.globalAlpha = clamp(f.t / 8, 0, 1);
    ctx.save(); ctx.translate(Math.round(f.x), Math.round(f.y)); ctx.rotate(f.giro);
    if (f.tipo === 'rata') { const im = SPR.ratonA; ctx.drawImage(im, -Math.floor(im.width / 2), -Math.floor(im.height / 2)); }
    else if (f.tipo === 'tesoro') {
      const im = SPR.cofre; ctx.drawImage(im, -Math.floor(im.width / 2), -Math.floor(im.height / 2));
      if (Math.floor(tiempo * 3) % 2) { ctx.fillStyle = '#ffec27'; ctx.fillRect(-1, -Math.floor(im.height / 2) - 3, 2, 2); }
    } else if (f.tipo === 'huevo') ctx.drawImage(SPR.huevoCuca, -2, -3);
    else if (f.k === 'litio') ctx.drawImage(cvLitio, -3, -5, 6, 10); // (cucanave.js)
    else if (f.tipo === 'mineral') {
      ctx.fillStyle = '#000'; ctx.fillRect(-2, -2, 4, 4);
      ctx.fillStyle = COLOR_MINERAL[f.k] || '#fff'; ctx.fillRect(-1, -1, 2, 2);
      if (Math.floor(tiempo * 4 + f.vgiro) % 3 === 0) { ctx.fillStyle = '#fff'; ctx.fillRect(-1, -1, 1, 1); }
    } else { ctx.fillStyle = f.c; ctx.fillRect(-f.l / 2, 0, f.l, 1); }
    ctx.restore();
    if (f.tipo === 'tesoro' && v === vuelo) marcarFuera(v, f.x, f.y, '#ffec27');
  }
  ctx.globalAlpha = 1;
}

// ---------- un barco que llega a un planeta se estrella ----------
function anotarNaufragio(id, a) {
  if (!mapa.naufragios) mapa.naufragios = {};
  const lista = mapa.naufragios[id] || (mapa.naufragios[id] = []);
  if (lista.length < 6) lista.push({ a, abierto: false, ratas: true });
}
// el punto del planeta que se ve debajo de algo que anda cerca de la nave
function anguloDebajo(v, id, b) {
  const { a } = desdeLugar(id, v.x, v.y);
  return a + ((b.y - v.y) * Math.cos(a) - (b.x - v.x) * Math.sin(a)) / LUGARES[id].r;
}
function estrellarEnPlaneta(v, b) {
  // junto a la nave y cerca de un planeta vale la altura que se ve en la pantalla (llegada.js)
  let cerca = null;
  if (v === vuelo && Math.hypot(b.x - v.x, b.y - v.y) < 600) { const c = lugarCercano(v.x, v.y); if (c.s < perfilDe(c.id).crece) cerca = c.id; }
  for (const id in LUGARES) {
    const L = LUGARES[id];
    if (cerca && cerca !== id) continue;
    const junto = cerca === id;
    if ((junto ? alturaVista(v, id, b.x, b.y) : Math.hypot(b.x - L.x, b.y - L.y) - L.r) > 8) continue;
    b.fuera = true; b.arpon = null;
    // solo queda un naufragio de los barcos que nos venían siguiendo; los que destruimos se queman al entrar
    if (!b.abandonado) {
      anotarNaufragio(id, junto ? anguloDebajo(v, id, b) : Math.atan2(b.y - L.y, b.x - L.x));
    }
    for (let k = 0; k < 40; k++) {
      const a = Math.random() * Math.PI * 2, s = 10 + Math.random() * 60;
      chispaEn(v, b.x, b.y, Math.cos(a) * s, Math.sin(a) * s, ['#ffa300', '#ab5236', '#5f574f', '#ffec27'][k % 4], 0.8);
    }
    if (Math.hypot(b.x - v.x, b.y - v.y) < 400) {
      if (v === vuelo) { SFX.boom(); camara.temblor = 0.3; }
      aviso(b.abandonado ? `Los restos del barco se quemaron al caer en ${nombreDe(id)}` : `¡El barco de las ratas se estrelló en ${nombreDe(id)}! Su tesoro quedó allí`, 3.5);
    }
    return true;
  }
  return false;
}
// un barco vacío a la deriva: lo atrae el planeta más cercano
function moverAbandonado(v, b, dt) {
  let mejor = null, dm = 700;
  for (const id in LUGARES) { const L = LUGARES[id], d = Math.hypot(b.x - L.x, b.y - L.y) - L.r; if (d < dm) { dm = d; mejor = L; } }
  if (mejor) {
    const dx = mejor.x - b.x, dy = mejor.y - b.y, d = Math.hypot(dx, dy) || 1;
    b.vx += dx / d * 10 * dt; b.vy += dy / d * 10 * dt;
  }
  b.x += b.vx * dt; b.y += b.vy * dt;
  b.blanco -= dt;
  if (Math.random() < 3 * dt) chispaEn(v, b.x + (Math.random() - 0.5) * 10, b.y - 4, (Math.random() - 0.5) * 6, -6 - Math.random() * 6, '#5f5f66', 1.2);
  if (Math.hypot(b.x - v.x, b.y - v.y) > 2500) b.fuera = true;
}

// ---------- el barco atracado a la nave varada también se rompe ----------
function danarBarcoAtracado(k, x, y) {
  const V = varado, B = V && V.barco;
  if (!B || B.fase !== 'atracado' || !B.set || !B.set.has(k)) return;
  B.danio++;
  for (let j = 0; j < 5; j++) particula(x, y, (Math.random() - 0.5) * 50, (Math.random() - 0.5) * 50, j % 2 ? '#ab5236' : '#ffa300', 0.5);
  if (B.danio === Math.floor(DANIO_BARCO_ATRACADO * 0.6)) aviso('¡El barco de las ratas cruje! Sigue disparándole', 2);
  if (B.danio >= DANIO_BARCO_ATRACADO) explotarBarcoAtracado(B);
}
const DANIO_BOMBA = 10; // un explosivo vale por 10 disparos de láser
function bombaABarco(bx, by, r) {
  const B = varado && varado.barco;
  if (!B || B.fase !== 'atracado' || !B.set) return;
  let toca = false;
  for (let y = Math.floor(by - r - 4); y <= by + r + 4 && !toca; y++) for (let x = Math.floor(bx - r - 4); x <= bx + r + 4; x++) {
    if (enMundo(x, y) && Math.hypot(x - bx, y - by) <= r + 4 && B.set.has(idx(x, y))) { toca = true; break; }
  }
  if (!toca) return;
  B.danio += DANIO_BOMBA;
  for (let j = 0; j < 30; j++) particula(bx, by, (Math.random() - 0.5) * 120, (Math.random() - 0.5) * 120, ['#ab5236', '#6b3e26', '#ffa300'][j % 3], 0.9);
  camara.temblor = Math.max(camara.temblor, 0.7);
  if (B.danio >= DANIO_BARCO_ATRACADO) { explotarBarcoAtracado(B); return; }
  aviso(B.danio >= DANIO_BARCO_ATRACADO * 0.6 ? '¡El explosivo destrozó medio barco! Uno más y revienta' : '¡Pum! El explosivo le abrió un buen boquete al barco', 2.5);
}
function explotarBarcoAtracado(B) {
  const V = varado;
  for (const k of B.celdas) if (T[k] === NAVE) {
    T[k] = VACIO; pintar(k);
    if (Math.random() < 0.25 && restos.length < 700) {
      const a = Math.random() * Math.PI * 2, s = 4 + Math.random() * 16;
      restos.push({ x: k % W, y: (k / W) | 0, vx: Math.cos(a) * s, vy: Math.sin(a) * s, c: ['#ab5236', '#6b3e26', '#5f574f', '#c2c3c7'][k % 4], t: 120 + Math.random() * 60 });
    }
  }
  B.celdas = []; B.set = new Set();
  calcularCampo();
  for (const p of pepitas) p.quieta = false;
  for (const b of bombas) b.quieta = false;
  const cx = mx(B.x0 + B.w / 2), cy = B.y0 + B.h / 2;
  for (let k = 0; k < 60; k++) {
    const a = Math.random() * Math.PI * 2, s = 15 + Math.random() * 70;
    particula(cx, cy, Math.cos(a) * s, Math.sin(a) * s, ['#ffec27', '#ffa300', '#ff004d', '#ab5236'][k % 4], 0.7 + Math.random() * 0.5);
  }
  // las ratas que quedaban salen flotando
  for (const r of ratas) {
    if (r.fuera || r.estado === 'flota') continue;
    if (r.espera > 0) { r.x = cx + (Math.random() - 0.5) * 30; r.y = cy + (Math.random() - 0.5) * 16; r.espera = 0; }
    const a = Math.atan2(r.y - cy, r.x - cx) + (Math.random() - 0.5);
    r.estado = 'flota'; r.derrotada = true; r.t = -60; r.vgiro = (Math.random() < 0.5 ? -1 : 1) * (2 + Math.random() * 2);
    r.vx = Math.cos(a) * (12 + Math.random() * 10); r.vy = Math.sin(a) * (12 + Math.random() * 10);
    for (const m in r.botin) for (let j = 0; j < r.botin[m]; j++) soltarPepita(r.x, r.y, m, (Math.random() - 0.5) * 30, (Math.random() - 0.5) * 30);
    r.botin = {};
  }
  const nc = cofresAlRomper(V, cx, cy); // salen volando y caen a la nave del michi (abordaje.js)
  V.barco = null; V.ganado = true;
  nuevoEncuentro(V, 15 + Math.random() * 10);
  SFX.boom(); camara.temblor = 0.7;
  aviso(nc > 1 ? '¡El barco de las ratas explotó! Salieron volando sus dos cofres' : '¡El barco explotó y salió volando el cofre escondido!', 3.5);
}
function actualizarCofreFlotante(V, dt) {
  actualizarCofreAbierto(dt); // (ratas.js)
  for (const c of V.cofres) if (c.flota) moverCofreFlotante(c, dt);
}
function moverCofreFlotante(c, dt) {
  const up = arribaCampo(c.x, c.y);
  if (up) { c.vx -= up[0] * 50 * dt; c.vy -= up[1] * 50 * dt; }
  else { // fuera del campo: se acerca de a poco a la nave
    const dx = CX - c.x, dy = CY - c.y, d = Math.hypot(dx, dy) || 1;
    c.vx += dx / d * 12 * dt; c.vy += dy / d * 12 * dt;
  }
  const s = Math.hypot(c.vx, c.vy);
  if (s > 60) { c.vx *= 60 / s; c.vy *= 60 / s; }
  const nx = c.x + c.vx * dt, ny = c.y + c.vy * dt;
  if (solidoGato(tipo(Math.floor(nx), Math.floor(ny)))) { c.flota = false; c.vx = c.vy = 0; SFX.golpe(); }
  else { c.x = nx; c.y = ny; }
  if (!enMundo(Math.floor(c.x), Math.floor(c.y))) { c.x = CX; c.y = CY - 40; c.vx = c.vy = 0; }
}

// ---------- el viaje en pausa mientras la nave está varada ----------
function actualizarVueloPausado(V, dt) {
  actualizarCofreFlotante(V, dt);
  const v = V.vuelo;
  if (!v) return;
  v.x = terreno.x; v.y = terreno.y; v.vx = v.vy = 0;
  if (!v.ast) v.ast = []; if (!v.part) v.part = []; if (!v.balas) v.balas = [];
  cucanavesDetenida(V, dt); // (cucanave.js)
  // los asteroides del viaje siguen pasando: si chocan con la nave, se rompen
  for (const a of v.ast) {
    a.x += a.vx * dt; a.y += a.vy * dt;
    const [lx, ly] = aLocal(a.x, a.y);
    if (Math.abs(lx - CX) > 120 || Math.abs(ly - CY) > 80) continue;
    for (let k = 0; k < 6; k++) {
      const an = k / 6 * Math.PI * 2, px = Math.floor(lx + Math.cos(an) * a.r * 0.7), py = Math.floor(ly + Math.sin(an) * a.r * 0.7);
      if (!enMundo(px, py) || !solidoGato(tipo(px, py))) continue;
      a.muerto = true;
      for (let j = 0; j < 14; j++) chispaEn(v, a.x, a.y, (Math.random() - 0.5) * 60, (Math.random() - 0.5) * 60, ['#9e9e9e', '#5f574f', '#ffa300'][j % 3], 0.7);
      camara.temblor = Math.max(camara.temblor, 0.25); SFX.golpe();
      break;
    }
  }
  v.ast = v.ast.filter(a => !a.muerto && Math.hypot(a.x - v.x, a.y - v.y) < 2600);
  // los barcos: los vacíos siguen a la deriva; los de ratas vienen a abordarnos
  for (const b of v.barcos || []) {
    b.arpon = null; b.blanco -= dt;
    if (estrellarEnPlaneta(v, b)) continue;
    if (b.abandonado) { moverAbandonado(v, b, dt); continue; }
    if (b.duelo) continue; // pelea con una nave de cucatrucas (cucanave.js)
    const dx = v.x - b.x, dy = v.y - b.y, d = Math.hypot(dx, dy) || 1;
    if (b.huye) { b.x -= dx / d * 60 * dt; b.y -= dy / d * 60 * dt; if (d > 1100) b.fuera = true; continue; }
    if (d < 150 && !V.barco) { // haya o no un comerciante o cucatrucas: su costado está libre
      V.ganado = false;
      traerBarcoDeVuelo(V, b, 6); // en el mismo cuadro, para que no parpadee (ratas.js)
      b.fuera = true;
      aviso('¡Se acerca un barco de ratas del espacio!', 3); SFX.temblor();
      continue;
    }
    const ocupada = V.barco, obj = ocupada && d < 170 ? 0 : 50; // espera a la vista si ya hay otro barco pegado
    if (ocupada && d < 175 && !b.mando) { const [lx, ly] = aLocal(b.x, b.y); mandarRatasJet(b, lx, ly); } // el otro barco también embosca: sus ratas cruzan volando (alas.js)
    b.vx = dx / d * obj; b.vy = dy / d * obj;
    b.x += b.vx * dt; b.y += b.vy * dt;
  }
  if (v.barcos) v.barcos = v.barcos.filter(b => !b.fuera);
  // los kioskos también nos encuentran
  for (const k of v.kioscos || []) {
    if (k.espera > 0) { k.espera -= dt; k.x += k.vx * dt; k.y += k.vy * dt; continue; }
    if (k.persigue) continue; // anda tras unas cucatrucas (convivencia.js)
    const dx = v.x - k.x, dy = v.y - k.y, d = Math.hypot(dx, dy) || 1;
    if (d < 130 && !V.comerciante) {
      const [lx, ly] = aLocal(k.x, k.y), im = SPRITES.naveComerciante;
      llegarComerciante([mx(lx) - im[0].length * KIOSKO_ESC / 2, ly - im.length * KIOSKO_ESC / 2]);
      mismaNave(k, V.comerciante); // (gravedad.js)
      if (V.encuentro === 'comerciante') programarOtro(V); // (ratas.js)
      k.fuera = true;
      continue;
    }
    if (d > 170) { k.x += dx / d * 30 * dt; k.y += dy / d * 30 * dt; }
  }
  if (v.kioscos) v.kioscos = v.kioscos.filter(k => !k.fuera);
  actualizarFlotantes(v, dt, false);
  for (const p of v.part) { p.x += p.vx * dt; p.y += p.vy * dt; p.t -= dt; }
  v.part = v.part.filter(p => p.t > 0);
}
// se dibuja en coordenadas del espacio (quien llama ya trasladó el lienzo)
function dibujarAlrededor(v) {
  for (const a of v.ast || []) ctx.drawImage(a.cv, Math.round(a.x - a.cv.width / 2), Math.round(a.y - a.cv.height / 2));
  dibujarFlotantes(v); // las naves van aparte, por encima de la nuestra (ratas.js)
  for (const p of v.part || []) { ctx.globalAlpha = clamp(p.t / p.t0 * 1.5, 0, 1); ctx.fillStyle = p.c; ctx.fillRect(Math.round(p.x), Math.round(p.y), 1, 1); }
  ctx.globalAlpha = 1;
  halosEspacio(v, true); // (cosmos.js)
}

// ---------- naufragios: barcos de ratas estrellados en los planetas ----------
function naufragiosAqui() {
  const l = mapa.naufragios && terrenoDe && mapa.naufragios[terrenoDe];
  if (!l) return [];
  // sin madera y con el cofre abierto, del barco ya no queda nada: desaparece para siempre
  for (let k = l.length - 1; k >= 0; k--) if (maderaQueda(l[k]) <= 0 && l[k].abierto) l.splice(k, 1);
  return l;
}
function posNaufragio(w) {
  const p = superficie(w.a), up = arribaLocal(p[0], p[1]), der = [-up[1], up[0]];
  // el cofre salió despedido del barco y quedó a un costado, a la vista
  const c = superficie(w.a + 44 / Math.max(30, polarDe(p[0], p[1])[0]));
  return { p, up, cofre: c };
}
function dibujarNaufragios() {
  if (MUNDO === 3) return;
  const im = SPR.barcoRatas;
  for (const w of naufragiosAqui()) {
    const { p, up, cofre } = posNaufragio(w);
    dibujarRestosBarco(w, p, up, im);
    if (!w.abierto) {
      dibujarEnSuperficie(SPR.cofre, cofre[0], cofre[1]);
      if (Math.floor(tiempo * 3) % 2) { const u = arribaLocal(cofre[0], cofre[1]); ctx.fillStyle = '#ffec27'; ctx.fillRect(Math.round(cofre[0] + u[0] * 9), Math.round(cofre[1] + u[1] * 9), 1, 1); }
    }
    // humo que sube de los restos mientras quede algo del barco
    if (maderaQueda(w) > 0 && Math.random() < 0.09) humos.push({ x: p[0] + up[0] * 6 + (Math.random() - 0.5) * 16, y: p[1] + up[1] * 6, up, t: 0, t0: 3 + Math.random() * 2, deriva: (Math.random() - 0.5) * 5 });
  }
  dibujarHumos();
}
// bocanadas de humo tramadas: suben, crecen y se aclaran
let humos = [];
function dibujarHumos() {
  const dt = 1 / 60;
  for (const h of humos) {
    h.t += dt;
    h.x += (h.up[0] * 9 - h.up[1] * h.deriva) * dt; h.y += (h.up[1] * 9 + h.up[0] * h.deriva) * dt;
    const f = h.t / h.t0, r = 1.5 + f * 4.5, cx = Math.round(h.x), cy = Math.round(h.y);
    ctx.fillStyle = f < 0.3 ? RAMP.gris[2] : f < 0.65 ? RAMP.gris[3] : RAMP.gris[4];
    const dens = 1 - f;
    for (let yy = -Math.ceil(r); yy <= r; yy++) for (let xx = -Math.ceil(r); xx <= r; xx++) {
      if (xx * xx + yy * yy > r * r || bayer(cx + xx, cy + yy) > dens) continue;
      ctx.fillRect(cx + xx, cy + yy, 1, 1);
    }
  }
  humos = humos.filter(h => h.t < h.t0);
  if (humos.length > 60) humos.splice(0, humos.length - 60);
}
// el barco quedó destrozado: casco partido en dos, los mástiles tirados y tablas sueltas.
// Mientras más madera le sacas, menos queda.
const MADERA_NAUFRAGIO = 15;
function maderaQueda(w) { return w.madera === undefined ? MADERA_NAUFRAGIO : w.madera; }
function dibujarRestosBarco(w, p, up, im) {
  const iw = im.width, ih = im.height, m = maderaQueda(w);
  const pieza = (sx, sy, sw, sh, dx, giro, alto) => {
    ctx.save();
    ctx.translate(Math.round(p[0] - up[1] * dx - up[0] * 2), Math.round(p[1] + up[0] * dx - up[1] * 2));
    ctx.rotate(Math.atan2(up[0], -up[1]) + giro);
    ctx.drawImage(BARCO_HD.cv, sx * 2, sy * 2, sw * 2, sh * 2, -sw, -sh * 2 + alto, sw * 2, sh * 2); // el barco detallado (nave.js)
    ctx.restore();
  };
  const casco = Math.round(ih * 0.5);
  if (m > 10) pieza(0, 0, iw, casco, -38, -Math.PI / 2 + 0.15, 6); // mástiles y velas tirados al costado
  if (m > 5) pieza(Math.round(iw / 2), casco, iw - Math.round(iw / 2), ih - casco, 8, -0.3, 5); // popa
  if (m > 0) pieza(0, casco, Math.round(iw / 2), ih - casco, -14, 0.45, 5); // proa
  if (m <= 0) return; // ya recogiste toda la madera: no queda nada
  // tablas sueltas
  const rng = mulberry32(Math.floor(w.a * 1e4) + 7);
  ctx.fillStyle = '#6b3e26';
  for (let k = 0; k < 6; k++) {
    const dx = (rng() - 0.5) * 70, q = superficie(w.a + dx / Math.max(30, polarDe(p[0], p[1])[0]));
    ctx.save(); ctx.translate(Math.round(q[0]), Math.round(q[1])); ctx.rotate(Math.atan2(up[0], -up[1]) + (rng() - 0.5) * 0.6);
    ctx.fillRect(-3, -1, 6, 1); ctx.restore();
  }
}
function cercaMadera() {
  if (MUNDO === 3) return null;
  for (const w of naufragiosAqui()) {
    if (maderaQueda(w) <= 0) continue;
    const { p } = posNaufragio(w);
    if (Math.hypot(gato.x - p[0], gato.y - p[1]) < 22) return w;
  }
  return null;
}
function recogerMadera() {
  const w = cercaMadera();
  if (!w) return;
  const n = Math.min(3, maderaQueda(w));
  w.madera = maderaQueda(w) - n;
  inv.ramas += n; // son tablas, igual que las de los árboles y las ramitas
  SFX.rama();
  const { p, up } = posNaufragio(w);
  for (let k = 0; k < 10; k++) particula(p[0] + up[0] * 6, p[1] + up[1] * 6, (Math.random() - 0.5) * 40, -Math.random() * 30, '#ab5236', 0.6);
  if (w.madera > 0) aviso(`+${n} tablas del naufragio`, 2);
  else { // al desarmar todo el casco aparece el cofre escondido (cada barco trae dos, abordaje.js)
    const partes = premiosTesoro(k => soltarPepita(p[0] + up[0] * 5, p[1] + up[1] * 5, k, up[0] * 25 + (Math.random() - 0.5) * 30, up[1] * 25 + (Math.random() - 0.5) * 30), Math.random() < 0.6);
    SFX.comprar();
    aviso(`+${n} tablas. ¡Bajo el casco estaba el cofre escondido! Tenía ${partes.join(', ')}`, 3.5);
  }
  guardarPartida();
}
function cercaNaufragio() {
  if (MUNDO === 3) return null;
  for (const w of naufragiosAqui()) {
    if (w.abierto) continue;
    const { cofre } = posNaufragio(w);
    if (Math.hypot(gato.x - cofre[0], gato.y - cofre[1]) < 12) return w;
  }
  return null;
}
function abrirNaufragio() {
  const w = cercaNaufragio();
  if (!w) return;
  w.abierto = true;
  const { cofre, up } = posNaufragio(w);
  if (Math.random() < 0.2) { SFX.no(); decir([['michi', 'El cofre del naufragio está vacío... Las ratas se lo llevaron todo.']]); guardarPartida(); return; }
  const lanzar = k => soltarPepita(cofre[0] + up[0] * 4, cofre[1] + up[1] * 4, k, up[0] * 25 + (Math.random() - 0.5) * 30, up[1] * 25 + (Math.random() - 0.5) * 30);
  const partes = premiosTesoro(lanzar, Math.random() < 0.6);
  SFX.comprar();
  aviso(`¡El cofre del naufragio tenía ${partes.join(', ')}! Recógelo`, 3.5);
  guardarPartida();
}

if (window.AM) Object.defineProperties(window.AM, Object.getOwnPropertyDescriptors({
  explotarBarcoVuelo, estrellarEnPlaneta, danarBarcoAtracado, cercaNaufragio, abrirNaufragio, cercaMadera, recogerMadera,
}));
