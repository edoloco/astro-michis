// ============================================================
//  LO QUE EL MICHI LLEVA EN LA MANO
//  Se elige en la mochila y se usa con X: pistola láser, explosivo,
//  queso, pescado, catnip... (andamios y vigas se ponen, no se ven en la mano)
// ============================================================
function dibujarMano() {
  if (gato.visible && gato.vivo && (estado === 'juego' || estado === 'dialogo' && corteT > 0) && objetoUsable(inv.sel) && !(gato.sentado && gato.sentado.comp === 'recostable')) {
    const k = inv.sel;
    if (k.startsWith('obj:')) { // un objeto de los planos: lo lleva delante, derecho (recoger.js)
      const im = OBJETOS[k].imagen(), izq = gato.miraLocal[0] < 0;
      if (!gato.sentado) ctx.drawImage(im, Math.round(gato.x) + (izq ? -3 - im.width : 3), Math.round(gato.y) + 2 - im.height);
    } else if (OBJETOS[k].material || OBJETOS[k].cosa || DIBUJO_COSA[k]) { // (materiales.js)
      const im = imagenCosa(k), izq = gato.miraLocal[0] < 0;
      if (!gato.sentado) ctx.drawImage(im, Math.round(gato.x) + (izq ? -2 - im.width : 2), Math.round(gato.y) + 1 - im.height);
    } else if (k !== 'andamio' && k !== 'viga') {
      const d = (MUNDO === 3 && gato.apunta) || gato.mira, [mx0, my0] = manoGato();
      ctx.save();
      ctx.translate(mx0, my0);
      ctx.rotate(Math.atan2(d[1], d[0]));
      if (d[0] * Math.cos(gato.ang) + d[1] * Math.sin(gato.ang) < 0) ctx.scale(1, -1);
      if (k === 'laser') ctx.drawImage(SPR.pistola, 0, -2);
      else if (k === 'bomba') ctx.drawImage(SPR.bomba, 0, -4);
      else if (k === 'queso') { ctx.fillStyle = '#ffec27'; ctx.fillRect(1, -2, 4, 3); ctx.fillStyle = '#ffa300'; ctx.fillRect(2, -1, 1, 1); }
      else if (k === 'pescado') ctx.drawImage(SPR.pez, 0, -3);
      else if (k === 'pezCocido') ctx.drawImage(SPR.pezCocido, 0, -3);
      else if (k === 'leche') ctx.drawImage(SPR.leche, 0, -5); // (cucas.js)
      else if (k === 'torreta') { ctx.fillStyle = RAMP.gris[3]; ctx.fillRect(1, -1, 5, 1); ctx.fillStyle = RAMP.oro[3]; ctx.fillRect(3, -2, 1, 3); ctx.fillStyle = RAMP.cian[3]; ctx.fillRect(6, -2, 2, 2); }
      else if (k === 'catnip') { ctx.fillStyle = '#00e436'; ctx.fillRect(1, -2, 2, 2); ctx.fillRect(3, -3, 2, 2); ctx.fillStyle = '#008751'; ctx.fillRect(2, 0, 1, 2); }
      ctx.restore();
    }
  }
  for (const l of laseres) {
    ctx.save();
    ctx.translate(l.x, l.y); ctx.rotate(Math.atan2(l.vy, l.vx));
    if (l.verde) { ctx.fillStyle = RAMP.hierba[3]; ctx.fillRect(-5, -0.5, 9, 2); ctx.fillStyle = RAMP.hierba[5]; ctx.fillRect(-3, 0, 6, 1); } // el láser verde del comerciante
    else ctx.drawImage(SPR.rayo, -5, -0.5);
    ctx.restore();
  }
}

