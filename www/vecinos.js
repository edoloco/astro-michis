'use strict';
// ============================================================
//  LOS VECINOS DEL ASTEROIDE HOGAR (dibujos del usuario)
//  Constructo Cat vive en un planeta en construcción: enseña a construir y
//  regala tres planos. Picto-Miau vive en un planetita arcoíris: vende
//  pigmentos para teñir la madera.
// ============================================================
const DIBUJOS_VECINOS = {
  constructo: [{ a: '#d0c12a', b: '#1d2b53', c: '#008751', d: '#93825e', e: '#7f7663', f: '#3b3b3b', g: '#c2c3c7', h: '#7e2553' }, ['..aa.....', '.aaaa....', '.bcbb....', 'aaaaaa...', '.dedd....', '.fdfe....', '.dddd....', 'g........', 'g.dee....', 'hdddd....', 'h.deed...', '..ddd.e..', '..d.d..de']],
  picto: [{ a: '#008751', b: '#ffec27', c: '#ff77a8', d: '#7e2553', e: '#ff004d', f: '#ffa300', g: '#c2c3c7', h: '#5b6ee1', i: '#d9a066' }, ['...a..a...', '...aaaa...', '...abab...', '...caac.d.', '........d.', '...eee..d.', '...aafa.g.', 'a.ahhh.igi', 'aa.fff.iii', '...a.a..i.']],
  puesto: [{ a: '#8f563b', b: '#5f574f', c: '#6b3e26', d: '#ffffff', e: '#c2c3c7', f: '#008751', g: '#004027', h: '#ff004d', i: '#ffec27', j: '#29adff', k: '#000000', l: '#d9a066' }, ['aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa', 'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa', 'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa', 'aaaaaaaaaabaaaaabaaaaabaaaaaaaaaaaaaaaaaaa', '....cc....b.....b.....b...........cc......', '....cc..ddddd.ddddd.ddddd.........cc......', '....aa...ded...d.d...d.d..........ca......', '....aa...ded...d.d...d.d..........aa......', '....aa..ddedd.dd.dd.dd.dd.........aa......', '....aa..d.e.d.d...d.d...d.........aa......', '....aa..dfgfd.dhhhd.diiid.........aa......', '....aa..dfgfd.dhhhd.diiid.........aa......', '....aa..dfgfd.dhhhd.diiid.........aa......', '....aa..dfgfd.dhhhd.diiid.........aa......', '....aa..dfgfd.dhhhd.diiid..d.d.d.daa......', '....aa..dfgfd.dhhhd.diiid..j.h.i.kaa......', '....aa..dfffd.dhhhd.diiid..j.h.i.kaa......', '....aa..dfffd.dhhhd.diiid..j.h.i.kaa......', '....aa..dfffd.dhhhd.diiidlllllllllll......', '....aa...ddd...ddd...ddd.lllllllllll......', '....aa...................lllllllllll.....f', '.........................lllllllllll....ff', '.........................lllllllllll....f.']],
};
for (const k in DIBUJOS_VECINOS) {
  const [pal, filas] = DIBUJOS_VECINOS[k], cvs = document.createElement('canvas'), x = cvs.getContext('2d');
  cvs.width = filas[0].length; cvs.height = filas.length;
  filas.forEach((f, y) => [...f].forEach((ch, xx) => { if (ch === '.') return; x.fillStyle = pal[ch] === '#000000' ? CONTORNO : tonoMasParecido(...hexARgb(pal[ch])).hex; x.fillRect(xx, y, 1, 1); }));
  SPR[k] = cvs;
}
const QUIEN_VIVE = { construccion: 'constructo', arcoiris: 'picto' };
const vecinoAqui = () => MUNDO === 2 && terrenoDe ? QUIEN_VIVE[terrenoDe] : null;
const casaVecino = () => W / 2; // los dos viven en la parte de arriba de su planeta
function zonaVecino() { return vecinoAqui() ? [W / 2 - 60, W / 2 + 60] : null; } // ahí no aterriza la nave
function posVecino() { return [casaVecino() + (vecinoAqui() === 'picto' ? 30 : 0), superficie(-Math.PI / 2)[1]]; }
function cercaVecino() {
  const v = vecinoAqui();
  if (!v) return null;
  const [x, y] = posVecino();
  return Math.abs(difX(x, gato.x)) < 14 && Math.abs(y - gato.y) < 16 ? v : null;
}

