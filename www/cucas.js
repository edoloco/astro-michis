'use strict';
// ============================================================
//  LAS CUCATRUCAS (dibujos del usuario)
//  Bichos espaciales invasores. Viven en grupo en algunos planetas: corren
//  en cuatro patas, se paran y disparan láseres amarillos. Le quitan vida al
//  michi. Si te vencen despiertas en el último planeta seguro (sin
//  cucatrucas) y pierdes todo lo que hiciste desde entonces. Si les ganas,
//  dejan un huevo que el comerciante cambia por una botella de leche.
//  Se llevan mal con las ratas: le disparan a los barcos que pasan cerca.
// ============================================================
Object.assign(SPRITES, {
  cucaA: ['.......', '..D....', '..D...D', '..D..D.', '...DD..', '...yDy.', '...DD..', '.DDD...', 'DLDDDD.', 'LDDD...', 'LDDDDD.', '.D.D...', '.D.D...'],
  cucaB: ['.......', '..D....', '..D...D', '..D..D.', '...DD..', '...yDy.', '...DD..', '.DDD...', 'DLDDDD.', 'LDDD...', 'LDDDDD.', '..D....', '..D....'],
  cucaDispara: ['..........', '..D.......', '..D...D...', '..D..D....', '...DD.....', '...yDy....', '...DD.....', '.DDD...wwR', 'DLDDDDwwwR', 'LDDD...wwR', 'LDDDDD....', '.D.D......', '.D.D......'],
  cucaCorreA: ['...........', '......D....', '......D...D', '......D..D.', '.......DD..', '.DDDDD.yDy.', '.DDDDD.DD..', 'DDDDDDD....', '..D.D.D....', 'DD..D..D...'],
  cucaCorreB: ['............', '......D.....', '......D...D.', '......D..D..', '.......DD...', '.DDDDD.yDy..', '.DDDDD.DD...', 'DDDDDDD.....', '..D.D.D.....', '...D.D......'],
  huevoCuca: ['.LL.', 'DDDD', 'LLLL', 'DDDD', 'LLLL', 'DDDD', '.LL.'],
  leche: ['gggg', '....', '.gg.', '.gg.', 'g..c', 'c..c', 'gwwc', 'gwwc', 'cwwg', 'gcgg'],
});
for (const k of ['cucaA', 'cucaB', 'cucaDispara', 'cucaCorreA', 'cucaCorreB', 'huevoCuca', 'leche']) SPR[k] = hacerSprite(SPRITES[k]);

let cucas = [], balasCuca = [], huevos = [], cruces = [], ratasP = [];
const CUCA_VIDA = 3;

// ¿en qué planetas viven? Uno de cada tres más o menos, nunca en el asteroide, el planeta verde ni las lunas.
// Se decide con un hash del id: no toca la secuencia del universo.
function tieneCucas(id) {
  const L = LUGARES && LUGARES[id];
  if (!L || L.vecino || id === 'asteroide' || id === 'verde' || L.luna || L.tipo === 'hogar') return false;
  let h = (semillas && semillas.universo) | 0;
  for (const ch of id) h = Math.imul(h ^ ch.charCodeAt(0), 2654435761) >>> 0;
  h = Math.imul(h ^ (h >>> 15), 2246822507) >>> 0;
  return h % 100 < 28;
}
function cucasVivasEn(id) { return (tieneCucas(id) && !(mapa.cucasVencidas && mapa.cucasVencidas[id])) || !!(mapa.invadidos && mapa.invadidos[id] && mapa.invadidos[id].n > 0); } // (invasion.js)

