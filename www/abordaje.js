// ============================================================
//  LOS BARCOS DE RATAS: cómo llegan, cómo escapan y qué cofres traen
//  · Llegan desde fuera de la vista, por mucho que se aleje la cámara.
//  · La rata que roba vuelve volando al barco, toma el timón y zarpan.
//    Si se llevan al comerciante, enganchan su kiosko con una cuerda.
//    Mientras no zarpen (y mientras se vean) se le puede disparar a la del timón.
//  · Cada barco trae siempre dos cofres: el de bonificación, por vencer a las
//    ratas, y el escondido en el casco, que sale al romper el barco.
// ============================================================
const COFRES_BARCO = 2;

// ---------- llegar desde lejos ----------
// una distancia que queda fuera de la pantalla aunque la cámara esté en su punto más lejano (0.45, llegada.js)
function distanciaDeLlegada() { return Math.hypot(VW, VH) / 2 / 0.45 + 130 + 60; }
// un punto lejano desde donde el barco puede venir derecho sin chocar con ningún planeta; null si no hay
function puntoDeLlegada(v) {
  const sp = Math.hypot(v.vx, v.vy), a0 = sp > 10 ? Math.atan2(v.vy, v.vx) : v.ang, D = distanciaDeLlegada();
  if (Object.values(LUGARES).some(L => Math.hypot(v.x - L.x, v.y - L.y) - L.r < 200)) return null;
  for (let k = 0; k < 10; k++) {
    const a = a0 + (Math.random() - 0.5) * (2 + k * 0.45), x = v.x + Math.cos(a) * D, y = v.y + Math.sin(a) * D;
    if (Object.values(LUGARES).every(L => distSegmento(L.x, L.y, x, y, v.x, v.y) - L.r > 150)) return [x, y];
  }
  return null;
}
// de lejos navegan más rápido, para que no tarden tanto en llegar
function velocidadBarco(d) { return lerp(105, 190, clamp((d - 260) / 300, 0, 1)); }

// ---------- volver al barco ----------
const arribaRata = r => r.estado === 'timon' ? [0, -1] : arribaLocal(r.x, r.y);
// dónde está el barco de una rata: las que cruzaron volando vuelven al suyo, que se puede haber movido
function casaDeRata(r) {
  if (r.de && !r.de.fuera) return aLocal(r.de.x, r.de.y);
  const B = varado && varado.barco;
  if (B && B.fase === 'atracado' && B.puerta) return B.puerta;
  if (r.alas === 'lleva') return [r.x + (r.x < CX ? -60 : 60), r.y - 50]; // sin barco, escapa volando con el ala
  return null;
}
// el propulsor hace un arco por encima de la nave
function haciaDondeVuela(r, obj) {
  return r.huye ? [obj[0], obj[1] - Math.min(45, Math.abs(obj[0] - r.x) * 0.4)] : obj;
}
function volarACasa(r) { r.estado = 'jet'; r.tj = 1e9; r.vx = r.vy = r.vu = 0; }
// una rata que huye y no avanza hacia su barco enciende el propulsor hasta llegar
function revisarHuida(r, casa, dt) {
  const d = Math.hypot(casa[0] - r.x, casa[1] - r.y);
  r.tHuye = (r.tHuye || 0) + dt;
  if (r.tHuye < 1) return;
  if (r.dHuye !== undefined && r.dHuye - d < 8) volarACasa(r);
  r.tHuye = 0; r.dHuye = d;
}
function llegarACasa(r) {
  const B = varado && varado.barco;
  if (r.de || !B || B.fase !== 'atracado') { r.fuera = true; r.escapo = true; return; }
  // la que trae el ala (o la primera que llega cuando ya se van todas) toma el timón; las demás se meten al barco
  const T0 = timonel();
  if (r.alas === 'lleva' && T0) { T0.fuera = true; T0.escapo = true; }
  if (r.alas === 'lleva' || (!T0 && !ratas.some(o => o !== r && !o.de && !o.fuera && !o.derrotada && !o.huye))) tomarTimon(r);
  else { r.fuera = true; r.escapo = true; }
}