// ---------- sus planetas ----------
function decorarVecino(L) {
  const C = h => rgb(h), arco = ['#dd3f40', '#e8932a', '#ffc845', '#62a644', '#5a94de', '#7f43ae'].map(C), blanco = C('#ebeae0'), junta = C('#46292b');
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = idx(x, y), t = T[i], prof = y - (CY - R);
    if (L.id === 'construccion') { // calle de asfalto con su línea blanca, y ladrillos por debajo
      if (t === PASTO && y > 0 && prof >= 1 && prof < 2 && x % 14 < 7) colExtra[i] = blanco;
      else if (t === TIERRA && prof < R * 0.4 && (y % 5 === 0 || (x + (Math.floor(y / 5) & 1) * 5) % 10 === 0)) colExtra[i] = junta;
    } else if (t === PASTO) colExtra[i] = arco[Math.floor(x / W * 48) % 6]; // franjas de colores
    else if (t === TIERRA) colExtra[i] = arco[Math.floor(prof / 9) % 6];
  }
  if (typeof arboles !== 'undefined') arboles = arboles.filter(a => Math.abs(a.x - W / 2) > 62);
}
function pintarVecinoLejos(L, x, m, r) {
  if (L.id === 'arcoiris') { ['#dd3f40', '#e8932a', '#ffc845', '#62a644', '#5a94de', '#7f43ae'].forEach((c, k) => { x.fillStyle = c; x.beginPath(); x.arc(m, m, r - k * 9, 0, Math.PI * 2); x.fill(); }); return; }
  x.fillStyle = '#46292b';
  for (let y = -r; y < r; y += 6) for (let xx = -r; xx < r; xx += 12) if (Math.hypot(xx, y) < r - 8) { x.fillRect(m + xx, m + y, 11, 1); x.fillRect(m + xx + ((y / 6) & 1 ? 6 : 0), m + y, 1, 6); }
  x.drawImage(obraConstructo(), m - 45, m - r - 58); // la grúa se ve desde el espacio
}