// ---------- en el planeta ----------
const envX = x => ((x % W) + W) % W;
const difX = (a, b) => { let d = a - b; if (PLANO && W) { d = ((d % W) + W * 1.5) % W - W / 2; } return d; };
function sueloEn(x) { return techo(envX(x))[1]; }
function prepararCucas(id) {
  cucas = []; balasCuca = []; huevos = []; ratasP = [];
  if (!PLANO || MUNDO !== 2) return;
  prepararRatasNaufragas();
  prepararInvasion(id); // (invasion.js)
  if (invasion || !cucasVivasEn(id)) return;
  // el nido queda lejos de donde está la nave, del otro lado del planeta
  const base = naveCaida ? naveCaida.x : W / 2, nx = envX(base + W / 2 + (Math.random() - 0.5) * W * 0.3);
  const n = 4 + Math.floor(Math.random() * 3);
  for (let i = 0; i < n; i++) {
    const x = envX(nx + (i - n / 2) * 9 + Math.random() * 4);
    cucas.push({ x, y: sueloEn(x), nx, hp: CUCA_VIDA, mira: Math.random() < 0.5 ? -1 : 1, estado: 'nido', t: Math.random() * 3, cd: 1 + Math.random() * 2, anim: Math.random(), golpeT: 0, vy: 0 });
  }
  cucas.nido = nx; cucas.lugar = id; cucas.avisadas = false;
}
function actualizarCucas(dt) {
  actualizarRatasP(dt);
  actualizarInvasion(dt); // (invasion.js)
  if (!cucas.length && !balasCuca.length && !huevos.length) return;
  const vivo = gato.vivo && estado === 'juego';
  for (const c of cucas) {
    if (c.muerta) continue;
    c.t += dt; c.cd -= dt; c.golpeT = Math.max(0, c.golpeT - dt);
    const bl = blancoDe(c, vivo, ratasP), dx = bl ? difX(bl.x, c.x) : 0, dy = bl ? bl.y - c.y : 0, dist = bl ? Math.hypot(dx, dy) : 1e9;
    c.blanco = bl;
    if (bl && bl.rata && dist < 150) c.estado = 'caza'; // ven una rata: la atacan
    if (vivo && Math.hypot(difX(gato.x, c.x), gato.y - c.y) < 150 && c.estado === 'nido') {
      for (const o of cucas) if (!o.muerta) o.estado = 'caza';
      if (!cucas.avisadas) { cucas.avisadas = true; aviso('¡Cucatrucas! Bichos invasores que disparan láser. ¡Cuidado!', 3.5); tono(900, 0.15, 'square', 0.05, 1400); }
    }
    if (c.estado === 'caza' && (!bl || dist > (c.invasora ? 450 : 280))) c.estado = 'nido';
    let vel = 0;
    const huye = c.tSalta > 0 ? c.mira : miedoAlFuego(c, dt); // odian el fuego (invasion.js)
    if (c.muerta) continue;
    if (c.tSalta > 0) c.tSalta -= dt;
    if (huye) { c.mira = huye; vel = c.tSalta > 0 ? 22 : 58; c.pose = 'corre'; }
    else if (c.estado === 'nido') { // dan vueltas cerca del nido
      const dn = difX(cucas.nido, c.x);
      if (Math.abs(dn) > 30) c.mira = Math.sign(dn);
      else if (Math.random() < dt * 0.4) c.mira = -c.mira;
      vel = Math.sin(c.t * 1.3 + c.anim * 6) > 0.2 ? 12 : 0;
      c.pose = vel ? 'camina' : 'parada'; // pasean de pie
    } else {
      c.mira = Math.sign(dx) || c.mira;
      if (Math.abs(dx) > (c.sitio || 55 + (c.anim % 1) * 25)) { vel = 58; c.pose = 'corre'; } // acostadas, en cuatro patas, corren rápido
      else {
        c.pose = c.tDisparo > 0 ? 'dispara' : 'parada';
        if (c.cd <= 0) dispararCuca(c, dx, dy);
        separarCuca(c, dt); // (invasion.js)
      }
    }
    c.tDisparo = (c.tDisparo || 0) - dt;
    if (vel) {
      const nx = c.x + c.mira * vel * dt, ny = sueloEn(nx);
      if (!huye && frenaElFuego(c, nx, ny)) { // hasta ahí llega: el fuego no la deja pasar
        if (c.estado === 'nido') c.mira = -c.mira;
        else { c.pose = c.tDisparo > 0 ? 'dispara' : 'parada'; if (c.cd <= 0 && dist < 100) { dispararCuca(c, dx, dy); c.cd += 2; } separarCuca(c, dt); }
      } else if (ny - c.y > -6) { c.x = envX(nx); } else c.mira = -c.mira; // una pared muy alta: da la vuelta
      c.anim += dt * (vel / 10);
    }
    const suelo = sueloEn(c.x); // cae o se apoya en el suelo
    if (c.y < suelo) { c.vy += GRAV * dt; c.y = Math.min(suelo, c.y + c.vy * dt); } else { c.y = suelo; c.vy = 0; }
  }
  // sus láseres amarillos
  for (const b of balasCuca) {
    for (let k = 0; k < 3 && b.t > 0; k++) {
      b.x += b.vx * dt / 3; b.y += b.vy * dt / 3;
      if (disparoAMueble(b)) { b.t = 0; break; } // (construccion.js)
      if (solidoGato(tipo(Math.floor(envX(b.x)), Math.floor(b.y)))) { b.t = 0; impactoConstruccion(b.x, b.y); for (let j = 0; j < 3; j++) particula(b.x, b.y, (Math.random() - 0.5) * 30, (Math.random() - 0.5) * 30, '#ffec27', 0.3); break; }
      const rh = b.deRata ? null : ratasP.find(r => !r.muerta && Math.abs(difX(b.x, r.x)) < 4 && Math.abs(b.y - (r.y - 4)) < 5);
      if (rh) { b.t = 0; golpearRataP(rh, b.vx); break; }
      const ch = b.deRata ? cucas.find(c => !c.muerta && Math.abs(difX(b.x, c.x)) < 5 && b.y > c.y - 9 && b.y < c.y + 1) : null;
      if (ch) { b.t = 0; ch.hp--; ch.golpeT = 0.25; if (ch.hp <= 0) matarCuca(ch); break; }
      if (vivo && Math.abs(difX(b.x, gato.x)) < 3.5 && Math.abs(b.y - (gato.y - 3)) < 4) {
        b.t = 0;
        danarGato(1, b.deRata ? 'ratas' : 'cucas');
        gato.vu = 30;
        break;
      }
    }
    b.t -= dt;
  }
  balasCuca = balasCuca.filter(b => b.t > 0);
  // el huevo: cae al suelo y se recoge pasando encima
  for (const h of huevos) {
    const s = sueloEn(h.x);
    if (h.y < s) { h.vy = (h.vy || 0) + GRAV * dt; h.y = Math.min(s, h.y + h.vy * dt); }
    if (vivo && Math.abs(difX(h.x, gato.x)) < 6 && Math.abs(h.y - gato.y) < 8) {
      h.tomado = true; inv.huevo = (inv.huevo || 0) + 1; SFX.comprar();
      aviso('¡Un huevo de cucatruca! Un comerciante te lo cambia por una botella de leche', 3.5);
      guardarPartida();
    }
  }
  huevos = huevos.filter(h => !h.tomado);
}
function dispararCuca(c, dx, dy) {
  c.cd = 2.4 + Math.random() * 1.6; c.tDisparo = 0.35;
  const ox = c.x + c.mira * 9, oy = c.y - 4, bl = c.blanco || { x: gato.x, y: gato.y };
  let a = Math.atan2(bl.y - 3 - oy, difX(bl.x, ox)) + (Math.random() - 0.5) * 0.4;
  balasCuca.push({ x: ox, y: oy, vx: Math.cos(a) * 130, vy: Math.sin(a) * 130, t: 2.2 });
  tono(1400, 0.07, 'square', 0.03, 700);
}
// el láser del michi les pega
function laserACucas(l) {
  for (const r of ratasP) {
    if (r.muerta || Math.abs(difX(l.x, r.x)) > 5 || l.y < r.y - 11 || l.y > r.y + 1) continue;
    golpearRataP(r, l.vx); return true;
  }
  for (const c of cucas) {
    if (c.muerta || Math.abs(difX(l.x, c.x)) > 6 || l.y < c.y - 9 || l.y > c.y + 1) continue;
    c.hp--; c.golpeT = 0.25; c.estado = 'caza';
    for (let k = 0; k < 5; k++) particula(l.x, l.y, (Math.random() - 0.5) * 40, (Math.random() - 0.5) * 40, '#ab5236', 0.4);
    tono(500, 0.08, 'square', 0.05, 250);
    if (c.hp <= 0) matarCuca(c);
    else { c.x = envX(c.x + Math.sign(l.vx || 1) * 3); c.vy = -40; c.y -= 1; }
    return true;
  }
  return laserANaveInvasora(l); // (invasion.js)
}
function matarCuca(c) {
  if (c.muerta) return;
  c.muerta = true;
  ruidoS(0.3, 0.15, 800); tono(250, 0.25, 'sawtooth', 0.05, 60);
  for (let k = 0; k < 16; k++) particula(c.x, c.y - 4, (Math.random() - 0.5) * 60, (Math.random() - 0.5) * 60 - 15, k % 3 ? '#6b3e26' : '#ffec27', 0.8);
  if (c.invasora && invasion && invasion.d) invasion.d.n--; // (invasion.js)
  if (cucas.some(o => !o.muerta) || invasoras()) return;
  // ¡grupo vencido! dejan un huevo
  huevos.push({ x: c.x, y: c.y - 6, vy: -50 });
  if (c.invasora && invasion) finInvasion();
  else { (mapa.cucasVencidas = mapa.cucasVencidas || {})[cucas.lugar] = true; aviso('¡Venciste a las cucatrucas! Dejaron un huevo...', 3); }
  balasCuca = [];
}
function dibujarCuca(c) {
  const im = c.pose === 'dispara' ? SPR.cucaDispara : c.pose === 'corre' ? (Math.floor(c.anim * 4) % 2 ? SPR.cucaCorreA : SPR.cucaCorreB) : c.pose === 'camina' ? (Math.floor(c.anim * 3) % 2 ? SPR.cucaA : SPR.cucaB) : SPR.cucaA;
  ctx.save();
  ctx.translate(Math.round(c.x), Math.round(c.y) + 1);
  if (c.mira < 0) ctx.scale(-1, 1);
  if (c.golpeT > 0 && Math.floor(tiempo * 20) % 2) ctx.globalAlpha = 0.4;
  ctx.drawImage(im, -4, -im.height);
  ctx.restore();
}
function dibujarCucas() {
  dibujarCruces();
  if (MUNDO !== 2) return;
  for (const c of cucas) if (!c.muerta && c.tSalta > 0) dibujarCuca(c); // las que van saliendo, detrás de su nave
  dibujarNaveInvasora(); // (invasion.js)
  for (const c of cucas) if (!c.muerta && !(c.tSalta > 0)) dibujarCuca(c);
  dibujarRatasP();
  for (const b of balasCuca) {
    const s = Math.hypot(b.vx, b.vy) || 1, ux = b.vx / s, uy = b.vy / s;
    ctx.fillStyle = b.deRata ? '#ff004d' : '#ffec27';
    for (let k = 0; k < 5; k++) ctx.fillRect(Math.round(b.x - ux * k), Math.round(b.y - uy * k), 1, 1);
    ctx.fillStyle = '#fff1e8'; ctx.fillRect(Math.round(b.x), Math.round(b.y), 1, 1);
  }
  for (const h of huevos) ctx.drawImage(SPR.huevoCuca, Math.round(h.x - 2), Math.round(h.y - 7 + (h.y >= sueloEn(h.x) ? Math.sin(tiempo * 4) * 0.5 : 0)));
}

