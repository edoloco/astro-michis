// ============================================================
//  LAS ALAS DE LA NAVE
//  Si una rata llega hasta la punta del ala, la desatornilla y se la lleva.
//  Sin alas la nave no vuela: el comerciante ofrece remolcarla hasta el
//  planeta más cercano y el Make-o-matic fabrica alas nuevas con hierro.
// ============================================================
const COSTE_ALAS = 50, COSTE_REMOLQUE = 10, TIEMPO_DESATORNILLAR = 3;

// el dibujo de la nave sin el ala roja (queda el muñón gris)
function filasSinAlas(f) {
  return f.map((fila, y) => [...fila].map((c, x) => {
    if (y >= 13 && y <= 16) return x < 18 ? '.' : x === 18 ? 'k' : x <= 20 && c !== 'k' && c !== '.' ? 'g' : c;
    if ((y === 12 && x < 6) || (y === 17 && x < 10)) return '.';
    return c;
  }).join(''));
}
SPRITES.naveSinAlas = filasSinAlas(SPRITES.naveLado);
SPR.naveSinAlas = hacerSprite(SPRITES.naveSinAlas);
function filasNave() { return nave.sinAlas ? SPRITES.naveSinAlas : SPRITES.naveLado; }
function sprNave() { return naveHD().cv; } // la nave detallada, ya al doble (nave.js)

// ---------- el ala en la nave varada ----------
function origenNaveVarada() {
  const f = SPRITES.naveLado;
  return [Math.round(CX - Math.max(...f.map(r => r.length))), Math.round(CY - f.length)];
}
function puntaAla() { const [x0, y0] = origenNaveVarada(); return [mx(x0 + 4), y0 + 25]; }
// recorre las celdas que cambian entre la nave con alas y sin alas
function celdasDelAla(fn) {
  const f = SPRITES.naveLado, g = SPRITES.naveSinAlas, [x0, y0] = origenNaveVarada();
  f.forEach((fila, y) => {
    for (let x = 0; x < fila.length; x++) {
      if (fila[x] === g[y][x]) continue;
      for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) {
        const cx = mxc(x0 + x * 2 + i), cy = y0 + y * 2 + j;
        if (enMundo(cx, cy)) fn(idx(cx, cy), PALETA[fila[x]] && (colorNaveHD(true, x * 2 + i, y * 2 + j) || PALETA[fila[x]]), PALETA[g[y][x]] && (colorNaveHD(false, x * 2 + i, y * 2 + j) || PALETA[g[y][x]]));
      }
    }
  });
}
function arrancarAlas() {
  nave.sinAlas = true;
  celdasDelAla((k, conAla, sinAla) => {
    if (T[k] !== NAVE) return;
    if (sinAla) colExtra[k] = rgb(sinAla); else T[k] = VACIO;
    pintar(k);
  });
  calcularCampo();
  for (const p of pepitas) p.quieta = false;
  for (let i = 0; i < 16; i++) { const [px, py] = puntaAla(); particula(px, py, (Math.random() - 0.5) * 40, (Math.random() - 0.5) * 40, '#ff004d', 0.6); }
}
function ponerAlas() {
  nave.sinAlas = false;
  if (MUNDO !== 3) return;
  celdasDelAla((k, conAla) => {
    if (T[k] !== VACIO && T[k] !== NAVE) return;
    if (!conAla) { if (T[k] === NAVE) { T[k] = VACIO; pintar(k); } return; }
    T[k] = NAVE; colExtra[k] = rgb(conAla); vis[k] = 1; pintar(k);
  });
  calcularCampo();
}

