// ============================================================
//  VITALIDAD, COMIDA, CATNIP, SIESTA Y COMERCIANTES
// ============================================================
if (inv.vit === undefined) Object.assign(inv, { vit: 100, vitOn: false, pescado: 0, queso: 0, catnip: 0, catnipT: 0 });
const SALUD_MAX = 10; // la barra de vida: 10 espacios
const HAMBRE_SIN_DANO = 240; // el hambre en 0 recién daña la vida pasados 4 minutos
const HAMBRE_POR_SEG = 100 / 600; // la vitalidad baja de 100 a 0 en unos 10 minutos
if (inv.salud === undefined) Object.assign(inv, { salud: SALUD_MAX, hambre0: 0, huevo: 0, leche: 0 });
const MAX_SIESTA = 30; // durmiendo solo se recupera hasta este porcentaje

// los michis con catnip tienen los ojos rojos
for (const n of ['quieto', 'paso', 'cavar', 'casco', 'trepaA', 'trepaB', 'caminaA', 'caminaB']) {
  SPR[n + 'Rojo'] = hacerSprite(SPRITES[n].map(f => f.replace(/y/g, 'R')));
}
function ojosRojos() { return (inv.catnipT || 0) > 0; }
function factorGravedad() { // gravedad lunar: con catnip o en una luna
  const L = MUNDO === 2 && terrenoDe && LUGARES[terrenoDe];
  return (ojosRojos() ? 0.35 : 1) * (L && L.luna ? 0.4 : 1);
}
function vidaLenta() { return !!inv.vitOn && inv.vit <= 0; }

function alimentar(cant, cura) {
  const primera = !inv.vitOn;
  if (primera) { inv.vitOn = true; inv.vit = 60; }
  inv.vit = Math.min(100, inv.vit + cant);
  inv.hambre0 = 0;
  curarGato(cura === undefined ? Math.max(1, Math.ceil(cant / 15)) : cura); // comer también cura la vida (cucas.js)
  if (primera) setTimeout(() => aviso('¡Apareció la barra de HAMBRE! Baja con el tiempo: come para llenarla', 4), 200);
}
function actualizarVida(dt) {
  if (ojosRojos()) {
    inv.catnipT -= dt;
    if (inv.catnipT <= 0) { inv.catnipT = 0; aviso('Se pasó el efecto del catnip', 2); }
  }
  if (inv.vitOn && ['juego', 'vuelo', 'muerto'].includes(estado)) {
    const antes = inv.vit;
    inv.vit = Math.max(0, inv.vit - HAMBRE_POR_SEG * dt);
    if (antes > 0 && inv.vit <= 0) aviso('¡El michi tiene mucha hambre! Ahora es más lento en todo', 3.5);
    else if (antes > 20 && inv.vit <= 20) aviso('El michi tiene hambre... ¡busca algo de comer!', 3);
    // con hambre en 0 por más de 4 minutos, la vida empieza a bajar de a poco
    if (inv.vit <= 0 && estado !== 'muerto') {
      const h0 = inv.hambre0 || 0; inv.hambre0 = h0 + dt;
      if (h0 < HAMBRE_SIN_DANO && inv.hambre0 >= HAMBRE_SIN_DANO) aviso('¡El michi está débil de hambre! Su vida empieza a bajar', 3.5);
      if (inv.hambre0 >= HAMBRE_SIN_DANO && Math.floor((inv.hambre0 - HAMBRE_SIN_DANO) / 15) !== Math.floor((h0 - HAMBRE_SIN_DANO) / 15)) danarGato(1, 'hambre');
    }
  }
  pintarSalud(); actualizarCruces(dt); revisarReinicio(dt); // (cucas.js)
  const el = $('h-vit');
  el.classList.toggle('oculto', !inv.vitOn);
  if (inv.vitOn) {
    const b = $('h-vit-b');
    b.style.width = inv.vit + '%';
    b.classList.toggle('bajo', inv.vit < 20 && Math.floor(tiempo * 3) % 2 === 0);
  }
}

