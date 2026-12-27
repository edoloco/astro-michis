'use strict';
// ============================================================
//  ESTILICAT Y SU TIENDA (dibujos del usuario)
//  Vive en el planeta arcoíris, al lado de Picto-Miau. Le encanta la moda y
//  ayuda a los michis a encontrar su identidad a través del color: pinta por
//  separado el cuerpo y los ojos del michi con los pigmentos de Picto-Miau.
//  Guardado: inv.tinte = { cuerpo, ojos }, cada uno el id de un pigmento o null (color original).
// ============================================================
Object.assign(DIBUJOS_VECINOS, {
  estilicat: [{ a: '#ffffff', b: '#000000', c: '#ac3232', d: '#ffec27' }, ['.......a...', '.....aaba..', '....acbbca.', '....acccca.', '...aacdcda.', '...aacccc..', '....aaaa...', '....aacca..', '...aaaccca.', '..aabcccba.', '.aacbcccba.', '.abbccccbba', 'abbbbcbcbba']],
  tiendaEstilicat: [{ a: '#6b3e26', b: '#23503a', c: '#3a7a3e', d: '#7e2553', e: '#ffffff', f: '#8f563b', g: '#d9a066', h: '#ffccaa', i: '#ab5236', j: '#eec39a', k: '#ffec27' }, [
    'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa', 'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa', 'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa',
    'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa', '...bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb...', '...bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb...',
    '...ccccccccccccccccccccccccccccccccccccccc...', '...ccccccccccccccccccccccccccccccccccccccc...', '...ccccccccccccccccccccccccccccccccccccccc...',
    '...ccccccccccccccccccccccccccccccccccccccc...', '...ccddcccdccddccccccccccccccccccccccccccc...', '...ccdccdcddcdcccceeeeeeeeeeeeefffffffefcc...',
    '...ccdccdcdccdccccefggegggggegagggggeeagcc...', '...cccccccccccccccefeehhhggeggaghhheegaecc...', '...ccccccccccccccceehghhhgegggaghheeggaecc...',
    '...cccccccccccccccefhghheegggaaaheehgaaecc...', '...cccccccccccccccefhghehgggaaaaeeggaaaecc...', '...ccciiiiaiiiicccefggehhggaaaaeeaggaaaecc...',
    '...ccciiiiaiiiicccffgegggggggeeegggggggecc...', '...ccciaaiaiaaicccffegggggggeeggfffggggecc...', '...ccciaaiaiaaicccffjjjjjjjeegggfffgggfecc...',
    '...ccciaaiaiaaicccffjjjjjjeeggggfffgggfecc...', '...ccciaaiaiaaicccffgggggeegggggffgggggecc...', '...ccciiikakiiicccffjjjjeegggggfffgggggecc...',
    '...ccciiiiaiiiicccffjjjeeggggffffeeeeeeecc...', '...ccciaaiaiaaiccccccccccccccccccccccccccc...', '...ccciaaiaiaaiccccccccccccccccccccccccccc...',
    '...ccciaaiaiaaiccccccccccccccccccccccccccc...', '...ccciaaiaiaaiccccccccccccccccccccccccccc...', '...ccciiiiaiiiiccccccccccccccccccccccccccc...']],
});
for (const k of ['estilicat', 'tiendaEstilicat']) SPR[k] = lienzoVecino(k);

// ---------- los colores del michi ----------
// en los dibujos del michi la 'k' es el cuerpo y la 'y' los ojos; el casco y lo demás no cambian
const DIBUJOS_MICHI = ['quieto', 'paso', 'cavar', 'casco', 'trepaA', 'trepaB', 'caminaA', 'caminaB', 'agachado', 'sentado', 'acostado', 'dormido'];
const LETRA_PARTE = { cuerpo: 'k', ojos: 'y' };
const PX_PARTE = {}; // cada parte gasta tantos píxeles de pigmento como mide en el dibujo del michi
for (const q in LETRA_PARTE) PX_PARTE[q] = SPRITES.quieto.join('').split(LETRA_PARTE[q]).length - 1;
let pruebaTinte = null; // lo que se está probando frente al espejo, antes de pintar
let tinteDibujado = '|';
const tinteMichi = () => Object.assign({ cuerpo: null, ojos: null }, inv.tinte);
const pigmentoPorId = id => PIGMENTOS.find(p => p.id === id);
function hexParte(parte, id) { const p = id && pigmentoPorId(id); return p ? p.hex : PALETA[LETRA_PARTE[parte]]; }
function vestirMichi() { // vuelve a dibujar al michi solo cuando cambió de color (también al cargar otra partida)
  const t = pruebaTinte || tinteMichi(), clave = (t.cuerpo || '') + '|' + (t.ojos || '');
  if (clave === tinteDibujado) return;
  tinteDibujado = clave;
  const k = hexParte('cuerpo', t.cuerpo), y = hexParte('ojos', t.ojos);
  const normal = Object.assign({}, PALETA, { k, y }), catnip = Object.assign({}, PALETA, { k, y: PALETA.R }), ciego = Object.assign({}, PALETA, { k, y: k });
  for (const n of DIBUJOS_MICHI) {
    const conOjos = SPRITES[n].some(f => f.includes('y'));
    SPR[n] = hacerSprite(SPRITES[n], 1, normal);
    if (conOjos) SPR[n + 'Rojo'] = hacerSprite(SPRITES[n], 1, catnip); // con catnip los ojos siguen siendo rojos
    SPR_CIEGO[n] = conOjos ? hacerSprite(SPRITES[n], 1, ciego) : null; // (ambiente.js)
  }
}