// la obra de Constructo Cat: grúa, muros de ladrillo a medio hacer, conos y cajas
let cvObra = null;
function obraConstructo() {
  if (cvObra) return cvObra;
  const w = 110, h = 60, c = document.createElement('canvas'), x = c.getContext('2d');
  c.width = w; c.height = h; cvObra = c;
  const p = (xx, yy, ww, hh, col) => { x.fillStyle = col; x.fillRect(xx, yy, ww, hh); }, met = RAMP.madera[1], met2 = RAMP.madera[0];
  // torre y pluma en celosía
  p(80, 12, 1, 48, met); p(87, 12, 1, 48, met2);
  for (let y = 12; y < 60; y += 8) { for (let k = 0; k < 7; k++) { p(80 + k, y + k, 1, 1, met2); p(87 - k, y + k, 1, 1, met); } p(80, y, 8, 1, met); }
  p(12, 8, 92, 1, met); p(16, 4, 66, 1, met2);
  for (let xx = 14; xx < 80; xx += 8) for (let k = 0; k < 4; k++) { p(xx + k, 8 - k, 1, 1, met); p(xx + 4 + k, 4 + k, 1, 1, met2); }
  for (let k = 0; k < 8; k++) { p(82 + k, k, 1, 1, met); p(82 - k * 2, k * 0.5, 2, 1, met2); p(90 + k, 1 + k, 1, 1, met); }
  p(80, 8, 8, 5, RAMP.oro[2]); p(81, 9, 3, 2, RAMP.azul[4]); p(98, 8, 6, 9, met2); // cabina y contrapeso
  // muros
  const muro = (x0, y0, ww, hh) => { for (let y = 0; y < hh; y++) for (let xx = 0; xx < ww; xx++) { const f = Math.floor(y / 3), j = y % 3 === 2 || (xx + (f & 1) * 3) % 6 === 5; p(x0 + xx, y0 + y, 1, 1, j ? RAMP.tierra[1] : RAMP.tierra[(xx * 7 + f * 5) % 11 === 0 ? 2 : 3]); } };
  muro(0, 48, 34, 12); muro(6, 39, 18, 9); muro(92, 48, 18, 12);
  // cajas y conos
  const caja = (a, b, s) => { p(a, b, s, s, RAMP.oro[2]); p(a, b, s, 1, RAMP.oro[3]); p(a + (s >> 1), b, 1, s, RAMP.oro[1]); p(a, b + s - 1, s, 1, RAMP.oro[1]); };
  caja(36, 53, 7); caja(43, 55, 5); caja(37, 47, 6);
  const cono = a => { p(a, 59, 7, 1, RAMP.rojo[2]); p(a + 1, 57, 5, 2, RAMP.rojo[3]); p(a + 2, 55, 3, 2, RAMP.hueso[5]); p(a + 2, 53, 3, 2, RAMP.rojo[3]); p(a + 3, 51, 1, 2, RAMP.rojo[4]); };
  cono(70); cono(102);
  return c;
}
// la pizarra blanca de Constructo Cat: planos, cuentas y posits; el fondo claro hace que él se note
let cvPizarra = null;
function pizarraConstructo() {
  if (cvPizarra) return cvPizarra;
  const w = 46, h = 30, c = document.createElement('canvas'), x = c.getContext('2d');
  c.width = w; c.height = h; cvPizarra = c;
  const p = (a, b, ww, hh, col) => { x.fillStyle = col; x.fillRect(a, b, ww, hh); }, tinta = RAMP.azul[2], lapiz = RAMP.hueso[2];
  p(5, 28, 2, 2, RAMP.gris[2]); p(39, 28, 2, 2, RAMP.gris[2]); // patas
  p(0, 0, w, 29, CONTORNO); p(1, 1, w - 2, 27, RAMP.piedra[2]); p(2, 2, w - 4, 25, RAMP.hueso[5]); // marco y blanco
  p(2, 26, w - 4, 1, RAMP.hueso[3]); p(1, 1, w - 2, 1, RAMP.piedra[4]);
  // a la izquierda, el plano de un refugio con su medida
  for (let k = 0; k < 6; k++) { p(9 - k, 5 + k, 1, 1, tinta); p(10 + k, 5 + k, 1, 1, tinta); }
  p(5, 11, 1, 7, tinta); p(14, 11, 1, 7, tinta); p(5, 18, 10, 1, tinta); p(10, 13, 1, 5, tinta); p(12, 13, 1, 5, tinta); p(10, 13, 3, 1, tinta); p(7, 13, 2, 2, RAMP.azul[4]);
  p(5, 20, 10, 1, RAMP.rojo[3]); p(5, 19, 1, 3, RAMP.rojo[3]); p(14, 19, 1, 3, RAMP.rojo[3]);
  // a la derecha, posits y anotaciones
  const nota = (a, b, col, som) => { p(a, b, 6, 6, col); p(a, b + 5, 6, 1, som); p(a + 1, b + 2, 4, 1, CONTORNO); p(a + 1, b + 4, 2, 1, CONTORNO); p(a + 2, b, 2, 1, RAMP.rojo[3]); };
  nota(31, 4, RAMP.oro[3], RAMP.oro[2]); nota(38, 5, RAMP.rosa[3], RAMP.rosa[2]); nota(37, 13, RAMP.hierba[4], RAMP.hierba[3]);
  p(31, 13, 5, 1, lapiz); p(31, 15, 4, 1, lapiz); p(31, 17, 5, 1, lapiz); p(31, 20, 1, 1, tinta); p(32, 21, 1, 1, tinta); p(33, 20, 1, 1, tinta); p(34, 19, 1, 1, tinta);
  return c;
}
function dibujarVecinos() {
  const v = vecinoAqui();
  if (!v) return;
  const [x, y] = posVecino(), resp = Math.sin(tiempo * 2.2 + 1) > 0.6 ? 1 : 0;
  if (v === 'constructo') {
    const x0 = Math.round(x - 55), y0 = y - 60, gx = Math.round(x0 + 40 + Math.sin(tiempo * 0.35) * 20), baja = Math.round(20 + Math.sin(tiempo * 0.5) * 9);
    ctx.drawImage(obraConstructo(), x0, y0);
    ctx.fillStyle = CONTORNO; ctx.fillRect(gx, y0 + 9, 1, baja); // el gancho va y viene con una caja
    ctx.fillStyle = RAMP.oro[2]; ctx.fillRect(gx - 1, y0 + 9 + baja, 3, 2); ctx.fillStyle = RAMP.oro[1]; ctx.fillRect(gx - 3, y0 + 11 + baja, 7, 5); ctx.fillStyle = RAMP.oro[3]; ctx.fillRect(gx - 3, y0 + 11 + baja, 7, 1);
    ctx.drawImage(pizarraConstructo(), Math.round(x) - 23, y - 30);
    ctx.drawImage(SPR.constructo, Math.round(x) - 4, y - 13 + resp);
  } else {
    ctx.drawImage(SPR.puesto, Math.round(casaVecino()) - 34, y - 23); // el puesto trae a Picto-Miau dibujado aparte
    ctx.drawImage(SPR.picto, Math.round(x) - 5, y - 10 + resp);
  }
}
// lo que se ve detrás: una ciudad entre la bruma o un arcoíris
let cvArco = null;
function dibujarFondoVecino(cual, horizonte, camX) {
  const z = camara.z;
  if (cual === 'arcoiris') {
    if (!cvArco) {
      cvArco = document.createElement('canvas'); cvArco.width = 240; cvArco.height = 120;
      const x = cvArco.getContext('2d'), cs = [RAMP.rojo[3], RAMP.oro[2], RAMP.oro[3], RAMP.hierba[3], RAMP.azul[3], RAMP.morado[4]];
      for (let yy = 0; yy < 120; yy++) for (let xx = 0; xx < 240; xx++) { const k = Math.floor((118 - Math.hypot(xx - 120, 120 - yy)) / 5); if (k >= 0 && k < 6) { x.fillStyle = cs[k]; x.fillRect(xx, yy, 1, 1); } }
    }
    ctx.globalAlpha = 0.75; ctx.drawImage(cvArco, Math.round(VW / 2 - 120 - (camX * 0.06) % 60), Math.round(horizonte - 116)); ctx.globalAlpha = 1;
    return;
  }
  for (let k = 0; k < 2; k++) {
    const par = [0.06, 0.14][k], paso = 34;
    for (let n = Math.floor(camX * z * par / paso) - 1; n * paso - camX * z * par < VW; n++) {
      const x = Math.round(n * paso - camX * z * par), h = 26 + Math.floor(hash2(n, k + 5) * (k ? 34 : 62)), w = 22 + Math.floor(hash2(n, k + 9) * 12), y = Math.round(horizonte - h);
      ctx.fillStyle = k ? '#a8958c' : '#cfb8a6'; ctx.fillRect(x, y, w, h + 4);
      ctx.fillStyle = k ? '#8f7d78' : '#bfa798';
      if (hash2(n, k + 2) > 0.4) for (let b = y + 4; b < horizonte - 3; b += 6) for (let a = x + 3; a < x + w - 3; a += 5) ctx.fillRect(a, b, 3, 3);
    }
  }
}