// ---------- el timón ----------
const TIMON = [43, 36]; // en el dibujo del barco, de pie en la cubierta detrás de la rueda
function timonel() { return ratas.find(r => r.estado === 'timon' && !r.fuera && !r.derrotada); }
function puntoTimon(B) { return [mx(B.x + B.w / 2 + (TIMON[0] - B.w / 2) * (B.cara === undefined ? 1 : B.cara)), B.y + TIMON[1]]; }
function tomarTimon(r) {
  r.estado = 'timon'; r.tTimon = 0; r.huye = true; r.fuera = false; r.escapo = false;
  r.desde = [r.x, r.y]; r.vx = r.vy = r.vu = 0;
  aviso(r.alas === 'lleva' ? '¡La rata del ala tomó el timón! ¡Dispárale antes de que zarpen!' : '¡Una rata tomó el timón! ¡Dispárale antes de que zarpen!', 2.5);
}
function moverTimonel(r, dt) {
  const B = varado && varado.barco;
  if (!B || B.fase === 'llega') { r.estado = 'aire'; return; }
  r.tTimon += dt; r.anim += dt * 0.5;
  const [tx, ty] = puntoTimon(B), k = suave(r.tTimon / 0.7);
  r.x = lerp(r.desde[0], tx, k); r.y = lerp(r.desde[1], ty, k);
  r.mira = (B.cara === undefined ? 1 : Math.sign(B.cara) || 1) * (espejoVarado ? -1 : 1);
}
// con el barco atracado: ¿se van, los vencimos, o siguen peleando?
function decidirAbordaje(V, B) {
  const activas = ratas.filter(r => !r.fuera && !r.derrotada), T0 = timonel();
  if (T0) {
    const faltan = activas.filter(r => r !== T0 && !r.de);
    for (const r of faltan) r.huye = true; // todas a bordo
    if (T0.tTimon > 2 && (!faltan.length || T0.tTimon > 8)) zarparBarco(B);
    return;
  }
  if (activas.length || !ratas.length) return;
  const s = ratas.find(r => r.escapo && !r.derrotada && !r.de); // ya estaba en el barco con su botín: sale a tomar el timón
  if (s) { s.x = B.puerta[0]; s.y = B.puerta[1] - 3; tomarTimon(s); }
  else if (!V.ganado) ganarBatalla(B);
}
// la rueda es parte del dibujo del barco; cuando una rata la toma, se dibuja encima girando
function pintarRueda(c, cx, cy, g) {
  c.fillStyle = '#000'; c.fillRect(cx - 1, cy, 3, 6);
  c.fillStyle = '#6b3e26'; c.fillRect(cx, cy, 1, 6);
  for (let i = 0; i < 8; i++) {
    const a = g + i * Math.PI / 4;
    c.fillStyle = i % 2 ? '#ab5236' : '#ffa300';
    c.fillRect(Math.round(cx + Math.cos(a) * 3), Math.round(cy + Math.sin(a) * 3), 1, 1);
    if (i % 2 === 0) { c.fillStyle = '#6b3e26'; c.fillRect(Math.round(cx + Math.cos(a) * 4), Math.round(cy + Math.sin(a) * 4), 1, 1); }
  }
  c.fillStyle = '#ffec27'; c.fillRect(cx, cy, 1, 1);
}
for (const im of [BARCO_HD, BARCO_MASTILES_HD]) pintarRueda(im.cv.getContext('2d'), TIMON[0] + 6, TIMON[1] - 2, 0);
function dibujarTimon(B) {
  const [x, y] = puntoTimon(B), lado = (espejoVarado ? -1 : 1) * (B.cara === undefined ? 1 : B.cara);
  pintarRueda(ctx, Math.round(x + 6 * lado), Math.round(y - 2), Math.sin(tiempo * 5) * 1.2);
}

