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
function factorGravedad() { return ojosRojos() ? 0.35 : 1; } // gravedad lunar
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
function llegarComerciante() {
  const p = techo(CX - 26);
  varado.comerciante = { fase: 'llega', t: 0, x: CX - 300, y: CY - 160, x0: CX - 300, y0: CY - 160, xf: CX - 92, yf: CY - 48, px: p[0], py: p[1] };
  aviso('¡Se acerca una nave! Parece... ¿un kiosko?', 3);
  tono(700, 0.12, 'triangle', 0.06); setTimeout(() => tono(900, 0.15, 'triangle', 0.06), 140);
}
function actualizarComerciante(dt) {
  const c = varado && varado.comerciante;
  if (!c) return;
  c.t += dt;
  if (c.fase === 'llega') {
    const k = Math.min(1, c.t / 4), e = k * k * (3 - 2 * k);
    c.x = lerp(c.x0, c.xf, e); c.y = lerp(c.y0, c.yf, e);
    if (k >= 1) { c.fase = 'abierto'; aviso('¡Un comerciante del espacio! Habla con él', 3); }
  }
}
function cercaComerciante() {
  const c = varado && varado.comerciante;
  return !!c && c.fase === 'abierto' && Math.hypot(gato.x - c.px, gato.y - c.py) < 14;
}
function abrirComerciante() {
  const c = varado.comerciante;
  abrirLista('comerciante', SALUDOS[Math.floor(Math.random() * SALUDOS.length)], () => [
    ...['pescado', 'queso', 'catnip'].map(k => ({
      n: `Comprar ${k}`, coste: `${PRECIOS[k]} oro (tienes ${oroTotal()})`, ok: () => oroTotal() >= PRECIOS[k],
      motivo: () => `Necesitas ${PRECIOS[k]} de oro. Las ratas del espacio esconden oro en sus cofres...`,
      hacer: () => { pagarOro(PRECIOS[k]); inv[k] = (inv[k] || 0) + 1; SFX.comprar(); decirEnPanel(`¡Gracias! Un ${k} para el michi. Úsalo desde la mochila.`); },
    })),
    { n: 'Adiós', ok: () => true, hacer: () => cerrarLista() },
  ]);
  lista.foco = [c.px, c.py];
  ponerGatoAlLado(c.px, c.py);
}
function dibujarComerciante() {
  const c = varado && varado.comerciante;
  if (!c) return;
  const im = SPR.naveComerciante, bob = Math.round(Math.sin(tiempo * 2) * 1.5);
  ctx.drawImage(im, Math.round(c.x - im.width / 2), Math.round(c.y - im.height / 2) + bob);
  if (c.fase === 'abierto') {
    dibujarEnSuperficie(SPR.comerciante, c.px, c.py);
    // un rayo tractor une la nave-kiosko con el comerciante
    if (Math.floor(tiempo * 4) % 2) {
      ctx.fillStyle = 'rgba(85,129,245,0.35)';
      ctx.fillRect(Math.round(c.x - 2), Math.round(c.y + im.height / 2), 4, Math.max(0, Math.round(c.py - c.y - im.height / 2 - 6)));
    }
  }
}

// para las pruebas automáticas
if (window.AM) Object.defineProperties(window.AM, Object.getOwnPropertyDescriptors({ alimentar, usarCatnip, dormir, llegarComerciante, abrirComerciante }));
