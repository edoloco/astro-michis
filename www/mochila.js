// ============================================================
//  MOCHILA EN CASILLAS Y MENÚ DEL MAKE-O-MATIC
//  Mochila: casillas como en Minecraft. Tocar = llevar en la mano;
//  arrastrar = cambiar de lugar (el orden queda en inv.casillas).
//  Make-o-matic: inicio (mapa, despegar, transmutar) y la pantalla de
//  transmutar, donde se presentan materiales y él ofrece qué hacer.
//  Una «vista» es un panel con dibujo propio: { ancho, html(), tocar(id), volver() }
// ============================================================

// ---------- dibujos de las casillas ----------
// 'k' = contorno; 0-5 primera rampa de color, A-F la segunda, a-f la tercera
const DIBUJO_ITEM = {
  hierro: [['piedra', 'oro'], ['...kkkkk....', '..k44553k...', '.k4455BC3k..', 'k344ABCB33k.', 'k3BC33AB332k', 'k2CDB3332B2k', 'k22BA322BC2k', '.k2222222BAk', '..kkk2211kk.', '.....kkkk...']],
  polvora: [['gris', 'oro'], ['.....kk.....', '....k43k....', '...k4332k...', '...k3323k...', '..k4323D2k..', '.k43D23322k.', '.k33232232k.', 'k4332D23322k', 'k3323223322k', '.kkkkkkkkkk.']],
  carbon: [['gris'], ['....kkkk....', '..kk2431kk..', '.k24321112k.', '.k4321k1121k', 'k2211k13411k', 'k211kk14311k', 'k1121k12111k', '.k1112k1111k', '..kk1111kkk.', '....kkkk....']],
  hojas: [['hierba'], ['........kkk.', '......kk445k', '....kk34454k', '...k3344543k', '..k33445433k', '..k3445433k.', '.k2454332k..', '.k2543322k..', '.k52222kk...', 'k2kkkkk.....', 'k2k.........', '.k..........']],
  cristal: [['azul'], ['.....kk.....', '....k54k....', '...k5543k...', '...k5433k.k.', '.k.k5433kk4k', 'k5kk5432k54k', 'k54k5432k53k', 'k43k5432k43k', 'k43k4322k42k', 'k32k4322k32k', '.kkkkkkkkkk.']],
  oro: [['oro'], ['....kkkk....', '..kk4554kk..', '.k45543332k.', 'k4554333322k', 'k4433333221k', 'k3333223321k', '.k32223321k.', '..kk2221kk..', '....kkkk....']],
  ramas: [['madera'], ['kkkkkkkkkkkk', 'k4554444454k', 'k3343333433k', 'kkkkkkkkkkkk', 'k4444554444k', 'k3433333343k', 'kkkkkkkkkkkk', 'k4544444554k', 'k3333433333k', 'kkkkkkkkkkkk']],
  cuerda: [['arena'], ['...kkkkkk...', '..k424242k..', '.k4kkkkkk2k.', 'k2k424242k4k', 'k4k4kkkk2k2k', 'k2k2k..k4k4k', 'k4k4kkkk2k2k', 'k2k424242k4k', '.k4kkkkkk2k.', '..k424242k2k', '...kkkkkkk4k', '..........k.']],
  fibra: [['hierba', 'arena'], ['.kk..kk..kk.', 'k43kk54kk34k', '.k43k54k34k.', '..k4354434k.', '...kBDDBk...', '...kBDDBk...', '..k4354434k.', '.k34k45k43k.', 'k34kk45kk43k', '.kk..kk..kk.']],
  papel: [['hueso'], ['.kkkkkkkk...', '.k555555kk..', '.k555555k4k.', '.k522225kkk.', '.k55555555k.', '.k52222225k.', '.k55555555k.', '.k52222225k.', '.k55555554k.', '.k44444443k.', '.kkkkkkkkkk.']],
  viga: [['hueso'], ['kkkkkkkkkk', 'k43333332k', 'k21111111k', 'kkkk21kkkk', '...k31k...', '...k31k...', '...k31k...', 'kkkk21kkkk', 'k43333332k', 'k21111111k', 'kkkkkkkkkk']],
  torreta: [['oro', 'cian'], ['...kkkk...', '..kEFEDk..', '..kDEDCk..', '...kkkk...', '..k4432k..', '...k31k...', '..k4432k..', '...k31k...', '..k3322k..', '.k332221k.', 'kkkkkkkkkk']],
  llave: [['hueso'], ['......kkk..', '.....k55k..', '....k54k.kk', '....k44kk4k', '....k34443k', '...k34333k.', '..k343kkk..', '.k343k.....', 'k343k......', 'k33k.......', '.kk........']],
  ala: [['rojo'], ['kkk.........', 'k54kk.......', 'k3544kk.....', '.k35444kk...', '.k3345444kk.', '..k33345542k', '..kkkkkkkkk.']],
  cohete: [['hueso', 'azul', 'rojo'], ['.....kk.....', '....k55k....', '...k5554k...', '...k5DE3k...', '...k5CD3k...', '...k5543k...', '..kk5543kk..', '.kdk5543kck.', 'kddk5543kcck', 'kdkkkkkkkkck', '.k..keek..k.', '.....kk.....']],
  mapa: [['gris', 'hierba', 'rojo'], ['kkkkkkkkkkkk', 'k4444444443k', 'k4000000003k', 'k40CD000003k', 'k40CC500003k', 'k4000050003k', 'k400000dd03k', 'k400000cd03k', 'k4000000003k', 'k3333333333k', 'kkkkkkkkkkkk']],
  caldero: [['gris', 'cian'], ['...D....C...', '.....D......', '..C....D.C..', '.kkkkkkkkkk.', 'k4CDDCDDCD2k', '.kkkkkkkkkk.', '.k43333332k.', 'k4433333322k', 'k4333333322k', 'k4333333222k', '.k43333222k.', '..kkkkkkkk..', '..k3k..k2k..']],
};
DIBUJO_ITEM.litio = [['hierba', 'oro', 'hueso'], ['.kkk.', 'kkckk', 'k244k', 'k2D4k', 'k2D2k', 'k222k', 'kkkkk']]; // la pila del dibujo
const BLOQUE_PX = ['kkkkkkkkkk', 'k54k44k54k', 'k43k43k43k', 'kkkkkkkkkk', 'k44k54k44k', 'k43k43k43k', 'kkkkkkkkkk', 'k54k44k44k', 'k43k43k43k', 'kkkkkkkkkk'];
DIBUJO_ITEM.madera = [['madera'], BLOQUE_PX]; DIBUJO_ITEM.metal = [['piedra'], BLOQUE_PX]; DIBUJO_ITEM.vidrio = [['azul'], BLOQUE_PX];
const FRASCO = ['..kkkk..', '..k43k..', '.kkkkkk.', 'k5####4k', 'k######k', 'k######k', 'k######k', '.kkkkkk.'];
const SPR_ITEM = { andamio: 'andamio', bomba: 'bomba', laser: 'pistola', queso: 'quesito', pescado: 'pez', pezCocido: 'pezCocido', leche: 'leche', catnip: 'hojita', huevo: 'huevoCuca' };