// ---------- comida en la mochila ----------
const COMIDAS = {
  pescado: { nombre: 'pescado', vit: 35, frase: '¡Ñam! Pescado del espacio.' },
  queso: { nombre: 'queso', vit: 25, frase: '¡Queso lunar! Delicioso.' },
  pezCocido: { nombre: 'pez cocinado', vit: 60, frase: '¡Pez asado al láser! ¡Riquísimo!' },
  leche: { nombre: 'botella de leche', vit: 100, cura: SALUD_MAX, frase: '¡Leche fresquita! Hambre y vida al 100 %.' },
};
function opcionesComida() {
  const ops = [];
  for (const k in COMIDAS) if (inv[k] > 0) {
    const c = COMIDAS[k];
    ops.push({ n: `${k === 'leche' ? 'Tomar' : 'Comer'} ${c.nombre} × ${inv[k]}`, coste: c.cura ? 'hambre y vida al 100 %' : `+${c.vit} hambre, +${Math.max(1, Math.ceil(c.vit / 15))} vida`, ok: () => inv[k] > 0,
      hacer: () => { inv[k]--; alimentar(c.vit, c.cura); SFX.comprar(); cerrarLista(); aviso(c.frase, 2); } });
  }
  if (inv.catnip > 0) ops.push({ n: `Usar catnip × ${inv.catnip}`, coste: 'gravedad lunar 2 min', ok: () => inv.catnip > 0,
    hacer: () => { inv.catnip--; usarCatnip(); cerrarLista(); } });
  return ops;
}
function usarCatnip() {
  inv.catnipT = 120;
  alimentar(50); // el hambre baja a la mitad
  SFX.comprar(); setTimeout(() => tono(300, 0.8, 'sine', 0.06, 1200), 150);
  aviso('¡Catnip! Ojos rojos y gravedad lunar por 2 minutos', 3.5);
}
// ---------- siesta en el sillón del asteroide ----------
let sueno = null;
function dormir() {
  if (inv.vit >= MAX_SIESTA) { aviso(`El michi no tiene sueño. Durmiendo solo recupera hasta ${MAX_SIESTA}% de vitalidad`, 3.5); return; }
  sueno = { t: 0 };
  estado = 'durmiendo';
  pista('');
  SFX.guardar();
}
function actualizarSueno(dt) {
  sueno.t += dt;
  inv.vit = Math.min(Math.max(inv.vit, MAX_SIESTA), inv.vit + 10 * dt);
  if (Math.random() < dt * 2) particula(gato.x + 3, gato.y - 6, 4, -10, '#ffffff', 1.5);
  actualizarParticulas(dt);
  if (sueno.t > 3.5) {
    sueno = null; estado = 'juego';
    aviso(`¡Qué buena siesta! Vitalidad: ${Math.floor(inv.vit)}%`, 2.5);
  }
}
function dibujarSueno() {
  const a = sueno ? Math.min(0.75, sueno.t * 0.6, (3.5 - sueno.t) * 0.8) : 0;
  ctx.fillStyle = `rgba(0,0,20,${Math.max(0, a)})`;
  ctx.fillRect(0, 0, VW, VH);
  ctx.fillStyle = '#fff'; ctx.font = 'bold 12px monospace';
  const n = 1 + Math.floor((sueno ? sueno.t : 0) * 2) % 3;
  ctx.fillText('z'.repeat(n), VW / 2 + 8, VH / 2 - 12);
}