// ============================================================
//  CONSTRUCTO CAT
// ============================================================
// los tres planos de regalo, según los dibujos del usuario (la puerta mide lo mismo que el michi)
const PLANOS_REGALO = [
  { n: 'Ventana', w: 5, h: 7, d: 'MMMMM' + 'MVMVM' + 'MVMVM' + 'MMMMM' + 'MVMVM' + 'MVMVM' + 'MMMMM', suelto: false, dim: FRENTE, comp: '' },
  { n: 'Silla', w: 3, h: 4, d: 'a..' + 'a..' + 'aaa' + 'a.a', suelto: true, dim: DENTRO, comp: 'montable' },
  { n: 'Puerta', w: 5, h: 10, d: 'aaaaa' + 'ababa' + 'ababa' + 'ababa' + 'aaaaa' + 'aaaaa' + 'ababa' + 'ababa' + 'ababa' + 'aaaaa', suelto: false, dim: DENTRO, comp: 'cerradura' },
];
const REGALO_MADERA = 60;
function hablarVecino(v) { if (v === 'constructo') hablarConstructo(); else hablarPicto(); if (dlg) dlg.foco = posVecino(); }
function hablarConstructo() {
  if (mapa.construir) { conversarConstructo(); return; }
  decir([
    ['constructo', '¡Alto ahí! Casco obligatorio en la obra... Ah, tú ya traes uno. ¡Miau! Soy CONSTRUCTO CAT.'],
    ['constructo', 'Durante años los michis fuimos los reyes de la galaxia, por nuestra habilidad para construir herramientas y refugios.'],
    ['constructo', 'Pero con el tiempo los michis fueron olvidando ese don... Yo todavía lo guardo, y te lo voy a enseñar.'],
    ['constructo', 'Todo se construye píxel a píxel. Tu Make-o-matic hace los píxeles: 1 tabla da 9 de MADERA, 1 hierro da 9 de METAL y 1 cristal da 9 de VIDRIO.'],
    ['constructo', 'Las PAREDES tienen tres capas. FRENTE es la fachada; DENTRO, las paredes de los lados y el techo; ATRÁS, la pared del fondo.'],
    ['constructo', 'Nunca cierres un refugio por completo: deja un paso del porte de un michi. Para cerrarlo se usa una puerta.'],
    ['constructo', 'Los OBJETOS se dibujan una vez y quedan en un plano. Pueden ser sueltos, y caen al suelo, o anclados, y quedan fijos.'],
    ['constructo', 'Y cuidado: la madera se quema, y los disparos rompen la madera y el vidrio. El metal solo le teme a las explosiones.'],
    ['constructo', `Te regalo mis planos de una VENTANA, una SILLA y una PUERTA, y ${REGALO_MADERA} píxeles de madera para practicar. ¡Que los michis vuelvan a construir!`],
    ['constructo', `Para empezar, usa el botón azul CONSTRUIR${usaTactil ? '' : ' (o la tecla B)'}, arriba a la izquierda. Sirve en cualquier planeta o asteroide.`],
  ], () => {
    mapa.construir = true;
    mapa.planos = PLANOS_REGALO.map(p => Object.assign({}, p));
    inv.madera = (inv.madera || 0) + REGALO_MADERA;
    SFX.comprar(); guardarPartida();
    aviso('¡Aprendiste a construir!', 3);
  });
}
// después de la lección ya no hay menú: conversa ahí mismo, y se elige qué preguntarle
const SALUDOS_CONSTRUCTO = [
  '¿Cómo va esa obra, michi?',
  '¡Mira, un colega! Estaba corrigiendo estos planos en la pizarra.',
  'Mide dos veces, corta una. Y si te equivocas, ¡para eso está la goma de borrar!',
  'Un refugio sin puerta es una cueva con pretensiones.',
  'Algún día habrá michis construyendo en toda la galaxia, como antes.',
];
const TEMAS_CONSTRUCTO = [
  ['Paredes', 'Elige la capa DENTRO y dibuja las paredes y el techo con el lápiz. En ATRÁS, rellena el fondo con el cubo. En FRENTE, dibuja la fachada: desaparece cuando entras.'],
  ['Objetos', 'Dibújalo en la mesa y guárdalo como plano. MONTABLE es para sentarse, RECOSTABLE para camas, ESCALABLE para trepar, REPISA para guardar cosas y CERRADURA para puertas.'],
  ['Puertas', 'Abierta se ve de frente. Cerrada solo se ve su última línea de la derecha, que es la que tapa el paso. Con Voltear, esa línea queda a la izquierda.'],
  ['Escaleras', 'Dibuja un objeto y elige ESCALABLE: el michi sube y baja por él como en un andamio. Si es suelto, puedes apilar varios.'],
  ['Colores', 'Eso es arte de PICTO-MIAU. Vive en un planetita arcoíris, también cerca del asteroide hogar. Mira tu mapa.'],
  ['Recoger', null],
];
let nSaludo = -1;
function conversarConstructo(dice, tema = 0) {
  nSaludo = (nSaludo + 1) % SALUDOS_CONSTRUCTO.length;
  const recoger = `Mantén ${tecla('A')} junto a un objeto, un andamio o una viga y vuelve entero a tu mochila. Los objetos se ponen otra vez con ${tecla('X')}. ¡Ojo con las vigas que sujetan rocas!`;
  decir([['constructo', dice || SALUDOS_CONSTRUCTO[nSaludo]]], null, [
    ...TEMAS_CONSTRUCTO.map(([n, t], k) => ({ n, hacer: () => conversarConstructo(t || recoger, k) })),
    { n: 'Adiós', hacer: () => aviso('¡A construir, michi!', 1.5) },
  ], tema);
  dlg.foco = posVecino();
}