function dibujarItem(rampas, filas, color) {
  const cv = document.createElement('canvas'); cv.width = filas[0].length; cv.height = filas.length;
  const c = cv.getContext('2d');
  filas.forEach((f, y) => [...f].forEach((ch, x) => {
    if (ch === '.') return;
    const n = ch.charCodeAt(0);
    c.fillStyle = ch === 'k' ? CONTORNO : ch === '#' ? color : n < 58 ? RAMP[rampas[0]][n - 48] : n < 91 ? RAMP[rampas[1]][n - 65] : RAMP[rampas[2]][n - 97];
    c.fillRect(x, y, 1, 1);
  }));
  return cv;
}
const imagenesItem = {};
function imagenItem(id) {
  if (OBJETOS[id] && OBJETOS[id].imagen) return OBJETOS[id].imagen(); // objetos construidos por el michi
  if (imagenesItem[id]) return imagenesItem[id];
  const d = DIBUJO_ITEM[id === 'mineral' ? 'cristal' : id];
  if (d) return imagenesItem[id] = dibujarItem(d[0], d[1]);
  if (id.startsWith('pig:')) return imagenesItem[id] = dibujarItem(['hueso'], FRASCO, PIGMENTOS.find(p => p.id === id.slice(4)).hex);
  return SPR[SPR_ITEM[id]] || null;
}
const urlDe = new WeakMap();
function htmlIcono(id, lado = 14) { // píxeles enteros mientras quepa en el lado pedido
  const cv = imagenItem(id);
  if (!cv) return '';
  if (!urlDe.has(cv)) urlDe.set(cv, cv.toDataURL());
  const m = Math.max(cv.width, cv.height), k = m > lado ? lado / m : Math.floor(lado / m);
  return `<img alt="" draggable="false" src="${urlDe.get(cv)}" style="width:calc(var(--u)*${cv.width * k});height:calc(var(--u)*${cv.height * k})">`;
}

// ---------- nombres y para qué sirve cada cosa ----------
// fibra que rinde cada tabla y cada hoja, y la que lleva una cuerda (también en la mesa de trabajo)
const FIBRA_TABLA = 3, FIBRA_HOJA = 2, FIBRA_CUERDA = 3;
const NOMBRE_ITEM = { hierro: 'hierro', polvora: 'pólvora', carbon: 'carbón', hojas: 'hojas', cristal: 'cristal', oro: 'oro', litio: 'litium-max', ramas: 'tablas', cuerda: 'cuerda', fibra: 'fibra vegetal', papel: 'papel',
  madera: 'píxeles de madera', metal: 'píxeles de metal', vidrio: 'píxeles de vidrio', huevo: 'huevo de cucatruca', mineral: 'minerales de cualquier tipo' };