// ---------- las ratas que van por el ala ----------
function elegirRataAlas(lista) {
  if (nave.sinAlas || ratas.some(r => r.alas && !r.fuera)) return;
  const r = lista[0];
  if (r) { r.alas = 'va'; r.tAla = 0; }
}
// el segundo barco no puede pegarse a la nave: sus ratas cruzan volando con el propulsor
function mandarRatasJet(b, lx, ly) {
  b.mando = true;
  const n = 2 + Math.floor(Math.random() * 2), nuevas = [];
  for (let i = 0; i < n; i++) {
    nuevas.push({ x: lx, y: ly, vt: 0, vu: 0, vx: 0, vy: 0, hp: 3, estado: 'jet', tj: 6, botin: {}, cd: 0, anim: Math.random(), mira: -1, golpeT: 0, espera: i * 1.2, giro: 0, casa: [lx, ly], de: b });
  }
  ratas.push(...nuevas);
  elegirRataAlas(nuevas);
  SFX.temblor();
  aviso(`¡Otro barco de ratas! ${n} ratas cruzan volando con sus propulsores`, 3);
}
function actualizarAlas(dt) {
  const V = varado;
  if (!V) return;
  for (const r of ratas) {
    if (r.alas === 'va') {
      if (r.fuera || r.derrotada || nave.sinAlas) { r.alas = null; continue; }
      if (r.espera > 0) continue;
      const [px, py] = puntaAla();
      if (Math.hypot(r.x - px, r.y - py) > 10) continue;
      if (!r.avisoAla) { r.avisoAla = true; aviso('¡Una rata está desatornillando el ala de la nave! ¡Dispárale!', 3); }
      r.tAla += dt;
      if (Math.random() < dt * 12) { particula(px, py, (Math.random() - 0.5) * 30, -Math.random() * 30, '#ffec27', 0.3); tono(1500 + Math.random() * 400, 0.03, 'square', 0.02); }
      if (r.tAla >= TIEMPO_DESATORNILLAR) {
        r.alas = 'lleva'; r.huye = true;
        arrancarAlas();
        for (const o of ratas) if (!o.fuera && !o.derrotada) o.huye = true; // con el ala ya tienen su botín: se van todas
        SFX.golpe(); camara.temblor = 0.4;
        aviso('¡Las ratas arrancaron el ala! ¡Dispárale a la que la lleva antes de que escape!', 3.5);
      }
    } else if (r.alas === 'lleva') {
      if (r.escapo) {
        r.alas = 'perdida';
        V.tRemolque = 18 + Math.random() * 10;
        decir([['robot', '¡Se llevaron el ala! Sin alas la nave no puede volar...'], ['robot', `Con ${COSTE_ALAS} de hierro podría fabricar alas nuevas. Si no, habrá que esperar a que pase alguien.`]]);
      } else if (r.fuera || r.derrotada) {
        r.alas = null;
        ponerAlas();
        SFX.comprar();
        aviso('¡Recuperaste el ala! El Make-o-matic la atornilló de nuevo', 3);
      }
    }
  }
  // el barco que mandó ratas volando se va cuando ya no le quedan
  const v = V.vuelo;
  for (const b of (v && v.barcos) || []) {
    if (!b.mando || b.huye) continue;
    if (ratas.filter(r => r.de === b).every(r => r.fuera || r.derrotada)) { b.huye = true; aviso('El otro barco de ratas se aleja...', 2.5); }
  }
  reanudarEmergencia(dt);
  // sin alas, al rato llega el comerciante a ofrecer remolque
  if (nave.sinAlas && !V.comerciante && !V.remolcador && !ratasABordo() && !(V.barco && V.barco.fase !== 'parte')) {
    V.tRemolque = (V.tRemolque === undefined ? 20 : V.tRemolque) - dt;
    if (V.tRemolque <= 0) {
      V.remolcador = true;
      llegarComerciante();
      Object.assign(V.comerciante, { remolque: true, quedan: 1e9 });
      if (V.encuentro === 'comerciante') V.encuentro = 'nada';
    }
  }
}
// la nave venía rota con el piloto automático: pasada la emboscada, el Make-o-matic retoma el aterrizaje de emergencia
function reanudarEmergencia(dt) {
  const V = varado;
  if (!V.rescateEmergencia || nave.sinAlas || ratasABordo() || estado !== 'juego') return;
  if (V.barco && !V.ganado && V.barco.fase !== 'parte') return;
  if (V.tReanudar === undefined) {
    V.tReanudar = V.ganado && V.cofre && !V.cofre.abierto ? 15 : 6;
    decir([['robot', V.tReanudar > 10 ? '¡Bien hecho! Abre el cofre rápido: en 15 segundos retomo el aterrizaje de emergencia.' : 'Las ratas se fueron. Retomo el aterrizaje de emergencia...']]);
    return;
  }
  if (V.cofre && V.cofre.abierto && V.tReanudar > 3) V.tReanudar = 3;
  V.tReanudar -= dt;
  if (V.tReanudar <= 0) {
    despegarVarado();
    if (vuelo) { vuelo.rescate = true; aviso('El Make-o-matic nos lleva al lugar más cercano para aterrizar', 3); }
  }
}
function dibujarAlasRobadas() {
  for (const r of ratas) {
    if (r.alas !== 'lleva' || r.fuera) continue;
    const up = arribaLocal(r.x, r.y);
    ctx.save();
    ctx.translate(Math.round(r.x + up[0] * 9), Math.round(r.y + up[1] * 9));
    ctx.rotate(Math.atan2(up[0], -up[1]) + Math.sin(tiempo * 6) * 0.2);
    ctx.fillStyle = '#000'; ctx.fillRect(-8, -3, 16, 6);
    ctx.fillStyle = '#be1649'; ctx.fillRect(-7, -2, 14, 4);
    ctx.fillStyle = '#ff004d'; ctx.fillRect(-2, -2, 9, 2);
    ctx.restore();
  }
}

