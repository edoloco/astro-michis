'use strict';
// ============================================================
//  ESTILICAT Y SU TIENDA (dibujos del usuario)
//  Vive en el planeta arcoíris, al lado de Picto-Miau. Le encanta la moda y
//  ayuda a los michis a encontrar su identidad a través del color: frente a su
//  espejo se pinta el michi píxel a píxel con los pigmentos de Picto-Miau.
//  Guardado: inv.tinte = { letra del píxel: id del pigmento }; lo que no está conserva su color original.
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

// ---------- los colores del michi, píxel a píxel ----------
// Cada píxel del michi de frente tiene una letra, y cada pose dice qué letra va en cada lugar: así una
// mancha pintada en el lomo o en una oreja sigue en su sitio cuando camina, trepa o duerme.
// Toda pose nueva del michi (en SPRITES, 'k' cuerpo y 'y' ojos) necesita aquí su mapa.
const PIEL_MICHI = {
  quieto: ['...A..B.', '...CDEF.', '...GHIJ.', '...KLMN.', '........', '...OPQ..', 'RS.TUV..', '.W.XYZ..', '..abcd..', '...e.f..'],
  paso: ['...A..B.', '...CDEF.', '...GHIJ.', '...KLMN.', '........', '...OPQ..', 'RS.TUV..', '.W.XYZ..', '..abcd..', '....e...'],
  cavar: ['...A..B.', '...CDEF.', '...GHIJ.', '...KLMN.', '........', '...OPQ..', 'RS.TUVVV', '.W.XYZ..', '..abcd..', '...e.f..'],
  casco: ['..........', '..........', '..........', '...A..B...', '...CDEF...', '...GHIJ...', '...KLMN...', '..........', '...OPQ....', 'RS.TUV....', '.W.XYZ....', '..abcd....', '...e.f....'],
  sentado: ['...A..B.', '...CDEF.', '...GHIJ.', '...KLMN.', '........', '...OPQ..', 'RS.TUV..', '.W.XYZ..', '..abcdf.'],
  agachado: ['...A..B.', '...CDEF.', '...GHIJ.', '...KLMN.', 'RS.OPQ..', '.WaXYZ..', '...e.f..'],
  // de lado mira a la izquierda: la cara se ve como en un espejo y el cuerpo queda acostado (cuello a la izquierda, cola a la derecha)
  caminaA: ['...........WS.', 'B..A......a..R', 'FEDC.OTTXb...R', 'JIHG.PUUYc....', 'NMLK.QVVZd....', '.....e...f....', '...e.e...f....'],
  caminaB: ['...........WS.', 'B..A......a..R', 'FEDC.OTTXb...R', 'JIHG.PUUYc....', 'NMLK.QVVZd....', '......e..f....', '....e.e.f.....'],
  // trepando va cabeza abajo
  trepaA: ['..R....', '...S...', '....W..', '..bcd..', '..XYZ..', '.TTUV..', '.OOPQ..', '.OO..f.', 'B..A.f.', 'FEDC.e.', 'NMLK...', 'JIHG...'],
  trepaB: ['........', '....SR..', '...W....', '..bcd...', '..XYZ...', '..TTUV..', '..OOPQ..', '..OO.f..', '.B..Af..', '.FEDCe..', 'eNMLK...', '.JIHG...'],
  acostado: ['.B..A......', '.FEDC......', '.JIHG.TXb..', '.NMLKOUYca.', '..eeQVZdfWR'],
  dormido: ['.B..A......', '.FEDC......', '.JIHG.TXb..', '.NMLKOUYca.', '..eeQVZdfWR'],
};
const LETRAS_MICHI = PIEL_MICHI.quieto.join('').replace(/\./g, '');
const OJOS_MICHI = 'HJ', PARPADO = { H: 'D', J: 'F' }; // con el ojo cerrado se ve el color de la frente
let pruebaTinte = null; // lo que se está probando frente al espejo, antes de pintar
let tinteDibujado = '';
function tinteMichi() {
  const t = inv.tinte || {};
  if (!('cuerpo' in t || 'ojos' in t)) return t;
  const n = {}; // las primeras partidas pintadas guardaban un color para el cuerpo y otro para los ojos
  for (const l of LETRAS_MICHI) { const id = OJOS_MICHI.includes(l) ? t.ojos : t.cuerpo; if (id) n[l] = id; }
  return inv.tinte = n;
}
const pigmentoPorId = id => PIGMENTOS.find(p => p.id === id);
function hexPiel(l, t = tinteMichi()) { const p = t[l] && pigmentoPorId(t[l]); return p ? p.hex : PALETA[OJOS_MICHI.includes(l) ? 'y' : 'k']; }
function dibujarPose(n, t, ojos) { // ojos: 'normal', 'catnip' (rojos) o 'cerrados'
  const cv = hacerSprite(SPRITES[n]), x = cv.getContext('2d'); // lo que no es michi (el casco) queda como en el dibujo
  PIEL_MICHI[n].forEach((f, y) => [...f].forEach((l, xx) => {
    if (l === '.') return;
    const ojo = OJOS_MICHI.includes(l), cerrado = ojo && (ojos === 'cerrados' || SPRITES[n][y][xx] !== 'y');
    x.fillStyle = cerrado ? hexPiel(PARPADO[l], t) : ojo && ojos === 'catnip' ? PALETA.R : hexPiel(l, t);
    x.fillRect(xx, y, 1, 1);
  }));
  return cv;
}
const claveTinte = t => [...LETRAS_MICHI].map(l => t[l] || '').join();
function vestirMichi() { // vuelve a dibujar al michi solo cuando cambió de color (también al cargar otra partida)
  const t = pruebaTinte || tinteMichi(), clave = claveTinte(t);
  if (clave === tinteDibujado) return;
  tinteDibujado = clave;
  for (const n in PIEL_MICHI) {
    SPR[n] = dibujarPose(n, t, 'normal'); SPR[n + 'Rojo'] = dibujarPose(n, t, 'catnip');
    SPR_CIEGO[n] = dibujarPose(n, t, 'cerrados'); // (ambiente.js)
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
    ['estilicat', 'Tráeme pigmentos de PICTO-MIAU, mi vecino, y te pinto PÍXEL A PÍXEL: una oreja, una mancha en el lomo, los calcetines...'],
    ['estilicat', 'Elige un color y toca o arrastra el dedo por tu reflejo. Y si extrañas tu color, siempre puedes volver a él.'],
  ], () => { mapa.estilicat = true; guardarPartida(); abrirVestidor(); });
}
const quedaTinte = id => (inv.pigmentos && inv.pigmentos[id]) || 0;
function cambiosTinte() { // cuántos píxeles cambian, y cuántos de cada pigmento hacen falta
  const de = tinteMichi(), usa = {}; let n = 0;
  for (const l of LETRAS_MICHI) if (de[l] !== pruebaTinte[l]) { n++; if (pruebaTinte[l]) usa[pruebaTinte[l]] = (usa[pruebaTinte[l]] || 0) + 1; }
  return { n, usa, falta: Object.keys(usa).filter(id => quedaTinte(id) < usa[id]) };
}
const insumoDe = p => Object.entries(p.cuesta).map(([k, n]) => `${n} ${NOMBRE_INSUMO[k] || k}`).join(' + ');
function ponerPixel(l) { // un píxel con el color elegido; devuelve si cambió algo
  const id = lista.color || undefined;
  if (pruebaTinte[l] === id) return false;
  if (id) pruebaTinte[l] = id; else delete pruebaTinte[l];
  return true;
}
const vistaVestidor = {
  ancho: () => 214,
  html() {
    vestirMichi();
    const c = cambiosTinte(), gasto = Object.values(c.usa).reduce((a, b) => a + b, 0);
    const img = (n, k) => { const cv = SPR[n]; if (!urlDe.has(cv)) urlDe.set(cv, cv.toDataURL()); return `<img alt="" src="${urlDe.get(cv)}" style="width:calc(var(--u)*${cv.width * k});height:calc(var(--u)*${cv.height * k})">`; };
    const color = (id, hex, nombre, px) => `<button class="tinte${lista.color === id ? ' sel' : ''}${id && !px ? ' no' : ''}" data-f="c:${id || ''}" aria-label="${nombre}"><i${id ? ` style="background:${hex}"` : ' class="original"'}></i><small>${id ? px || '—' : 'original'}</small></button>`;
    const orden = [...PIGMENTOS].sort((a, b) => (quedaTinte(b.id) > 0) - (quedaTinte(a.id) > 0)); // primero los que tienes
    const lienzo = PIEL_MICHI.quieto.map(f => [...f].map(l => l === '.' ? '<i></i>' : `<button data-f="x:${l}" aria-label="píxel ${l}" style="background:${hexPiel(l, pruebaTinte)}"></button>`).join('')).join('');
    return cabecera('Estilicat') + `<div class="v-habla">${limpio(lista.dicho)}</div><div class="v-dos"><div class="espejo">${lienzo}</div><div class="v-colores">`
      + `<div class="desliza tintes" id="v-tintes">${color('', '', 'Color original', 0)}${orden.map(p => color(p.id, p.hex, p.nombre, quedaTinte(p.id))).join('')}</div>`
      + `<div class="v-poses">${img('caminaA', 2)}${img('acostado', 2)}<button data-f="deshacer" class="${lista.pasos.length ? '' : 'no'}">Deshacer</button></div>`
      + `<button class="v-pintar ${c.n && !c.falta.length ? '' : 'no'}" data-f="pintar"><b>Pintar</b><small>${!c.n ? 'toca tu reflejo' : c.falta.length ? 'te falta pigmento' : gasto ? `gasta ${gasto} px de pigmento` : 'gratis'}</small></button></div></div>`;
  },
  tocar(f) {
    if (f.startsWith('x:')) { // con teclado o mando; con el dedo se pinta en trazoVestidor
      const antes = Object.assign({}, pruebaTinte);
      if (ponerPixel(f.slice(2))) { lista.pasos.push(antes); SFX.bip(); }
      return;
    }
    if (f.startsWith('c:')) {
      const id = lista.color = f.slice(2), p = id && pigmentoPorId(id);
      SFX.bip();
      decirEnPanel(!p ? 'Con este pincel cada píxel vuelve a tu color de siempre.'
        : !quedaTinte(id) ? `${p.nombre}: pruébatelo, pero no tienes. Picto-Miau lo prepara con ${insumoDe(p)} y ${ORO_PIGMENTO} oro.`
        : `${p.nombre}. Toca o arrastra sobre tu reflejo.`);
      return;
    }
    if (f === 'deshacer') { if (lista.pasos.length) { pruebaTinte = lista.pasos.pop(); SFX.bip(); } else SFX.no(); return; }
    if (f !== 'pintar') return;
    const c = cambiosTinte();
    if (!c.n) { SFX.no(); decirEnPanel('Elige un color y toca los píxeles de tu reflejo que quieras cambiar.'); return; }
    if (c.falta.length) { SFX.no(); decirEnPanel(`Me falta ${c.falta.map(id => pigmentoPorId(id).nombre.toLowerCase()).join(' y ')}. Pídeselo a Picto-Miau, aquí al lado.`); return; }
    for (const id in c.usa) inv.pigmentos[id] -= c.usa[id];
    inv.tinte = Object.assign({}, pruebaTinte); lista.pasos = [];
    for (let k = 0; k < 24; k++) particula(gato.x, gato.y - 2, (Math.random() - 0.5) * 50, -Math.random() * 40, hexPiel(LETRAS_MICHI[k]), 0.8);
    SFX.comprar(); guardarPartida();
    decirEnPanel('¡Divino! Ahora sí se nota quién eres, michi.');
  },
  volver() { cerrarLista(); },
};
function abrirVestidor() {
  nEstilo = (nEstilo + 1) % SALUDOS_ESTILICAT.length;
  pruebaTinte = Object.assign({}, tinteMichi());
  const foco = posVecino('estilicat'), mio = PIGMENTOS.find(p => quedaTinte(p.id) > 0);
  abrirLista('estilicat', '', () => [], foco, { ancho: vistaVestidor.ancho, tocar: vistaVestidor.tocar, volver: vistaVestidor.volver, html: () => lista.pasos ? vistaVestidor.html() : '' });
  Object.assign(lista, { color: mio ? mio.id : '', pasos: [], alCerrar: () => { pruebaTinte = null; } }); // lo que no se pintó se quita
  decirEnPanel(mio ? SALUDOS_ESTILICAT[nEstilo] : 'Todavía no tienes pigmentos. Pruébate los colores, y luego pídele a Picto-Miau los que te gusten.');
  ponerGatoAlLado(foco[0], foco[1]);
}