// ---------- la tienda ----------
const TIENDA_DX = 92, ESTILICAT_DX = 61; // desde el centro del planeta, a la derecha del puesto de Picto-Miau
function dibujarEstilicat() {
  const im = SPR.tiendaEstilicat, x0 = Math.round(W / 2 + TIENDA_DX - im.width / 2);
  let y = 0; for (let x = x0 + 3; x < x0 + im.width - 3; x += 4) y = Math.max(y, superficie(anguloDeX(envolverX(x) + 0.5))[1]); // apoyada en lo más bajo del suelo: nunca flota
  if (y > posVecino()[1] + 6) y = posVecino()[1]; // si cavaron debajo, no se hunde con el pozo
  ctx.drawImage(im, x0, y - im.height);
  const [ex, ey] = posVecino('estilicat');
  ctx.drawImage(SPR.estilicat, Math.round(ex) - 5, ey - 13 + (Math.sin(tiempo * 2 + 2) > 0.6 ? 1 : 0));
}

const SALUDOS_ESTILICAT = [
  '¡Miau, qué porte! ¿Qué color te cuenta hoy quién eres?',
  'La moda pasa, michi. El color queda.',
  'Mírate al espejo y pregúntate: ¿de qué color me siento?',
  'No hay colores equivocados, solo michis que aún no se atreven.',
];
let nEstilo = -1;
function hablarEstilicat() {
  if (mapa.estilicat) { abrirVestidor(); return; }
  decir([
    ['estilicat', '¡Alto, no te muevas! Esa silueta, esa cola... ¡Tienes un estilo escondido! Soy ESTILICAT.'],
    ['estilicat', 'Me encanta la moda, y he dedicado mi vida a que los michis encuentren su verdadera identidad a través del color.'],
    ['estilicat', 'Tráeme pigmentos de PICTO-MIAU, mi vecino, y te pinto. El CUERPO y los OJOS se colorean aparte.'],
    ['estilicat', 'Frente a mi espejo puedes probarte todos los colores. Y si extrañas el tuyo, siempre puedes volver a él.'],
  ], () => { mapa.estilicat = true; guardarPartida(); abrirVestidor(); });
}
const quedaTinte = id => (inv.pigmentos && inv.pigmentos[id]) || 0;
function cambiosTinte() { // las partes que cambian, y los píxeles de cada pigmento que hacen falta
  const de = tinteMichi(), partes = Object.keys(LETRA_PARTE).filter(q => de[q] !== pruebaTinte[q]), usa = {};
  for (const q of partes) if (pruebaTinte[q]) usa[pruebaTinte[q]] = (usa[pruebaTinte[q]] || 0) + PX_PARTE[q];
  return { partes, usa, falta: Object.keys(usa).filter(id => quedaTinte(id) < usa[id]) };
}
const insumoDe = p => Object.entries(p.cuesta).map(([k, n]) => `${n} ${NOMBRE_INSUMO[k] || k}`).join(' + ');
const vistaVestidor = {
  ancho: () => 206,
  html() {
    vestirMichi();
    const parte = lista.parte, t = pruebaTinte, c = cambiosTinte();
    const img = (n, k) => { const cv = SPR[n]; if (!urlDe.has(cv)) urlDe.set(cv, cv.toDataURL()); return `<img alt="" src="${urlDe.get(cv)}" style="width:calc(var(--u)*${cv.width * k});height:calc(var(--u)*${cv.height * k})">`; };
    const color = (id, hex, nombre, px) => `<button class="tinte${t[parte] === id ? ' sel' : ''}${id && !px ? ' no' : ''}" data-f="c:${id || ''}" aria-label="${nombre}"><i style="background:${hex}"></i><small>${id ? px || '—' : 'mío'}</small></button>`;
    const orden = [...PIGMENTOS].sort((a, b) => (quedaTinte(b.id) > 0) - (quedaTinte(a.id) > 0)); // primero los que tienes
    const gasto = Object.values(c.usa).reduce((a, b) => a + b, 0);
    return cabecera('Estilicat') + `<div class="v-habla">${limpio(lista.dicho)}</div><div class="v-dos"><div class="espejo">${img('quieto', 5)}${img('caminaA', 2)}</div><div class="v-colores">`
      + `<div class="partes">${[['cuerpo', 'Cuerpo'], ['ojos', 'Ojos']].map(([q, n]) => `<button class="${q === parte ? 'sel' : ''}" data-f="p:${q}"><i class="muestra" style="background:${hexParte(q, t[q])}"></i>${n}</button>`).join('')}</div>`
      + `<div class="desliza tintes" id="v-tintes">${color(null, hexParte(parte, null), 'Color original', 0)}${orden.map(p => color(p.id, p.hex, p.nombre, quedaTinte(p.id))).join('')}</div>`
      + `<button class="v-pintar ${c.partes.length && !c.falta.length ? '' : 'no'}" data-f="pintar"><b>Pintar</b><small>${!c.partes.length ? 'elige un color' : c.falta.length ? 'te falta pigmento' : gasto ? `gasta ${gasto} px de pigmento` : 'gratis'}</small></button></div></div>`;
  },
  tocar(f) {
    if (f.startsWith('p:')) { lista.parte = f.slice(2); SFX.bip(); return; }
    if (f.startsWith('c:')) {
      const id = f.slice(2) || null, p = id && pigmentoPorId(id);
      pruebaTinte[lista.parte] = id; SFX.bip();
      decirEnPanel(!p ? 'Tu color de siempre. ¡Los clásicos nunca fallan!'
        : !quedaTinte(id) ? `${p.nombre}: te lo puedes probar, pero no tienes. Picto-Miau lo prepara con ${insumoDe(p)} y ${ORO_PIGMENTO} oro.`
        : hexParte('cuerpo', pruebaTinte.cuerpo) === hexParte('ojos', pruebaTinte.ojos) ? 'Mmm... con los ojos del mismo color que el cuerpo no se te ve la mirada.'
        : `${p.nombre}. ¡${lista.parte === 'ojos' ? 'Qué mirada' : 'Qué elegancia'}!`);
      return;
    }
    if (f !== 'pintar') return;
    const c = cambiosTinte();
    if (!c.partes.length) { SFX.no(); decirEnPanel('Ya llevas esos colores. Elige otro para el cuerpo o para los ojos.'); return; }
    if (c.falta.length) { SFX.no(); decirEnPanel(`Me falta ${c.falta.map(id => pigmentoPorId(id).nombre.toLowerCase()).join(' y ')}. Pídeselo a Picto-Miau, aquí al lado.`); return; }
    for (const id in c.usa) inv.pigmentos[id] -= c.usa[id];
    inv.tinte = Object.assign({}, pruebaTinte);
    for (let k = 0; k < 24; k++) particula(gato.x, gato.y - 2, (Math.random() - 0.5) * 50, -Math.random() * 40, hexParte(k % 4 ? 'cuerpo' : 'ojos', inv.tinte[k % 4 ? 'cuerpo' : 'ojos']), 0.8);
    SFX.comprar(); guardarPartida();
    decirEnPanel('¡Divino! Ahora sí se nota quién eres, michi.');
  },
  volver() { cerrarLista(); },
};
function abrirVestidor() {
  nEstilo = (nEstilo + 1) % SALUDOS_ESTILICAT.length;
  pruebaTinte = tinteMichi();
  const foco = posVecino('estilicat');
  abrirVista('estilicat', Object.assign({}, vistaVestidor), foco);
  lista.parte = 'cuerpo';
  lista.alCerrar = () => { pruebaTinte = null; }; // lo que no se pintó se quita
  decirEnPanel(SALUDOS_ESTILICAT[nEstilo]);
  ponerGatoAlLado(foco[0], foco[1]);
}