const USO_ITEM = {
  andamio: 'Se apila para subir.', viga: 'Sostiene las rocas que tiemblan.', bomba: 'Rompe rocas. ¡Aléjate!', laser: 'Contra ratas, cucatrucas y asteroides.', queso: 'Se come. En la nave, atrae a las ratas.',
  pescado: 'Se come: +35 de hambre.', pezCocido: 'Se come: +60 de hambre.', leche: 'Llena el hambre y la vida.', catnip: 'Gravedad lunar por 2 minutos.', torreta: 'Renueva el planeta en cada visita.',
  ramas: 'Para fibra, andamios y madera de construir.', cuerda: 'Para andamios y torretas.', huevo: 'El comerciante lo cambia por leche.', litio: 'Con 1000, el Make-o-matic mejora la batería de la nave.', oro: 'Lo aceptan el comerciante y Picto-Miau.',
  madera: 'Para construir.', metal: 'Para construir.', vidrio: 'Para construir.', fibra: 'Para cuerda, papel y para reparar el casco.', papel: 'Todavía no tiene uso.',
};
const DONDE_ITEM = { litio: 'El litium-max lo traen las naves de cucatrucas y hay un poco en asteroides de roca y lunas.', hierro: 'El hierro está bajo tierra.', polvora: 'La pólvora suele estar en lo profundo.', carbon: 'El carbón está bajo tierra, en los planetas.', hojas: 'Las hojas están bajo tierra, en los planetas con vida.', cristal: 'El cristal está en asteroides de cristal y en ruinas.',
  ramas: 'Las tablas salen de ramitas, árboles y naufragios.', cuerda: `La cuerda la hago con ${FIBRA_CUERDA} fibras.`, fibra: 'La fibra la hago con tablas o con hojas.', mineral: 'Sirven hierro, pólvora, carbón, hojas y cristal.' };
const mayus = t => t[0].toUpperCase() + t.slice(1);
const nombreItem = id => OBJETOS[id] ? OBJETOS[id].nombre : id.startsWith('pig:') ? PIGMENTOS.find(p => p.id === id.slice(4)).nombre : mayus(NOMBRE_ITEM[id] || id);
const limpio = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); // los nombres de los planos los escribe quien juega