// ---------- ratas que sobrevivieron a un naufragio en el planeta ----------
// Atacan al michi (le quitan vida). Si en el planeta hay cucatrucas, ratas y cucatrucas pelean entre sí.
function blancoDe(o, vivo, enemigos) {
  let mejor = null, dm = 1e9;
  if (vivo) { dm = Math.hypot(difX(gato.x, o.x), gato.y - o.y); mejor = { x: gato.x, y: gato.y, gato: true }; }
  for (const e of enemigos) {
    if (e.muerta) continue;
    const d = Math.hypot(difX(e.x, o.x), e.y - o.y) * 0.8; // prefieren pelear entre ellos
    if (d < dm) { dm = d; mejor = { x: e.x, y: e.y, rata: e.especie === 'rata', obj: e }; }
  }
  return mejor;
}
function prepararRatasNaufragas() {
  for (const w of naufragiosAqui()) {
    if (w.ratas === false) continue;
    if (w.nRatas === undefined) w.nRatas = 2 + Math.floor(Math.random() * 2);
    const p = posNaufragio(w).p;
    for (let i = 0; i < w.nRatas; i++) {
      const x = envX(p[0] + (i - 1) * 10 + Math.random() * 5);
      ratasP.push({ especie: 'rata', armada: Math.random() < 0.3, w, x, y: sueloEn(x), hp: 3, mira: 1, cd: 1, anim: Math.random(), golpeT: 0, vy: 0, t: 0, x0: p[0] });
    }
  }
}
function actualizarRatasP(dt) {
  if (!ratasP.length) return;
  const vivo = gato.vivo && estado === 'juego';
  for (const r of ratasP) {
    if (r.muerta) continue;
    r.t += dt; r.cd -= dt; r.golpeT = Math.max(0, r.golpeT - dt);
    // con cucatrucas vivas en el planeta van a buscarlas aunque estén lejos
    const bl = blancoDe(r, vivo, cucas), dx = bl ? difX(bl.x, r.x) : 0, dist = bl ? Math.hypot(dx, bl.y - r.y) : 1e9;
    const caza = bl && (dist < 150 || (!bl.gato && cucas.some(c => !c.muerta)));
    if (caza && !r.avisada && bl.gato) { r.avisada = true; if (!ratasP.avisadas) { ratasP.avisadas = true; aviso('¡Ratas que sobrevivieron al naufragio! Vienen a atacarte', 3); } }
    let vel = 0;
    if (caza) {
      r.mira = Math.sign(dx) || r.mira;
      if (r.armada && dist < 80 && dist > 18) { // con láser: se queda a distancia y dispara
        if (r.cd <= 0) {
          r.cd = 2.2 + Math.random() * 1.2;
          const ox = r.x + r.mira * 5, oy = r.y - 4, a = Math.atan2(bl.y - 3 - oy, difX(bl.x, ox)) + (Math.random() - 0.5) * 0.3;
          balasCuca.push({ x: ox, y: oy, vx: Math.cos(a) * 120, vy: Math.sin(a) * 120, t: 1.8, deRata: true });
          tono(1250, 0.07, 'square', 0.03, 600);
        }
      } else if (Math.abs(dx) > 5) vel = 26;
      else if (r.cd <= 0 && Math.abs(bl.y - r.y) < 10) { // muerde / golpea
        r.cd = 2.4 + Math.random(); r.golpeT = 0.1;
        r.x = envX(r.x - r.mira * 9); r.vy = -55; // pega y salta hacia atrás
        if (bl.gato) { danarGato(1, 'ratas'); gato.vu = 40; }
        else if (bl.obj) { bl.obj.hp--; bl.obj.golpeT = 0.25; SFX.golpe(); if (bl.obj.hp <= 0) matarCuca(bl.obj); if (!ratasP.pelea) { ratasP.pelea = true; aviso('¡Las ratas y las cucatrucas se pelean!', 3); } }
      }
    } else { // rondan su barco
      const dn = difX(r.x0, r.x);
      if (Math.abs(dn) > 25) r.mira = Math.sign(dn); else if (Math.random() < dt * 0.5) r.mira = -r.mira;
      vel = Math.sin(r.t * 1.7 + r.anim * 5) > 0 ? 12 : 0;
    }
    if (vel) {
      const nx = r.x + r.mira * vel * dt, ny = sueloEn(nx);
      if (ny - r.y > -6) r.x = envX(nx); else if (r.vy === 0) r.vy = -60; // salta los escalones
      r.anim += dt * vel / 10;
    }
    const s = sueloEn(r.x);
    if (r.vy < 0 || r.y < s) { r.vy += GRAV * dt; r.y += r.vy * dt; if (r.y >= s) { r.y = s; r.vy = 0; } } else { r.y = s; r.vy = 0; }
  }
}
function golpearRataP(r, vx) {
  r.hp--; r.golpeT = 0.25;
  tono(300, 0.1, 'square', 0.06, 150);
  if (r.hp > 0) { r.x = envX(r.x + Math.sign(vx || 1) * 3); r.vy = -40; return; }
  r.muerta = true;
  ruidoS(0.4, 0.2, 900);
  for (let k = 0; k < 14; k++) particula(r.x, r.y - 5, (Math.random() - 0.5) * 60, (Math.random() - 0.5) * 60, k % 2 ? '#c2c3c7' : '#29adff', 0.7);
  if (Math.random() < 0.5) soltarPepita(r.x, r.y - 4, ['hierro', 'oro', 'carbon'][Math.floor(Math.random() * 3)], 0, -20);
  if (r.w && ratasP.filter(o => o.w === r.w).every(o => o.muerta)) r.w.ratas = false; // no vuelven
}
function dibujarRatasP() {
  for (const r of ratasP) {
    if (r.muerta) continue;
    const im = Math.floor(r.anim * 8) % 2 ? SPR.ratonA : SPR.ratonB;
    ctx.save(); ctx.translate(Math.round(r.x), Math.round(r.y) + 1);
    if (r.mira > 0) ctx.scale(-1, 1); // el dibujo de la rata mira a la izquierda
    if (r.golpeT > 0 && Math.floor(tiempo * 20) % 2) ctx.globalAlpha = 0.4;
    ctx.drawImage(im, -Math.floor(im.width / 2), -im.height);
    if (r.armada) { ctx.fillStyle = '#5f574f'; ctx.fillRect(-Math.floor(im.width / 2) - 2, -6, 3, 1); ctx.fillStyle = '#ff004d'; ctx.fillRect(-Math.floor(im.width / 2) - 3, -6, 1, 1); }
    ctx.restore();
  }
}