// ============================================================
//  PICTO-MIAU Y SU TIENDA DE PIGMENTOS
// ============================================================
const ORO_PIGMENTO = 3;
const NOMBRE_INSUMO = { pescado: 'pescado crudo', pezCocido: 'pez cocinado', hojas: 'hojas', catnip: 'catnip', hierro: 'hierro', cristal: 'cristal', carbon: 'carbón', polvora: 'pólvora', queso: 'queso', leche: 'botella de leche', huevo: 'huevo de cucatruca' };
function hablarPicto() {
  if (mapa.picto) { tiendaPicto(); return; }
  decir([
    ['picto', '¡Miau-ravilloso! ¡Una visita! Soy PICTO-MIAU, y aquí todo tiene color.'],
    ['picto', `Preparo pigmentos para teñir madera. Tú traes el material que da el color y ${ORO_PIGMENTO} de oro por mi arte.`],
    ['picto', `Cada bote alcanza para teñir ${PX_PIGMENTO} píxeles. El pescado crudo da un naranja intenso, y el cocinado uno parecido, pero más suave.`],
    ...(mapa.construir ? [] : [['picto', 'Primero necesitas algo que pintar: CONSTRUCTO CAT enseña a construir en su planeta, cerca del asteroide hogar.']]),
  ], () => { mapa.picto = true; guardarPartida(); tiendaPicto(); });
}
function tiendaPicto() {
  abrirLista('picto', `¿Qué color preparo hoy? Cada bote tiñe ${PX_PIGMENTO} píxeles de madera.`, () => [
    ...PIGMENTOS.map(p => {
      const [k, n] = Object.entries(p.cuesta)[0], tiene = (inv.pigmentos && inv.pigmentos[p.id]) || 0;
      return { n: p.nombre, color: p.hex, coste: `${n} ${NOMBRE_INSUMO[k]} + ${ORO_PIGMENTO} oro${tiene ? ` · te quedan ${tiene} px` : ''}`, ok: () => tengo(k) >= n && tengo('oro') >= ORO_PIGMENTO,
        motivo: () => tengo(k) < n ? `Para el ${p.nombre.toLowerCase()} tráeme ${n} de ${NOMBRE_INSUMO[k]}. Tienes ${tengo(k)}.` : `Me faltan ${ORO_PIGMENTO - tengo('oro')} de oro. ¡El arte también come!`,
        hacer: () => { gastar(k, n); gastar('oro', ORO_PIGMENTO); inv.pigmentos = inv.pigmentos || {}; inv.pigmentos[p.id] = ((inv.pigmentos[p.id]) || 0) + PX_PIGMENTO; SFX.comprar(); decirEnPanel(`¡Listo! Un bote de ${p.nombre.toLowerCase()}. Úsalo en Construir sobre la madera que ya armaste.`); guardarPartida(); } };
    }),
    { n: 'Salir', ok: () => true, hacer: () => cerrarLista() },
  ]);
  lista.foco = posVecino();
}