// ---------- el barco que se va ----------
function moverBarcoQueParte(V, B, dt) {
  B.t += dt;
  const T0 = timonel(), c = B.presa;
  if (c && (!T0 || V.comerciante !== c)) { // sin nadie al timón sueltan lo que se llevaban
    B.presa = null; c.cuerda = false; B.t = Math.min(B.t, 1);
    if (B.ala) { B.ala = false; ponerAlas(); aviso('¡Soltaron al comerciante y nuestra ala!', 3); }
  }
  if (B.presa) { llevarPresa(V, B, c, dt); return; }
  B.x += 40 * dt * B.t * (B.cara < 0 ? -1 : 1); B.y -= 25 * dt * B.t;
  if (T0 && B.t > 4) { T0.fuera = true; T0.escapo = true; } // ya no se ven: el ala se perdió (alas.js)
  if (B.t > 6) { V.barco = null; nuevoEncuentro(V, 12 + Math.random() * 8); } // después pasa otra cosa
}
// pasa por encima de la nave hasta el kiosko, lo engancha y se lo lleva
function llevarPresa(V, B, c, dt) {
  B.cara = Math.max(-1, (B.cara === undefined ? 1 : B.cara) - dt * 1.4);
  const bx = B.x + B.w / 2, by = B.y + B.h / 2, kx = c.x + c.w / 2, ky = c.y + c.h / 2;
  if (!c.cuerda) {
    const dx = kx + 45 - bx, dy = ky - 50 - by, d = Math.hypot(dx, dy) || 1, s = Math.min(75, 15 + B.t * 30, 15 + d * 2) * dt;
    B.x += dx / d * Math.min(s, d); B.y += dy / d * Math.min(s, d);
    // al pasar por encima arrancan nuestra ala
    if (c.fase === 'escapa' && !nave.sinAlas && bx < mx(puntaAla()[0]) + 12) {
      arrancarAlas(); B.ala = true; SFX.golpe(); camara.temblor = 0.4;
      aviso('¡De pasada arrancaron nuestra ala! ¡Dispárale a la rata del timón!', 3.5);
    }
    if (d < 8) { c.cuerda = true; B.tTira = 0; SFX.golpe(); aviso('¡Engancharon al comerciante! ¡Dispárale a la rata del timón!', 3); }
    return;
  }
  B.tTira += dt;
  B.x -= 32 * B.tTira * dt; B.y -= 9 * B.tTira * dt;
  const dx = B.x + B.w / 2 - kx, dy = B.y + B.h / 2 - ky, d = Math.hypot(dx, dy) || 1;
  if (d > 68) { c.x += dx / d * (d - 68); c.y += dy / d * (d - 68); }
  if (B.tTira < 5.5) return;
  // ya van lejos, fuera de la vista
  const T0 = timonel(), robada = c.fase === 'robada', ala = B.ala;
  V.barco = null; V.comerciante = null;
  T0.fuera = true; T0.escapo = true;
  if (!robada && T0.alas === 'lleva') T0.alas = 'perdida';
  nuevoEncuentro(V, 25 + Math.random() * 10);
  if (nave.sinAlas) V.tRemolque = 20 + Math.random() * 8;
  if (robada) return;
  const l = [['robot', ala ? '¡Las ratas atraparon al comerciante! Se llevaron su nave... y de pasada nuestra ala.' : '¡Las ratas atraparon al comerciante y se llevaron su nave!']];
  if (nave.sinAlas) l.push(['robot', 'Sin alas no podemos volar. Habrá que esperar a que pase alguien, o fabricar alas nuevas con hierro.']);
  decir(l);
}
// el kiosko atrapado flota con el motor ahogado mientras las ratas corren a su barco
function kioskoCapturado() { const c = varado && varado.comerciante; return !!c && (c.fase === 'robada' || (c.fase === 'escapa' && c.atrapado)); }
function moverKioskoCapturado(c, dt) {
  const V = varado, B = V.barco;
  if (c.cuerda) return; // lo lleva el barco
  if (!B || V.ganado || (B.fase === 'parte' && B.presa !== c)) { // vencimos: el kiosko vuelve a su lugar
    c.fase = 'llega'; c.t = 0; c.xi = c.x; c.yi = c.y; c.atrapado = false; c.refuerzo = false;
    if (!c.muerto) c.hp = Math.max(c.hp, 5);
    aviso(c.muerto ? '¡Salvaste el kiosko! Vuelve a su lugar' : 'Comerciante: "¡Me salvaste, michi! Ya vuelvo"', 3);
    return;
  }
  for (const r of ratas) if (!r.fuera && !r.derrotada) r.huye = true;
  const lejos = c.fase === 'escapa' ? [-40, -14] : [-8, -8], k = Math.min(1, dt * 0.9);
  c.x = lerp(c.x, c.x0 + lejos[0], k); c.y = lerp(c.y, c.y0 + lejos[1] + Math.sin(tiempo * 2) * 2, k);
  if (Math.random() < 0.3) particula(mx(c.x + c.w * 0.5) + (Math.random() - 0.5) * 20, c.y + c.h, (Math.random() - 0.5) * 12, 10 + Math.random() * 15, Math.random() < 0.7 ? '#5f5f66' : '#ffa300', 0.7);
}
function dibujarCuerdaPresa(B) {
  if (B.ala) { // el ala arrancada va colgando del casco
    const x = Math.round(mx(B.x + B.w / 2)), y = Math.round(B.y + B.h);
    ctx.strokeStyle = '#c2c3c7'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x, y - 8); ctx.lineTo(x, y + 6); ctx.stroke();
    ctx.save(); ctx.translate(x, y + 8); ctx.rotate(Math.sin(tiempo * 4) * 0.25); dibujarAlaSuelta(); ctx.restore();
  }
  const c = B.presa;
  if (!c || !c.cuerda) return;
  ctx.strokeStyle = '#c2c3c7'; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(mx(B.x + B.w / 2), B.y + B.h - 10); ctx.lineTo(mx(c.x + c.w / 2), c.y + 4); ctx.stroke();
}

// ---------- los cofres ----------
function cofresDe(b) { return b.cofres !== undefined ? b.cofres : b.cofre === false ? 0 : COFRES_BARCO; }
function cofresCerrados(V) { return V.cofres.filter(c => !c.abierto); }
// el barco atracado reventó: sale el escondido, y también el de bonificación si no alcanzamos a vencer a las ratas
function cofresAlRomper(V, cx, cy) {
  for (const c of V.cofres) { c.flota = true; c.vx = c.vy = 0; } // los que estaban en la cubierta caen
  const n = V.ganado ? 1 : COFRES_BARCO, a0 = Math.atan2(cy - CY, cx - CX);
  for (let i = 0; i < n; i++) {
    const a = a0 + (n > 1 ? (i - 0.5) * 1.4 : 0);
    V.cofres.push({ x: cx + (i - (n - 1) / 2) * 14, y: cy, abierto: false, flota: true, vx: Math.cos(a) * 12, vy: Math.sin(a) * 12 - 8 });
  }
  return n;
}
if (window.AM) Object.defineProperties(window.AM, Object.getOwnPropertyDescriptors({ puntoDeLlegada, distanciaDeLlegada, timonel, cofresDe }));
