// ============================================================
//  VITALIDAD, COMIDA, CATNIP, SIESTA Y COMERCIANTES
// ============================================================
if (inv.vit === undefined) Object.assign(inv, { vit: 100, vitOn: false, pescado: 0, queso: 0, catnip: 0, catnipT: 0 });
const HAMBRE_POR_SEG = 100 / 600; // la vitalidad baja de 100 a 0 en unos 10 minutos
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

function alimentar(cant) {
  const primera = !inv.vitOn;
  if (primera) { inv.vitOn = true; inv.vit = 60; }
  inv.vit = Math.min(100, inv.vit + cant);
  if (primera) setTimeout(() => aviso('¡Apareció la barra de VITALIDAD! Baja con el hambre: come para llenarla', 4), 200);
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
  }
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
};
function opcionesComida() {
  const ops = [];
  for (const k in COMIDAS) if (inv[k] > 0) {
    const c = COMIDAS[k];
    ops.push({ n: `Comer ${c.nombre} × ${inv[k]}`, coste: `+${c.vit} vitalidad`, ok: () => inv[k] > 0,
      hacer: () => { inv[k]--; alimentar(c.vit); SFX.comprar(); cerrarLista(); aviso(c.frase, 2); } });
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
function htmlComida(ico) {
  let h = '';
  if (inv.pescado) h += ico('pez', inv.pescado, 'pescado');
  if (inv.queso) h += ico('queso', inv.queso, 'queso');
  if (inv.pezCocido) h += ico('pez cocido', inv.pezCocido, 'pez cocinado');
  if (inv.catnip) h += ico('catnip', inv.catnip, 'catnip');
  return h;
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
function atracarKiosko(c) {
  c.fase = 'abierto'; c.x = c.x0; c.y = c.y0;
  c.celdas = estamparDibujo(SPRITES.naveComerciante, c.x0, c.y0, KIOSKO_ESC, () => true, true);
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
    const k = Math.min(1, c.t / 4), e = k * k * (3 - 2 * k);
    c.x = lerp(c.xi, c.x0, e); c.y = lerp(c.yi, c.y0, e);
    if (k >= 1) atracarKiosko(c);
  } else if (c.fase === 'abierto') {
    if (c.atendido && !c.remolque && estado === 'juego' && c.quedan > 2.5) { c.quedan = 2.5; aviso('Comerciante: "¡Gracias, michi! ¡Hasta la próxima!"', 2.5); }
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
  } else if (c.fase === 'parte') {
    c.x -= 40 * dt * c.t; c.y -= 20 * dt * c.t;
    if (c.t > 5) { varado.comerciante = null; nuevoEncuentro(varado, 10 + Math.random() * 8); }
  }
}
function cercaComerciante() {
  const c = varado && varado.comerciante;
  return !!c && c.fase === 'abierto' && Math.hypot(gato.x - c.px, gato.y - c.py) < 14;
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
    { n: 'Adiós', ok: () => true, hacer: () => cerrarLista() },
  ];
  opcionRemolque(ops); // (alas.js)
  return ops;
}
function dibujarComerciante() {
  const c = varado && varado.comerciante;
  if (!c) return;
  const im = SPR.naveComerciante;
  if (c.fase === 'parte') ctx.globalAlpha = clamp(1 - (c.t - 3) / 2, 0, 1);
  ctx.drawImage(im, Math.round(espejoVarado ? 2 * CX - c.x - c.w : c.x), Math.round(c.y), c.w, c.h); // las letras del kiosko no se dan vuelta
  ctx.globalAlpha = 1;
  if (c.fase === 'abierto') dibujarEnSuperficie(SPR.comerciante, c.px, c.py);
}

// ---------- queso para atraer a las ratas ----------
let quesoSuelto = null;
function lanzarQueso() {
  if (!(inv.queso > 0)) return;
  inv.queso--;
  const d = gato.apunta || gato.mira, up = arribaLocal(gato.x, gato.y);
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