// ============================================================
//  VISTAS: dibujar, tocar y moverse con teclado o mando
// ============================================================
const panelVista = $('panel-vista');
function abrirVista(quien, vista, foco) { abrirLista(quien, '', () => [], foco, vista); }
function pintarVista() {
  const h = lista.vista.html();
  if (h === lista.html || arrastre && arrastre.fantasma) return; // si nada cambió no se toca, para no cortar un toque a medias
  lista.html = h;
  const y = {};
  for (const e of panelVista.querySelectorAll('.desliza')) y[e.id] = e.scrollTop;
  $('panel').style.setProperty('--ancho', lista.vista.ancho());
  panelVista.innerHTML = h;
  for (const e of panelVista.querySelectorAll('.desliza')) e.scrollTop = y[e.id] || 0;
  marcarFoco();
}
const botonesVista = () => [...panelVista.querySelectorAll('[data-f]')];
function marcarFoco() {
  for (const b of botonesVista()) b.classList.toggle('foco', !!lista.teclas && b.dataset.f === lista.f);
}
function moverFoco(dx, dy) { // salta al botón más cercano en esa dirección
  const bs = botonesVista(), a = bs.find(b => b.dataset.f === lista.f);
  let mejor = null, dm = 1e9;
  if (!a) mejor = bs.find(b => !b.classList.contains('v-cab-b')) || bs[0];
  else {
    const c = b => { const r = b.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, [ax, ay] = c(a);
    for (const b of bs) {
      if (b === a) continue;
      const [bx, by] = c(b), l = (bx - ax) * dx + (by - ay) * dy, t = Math.abs((bx - ax) * dy) + Math.abs((by - ay) * dx);
      if (l > 2 && l + t * 2 < dm) { dm = l + t * 2; mejor = b; }
    }
  }
  lista.teclas = true;
  if (mejor) { lista.f = mejor.dataset.f; mejor.scrollIntoView({ block: 'nearest' }); SFX.bip(); }
  marcarFoco();
}
function tocarVista(id) {
  if (performance.now() - lista.t0 < 450) return; // el toque que abrió el panel no elige nada
  if (id === 'cerrar') { SFX.bip(); cerrarLista(); return; }
  if (id === 'volver') { lista.vista.volver(); return; }
  lista.vista.tocar(id);
  if (lista && lista.vista) pintarVista();
}
panelVista.addEventListener('click', e => {
  e.stopPropagation();
  const b = e.target.closest('[data-f]');
  if (!b || !lista || !lista.vista || performance.now() - finArrastre < 400 && b.classList.contains('cas')) return; // ese toque ya se atendió
  lista.teclas = false; lista.f = b.dataset.f;
  tocarVista(b.dataset.f);
});
const cabecera = (titulo, volver) => `<div class="v-cab">${volver ? '<button class="v-cab-b" data-f="volver" aria-label="Volver">◄</button>' : ''}<b>${titulo}</b><button class="v-cab-b" data-f="cerrar" aria-label="Cerrar">✕</button></div>`;
const casilla = (id, n, f, clase = '') => `<button class="cas ${clase}"${f ? ` data-f="${f}"` : ' tabindex="-1"'}${id ? ` aria-label="${limpio(nombreItem(id))}"` : ''}>${id ? htmlIcono(id) + (n === '' ? '' : `<b>${n}</b>`) : ''}</button>`;

// ============================================================
//  MOCHILA
// ============================================================
const COLUMNAS = 9, FILAS_MOCHILA = 3;
// todo lo que el michi lleva encima: objetos, tablas y cuerda, y los minerales sin entregar
function llevaEncima() {
  const r = {};
  for (const k in OBJETOS) { if (OBJETOS[k].material) continue; const n = OBJETOS[k].cant(); if (n > 0) r[k] = OBJETOS[k].sinCantidad ? '' : n; }
  if (!nave.descubierta && inv.fibra > 0) r.fibra = inv.fibra; // antes de conocer al Make-o-matic no hay dónde guardarla
  for (const k of ['ramas', 'cuerda', 'huevo']) if (inv[k] > 0) r[k] = inv[k];
  for (const k in MATERIALES) if (inv.bolsa[k] > 0) r[k] = inv.bolsa[k];
  return r;
}
function guardadoRobot() {
  const r = {};
  for (const k of [...Object.keys(MATERIALES), 'fibra', 'papel', 'madera', 'metal', 'vidrio']) if (inv[k] > 0) r[k] = inv[k];
  for (const p of PIGMENTOS) if (inv.pigmentos && inv.pigmentos[p.id] > 0) r['pig:' + p.id] = inv.pigmentos[p.id];
  return r;
}
// cada cosa conserva su casilla; lo nuevo va a la primera libre
function ordenarCasillas(tiene) {
  const c = (Array.isArray(inv.casillas) ? inv.casillas : []).map(k => k && k in tiene ? k : null);
  for (const k in tiene) if (!c.includes(k)) { const i = c.indexOf(null); if (i >= 0) c[i] = k; else c.push(k); }
  while (c.length > COLUMNAS * FILAS_MOCHILA && c.slice(-COLUMNAS).every(k => !k)) c.length -= COLUMNAS;
  while (c.length < COLUMNAS * FILAS_MOCHILA || c.length % COLUMNAS) c.push(null);
  return inv.casillas = c;
}
function infoItem(id, guardado) {
  if (!id) return `Toca un objeto para llevarlo en la mano. Arrástralo para cambiarlo de casilla.`;
  const o = OBJETOS[id], uso = USO_ITEM[id] || (o && o.imagen ? 'Lo construiste tú: se coloca donde quieras.' : '');
  let t = '';
  if (o && inv.sel === id && objetoAqui(id) && (o.material || COMIBLES.includes(id))) t = o.material ? `En la mano: se coloca con ${tecla('X')}. ${uso}` : MUNDO === 3 ? uso : `En la mano: toca ${tecla('X')} para comerlo, mantenlo para colocarlo.`;
  else if (guardado) t = uso || 'Lo usa el Make-o-matic para transmutar.';
  else if (o) t = !objetoAqui(id) ? `${uso} Aquí no se puede usar.` : inv.sel === id ? `En la mano: se usa con ${tecla('X')}. ${uso}` : uso;
  else if (id in MATERIALES) t = 'Se pierde si mueres: entrégalo al Make-o-matic.';
  else t = uso;
  return `<b>${limpio(nombreItem(id))}</b> ${t}`;
}
const vistaMochila = {
  ancho: () => 214,
  html() {
    const tiene = llevaEncima(), c = ordenarCasillas(tiene), g = nave.descubierta ? guardadoRobot() : null, ver = lista.ver || '';
    let h = cabecera('Mochila') + `<div class="desliza" id="v-mochila"><div class="rejilla">`;
    c.forEach((k, i) => { h += casilla(k, k ? tiene[k] : '', 'm' + i, (k ? 'mueve' : '') + (k && k === inv.sel ? ' mano' : '') + (k && ver === 'm' + i ? ' ver' : '') + (k && OBJETOS[k] && !objetoAqui(k) ? ' no' : '')); });
    h += '</div>';
    if (g) {
      const ks = Object.keys(g), n = Math.max(COLUMNAS, Math.ceil(ks.length / COLUMNAS) * COLUMNAS);
      h += '<div class="v-tit">Guardado en el Make-o-matic</div><div class="rejilla cofre">';
      for (let i = 0; i < n; i++) h += casilla(ks[i], ks[i] ? g[ks[i]] : '', ks[i] ? 'g:' + ks[i] : '', ver === 'g:' + ks[i] ? 'ver' : '');
      h += '</div>';
    }
    const guardado = ver.startsWith('g:'), id = guardado ? ver.slice(2) : ver ? c[+ver.slice(1)] : null;
    return h + `</div><div class="v-info">${infoItem(id, guardado)}</div>`;
  },
  tocar(f) {
    if (f.startsWith('g:')) { // un material guardado también se puede llevar en la mano para colocarlo
      const g = f.slice(2);
      if (OBJETOS[g] && inv.sel === g && lista.ver === f) { SFX.bip(); cerrarLista(); return; }
      lista.ver = f; if (OBJETOS[g] && objetoAqui(g)) inv.sel = g;
      SFX.bip(); return;
    }
    const k = inv.casillas[+f.slice(1)];
    if (k && inv.sel === k && lista.ver === f) { SFX.bip(); cerrarLista(); return; } // otro toque a lo que ya está en la mano: a jugar
    lista.ver = k ? f : '';
    if (!k) return;
    if (OBJETOS[k] && !objetoAqui(k)) { SFX.no(); return; }
    if (OBJETOS[k]) { inv.sel = k; lista.alCerrar = OBJETOS[k].alElegir; } // baldes y botellas: al cerrar se abre la vista para usarlos (liquidos.js)
    SFX.bip();
  },
  volver() { cerrarLista(); },
};
function abrirMochila() { abrirVista('mochila', vistaMochila, [gato.x, gato.y]); }

// ---------- arrastrar una cosa a otra casilla ----------
let arrastre = null, finArrastre = -1e9;
panelVista.addEventListener('pointerdown', e => {
  const b = e.target.closest('.cas.mueve');
  if (b && !arrastre) arrastre = { id: e.pointerId, de: +b.dataset.f.slice(1), x: e.clientX, y: e.clientY, b, fantasma: null };
});
addEventListener('pointermove', e => {
  if (!arrastre || e.pointerId !== arrastre.id) return;
  if (!arrastre.fantasma) {
    if (Math.hypot(e.clientX - arrastre.x, e.clientY - arrastre.y) < 8) return;
    arrastre.fantasma = arrastre.b.querySelector('img').cloneNode();
    arrastre.fantasma.className = 'fantasma';
    $('pantalla').appendChild(arrastre.fantasma);
    arrastre.b.classList.add('vacia');
  }
  const p = $('pantalla').getBoundingClientRect();
  arrastre.fantasma.style.left = e.clientX - p.left + 'px'; arrastre.fantasma.style.top = e.clientY - p.top + 'px';
});
function soltarArrastre(e) {
  if (!arrastre || e.pointerId !== arrastre.id) return;
  const { de, fantasma } = arrastre;
  arrastre = null;
  if (!fantasma) { // un toque: se atiende aquí, porque tras arrastrar el navegador a veces se come el 'click' siguiente
    if (e.type === 'pointerup' && lista && lista.vista === vistaMochila) { finArrastre = performance.now(); lista.teclas = false; tocarVista(lista.f = 'm' + de); }
    return;
  }
  fantasma.remove(); finArrastre = performance.now();
  if (!lista || lista.vista !== vistaMochila) return;
  const el = e.type === 'pointerup' && document.elementFromPoint(e.clientX, e.clientY), b = el && el.closest('.cas[data-f^="m"]');
  if (b) {
    const a = +b.dataset.f.slice(1), c = inv.casillas;
    [c[de], c[a]] = [c[a], c[de]];
    lista.ver = 'm' + a; SFX.viga();
  }
  lista.html = ''; pintarVista();
}
addEventListener('pointerup', soltarArrastre);
addEventListener('pointercancel', soltarArrastre);

// ============================================================
//  RECETAS DEL MAKE-O-MATIC
//  usa: materiales que gasta. a: lo que suma en inv (cant), o hacer(): efecto especial.
//  mision: es lo que toca ahora, se muestra siempre. serie: se puede hacer de a 10.
// ============================================================
const cuantoHay = k => k === 'mineral' ? mineralesGuardados() : inv[k] || 0;
const alcanza = (r, n = 1) => Object.keys(r.usa).every(k => cuantoHay(k) >= r.usa[k] * n);
const loQueFalta = r => Object.keys(r.usa).filter(k => cuantoHay(k) < r.usa[k]);
const textoFalta = r => loQueFalta(r).map(k => `${r.usa[k] - cuantoHay(k)} ${NOMBRE_ITEM[k]}`).join(' + ');
const llevaMaterial = (r, k) => k in r.usa || 'mineral' in r.usa && MINERALES_REPARAR.includes(k);
function recetas() {
  const rs = [], viaja = MUNDO === 2 || mapa.gps; // en el primer capítulo solo hace lo básico
  if (nave.rotaLibre) rs.push({ id: 'choque', n: 'Reparar la nave', ico: 'llave', usa: { mineral: 6 }, mision: true,
    hacer: () => { nave.reparada = 2; nave.rotaLibre = false; }, dice: '¡Transmuté los minerales y la nave quedó como nueva!' });
  else if (MUNDO !== 3 && nave.reparada === 0) rs.push({ id: 'casco', n: 'Reparar el casco', ico: 'llave', usa: { hierro: MUNDO === 2 ? 4 : 3 }, mision: true,
    hacer: () => { nave.reparada = 1; }, dice: MUNDO === 2 ? '¡Casco reparado! El motor necesita carbón para funcionar.' : '¡Casco reparado! Ahora falta el motor.' });
  else if (MUNDO !== 3 && nave.reparada === 1) rs.push({ id: 'motor', n: 'Reparar el motor', ico: 'llave', usa: MUNDO === 2 ? { carbon: 3, hierro: 2 } : { hierro: 3 }, mision: true,
    hacer: () => { nave.reparada = 2; }, dice: MUNDO === 2 && !mapa.gps ? '¡Motor reparado! Pero sin mapa nos perderíamos en el espacio: tráeme 50 HOJAS y construiré un GPS.' : nave.carga >= 100 ? '¡Motor reparado y batería llena!' : '¡Motor reparado! Esperemos a que cargue el panel solar.' });
  if (nave.sinAlas) rs.push({ id: 'alas', n: 'Alas nuevas', ico: 'ala', usa: { hierro: COSTE_ALAS }, mision: true, hacer: () => ponerAlas(), dice: '¡Alas nuevas, relucientes! La nave ya puede volar.' });
  if (MUNDO === 2 && !mapa.gps) rs.push({ id: 'gps', n: 'GPS para la nave', ico: 'mapa', usa: { hojas: 50 }, mision: true, hacer: () => estrenarGps() }); // (capitulo3.js)
  rs.push(viaja
    ? { id: 'andamio', n: 'Andamios', ico: 'andamio', a: 'andamios', cant: 2, usa: { ramas: 2, cuerda: 1 }, mano: true, serie: true }
    : { id: 'andamio', n: 'Andamios', ico: 'andamio', a: 'andamios', cant: 2, usa: { ramas: 3 }, mano: true, serie: true });
  rs.push({ id: 'viga', n: 'Vigas', ico: 'viga', a: 'vigas', cant: 2, usa: { hierro: 1 }, serie: true });
  rs.push({ id: 'bomba', n: 'Explosivo', ico: 'bomba', a: 'bombas', cant: 1, usa: { polvora: 1, hierro: 1 }, serie: true });
  rs.push({ id: 'cuerda', n: 'Cuerda', ico: 'cuerda', a: 'cuerda', cant: 1, usa: { fibra: FIBRA_CUERDA }, serie: true });
  rs.push({ id: 'fibra-tabla', n: 'Fibra de tablas', ico: 'fibra', a: 'fibra', cant: FIBRA_TABLA, usa: { ramas: 1 }, serie: true });
  if (viaja) {
    rs.push({ id: 'fibra-hoja', n: 'Fibra de hojas', ico: 'fibra', a: 'fibra', cant: FIBRA_HOJA, usa: { hojas: 1 }, serie: true });
    rs.push({ id: 'papel', n: 'Papel', ico: 'papel', a: 'papel', cant: 1, usa: { fibra: 2 }, serie: true });
  }
  if (viaja) {
    rs.push({ id: 'botella', n: 'Botellas', ico: 'botella', a: 'botella', cant: 2, usa: { cristal: 1 }, serie: true, mano: true }); // (liquidos.js)
    rs.push({ id: 'balde', n: 'Balde', ico: 'balde', a: 'balde', cant: 1, usa: { hierro: 3 }, mano: true });
  }
  if (viaja && mapa.vioLitio && !mapa.bateriaLitio) rs.push({ id: 'bateria', n: 'Batería de litium-max', ico: 'litio', usa: { litio: LITIO_BATERIA }, hacer: () => { mapa.bateriaLitio = true; }, // (cucanave.js)
    dice: '¡Batería de litium-max instalada! Cada carga rinde un 50 % más: volar y disparar gasta menos energía.' });
  if (MUNDO !== 3 && viaja) rs.push({ id: 'torreta', n: 'Torreta de regeneración', ico: 'torreta', a: 'torretas', cant: 1, usa: COSTE_TORRETA, mano: true,
    dice: `¡Torreta lista! Ponla con ${tecla('X')} en el planeta que quieras: estará como nuevo cada vez que vuelvas. Solo cabe una por planeta.` });
  if (mapa.construir) for (const [de, a] of [['ramas', 'madera'], ['hierro', 'metal'], ['cristal', 'vidrio']]) rs.push({ id: 'px-' + a, n: 'Píxeles de ' + a, ico: a, a, cant: 9, usa: { [de]: 1 }, serie: true });
  return rs;
}
function transmutar(r, veces) {
  if (!alcanza(r, veces)) {
    SFX.no();
    decirEnPanel(`Me falta: ${textoFalta(r)}. ` + loQueFalta(r).map(k => DONDE_ITEM[k] || '').join(' '));
    return;
  }
  for (const k in r.usa) for (let n = r.usa[k] * veces; n > 0; n--) inv[k === 'mineral' ? MINERALES_REPARAR.reduce((a, b) => (inv[b] || 0) > (inv[a] || 0) ? b : a) : k]--;
  if (r.a) { inv[r.a] = (inv[r.a] || 0) + r.cant * veces; if (r.mano) inv.sel = r.ico; }
  SFX.comprar();
  if (r.hacer) r.hacer();
  if (lista) decirEnPanel(r.dice || `¡Transmutación completa! +${r.cant * veces} ${r.n.toLowerCase()}. Ahora tienes ${inv[r.a]}.`);
  guardarPartida();
}

// ============================================================
//  MENÚ DEL MAKE-O-MATIC
// ============================================================
const MATERIALES_ROBOT = [...Object.keys(MATERIALES), 'ramas', 'cuerda', 'fibra', 'papel'];
function estadoDespegue() { // qué falta para despegar: etiqueta corta y explicación
  if (cucasABordo()) return ['¡cucatrucas a bordo!', '¡Hay cucatrucas en la nave! Primero hay que vencerlas.']; // (cucanave.js)
  if (ratasABordo()) return ['¡ratas a bordo!', '¡Hay ratas a bordo! Primero hay que echarlas.'];
  if (nave.sinAlas) return ['sin alas', `Sin alas la nave no puede volar. Tráeme ${COSTE_ALAS} de hierro y fabrico alas nuevas.`];
  if (nave.reparada < 2) return ['nave rota', nave.rotaLibre ? 'Primero hay que reparar la nave.' : 'Primero hay que reparar casco y motor.'];
  if (faltaMapa()) return ['falta el mapa', faltaMapa()];
  if (nave.carga < cargaMinima()) return [`batería ${Math.floor(nave.carga)} de ${cargaMinima()} %`, MUNDO === 3 ? `La nave no se mueve hasta tener ${CARGA_VARADO}% de batería.` : 'La batería solar aún no está llena. Sigue explorando mientras carga.'];
  return null;
}
function saludoRobot() {
  if (nave.sinAlas) return `Las ratas se llevaron el ala de la nave. Con ${COSTE_ALAS} de hierro fabrico alas nuevas.`;
  if (nave.rotaLibre) return 'La nave quedó destrozada por el choque. Tráeme 6 minerales de cualquier tipo y la reparo.';
  if (MUNDO === 3) return nave.carga < cargaMinima() ? `Panel solar desplegado. Con ${CARGA_VARADO}% de batería seguimos el viaje.` : '¡Ya tenemos energía! ¿Seguimos el viaje?';
  if (nave.reparada < 2) return MUNDO === 2 ? 'La nave quedó destrozada. Necesito hierro y carbón para repararla.' : '¡Bip bup! Tráeme hierro y lo transmuto en lo que necesites.';
  return nave.carga < 100 ? 'Nave reparada. El panel solar sigue cargando...' : '¡Todo listo, michi! ¿Qué hacemos?';
}
const htmlUsa = r => Object.keys(r.usa).map(k => `<span class="${cuantoHay(k) >= r.usa[k] ? 'hay' : 'falta'}">${htmlIcono(k, 12)}${cuantoHay(k)}/${r.usa[k]}</span>`).join('');
const vistaRobot = {
  ancho: () => lista.pagina ? 232 : 186,
  html() { return lista.pagina ? this.transmutar() : this.inicio(); },
  inicio() {
    const falta = estadoDespegue(), m = recetas().find(r => r.mision);
    const puerta = (f, ico, n, nota, clase) => `<button class="puerta ${clase || ''}" data-f="${f}">${htmlIcono(ico, 26)}<b>${n}</b><small>${nota}</small></button>`;
    return cabecera('Make-o-matic') + `<div class="v-habla">${limpio(lista.dicho)}</div><div class="puertas">`
      + puerta('mapa', 'mapa', 'Mapa', !mapa.gps ? 'aún sin GPS' : !mapa.listo ? '¡aprende a usarlo!' : mapa.destino ? 'destino: ' + limpio(nombreDe(mapa.destino)) : 'sin destino', mapa.gps ? '' : 'no')
      + puerta('despegar', 'cohete', 'Despegar', falta ? falta[0] : '¡todo listo!', falta ? 'no' : 'listo')
      + puerta('transmutar', 'caldero', 'Transmutar', 'tus materiales') + '</div>'
      + (m ? `<button class="v-mision" data-f="transmutar-mision">${htmlIcono(m.ico, 12)}<b>${m.n}</b><span class="usa">${htmlUsa(m)}</span></button>` : '');
  },
  transmutar() {
    const pres = lista.presentados, todas = recetas();
    const mats = MATERIALES_ROBOT.filter(k => inv[k] > 0 || pres.includes(k));
    let rs;
    if (!pres.length) rs = todas.filter(r => r.mision || alcanza(r));
    else {
      rs = todas.filter(r => pres.every(k => llevaMaterial(r, k)));
      if (!rs.length) rs = todas.filter(r => pres.some(k => llevaMaterial(r, k)));
    }
    const orden = r => (alcanza(r) ? 0 : 2) + (r.mision ? 0 : 1);
    rs = rs.sort((a, b) => orden(a) - orden(b));
    let h = cabecera('Transmutar', true) + `<div class="v-habla">${limpio(lista.dicho)}</div><div class="v-dos"><div class="desliza v-mats" id="v-mats"><div class="v-tit">Tus materiales</div><div class="rejilla tres">`;
    for (let i = 0; i < Math.max(12, Math.ceil(mats.length / 3) * 3); i++) { const k = mats[i]; h += casilla(k, k ? inv[k] || 0 : '', k ? 'p:' + k : '', k && pres.includes(k) ? 'mano' : ''); }
    h += `</div></div><div class="desliza v-recetas" id="v-recetas"><div class="v-tit">${pres.length ? 'Con ' + pres.map(k => NOMBRE_ITEM[k]).join(' y ') : 'Puedo hacer ahora'}</div>`;
    for (const r of rs) {
      const ok = alcanza(r);
      h += `<div class="receta ${ok ? 'si' : 'no'}"><button data-f="r:${r.id}"><span class="cas">${htmlIcono(r.ico)}${r.cant > 1 ? `<b>${r.cant}</b>` : ''}</span><span class="r-txt"><b>${r.n}</b><span class="usa">${htmlUsa(r)}</span>${ok ? '' : `<small>te falta: ${textoFalta(r)}</small>`}</span></button>${r.serie && alcanza(r, 10) ? `<button class="diez" data-f="x:${r.id}">×10</button>` : ''}</div>`;
    }
    if (!rs.length) h += `<div class="v-nada">${pres.length ? 'Todavía no conozco ninguna transmutación con eso.' : 'Con lo que hay no me alcanza para nada. Tráeme materiales.'}</div>`;
    return h + '</div></div>';
  },
  tocar(f) {
    const pres = lista.presentados;
    if (f === 'mapa') {
      if (mapa.gps) { cerrarLista(); abrirGps(); } else { SFX.no(); decirEnPanel('Todavía no tenemos GPS. Lo construiré más adelante, con muchas hojas.'); }
    } else if (f === 'despegar') {
      const falta = estadoDespegue();
      if (falta) { SFX.no(); decirEnPanel(falta[1]); } else { cerrarLista(); empezarDespegue(); }
    } else if (f.startsWith('transmutar')) {
      lista.pagina = 'transmutar'; lista.f = ''; SFX.bip();
      decirEnPanel('Preséntame uno o más materiales y te digo qué puedo hacer con ellos.');
    } else if (f.startsWith('p:')) {
      const k = f.slice(2), i = pres.indexOf(k);
      if (i >= 0) pres.splice(i, 1); else pres.push(k);
      SFX.bip();
      const rs = recetas().filter(r => pres.every(q => llevaMaterial(r, q))), n = rs.filter(r => alcanza(r)).length, con = pres.map(q => NOMBRE_ITEM[q]).join(' y ');
      decirEnPanel(!pres.length ? 'Preséntame uno o más materiales y te digo qué puedo hacer con ellos.'
        : !rs.length ? (pres.length > 1 ? `No sé juntar ${con}. Mira lo que hago con cada uno.` : `Con ${con} no sé transmutar nada. ${USO_ITEM[k] || ''}`)
        : n ? `¡Mmm, ${con}! Ya puedo hacer ${n === 1 ? 'una cosa' : n + ' cosas'}${rs.length > n ? '. Para lo demás me falta algo' : ''}.` : `Sé qué hacer con ${con}, pero me faltan materiales.`);
    } else {
      const r = recetas().find(q => q.id === f.slice(2));
      if (r) transmutar(r, f[0] === 'x' ? 10 : 1);
    }
  },
  volver() {
    if (!lista.pagina) { cerrarLista(); return; }
    lista.pagina = ''; lista.presentados = []; lista.f = ''; SFX.bip();
    decirEnPanel(saludoRobot());
  },
};
function abrirMakeomatic() {
  abrirVista('robot', vistaRobot, [robot.x, robot.y]);
  decirEnPanel(saludoRobot());
  ponerGatoAlLado(robot.x, robot.y);
}

if (window.AM) Object.defineProperties(window.AM, Object.getOwnPropertyDescriptors({ abrirMochila, abrirMakeomatic, recetas, imagenItem, OBJETOS }));