// ---------- el láser también caza: peces que se cocinan y asteroides que pasan ----------
SPRITES.pezCocido = SPRITES.pez.map(f => f.replace(/o/g, 'L').replace(/O/g, 'D'));
SPR.pezCocido = hacerSprite(SPRITES.pezCocido);
let comidasSueltas = [];
function laserAEntidades(l) {
  if (laserACucas(l)) return true; // (cucas.js)
  if (laserACucanave(l)) return true; // (cucanave.js)
  if (disparoAMueble(l)) return true; // (construccion.js)
  if (MUNDO !== 3 && laserAArbol(l)) return true; // (arboles.js)
  if (MUNDO !== 3) for (const p of peces) {
    if (p.comido || Math.hypot(p.x - l.x, p.y - l.y) > 5) continue;
    p.comido = true; p.espera = 90;
    for (let k = 0; k < 12; k++) particula(p.x, p.y, (Math.random() - 0.5) * 40, -Math.random() * 40, k % 2 ? '#ffa300' : '#ff004d', 0.5);
    comidasSueltas.push({ x: p.x, y: p.y, vy: -20, t: 0, quieta: false });
    tono(300, 0.2, 'sawtooth', 0.04, 120);
    aviso('¡El láser cocinó el pez! Recógelo', 2);
    return true;
  }
  const cf = MUNDO === 3 && varado && varado.cofre; // el cofre de las ratas también se rompe a disparos (ratas.js)
  if (cf && Math.hypot(cf.x - l.x, cf.y - 2 - l.y) < 6) { romperCofre(); return true; }
  const v = MUNDO === 3 && varado && varado.vuelo;
  if (v && v.ast) for (const a of v.ast) {
    if (a.muerto) continue;
    const [ax, ay] = aLocal(a.x, a.y);
    if (Math.hypot(ax - l.x, ay - l.y) > a.r + 2) continue;
    a.muerto = true;
    ruidoS(0.2, 0.12, 700);
    for (let k = 0; k < 12; k++) particula(ax, ay, (Math.random() - 0.5) * 60, (Math.random() - 0.5) * 60, k % 2 ? '#a9aaaf' : '#ffec27', 0.5);
    if (Math.random() < 0.4) soltarPepita(ax, ay, ['hierro', 'carbon', 'cristal', 'polvora'][Math.floor(Math.random() * 4)], 0, 0);
    return true;
  }
  if (v && v.flotantes) for (const f of v.flotantes) { // ratas y cofres que flotan en el espacio (espacio.js)
    if (f.t <= 0 || f.muerto || (f.tipo !== 'rata' && f.tipo !== 'tesoro')) continue;
    const [fx, fy] = aLocal(f.x, f.y);
    if (Math.hypot(fx - l.x, fy - l.y) > 6) continue;
    golpearFlotante(v, f, l.vx, l.vy);
    return true;
  }
  return false;
}
function actualizarComidasSueltas(dt) {
  for (const c of comidasSueltas) {
    c.t += dt;
    if (!c.quieta) {
      const up = arribaLocal(c.x, c.y);
      c.vy += 90 * dt;
      const nx = c.x - up[0] * c.vy * dt, ny = c.y - up[1] * c.vy * dt;
      if (solidoGato(tipo(Math.floor(nx), Math.floor(ny)))) c.quieta = true; else { c.x = nx; c.y = ny; }
      if (tipo(Math.floor(c.x), Math.floor(c.y)) === AGUA) c.vy = Math.min(c.vy, 10); // en el agua se hunde despacio
    }
    if (gato.vivo && Math.hypot(c.x - gato.x, c.y - gato.y) < 8) {
      c.fuera = true; inv.pezCocido = (inv.pezCocido || 0) + 1; SFX.comprar();
      aviso('+1 pez cocinado: cómelo desde la mano (da más vida que el crudo)', 2.5);
    }
    if (c.t > 120) c.fuera = true;
  }
  comidasSueltas = comidasSueltas.filter(c => !c.fuera);
}
function dibujarComidasSueltas() {
  for (const c of comidasSueltas) ctx.drawImage(SPR.pezCocido, Math.round(c.x - 3), Math.round(c.y - 3 + (c.quieta ? 0 : Math.sin(c.t * 8))));
}