// ---------- comerciantes del espacio ----------
const PRECIOS = { pescado: 2, queso: 3, catnip: 10 };
const SALUDOS = [
  '¡Hola, viajero! ¿Hambre? Cambio comida por oro.',
  'Pssst... michi... tengo catnip del bueno. Solo acepto oro.',
  '¡Kiosko espacial a su servicio! Pescado, queso y catnip.',
  'Vi tu nave apagada y pensé: ¡clientes! ¿Qué te llevas?',
  'Bienvenido. Mis precios son los más bajos de esta galaxia... creo.',
];
// materiales guardados más los de la mochila
const totalDe = k => (inv[k] || 0) + ((inv.bolsa && inv.bolsa[k]) || 0);
function tieneMateriales(m) { return Object.keys(m).every(k => totalDe(k) >= m[k]); }
function gastarMateriales(m) { for (const k in m) { const g = Math.min(m[k], inv[k] || 0); inv[k] = (inv[k] || 0) - g; if (m[k] > g) inv.bolsa[k] -= m[k] - g; } }
function costeMateriales(m) {
  const nom = { fibra: 'fibra vegetal', hojas: 'hojas', cristal: m.cristal > 1 ? 'cristales' : 'cristal' }, falta = Object.keys(m).filter(k => totalDe(k) < m[k]);
  return Object.keys(m).map(k => `${m[k]} ${nom[k] || k}`).join(' + ') + (falta.length ? ' · te faltan ' + falta.map(k => `${m[k] - totalDe(k)} ${nom[k] || k}`).join(', ') : '');
}
function oroTotal() { return (inv.oro || 0) + (inv.bolsa.oro || 0); }
function pagarOro(n) {
  const deGuardado = Math.min(n, inv.oro || 0);
  inv.oro -= deGuardado; inv.bolsa.oro -= n - deGuardado;
}
// la nave-kiosko se pega al lado de la nave del michi; se puede caminar por ella un rato
const KIOSKO_ESC = 2, KIOSKO_TIEMPO = 80;
function llegarComerciante(desde) {
  const im = SPRITES.naveComerciante, w = im[0].length * KIOSKO_ESC, h = im.length * KIOSKO_ESC;
  const x0 = Math.round(CX - 34 - w + 2), y0 = Math.round(CY + 8 - h / 2);
  const [xi, yi] = desde || [CX - 330, CY - 180];
  varado.comerciante = { fase: 'llega', t: 0, x: xi, y: yi, xi, yi, x0, y0, w, h, celdas: [], quedan: KIOSKO_TIEMPO };
  aviso('¡Se acerca una nave! Parece... ¿un kiosko?', 3);
  tono(700, 0.12, 'triangle', 0.06); setTimeout(() => tono(900, 0.15, 'triangle', 0.06), 140);
}
function cascoActual() { const v = varado && varado.vuelo; return v && v.casco !== undefined ? v.casco : nave.casco === undefined ? 100 : nave.casco; }
function atracarKiosko(c) {
  c.fase = 'abierto'; c.x = c.x0; c.y = c.y0;
  // también los kioskos que llegan desde el viaje pueden traer ratas detrás (evento doble)
  const V = varado;
  if (!c.remolque && !V.doble && !V.barco && ratasPermitidas() && Math.random() < 0.35) V.doble = 'ratas';
  c.celdas = estamparDibujo(SPRITES.naveComerciante, c.x0, c.y0, KIOSKO_ESC, () => true, true);
  pintarKioskoHD(c); // el kiosko detallado (nave.js)
  // una pasarela hasta el ala de la nave del michi
  const tabla = ['#c2c3c7', '#9e9e9e'].map(rgb);
  for (let y = CY + 4; y <= CY + 12; y++) for (let x = c.x0 + 40; x <= (nave.sinAlas ? CX + 2 : CX - 30); x++) { // sin ala, la pasarela llega hasta el casco
    const k = idx(mxc(x), y);
    if (T[k] !== VACIO) continue;
    T[k] = NAVE; colExtra[k] = tabla[(x >> 2) & 1]; vis[k] = 1; pintar(k); c.celdas.push(k);
  }
  calcularCampo();
  const p = techo(mx(c.x0 + 28)); c.px = p[0]; c.py = p[1];
  camara.temblor = 0.2; SFX.golpe();
  aviso('¡Un comerciante del espacio! Sube a su nave y habla con él', 3);
}
function actualizarComerciante(dt) {
  const c = varado && varado.comerciante;
  if (!c) return;
  c.t += dt;
  if (c.fase === 'llega') {
    const k = Math.min(1, c.t / 6), e = acercarse(k); // (ratas.js)
    c.x = lerp(c.xi, c.x0, e); c.y = lerp(c.yi, c.y0, e);
    if (k >= 1) atracarKiosko(c);
  } else if (c.fase === 'abierto') {
    if (varado.doble === 'ratas' || (varado.barco && varado.barco.fase === 'llega') || (varado.encuentro === 'ratas' && varado.llegaYa)) c.quedan = Math.max(c.quedan, 18); // vienen ratas: no se va
    else if (c.atendido && !c.remolque && estado === 'juego' && c.quedan > 2.5) { c.quedan = 2.5; aviso('Comerciante: "¡Gracias, michi! ¡Hasta la próxima!"', 2.5); }
    const peleando = varado.barco && varado.barco.fase !== 'parte' && ratas.some(r => !r.fuera);
    if (peleando || c.hp !== undefined) actualizarPeleaTienda(c, dt); // (tienda.js)
    if (c.fase !== 'abierto') return;
    const cucas1 = varado.cucas && varado.cucas.lista.length > 0;
    if (peleando || cucas1) { c.quedan = Math.max(c.quedan, 12); if (!c.muerto) ayudarConLaser(c, dt); } // no se va en plena pelea: ayuda con su láser verde
    const antes = c.quedan;
    c.quedan -= dt;
    if (antes > 15 && c.quedan <= 15) aviso('El comerciante dice: "¡Me voy en un ratito!"', 3);
    if (c.quedan <= 0) {
      c.fase = 'parte'; c.t = 0;
      for (const k of c.celdas) if (T[k] === NAVE) { T[k] = VACIO; pintar(k); }
      c.celdas = [];
      calcularCampo();
      for (const p of pepitas) p.quieta = false;
      aviso('El comerciante se fue. ¡Buen viaje!', 2.5);
    }
  } else if (c.fase === 'escapa' || c.fase === 'robada') {
    moverKioskoHuyendo(c, dt);
  } else if (c.fase === 'parte') {
    c.x -= 40 * dt * c.t; c.y -= 20 * dt * c.t;
    if (c.t > 5) { varado.comerciante = null; nuevoEncuentro(varado, 10 + Math.random() * 8); }
  }
}
// el comerciante saca un láser verde y le dispara a la rata más cercana
function ayudarConLaser(c, dt) {
  c.tLaser = (c.tLaser || 0.8) - dt;
  if (c.tLaser > 0 || c.px === undefined) return;
  // solo dispara si tiene una rata a tiro: cerca y sin nada sólido en medio
  let mejor = null, dm = 115;
  const up0 = arribaLocal(c.px, c.py), ox0 = c.px + up0[0] * 4, oy0 = c.py + up0[1] * 4;
  for (const r of ratas) { if (r.fuera || r.espera > 0) continue; const d = Math.hypot(r.x - c.px, r.y - c.py); if (d < dm && aTiro(ox0, oy0, r.x, r.y - 1)) { dm = d; mejor = r; } }
  if (varado.cucas) for (const q of varado.cucas.lista) { const d = Math.hypot(q.x - c.px, q.y - c.py); if (!q.muerta && d < dm && aTiro(ox0, oy0, q.x, q.y - 1)) { dm = d; mejor = q; } } // las cucatrucas le interesan por sus huevos (convivencia.js)
  if (!mejor) { c.tLaser = 0.3; return; }
  c.tLaser = 1.6 + Math.random() * 0.9; // apunta con calma: las ratas alcanzan a llegar
  const up = arribaLocal(c.px, c.py), ox = c.px + up[0] * 4, oy = c.py + up[1] * 4;
  const dx = mejor.x - ox, dy = mejor.y - 1 - oy, d = Math.hypot(dx, dy) || 1;
  laseres.push({ x: ox + dx / d * 5, y: oy + dy / d * 5, vx: dx / d * 230, vy: dy / d * 230, t: 0.9, verde: true });
  c.apunta = [dx / d, dy / d]; c.tApunta = 0.4;
  tono(1100, 0.08, 'sawtooth', 0.035, 500);
  if (!c.avisoAyuda) { c.avisoAyuda = true; aviso('Comerciante: "¡Nadie roba en mi kiosko! ¡Te ayudo, michi!"', 3); }
}
function aTiro(x0, y0, x1, y1) {
  const d = Math.hypot(x1 - x0, y1 - y0), n = Math.ceil(d / 2);
  for (let i = 3; i < n - 2; i++) { const t = i / n; if (solidoGato(tipo(Math.floor(x0 + (x1 - x0) * t), Math.floor(y0 + (y1 - y0) * t)))) return false; }
  return true;
}
function cercaComerciante() {
  const c = varado && varado.comerciante;
  return !!c && c.fase === 'abierto' && !c.muerto && Math.hypot(gato.x - c.px, gato.y - c.py) < 14;
}
function abrirComerciante() {
  const c = varado.comerciante;
  c.atendido = true;
  const saludo = nave.sinAlas ? `¿Las ratas te robaron el ala? Te remolco al planeta más cercano por ${COSTE_REMOLQUE} de hierro.` : SALUDOS[Math.floor(Math.random() * SALUDOS.length)];
  abrirLista('comerciante', saludo, () => opcionesComerciante());
  lista.foco = [c.px, c.py];
  ponerGatoAlLado(c.px, c.py);
}
function opcionesComerciante() {
  const ops = [
    ...['pescado', 'queso', 'catnip'].map(k => ({
      n: `Comprar ${k}`, coste: `${PRECIOS[k]} oro (tienes ${oroTotal()})`, ok: () => oroTotal() >= PRECIOS[k],
      motivo: () => `Necesitas ${PRECIOS[k]} de oro. Las ratas del espacio esconden oro en sus cofres...`,
      hacer: () => { pagarOro(PRECIOS[k]); inv[k] = (inv[k] || 0) + 1; SFX.comprar(); decirEnPanel(`¡Gracias! Un ${k} para el michi. Úsalo desde la mochila.`); },
    })),
    ...[[50, 5, 1], [100, 8, 2]].map(([pct, h, cr]) => ({
      n: `Cargar la batería ${pct === 100 ? 'al 100' : '+50'} %`, coste: costeMateriales({ hojas: h, cristal: cr }),
      ok: () => nave.carga < 100 && tieneMateriales({ hojas: h, cristal: cr }),
      motivo: () => nave.carga >= 100 ? 'Tu batería ya está llena.' : `Necesito ${h} hojas y ${cr} cristal${cr > 1 ? 'es' : ''}.`,
      hacer: () => { gastarMateriales({ hojas: h, cristal: cr }); nave.carga = pct === 100 ? 100 : Math.min(100, nave.carga + 50); SFX.comprar(); decirEnPanel(`¡Listo! Batería al ${Math.floor(nave.carga)}%. Ya puedes seguir el viaje.`); },
    })),
    { n: 'Reparar el casco', coste: costeMateriales({ hierro: 10, fibra: 2 }) + ` (casco ${Math.floor(cascoActual())}%)`,
      ok: () => cascoActual() < 100 && tieneMateriales({ hierro: 10, fibra: 2 }),
      motivo: () => cascoActual() >= 100 ? 'Tu casco está como nuevo.' : 'Necesito 10 de hierro y 2 de fibra vegetal.',
      hacer: () => { gastarMateriales({ hierro: 10, fibra: 2 }); nave.casco = 100; if (varado && varado.vuelo) varado.vuelo.casco = 100; SFX.comprar(); decirEnPanel('¡Listo! Casco reparado al 100 %. Como nuevo.'); } },
    { n: 'Adiós', ok: () => true, hacer: () => cerrarLista() },
  ];
  opcionRemolque(ops); // (alas.js)
  opcionAvisarVendedor(ops); // (tienda.js)
  opcionHuevo(ops); // (cucas.js)
  return ops;
}
function dibujarComerciante() {
  const c = varado && varado.comerciante;
  if (!c) return;
  const im = KIOSKO_HD.cv; // detallado (nave.js)
  if (c.fase === 'parte' || (c.fase === 'escapa' && !c.atrapado)) ctx.globalAlpha = clamp(1 - (c.t - 3) / 2, 0, 1);
  ctx.drawImage(im, Math.round(espejoVarado ? 2 * CX - c.x - c.w : c.x), Math.round(c.y), c.w, c.h); // las letras del kiosko no se dan vuelta
  ctx.globalAlpha = 1;
  if (c.fase === 'abierto' && c.muerto) { // tendido en el piso
    const up = arribaLocal(c.px, c.py), im = SPR.comerciante;
    ctx.save(); ctx.translate(Math.round(c.px), Math.round(c.py)); ctx.rotate(Math.atan2(up[0], -up[1]) + Math.PI / 2); ctx.globalAlpha = 0.85;
    ctx.drawImage(im, -im.height + 1, -Math.floor(im.width / 2)); ctx.restore(); ctx.globalAlpha = 1;
  } else if (c.fase === 'abierto') {
    if (c.golpeT > 0) { c.golpeT -= 1 / 60; ctx.globalAlpha = Math.floor(tiempo * 20) % 2 ? 0.4 : 1; }
    dibujarEnSuperficie(SPR.comerciante, c.px, c.py); ctx.globalAlpha = 1;
    if (c.hp !== undefined && c.hp < VIDA_VENDEDOR) { // su barrita de vida
      const up = arribaLocal(c.px, c.py), bx = Math.round(c.px + up[0] * 13) - 5, by = Math.round(c.py + up[1] * 13);
      ctx.fillStyle = '#000'; ctx.fillRect(bx - 1, by - 1, 12, 3);
      ctx.fillStyle = c.hp > 3 ? RAMP.hierba[4] : RAMP.rojo[4]; ctx.fillRect(bx, by, Math.round(10 * c.hp / VIDA_VENDEDOR), 1);
    }
  }
  if (c.fase === 'escapa' || c.fase === 'robada') ctx.globalAlpha = 1;
  if (c.fase === 'abierto' && c.tApunta > 0) { // su pistola láser verde
    c.tApunta -= 1 / 60;
    const up = arribaLocal(c.px, c.py), d = c.apunta;
    ctx.fillStyle = RAMP.hierba[2]; ctx.fillRect(Math.round(c.px + up[0] * 4 + d[0] * 3) - 1, Math.round(c.py + up[1] * 4 + d[1] * 3) - 1, 3, 2);
    ctx.fillStyle = RAMP.hierba[5]; ctx.fillRect(Math.round(c.px + up[0] * 4 + d[0] * 5), Math.round(c.py + up[1] * 4 + d[1] * 5), 1, 1);
  }
}