// ============================================================
//  MAKE-O-MATIC, MOCHILA Y EL PRIMER AVISO
// ============================================================
function opcionesPixeles(ops) {
  if (!mapa.construir) return;
  for (const [de, nombre, a] of [['ramas', 'tabla', 'madera'], ['hierro', 'hierro', 'metal'], ['cristal', 'cristal', 'vidrio']]) for (const n of [1, 10]) {
    ops.push({ n: `Hacer ${n * 9} píxeles de ${a}`, coste: `${n} ${nombre}${n > 1 && de === 'ramas' ? 's' : ''}`, ok: () => (inv[de] || 0) >= n, motivo: () => `Necesito ${n} de ${nombre}.`,
      hacer: () => { inv[de] -= n; inv[a] = (inv[a] || 0) + n * 9; SFX.comprar(); decirEnPanel(`¡${n * 9} píxeles de ${a}! Ya tienes ${inv[a]} para construir.`); } });
  }
}
function textoTienes(quien) {
  if (quien === 'constructo' || quien === 'construir') return `${tengo('madera')} madera · ${tengo('metal')} metal · ${tengo('vidrio')} vidrio`;
  if (quien === 'picto') return `${tengo('oro')} oro`;
  if (quien === 'robot') return `${inv.hierro} hierro · ${inv.polvora} pólvora` + (MUNDO === 2 ? ` · ${inv.carbon || 0} carbón · ${inv.hojas || 0} hojas · ${inv.fibra || 0} fibra · ${inv.papel || 0} papel` : '') + (mapa.construir ? ` · ${inv.ramas} tablas · ${inv.cristal || 0} cristal` : '');
  return '';
}
function htmlConstruccion(ico) {
  let h = '';
  for (const k of ['madera', 'metal', 'vidrio']) if (inv[k]) h += ico(k, inv[k], 'px de ' + k);
  for (const p of PIGMENTOS) if (inv.pigmentos && inv.pigmentos[p.id] > 0) h += `<span class="item"><span class="ico" style="background:${p.hex}"></span><b>${inv.pigmentos[p.id]}</b><small>${p.nombre.toLowerCase()}</small></span>`;
  return h;
}
// una sola vez: el Make-o-matic capta la señal de los vecinos y los marca en el mapa
let tVecinos = 0;
function avisoVecinos(dt) {
  if (mapa.avisoVecinos || !mapa.volvio || !nave.descubierta || estado !== 'juego' || !gato.vivo || MUNDO === 3) { tVecinos = 0; return false; }
  if ((tVecinos += dt) < 5) return false;
  mapa.avisoVecinos = true;
  for (const v of VECINOS) if (!mapa.vistos.includes(v.id)) mapa.vistos.push(v.id);
  guardarPartida();
  decir([
    ['robot', '¡Bip bup! Capto dos señales de michis muy cerca del asteroide hogar.'],
    ['robot', 'Una dice «se enseña a construir refugios» y la otra, «pigmentos de todos los colores». Las marqué en el mapa.'],
  ]);
  return true;
}
if (window.AM) Object.defineProperties(window.AM, Object.getOwnPropertyDescriptors({ get ed() { return ed; }, get muebles() { return muebles; }, get capas() { return capas; }, get fuegos() { return fuegos; }, get alfaFachada() { return alfaFachada; } }));