// ---------- pintar con el dedo ----------
// mientras dura el trazo solo se recolorean los píxeles tocados: volver a armar el panel cortaría el arrastre
let trazoVestidor = null;
function pintarBajoDedo(e) {
  const b = document.elementFromPoint(e.clientX, e.clientY), f = b && b.dataset && b.dataset.f;
  if (!f || !f.startsWith('x:') || !ponerPixel(f.slice(2))) return;
  b.style.background = hexPiel(f.slice(2), pruebaTinte);
  trazoVestidor.cambio = true; SFX.bip();
}
panelVista.addEventListener('pointerdown', e => {
  if (!lista || lista.quien !== 'estilicat' || trazoVestidor || !e.target.closest('.espejo') || performance.now() - lista.t0 < 450) return;
  trazoVestidor = { id: e.pointerId, antes: Object.assign({}, pruebaTinte), cambio: false };
  pintarBajoDedo(e);
});
addEventListener('pointermove', e => { if (trazoVestidor && e.pointerId === trazoVestidor.id && pruebaTinte) pintarBajoDedo(e); });
function soltarTrazo(e) {
  if (!trazoVestidor || e.pointerId !== trazoVestidor.id) return;
  const { antes, cambio } = trazoVestidor;
  trazoVestidor = null;
  if (cambio && lista && lista.quien === 'estilicat') { lista.pasos.push(antes); pintarVista(); } // cada trazo se deshace entero
}
addEventListener('pointerup', soltarTrazo);
addEventListener('pointercancel', soltarTrazo);