// ---------- queso para atraer a las ratas ----------
let quesoSuelto = null;
function lanzarQueso() {
  if (!(inv.queso > 0)) return;
  inv.queso--;
  const d = gato.apunta || gato.mira, up = arribaGato();
  quesoSuelto = { x: gato.x + d[0] * 5, y: gato.y + d[1] * 5, vx: d[0] * 80 + up[0] * 40, vy: d[1] * 80 + up[1] * 40, t: 18, quieto: false };
  tono(500, 0.15, 'triangle', 0.06, 300);
  aviso('¡Queso lanzado! Las ratas irán por él', 2.5);
}
function actualizarQueso(dt) {
  const q = quesoSuelto;
  if (!q) return;
  q.t -= dt;
  if (!q.quieto) {
    const up = arribaLocal(q.x, q.y);
    q.vx -= up[0] * 90 * dt; q.vy -= up[1] * 90 * dt;
    const nx = q.x + q.vx * dt, ny = q.y + q.vy * dt;
    if (solidoGato(tipo(Math.floor(nx), Math.floor(ny)))) { q.quieto = true; q.vx = q.vy = 0; }
    else { q.x = nx; q.y = ny; }
  }
  // las ratas se lo van comiendo
  if (ratas.some(r => !r.fuera && !r.derrotada && Math.hypot(r.x - q.x, r.y - q.y) < 8)) q.t -= dt * 0.5;
  if (q.t <= 0 || !enMundo(Math.floor(q.x), Math.floor(q.y))) quesoSuelto = null;
}
function dibujarQueso() {
  const q = quesoSuelto;
  if (!q) return;
  ctx.fillStyle = '#ffec27'; ctx.fillRect(Math.round(q.x - 2), Math.round(q.y - 2), 4, 3);
  ctx.fillStyle = '#bfae1f'; ctx.fillRect(Math.round(q.x - 1), Math.round(q.y - 1), 1, 1);
}

// para las pruebas automáticas
if (window.AM) Object.defineProperties(window.AM, Object.getOwnPropertyDescriptors({ alimentar, usarCatnip, dormir, llegarComerciante, abrirComerciante }));