// ---------- ratas con láser (en la nave varada) ----------
let balasRata = [];
function dispararRata(r, up, bl = gato) {
  r.cd = 2.2 + Math.random() * 1.2;
  const ox = r.x + up[0] * 3, oy = r.y + up[1] * 3, a = Math.atan2(bl.y + up[1] * 2 - oy, bl.x + up[0] * 2 - ox) + (Math.random() - 0.5) * 0.3;
  balasRata.push({ x: ox, y: oy, vx: Math.cos(a) * 120, vy: Math.sin(a) * 120, t: 1.6 });
  tono(1250, 0.07, 'square', 0.03, 600);
  if (!balasRata.avisada) { balasRata.avisada = true; aviso('¡Cuidado! Esa rata tiene un láser', 2.5); }
}
function actualizarBalasRata(dt) {
  for (const b of balasRata) {
    for (let k = 0; k < 3 && b.t > 0; k++) {
      b.x += b.vx * dt / 3; b.y += b.vy * dt / 3;
      if (solidoGato(tipo(Math.floor(b.x), Math.floor(b.y)))) { b.t = 0; for (let j = 0; j < 3; j++) particula(b.x, b.y, (Math.random() - 0.5) * 30, (Math.random() - 0.5) * 30, b.cuca ? '#ffec27' : '#ff004d', 0.3); break; }
      // entre ratas y cucatrucas también se dan (convivencia.js)
      const otra = b.cuca ? ratas.find(r => !r.fuera && !(r.espera > 0) && r.estado !== 'timon' && Math.hypot(r.x - b.x, r.y - 1 - b.y) < 5) : varado && varado.cucas && varado.cucas.lista.find(q => !q.muerta && Math.hypot(q.x - b.x, q.y - 3 - b.y) < 6);
      if (otra) { b.t = 0; if (b.cuca) golpearRata(otra, b); else golpearCucaNave(otra, b.vx, b.vy, 1, 'ratas'); break; }
      const up = arribaGato();
      if (gato.vivo && !b.mansa && Math.hypot(b.x - (gato.x + up[0] * 2), b.y - (gato.y + up[1] * 2)) < 4) { b.t = 0; danarGato(1, b.cuca ? 'cucas' : 'ratas'); break; }
    }
    b.t -= dt;
  }
  balasRata = balasRata.filter(b => b.t > 0);
}
function dibujarBalasRata() {
  for (const b of balasRata) {
    const s = Math.hypot(b.vx, b.vy) || 1, ux = b.vx / s, uy = b.vy / s;
    ctx.fillStyle = b.cuca ? '#ffec27' : '#ff004d';
    for (let k = 0; k < 4; k++) ctx.fillRect(Math.round(b.x - ux * k), Math.round(b.y - uy * k), 1, 1);
    ctx.fillStyle = '#ffccaa'; ctx.fillRect(Math.round(b.x), Math.round(b.y), 1, 1);
  }
}