// ---------- el remolque del comerciante ----------
function hierroTotal() { return (inv.hierro || 0) + (inv.bolsa.hierro || 0); }
function pagarHierro(n) {
  const deGuardado = Math.min(n, inv.hierro || 0);
  inv.hierro -= deGuardado; inv.bolsa.hierro -= n - deGuardado;
}
function opcionRemolque(ops) {
  if (!nave.sinAlas) return;
  const alcanza = () => hierroTotal() >= COSTE_REMOLQUE;
  ops.unshift({ n: 'Remolcar la nave', coste: alcanza() ? `${COSTE_REMOLQUE} hierro (tienes ${hierroTotal()})` : 'todo tu hierro y tu oro', ok: () => true,
    hacer: () => {
      if (alcanza()) pagarHierro(COSTE_REMOLQUE);
      else { pagarHierro(hierroTotal()); pagarOro(oroTotal()); }
      SFX.comprar(); cerrarLista(); remolcar();
    } });
}
function remolcar() {
  if (!varado || !varado.comerciante) return;
  varado.comerciante.remolque = true;
  despegarVarado();
  if (!vuelo) return;
  vuelo.rescate = true; vuelo.remolque = true;
  aviso('El comerciante nos remolca al planeta más cercano...', 4);
}
// el kiosko va adelante tirando de la cuerda
function moverRemolque(v, dt) {
  const k = (v.kioscos || []).find(o => o.remolca);
  if (!k) return;
  const f = Math.min(1, dt * 2);
  k.x = lerp(k.x, v.x + Math.cos(v.ang) * 120, f); k.y = lerp(k.y, v.y + Math.sin(v.ang) * 120, f);
  k.vx = k.vy = 0;
}
function dibujarCuerdaRemolque(v) {
  for (const k of v.kioscos || []) {
    if (!k.remolca) continue;
    ctx.strokeStyle = '#c2c3c7'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(k.x, k.y); ctx.lineTo(v.x, v.y); ctx.stroke();
  }
}

// el costo y, si no alcanza, cuánto falta
function costeFalta(n, tiene, nombre) { return tiene >= n ? `${n} ${nombre} (tienes ${tiene})` : `${n} ${nombre} · te faltan ${n - tiene}`; }
// ---------- alas nuevas en el Make-o-matic ----------
function opcionAlas(ops) {
  if (!nave.sinAlas) return;
  ops.push({ n: 'Fabricar alas nuevas', coste: costeFalta(COSTE_ALAS, inv.hierro || 0, 'hierro'), ok: () => (inv.hierro || 0) >= COSTE_ALAS,
    motivo: () => `Necesito ${COSTE_ALAS} de hierro para fabricar alas nuevas. Tienes ${inv.hierro || 0} guardados.`,
    hacer: () => {
      inv.hierro -= COSTE_ALAS;
      ponerAlas();
      SFX.comprar();
      decirEnPanel('¡Alas nuevas, relucientes! La nave ya puede volar.');
      guardarPartida();
    } });
}

if (window.AM) Object.defineProperties(window.AM, Object.getOwnPropertyDescriptors({ arrancarAlas, ponerAlas, puntaAla, remolcar, mandarRatasJet }));