// un explosivo mata a las cucatrucas y ratas del naufragio que estén cerca
function explosionBichos(bx, by, rad) {
  explosionNaveInvasora(bx, by, rad); // (invasion.js)
  if (MUNDO !== 2) return;
  for (const c of cucas) if (!c.muerta && Math.hypot(difX(c.x, bx), c.y - 4 - by) < rad + 6) matarCuca(c);
  for (const r of ratasP) if (!r.muerta && Math.hypot(difX(r.x, bx), r.y - 4 - by) < rad + 6) { r.hp = 1; golpearRataP(r, r.x - bx); }
}

// ---------- la vida del michi ----------
function danarGato(n, causa) {
  if (!gato.vivo) return;
  inv.salud = Math.max(0, inv.salud - n);
  saludDolor = 0.5;
  SFX.golpe(); camara.temblor = Math.max(camara.temblor || 0, 0.2);
  for (let k = 0; k < 6; k++) particula(gato.x, gato.y - 3, (Math.random() - 0.5) * 40, (Math.random() - 0.5) * 40, '#ff004d', 0.4);
  if (inv.salud > 0 || reinicioCucas) return;
  if (estado === 'juego' && gato.visible) { morir(causa); return; }
  // sin vida en pleno viaje: también se vuelve al último planeta
  if (prepararReinicio(causa)) { reinicioT = 3.2; SFX.muerte(); }
  else inv.salud = 1;
}
function revisarReinicio(dt) { if (reinicioT > 0 && (reinicioT -= dt) <= 0) reiniciarTrasCucas(); }
function curarGato(n) {
  if (n <= 0) return;
  inv.salud = Math.min(SALUD_MAX, (inv.salud || 0) + n);
  for (let k = 0; k < 7; k++) cruces.push({ x: gato.x + (Math.random() - 0.5) * 16, y: gato.y - 2 - Math.random() * 8, vy: -8 - Math.random() * 8, t: 1.2 + Math.random() * 0.6, d: k * 0.08 });
}
function actualizarCruces(dt) {
  for (const c of cruces) { if (c.d > 0) { c.d -= dt; continue; } c.y += c.vy * dt; c.t -= dt; }
  cruces = cruces.filter(c => c.t > 0);
}
function dibujarCruces() {
  for (const c of cruces) {
    if (c.d > 0) continue;
    const x = Math.round(c.x), y = Math.round(c.y);
    ctx.globalAlpha = clamp(c.t / 0.5, 0, 1);
    ctx.fillStyle = '#003b1f'; ctx.fillRect(x - 2, y - 1, 5, 3); ctx.fillRect(x - 1, y - 2, 3, 5);
    ctx.fillStyle = '#00e436'; ctx.fillRect(x - 1, y, 3, 1); ctx.fillRect(x, y - 1, 1, 3);
  }
  ctx.globalAlpha = 1;
}
let saludDolor = 0, saludPintada = -1;
function pintarSalud() {
  const el = $('h-salud');
  const ver = !!inv.vitOn || inv.salud < SALUD_MAX || cucas.length > 0;
  el.classList.toggle('oculto', !ver);
  saludDolor = Math.max(0, saludDolor - 1 / 60);
  el.classList.toggle('dolor', saludDolor > 0 && Math.floor(tiempo * 10) % 2 === 0);
  const s = Math.ceil(inv.salud), parpadeo = s <= 2 && Math.floor(tiempo * 3) % 2 ? -s : s;
  if (parpadeo === saludPintada) return;
  saludPintada = parpadeo;
  el.querySelectorAll('i').forEach((b, i) => b.classList.toggle('vacio', parpadeo < 0 ? true : i >= s));
}
// después de morir por otra cosa (rocas, lava, hambre) se revive con algo de vida
function trasRevivir() {
  if (inv.salud <= 0) inv.salud = 5;
  inv.salud = Math.max(inv.salud, 3);
  inv.hambre0 = 0;
}

// ---------- vencido por las cucatrucas: de vuelta al último planeta seguro ----------
let reinicioCucas = false;
const CAUSAS_FIN = { cucas: '¡Las cucatrucas te vencieron!', ratas: '¡Las ratas te vencieron!', asteroide: '¡Los asteroides acabaron con el michi!', hambre: '¡El michi se desmayó de hambre!', boom: '¡Boom! El explosivo te alcanzó.', lava: '¡Te quemaste con la lava!', fuego: '¡Te quemaste con el fuego!', roca: '¡Aplastado por una roca!' };
let reinicioT = 0;
function prepararReinicio(causa) {
  let punto = null;
  try { punto = localStorage.getItem('am_punto'); } catch (e) { /* nada */ }
  if (!punto) return false;
  reinicioCucas = true; muerteT = 3.2;
  let nombre = 'el último planeta seguro';
  try { nombre = nombreGuardado(JSON.parse(punto)); } catch (e) { /* nada */ }
  aviso(`${CAUSAS_FIN[causa] || '¡Te quedaste sin vida!'} Despiertas en ${nombre}... y pierdes lo que hiciste desde entonces`, 3.2);
  return true;
}
function reiniciarTrasCucas() {
  if (!reinicioCucas) return false;
  reinicioCucas = false;
  try {
    const d = JSON.parse(localStorage.getItem('am_punto'));
    d.inv = Object.assign({}, d.inv, { salud: SALUD_MAX, hambre0: 0 });
    localStorage.setItem('am_partida', JSON.stringify(d));
    sessionStorage.setItem('am_auto', '1');
  } catch (e) { return false; }
  location.reload();
  return true;
}
document.addEventListener('DOMContentLoaded', () => {
  let auto = false;
  try { auto = sessionStorage.getItem('am_auto') === '1'; sessionStorage.removeItem('am_auto'); } catch (e) { /* nada */ }
  if (auto) setTimeout(() => { if (estado === 'portada' && leerPartida()) continuarGuardado(); }, 300);
});

// ---------- el comerciante cambia huevos por leche ----------
function opcionHuevo(ops) {
  if (!(inv.huevo > 0)) return;
  ops.unshift({ n: `Cambiar huevo de cucatruca × ${inv.huevo}`, coste: 'por una botella de leche', ok: () => inv.huevo > 0,
    hacer: () => { inv.huevo--; inv.leche = (inv.leche || 0) + 1; SFX.comprar(); decirEnPanel('¡Un huevo de cucatruca! Qué rareza... Toma, una botella de leche: llena el hambre y la vida al 100 %.'); guardarPartida(); } });
}

// ---------- en el viaje: las cucatrucas le disparan a los barcos de ratas que pasan cerca ----------
// a veces, al pasar cerca de un planeta con cucatrucas, hay un barco de ratas peleando con ellas
function buscarPeleasCucas(v) {
  if (v.fase !== 'volar' || v.rescate || typeof ratasPermitidas !== 'function' || !ratasPermitidas()) return;
  v.peleasVistas = v.peleasVistas || {};
  for (const id in LUGARES) {
    const L = LUGARES[id];
    if (v.peleasVistas[id] || !cucasVivasEn(id)) continue;
    const d = Math.hypot(v.x - L.x, v.y - L.y);
    // empieza cuando todavía no se alcanza a ver: al acercarte ya están peleando
    const a = Math.atan2(v.y - L.y, v.x - L.x) + (Math.random() - 0.5) * 0.8, D = distanciaDeLlegada(); // (abordaje.js)
    if (d > L.r + D + 500 || Math.hypot(v.x - L.x - Math.cos(a) * (L.r + 110), v.y - L.y - Math.sin(a) * (L.r + 110)) < D) continue;
    v.peleasVistas[id] = true;
    if (Math.random() > 0.5 || v.barcos.some(b => !b.abandonado && !b.huye)) continue;
    v.barcos.push({ x: L.x + Math.cos(a) * (L.r + 110), y: L.y + Math.sin(a) * (L.r + 110), vx: 0, vy: 0, golpes: 0, huye: false, blanco: 0, cdArpon: 6, pelea: id, aPelea: a });
  }
}
// el barco da vueltas sobre el planeta y les dispara; si nos acercamos mucho, viene por nosotros
function peleaConCucas(v, b, dt) {
  const L = LUGARES[b.pelea];
  if (!L || !cucasVivasEn(b.pelea) || b.huye || Math.hypot(v.x - b.x, v.y - b.y) < 140) {
    if (b.pelea && !b.huye && L && cucasVivasEn(b.pelea)) aviso('¡El barco de ratas dejó a las cucatrucas y viene por ti!', 2.5);
    b.pelea = null; return false;
  }
  if (!b.avisoPelea && Math.hypot(v.x - b.x, v.y - b.y) < 600) { b.avisoPelea = true; aviso(`¡Un barco de ratas está peleando con las cucatrucas de ${nombreDe(b.pelea)}!`, 3.5); }
  b.aPelea += dt * 0.12;
  const tx = L.x + Math.cos(b.aPelea) * (L.r + 110), ty = L.y + Math.sin(b.aPelea) * (L.r + 110);
  b.vx = (tx - b.x) * 2; b.vy = (ty - b.y) * 2; // la mira del dibujo va hacia donde avanza
  b.x += b.vx * dt; b.y += b.vy * dt;
  b.blanco -= dt;
  b.cdTiro = (b.cdTiro || 1) - dt;
  if (b.cdTiro <= 0) { // sus cañonazos rojos hacia la superficie
    b.cdTiro = 0.7 + Math.random() * 0.8;
    const a = b.aPelea + (Math.random() - 0.5) * 0.4;
    v.rayosCuca = v.rayosCuca || [];
    v.rayosCuca.push({ x0: b.x, y0: b.y, x1: L.x + Math.cos(a) * L.r, y1: L.y + Math.sin(a) * L.r, t: 0.25, rata: true });
    for (let k = 0; k < 3; k++) chispaEn(v, L.x + Math.cos(a) * L.r, L.y + Math.sin(a) * L.r, (Math.random() - 0.5) * 30, (Math.random() - 0.5) * 30, '#ff004d', 0.4);
  }
  return true;
}
function cucasContraRatas(v, dt) {
  v.rayosCuca = (v.rayosCuca || []).filter(r => (r.t -= dt) > 0);
  buscarPeleasCucas(v);
  if (!v.barcos || !v.barcos.length || typeof LUGARES === 'undefined') return;
  for (const b of v.barcos) {
    if (b.fuera || b.abandonado) continue;
    if (b.pelea && Math.hypot(b.x - v.x, b.y - v.y) > 600) continue; // la pelea se decide cuando la estás viendo
    let pl = null;
    for (const id in LUGARES) { const L = LUGARES[id]; if (Math.hypot(b.x - L.x, b.y - L.y) < L.r + 220 && cucasVivasEn(id)) { pl = L; break; } }
    if (!pl) continue;
    b.cdCuca = (b.cdCuca === undefined ? 0.6 : b.cdCuca) - dt;
    if (b.cdCuca > 0) continue;
    b.cdCuca = 0.9 + Math.random() * 0.8;
    const a = Math.atan2(b.y - pl.y, b.x - pl.x) + (Math.random() - 0.5) * 0.5, x0 = pl.x + Math.cos(a) * pl.r, y0 = pl.y + Math.sin(a) * pl.r;
    v.rayosCuca.push({ x0, y0, x1: b.x + (Math.random() - 0.5) * 16, y1: b.y + (Math.random() - 0.5) * 10, t: 0.25 });
    b.golpes = (b.golpes || 0) + 1; b.blanco = 0.15;
    for (let k = 0; k < 4; k++) chispaEn(v, b.x, b.y, (Math.random() - 0.5) * 50, (Math.random() - 0.5) * 50, '#ffec27', 0.4);
    if (!v.avisoCucas && Math.hypot(b.x - v.x, b.y - v.y) < 400) { v.avisoCucas = true; aviso('¡Las cucatrucas del planeta le disparan al barco de las ratas! Se llevan pésimo', 3.5); }
    if (b.golpes >= GOLPES_EXPLOTAR) explotarBarcoVuelo(v, b);
    else if (b.golpes >= GOLPES_HUIR && !b.huye) { b.huye = true; b.arpon = null; }
  }
}
function dibujarRayosCuca(v) {
  for (const r of v.rayosCuca || []) {
    ctx.globalAlpha = clamp(r.t / 0.25, 0, 1);
    ctx.strokeStyle = r.rata ? '#ff004d' : '#ffec27'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(r.x0, r.y0); ctx.lineTo(r.x1, r.y1); ctx.stroke();
  }
  ctx.globalAlpha = 1;
}
