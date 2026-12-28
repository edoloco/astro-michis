'use strict';
// ============================================================
//  ÁRBOLES FRUTALES
//  Limoneros, durazneros, manzanos y plataneros. Cada árbol se dibuja una
//  sola vez a partir de su semilla: no hay dos iguales.
//  Se derriban arañando la base (A), con el láser o quitándoles el suelo;
//  dan tablas y fruta. La fruta se come, tiñe (Picto-Miau) y a veces deja
//  una semilla, que se planta solo en tierra.
//  Guardado: mapa.arboles[lugar] = { c: cortados, f: fruta sacada, p: plantados };
//  mapa.reloj son los segundos jugados: con él crecen los árboles y la fruta,
//  aunque el michi esté en otro planeta.
// ============================================================
const CRECER = 300;        // segundos desde la semilla hasta el árbol adulto
const BROTE = 0.12;        // hasta aquí es un brote: no se araña ni da nada
const OTRA_FRUTA = 60;     // segundos que tarda en salir cada fruta nueva
const PROB_SEMILLA = 0.35; // al comer una fruta
const ACOSTADO = 1.2;      // ángulo en que la copa ya toca el suelo
const DANIO_LASER = 3;     // un arañazo quita 1
const ESPECIES = {
  limon: { fruta: 'Limón', plural: 'limones', arbol: 'limonero', vit: 10, frase: '¡Uy, qué ácido! Pero refresca.', tinte: ['Amarillo limón', '#ffec94'],
    alto: [36, 44], hojas: ['#16302e', '#16302e', '#23503a', '#3a7a3e', '#62a644', '#9bcc50'], tronco: 'arena', flor: RAMP.hueso[5] },
  durazno: { fruta: 'Durazno', plural: 'duraznos', arbol: 'duraznero', vit: 20, frase: '¡Durazno jugoso y peludito, como un michi!', tinte: ['Durazno', '#ffb18c'],
    alto: [40, 50], hojas: ['#16302e', '#23503a', '#62a644', '#62a644', '#9bcc50', '#d6ee86'], tronco: 'madera', flor: RAMP.rosa[3] },
  manzana: { fruta: 'Manzana', plural: 'manzanas', arbol: 'manzano', vit: 20, frase: '¡Crunch! Manzana crujiente.', tinte: ['Rojo manzana', '#dd3f40'],
    alto: [48, 60], hojas: RAMP.hierba, tronco: 'tierra', flor: RAMP.rosa[4] },
  platano: { fruta: 'Plátano', plural: 'plátanos', arbol: 'platanero', vit: 30, frase: '¡Plátano! Pura energía.', tinte: ['Crema plátano', '#f7e5a9'],
    alto: [44, 56], hojas: RAMP.hierba, tronco: 'hierba' },
};
const claveSemilla = e => 'sem_' + e;
// qué árboles crecen en cada clima
const ARBOLES_DE = { jungla: ['platano', 'limon', 'platano', 'durazno', 'manzana'], pantano: ['platano', 'manzana', 'limon'], tundra: ['manzana', 'durazno'], ruinas: ['limon', 'durazno'] };

// ---------- la fruta y las semillas en la mano, la mochila, las repisas y la tienda de Picto-Miau ----------
const DIBUJO_FRUTA = {
  limon: { chico: ['.43', '453', '33.', '.2.'], cosa: [['oro', 'hierba'], ['...kk.', '.kkCk.', 'k454k.', 'k5443k', 'k4433k', '.k33k.', '..kk..']],
    item: [['oro', 'hierba'], ['.......kk...', '......kCDk..', '...kkkkCk...', '..k44443kk..', '.k4554443k..', '.k45444433k.', 'k444444433k.', 'k44444433k..', 'k34444333k..', '.k333333k...', '..kkkkkk....']] },
  durazno: { chico: ['.3.', '332', '321', '.1.'], cosa: [['piel', 'hierba', 'rosa'], ['..kkk.', '.kCDk.', 'k33c3k', 'k3cc2k', 'k3c22k', '.kkkk.']],
    item: [['piel', 'hierba', 'rosa'], ['.....kkkk...', '.....kDCDk..', '..kkkkCkk...', '.k3433c33k..', 'k34333c332k.', 'k43333c322k.', 'k3333cc322k.', 'k333cc3222k.', '.k3cc3222k..', '..k32222k...', '...kkkkk....']] },
  manzana: { chico: ['.3.', '433', '332', '.1.'], cosa: [['rojo', 'hierba'], ['...kk.', '.kkDk.', 'k433k.', 'k4333k', 'k3332k', '.k22k.', '..kk..']],
    item: [['rojo', 'hierba', 'madera'], ['.....kkkk...', '....kbkDDk..', '..kkkbkkk...', '.k443b333k..', 'k44433333kk.', 'k453333332k.', 'k443333332k.', 'k333333322k.', '.k33333322k.', '.k3332222k..', '..kkkkkkk...']] },
  platano: { chico: ['33.', '443', '.23'], cosa: [['oro', 'madera'], ['.kk....', 'kBk....', 'k43k...', 'k443kk.', '.k3443k', '..kkkk.']],
    item: [['oro', 'madera'], ['..kk........', '.kBAk.......', '.k43kk......', 'k4333k......', 'k44333k.....', 'k444333kk...', '.k444333kkk.', '.k54443333Ak', '..k5444433k.', '...kk4433k..', '.....kkkk...']] },
};
const inventarioFrutas = () => { const r = {}; for (const k of COMIBLES) r[k] = 0; for (const e in ESPECIES) { r[e] = 0; r[claveSemilla(e)] = 0; } return r; }; // para una partida nueva o una guardada antes de que hubiera fruta
{
  const rampaSemilla = { limon: ['hueso', 'hierba'], durazno: ['madera', 'hierba'], manzana: ['tierra', 'hierba'], platano: ['gris', 'hierba'] };
  for (const e in ESPECIES) {
    const E = ESPECIES[e], D = DIBUJO_FRUTA[e], s = claveSemilla(e), rs = rampaSemilla[e];
    DIBUJO_COSA[e] = D.cosa; DIBUJO_ITEM[e] = D.item;
    SPR[e] = dibujarItem(D.cosa[0], D.cosa[1]); SPR['chico_' + e] = dibujarItem(D.cosa[0], D.chico);
    COSAS_REPISA[e] = [e, E.fruta];
    COMIDAS[e] = { nombre: E.fruta.toLowerCase(), vit: E.vit, frase: E.frase };
    COMIBLES.push(e);
    NOMBRE_INSUMO[e] = E.plural;
    USO_ITEM[e] = `Se come: +${E.vit} de hambre, y a veces deja una semilla. Picto-Miau hace pigmento con ella.`;
    const comer = () => comerDeLaMano(e);
    OBJETOS[e] = { nombre: E.fruta, cant: () => inv[e] || 0, usar: () => { if (MUNDO === 3) comer(); else usoLargo = { k: e, t: 0, comer }; } }; // un toque la come; mantenido la coloca (materiales.js)
    DIBUJO_COSA[s] = [rs, ['.kDk', 'k4Dk', 'k33k', '.kk.']];
    DIBUJO_ITEM[s] = [rs, ['.....kk.....', '...kkEDk....', '..kEDkDk....', '..kkkCkkk...', '....kCkEDk..', '...kkCDDk...', '..k44Ck3k...', '.k454333k...', '.k443333k...', '.k433332k...', '..k3322k....', '...kkkk.....']];
    USO_ITEM[s] = `Se planta en tierra y crece un ${E.arbol}.`;
    OBJETOS[s] = { nombre: 'Semilla de ' + E.fruta.toLowerCase(), cant: () => inv[s] || 0, usar: () => plantarSemilla(e), aqui: () => MUNDO !== 3 };
    PIGMENTOS.push({ id: e, nombre: E.tinte[0], hex: E.tinte[1], cuesta: { [e]: 3 } }); // siempre al final: lo ya pintado guarda el número del color
    if (inv[e] === undefined) { inv[e] = 0; inv[s] = 0; }
  }
}
function semillaAlComer(k) { // la llama comerDeLaMano (juego.js)
  if (!ESPECIES[k] || Math.random() >= PROB_SEMILLA) return '';
  inv[claveSemilla(k)] = (inv[claveSemilla(k)] || 0) + 1;
  setTimeout(() => SFX.guardar(), 250);
  return ` ¡Y quedó una semilla de ${ESPECIES[k].fruta.toLowerCase()}!`;
}

// ============================================================
//  DIBUJO: cada árbol sale de su semilla
// ============================================================
const LADO_ARBOL = 92, BASE_ARBOL = 46; // lienzo cuadrado; la base del tronco queda en (BASE_ARBOL, LADO_ARBOL - 1)
// tam: 0.2 a 1. Devuelve { cv, frutos: [[dx, dy]], eje: dy -> [dx, radio], alto, tronco }, medido desde la base
function crecerArbol(especie, semilla, tam) {
  const E = ESPECIES[especie], rng = mulberry32(semilla), az = (a, b) => a + rng() * (b - a), n = LADO_ARBOL;
  const g = new Array(n * n).fill(null), madera = RAMP[E.tronco];
  const px = (x, y, c) => { x = Math.floor(x); y = Math.floor(y); if (x >= 0 && y >= 0 && x < n && y < n) g[y * n + x] = c; };
  const X0 = BASE_ARBOL, Y0 = n - 1, alto = az(E.alto[0], E.alto[1]) * tam, lado = rng() < 0.5 ? -1 : 1, ruidoH = Math.floor(rng() * 5000);
  const inclina = az(-0.12, 0.12) * alto, panza = az(-0.1, 0.1) * alto;
  const grueso = { limon: az(1.5, 2.1), durazno: az(1.7, 2.4), manzana: az(2.4, 3.4), platano: az(2, 2.8) }[especie] * (0.35 + 0.65 * tam);
  const altoTronco = alto * { limon: 0.42, durazno: 0.34, manzana: 0.42, platano: 0.66 }[especie];
  // el eje del tronco a la altura h (0 en el suelo): corrido hacia un lado y con una panza
  const eje = h => { const t = clamp(h / altoTronco, 0, 1); return [inclina * t * t + panza * Math.sin(t * Math.PI), grueso * (1 - 0.35 * t) + (h < 3 * tam ? (3 * tam - h) * 0.45 : 0)]; };
  const corteza = (x, y, u) => { // u: de -1 (izquierda, con luz) a 1 (sombra)
    const veta = hash2(Math.floor(x) + ruidoH, Math.floor(y) >> 1);
    return madera[clamp(Math.round(2.6 - u * 1.4 + (veta - 0.5) * 1.6), 1, 4)];
  };
  const palo = (x0, y0, x1, y1, r0, r1) => { // una rama
    const pasos = Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 2) || 1;
    for (let k = 0; k <= pasos; k++) { const t = k / pasos, x = lerp(x0, x1, t), y = lerp(y0, y1, t) - Math.sin(t * Math.PI) * 1.2, r = lerp(r0, r1, t); for (let d = -r; d <= r; d += 0.5) px(x + d, y, corteza(x + d, y, d / (r + 0.01))); }
  };
  const punta = [X0 + eje(altoTronco)[0], Y0 - altoTronco], frutos = [];

  if (especie === 'platano') {
    // hojas largas que se arquean desde la punta; las de atrás, más oscuras
    const cant = Math.max(4, Math.round(az(6, 9) * (0.5 + 0.5 * tam))), hojas = [];
    for (let k = 0; k < cant; k++) hojas.push({ a: -Math.PI * (0.04 + 0.92 * (k + az(0.2, 0.8)) / cant), largo: az(21, 29) * tam, cae: az(0.7, 1.25), z: rng() });
    hojas.sort((a, b) => a.z - b.z);
    const hoja = (q, tono) => {
      let x = punta[0], y = punta[1], vx = Math.cos(q.a), vy = Math.sin(q.a);
      const pasos = Math.ceil(q.largo * 1.6);
      for (let k = 0; k <= pasos; k++) {
        const t = k / pasos, r = (0.6 + 2.5 * Math.pow(Math.sin(Math.PI * Math.min(1, 0.12 + t * 0.88)), 0.7)) * (0.35 + 0.65 * tam), l = Math.hypot(vx, vy);
        const nx = -vy / l, ny = vx / l, rota = hash2(k + ruidoH, Math.floor(q.z * 99)) > 0.8 && t > 0.25; // hojas rasgadas por el viento
        for (let d = -r; d <= r; d += 0.4) {
          if (rota && Math.abs(d) > r * 0.45) continue;
          const arriba = d * ny < 0; // el lado de la hoja que mira al cielo
          px(x + nx * d, y + ny * d, E.hojas[clamp((Math.abs(d) < 0.45 ? 4 : !arriba && Math.abs(d) > r - 0.8 ? 0 : arriba ? 3 : 2) + tono + (vy < -0.3 ? 1 : 0) - (t > 0.85 ? 1 : 0), 0, 5)]);
        }
        x += vx / 1.6; y += vy / 1.6; vy += q.cae * 1.7 / pasos; // se dobla por su peso
      }
    };
    const mitad = Math.floor(cant / 2);
    hojas.slice(0, mitad).forEach(q => hoja(q, -1));
    for (let h = 0; h <= altoTronco; h += 0.5) { // tronco de vainas, con anillos
      const [dx, r] = eje(h), y = Y0 - h, anillo = Math.floor(h + ruidoH) % 6 === 0;
      for (let d = -r; d <= r; d += 0.5) px(X0 + dx + d, y, d > r - 0.8 ? RAMP.tierra[2] : anillo ? RAMP.tierra[3] : madera[clamp(Math.round(3.6 - d / r * 1.2 + (hash2(Math.floor(X0 + dx + d) + ruidoH, Math.floor(y) >> 2) - 0.5)), 2, 5)]);
    }
    hojas.slice(mitad).forEach(q => hoja(q, 0));
    if (tam > 0.6) { // el racimo cuelga de un tallo, con su flor morada en la punta
      const bx = punta[0] + lado * (grueso + 2.5), by = punta[1] + 2;
      for (let k = 0; k < 13 * tam; k++) px(bx + (k < 2 ? -lado : 0), by + k - 1, RAMP.hierba[2]);
      for (const [dx, dy, c] of [[0, 0, 4], [-1, 1, 4], [0, 1, 4], [1, 1, 3], [-1, 2, 3], [0, 2, 3], [1, 2, 3], [0, 3, 3]]) px(bx + dx, by + 12 * tam + dy, RAMP.morado[c]);
      for (const [dx, dy] of [[-2, 1], [2, 2], [-2, 5], [2, 6], [-2, 9], [1, 10]]) frutos.push([bx + dx - X0, by + dy * tam - Y0]);
    }
  } else {
    // copa: bolas de follaje en la punta de cada rama
    const bolas = [], copa = alto - altoTronco, cy = Y0 - altoTronco - copa * 0.45;
    if (especie === 'limon') { // redonda y apretada
      const rr = copa * az(0.44, 0.52);
      bolas.push([punta[0], cy, rr * az(0.95, 1.15), rr]);
      for (let k = 0, m = 5 + Math.floor(rng() * 3); k < m; k++) { const a = az(0, 7) + k; bolas.push([punta[0] + Math.cos(a) * rr * 0.75, cy + Math.sin(a) * rr * 0.6, rr * az(0.4, 0.62), rr * az(0.36, 0.5)]); }
    } else if (especie === 'durazno') { // abierta como un florero: varias ramas, cada una con su copa
      const m = 3 + Math.floor(rng() * 2);
      for (let k = 0; k < m; k++) {
        const u = (k + 0.5) / m * 2 - 1 + az(-0.12, 0.12), rr = copa * az(0.27, 0.36), x = punta[0] + u * copa * 0.72, y = Y0 - altoTronco - copa * (0.72 - u * u * az(0.25, 0.45));
        palo(punta[0], punta[1] + 2, x, y + rr * 0.3, grueso * 0.7, 0.6);
        bolas.push([x, y, rr * 1.25, rr * 0.85], [x + az(-0.7, 0.7) * rr, y - rr * az(0.2, 0.5), rr * 0.85, rr * 0.65]);
      }
    } else { // manzano: ancha, en pisos
      const rr = copa * az(0.46, 0.54), m = 6 + Math.floor(rng() * 3);
      bolas.push([punta[0], cy, rr * 1.15, rr * 0.95]);
      for (let k = 0; k < m; k++) { const a = k / m * Math.PI * 2 + az(-0.35, 0.35); bolas.push([punta[0] + Math.cos(a) * rr * 1.05, cy + Math.sin(a) * rr * 0.62, rr * az(0.42, 0.62), rr * az(0.36, 0.5)]); }
      for (const u of [-1, 1]) palo(punta[0], punta[1] + 4 * tam, punta[0] + u * rr * 0.9, cy + rr * 0.5, grueso * 0.6, 0.7);
    }
    for (let h = 0; h <= altoTronco + 2; h += 0.5) { const [dx, r] = eje(h), y = Y0 - h; for (let d = -r; d <= r; d += 0.5) px(X0 + dx + d, y, corteza(X0 + dx + d, y, d / r)); }
    if (especie === 'manzana' && tam > 0.6 && rng() < 0.45) { const h = altoTronco * az(0.35, 0.6), dx = eje(h)[0]; for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 1], [0, 2]]) px(X0 + dx + a - 0.5, Y0 - h + b, madera[0]); } // un hueco en el tronco
    bolas.sort((a, b) => a[1] - b[1]);
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    for (const [x, y, a, b] of bolas) { x0 = Math.min(x0, x - a); x1 = Math.max(x1, x + a); y0 = Math.min(y0, y - b); y1 = Math.max(y1, y + b); }
    const enCopa = [];
    for (let y = Math.max(0, Math.floor(y0) - 1); y <= Math.min(n - 1, y1 + 1); y++) for (let x = Math.max(0, Math.floor(x0) - 1); x <= Math.min(n - 1, x1 + 1); x++) {
      const diente = (hash2((x + ruidoH) >> 1, y >> 1) - 0.5) * 0.42;
      let luz = null;
      for (const [bx, by, a, b] of bolas) { const u = (x - bx) / a, v = (y - by) / b, d = u * u + v * v; if (d < 1 + diente) luz = -u * 0.55 - v * 1.05 - (d > 0.72 && v > 0 ? 0.5 : 0); }
      if (luz === null) continue;
      const general = -((y - y0) / (y1 - y0) - 0.5) * 1.3 - ((x - x0) / (x1 - x0) - 0.5) * 0.7, mata = hash2(((x + ((y * 3) & 3)) >> 1) + ruidoH, y >> 1);
      px(x, y, E.hojas[clamp(Math.round(2.5 + luz * 1.05 + general + (mata - 0.5) * 1.5), 1, 5)]);
      enCopa.push([x, y]);
    }
    const dentroCopa = (x, y) => bolas.some(([bx, by, a, b]) => ((x - bx) / a) ** 2 + ((y - by) / b) ** 2 < 0.8);
    if (tam > 0.75) {
      for (let k = 0, f = Math.floor(az(2, 9)); k < f; k++) { const [x, y] = enCopa[Math.floor(rng() * enCopa.length)]; px(x, y, E.flor); if (rng() < 0.5) px(x + 1, y, E.flor); }
      const cuantos = 4 + Math.floor(rng() * 4);
      for (let k = 0; k < 200 && frutos.length < cuantos; k++) {
        const x = az(x0, x1), y = az(lerp(y0, y1, 0.3), y1);
        if (dentroCopa(x, y) && frutos.every(q => Math.hypot(q[0] + X0 - x, q[1] + Y0 - y) > 6)) frutos.push([x - X0, y - Y0]);
      }
    }
  }
  // contorno: el borde de la silueta en el tono más oscuro de su material
  const cv = document.createElement('canvas'); cv.width = cv.height = n;
  const c = cv.getContext('2d'), esHoja = new Set(E.hojas);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    let col = g[y * n + x];
    if (!col) {
      for (const [a, b] of [[0, -1], [-1, 0], [1, 0], [0, 1]]) { const q = x + a >= 0 && x + a < n && y + b >= 0 && y + b < n && g[(y + b) * n + x + a]; if (q) { col = esHoja.has(q) ? E.hojas[0] : madera[0]; break; } }
      if (!col) continue;
    }
    c.fillStyle = col; c.fillRect(x, y, 1, 1);
  }
  return { cv, frutos, eje, alto, tronco: altoTronco };
}
const cvTocon = {};
function imagenTocon(a) { // lo que queda en el suelo: la base del tronco cortada
  const r = Math.max(2, Math.round(dibujoArbol(a).eje(3)[1])), k = a.e + r;
  if (cvTocon[k]) return cvTocon[k];
  const m = RAMP[ESPECIES[a.e].tronco], w = r * 2 + 5, h = 5, cv = document.createElement('canvas'), x = cv.getContext('2d');
  cv.width = w; cv.height = h;
  for (let y = 0; y < h; y++) for (let i = 0; i < w; i++) {
    const d = i - (w - 1) / 2, an = r + (y === h - 1 ? 2 : y === h - 2 ? 1 : 0);
    if (Math.abs(d) > an) continue;
    x.fillStyle = Math.abs(d) === an ? m[0] : y === 0 ? RAMP.arena[4] : y === 1 ? (Math.abs(d) < r * 0.4 ? RAMP.arena[2] : RAMP.arena[3]) : m[clamp(Math.round(2.6 - d / r * 1.3), 1, 4)];
    x.fillRect(i, y, 1, 1);
  }
  return cvTocon[k] = cv;
}
const cvBrote = dibujarItem(['hierba'], ['.44.5.', '35443.', '..3344', '..2...', '..2...']);

// ============================================================
//  LOS ÁRBOLES DEL LUGAR CARGADO
//  { x, y, e: especie, s: semilla del dibujo, id, nac: cuándo se plantó (o null), f0: reloj de la fruta, cortado }
// ============================================================
let arbolesDe = null, caidos = [], juntado = {}, juntadoT = 0, tArboles = 0, tAranar = 0;
const relojMundo = () => mapa.reloj || 0;
function relojArboles(dt) { if (estado !== 'portada' && estado !== 'gps') mapa.reloj = relojMundo() + dt; }
const crecido = a => a.nac === null ? 1 : clamp((relojMundo() - a.nac) / CRECER, 0, 1);
const esBrote = a => crecido(a) < BROTE;
const vidaArbol = a => a.e === 'platano' ? Math.round(3 + 5 * crecido(a)) : Math.round(3 + 7 * crecido(a));
function dibujoArbol(a) { // crece de a poco: diez tamaños entre el brote y el adulto
  const t = 0.2 + 0.8 * Math.floor((crecido(a) - BROTE) / (1 - BROTE) * 10) / 10, tam = clamp(t, 0.2, 1);
  if (!a.dib || a.tam !== tam) { a.dib = crecerArbol(a.e, a.s, tam); a.tam = tam; if (!a.orden) a.orden = []; a.orden = a.dib.frutos.map((_, k) => k); }
  return a.dib;
}
function frutasDe(a) { // cuántas tiene ahora
  if (a.cortado || a.cae || crecido(a) < 1) return 0;
  const max = dibujoArbol(a).frutos.length;
  return clamp(Math.floor((relojMundo() - a.f0) / OTRA_FRUTA), 0, max);
}
function soltarFruta(a, k) { // cae la fruta número k de las que se ven
  const n = frutasDe(a);
  if (!n) return false;
  if (k === undefined) k = Math.floor(Math.random() * n);
  const [dx, dy] = dibujoArbol(a).frutos[a.orden[k]];
  a.orden.push(...a.orden.splice(k, 1)); // la que falta es siempre la última en volver a salir
  a.f0 = Math.max(a.f0, relojMundo() - a.dib.frutos.length * OTRA_FRUTA) + OTRA_FRUTA;
  soltarCosa(a.e, a.x + dx, a.y + dy, (Math.random() - 0.5) * 16, -8);
  return true;
}

// ---------- guardar y volver ----------
function restaurarArboles(id) { // el lugar recién generado trae sus árboles; aquí reciben especie y lo que les pasó
  arbolesDe = id; caidos = [];
  if (MUNDO === 1) arboles = [];
  const L = typeof LUGARES !== 'undefined' && LUGARES[id], lista0 = ARBOLES_DE[L && L.tipo] || ['manzana', 'limon', 'durazno', 'platano'];
  let base = 0; for (const ch of id) base = (base * 31 + ch.charCodeAt(0)) | 0;
  arboles.forEach((a, k) => { const c = Math.round(a.x); Object.assign(a, { id: c, e: lista0[k % lista0.length], s: Math.floor(hash2(c, base) * 1e9), nac: null, f0: -1e9, cortado: false, hp: null }); });
  if (!mapa.arboles) mapa.arboles = {};
  const g = mapa.arboles[id], tor = torretaDe(id);
  if (g) {
    if (tor && tor.activa) { g.c = []; g.f = {}; } // la torreta hace volver los del planeta; los plantados se quedan como estaban
    for (const a of arboles) { if (g.c.includes(a.id)) a.cortado = true; if (g.f[a.id] !== undefined) a.f0 = g.f[a.id]; }
    for (const [x, y, e, s, nac, f0, cortado] of g.p) if (ESPECIES[e]) arboles.push({ x, y, e, s, nac, f0, cortado: !!cortado, hp: null, id: null });
  }
  arboles = arboles.filter(a => conSuelo(a) && !(a.cortado && arboles.some(o => o !== a && !o.cortado && Math.abs(difX(o.x, a.x)) < 6)));
}
function guardarArboles() {
  if (!arbolesDe || arbolesDe !== terrenoDe) return;
  const g = mapa.arboles[arbolesDe] = { c: [], f: {}, p: [] };
  for (const a of arboles) {
    const fuera = a.cortado || !!a.cae;
    if (a.id === null) g.p.push([a.x, a.y, a.e, a.s, Math.round(a.nac), Math.round(a.f0), fuera ? 1 : 0]);
    else { if (fuera) g.c.push(a.id); if (a.f0 > -1e8) g.f[a.id] = Math.round(a.f0); }
  }
  if (!g.c.length && !g.p.length && !Object.keys(g.f).length) delete mapa.arboles[arbolesDe];
}

// ---------- plantar ----------
const esTierra = t => t === TIERRA || t === PASTO || (MUNDO === 1 && t === CORTEZA); // en el asteroide hogar la corteza también es tierra
function conSuelo(a) { for (let x = -2; x <= 2; x++) for (let y = 0; y <= 3; y++) if (solidoGato(tipo(Math.floor(a.x) + x, Math.floor(a.y) + y))) return true; return false; }
function plantarSemilla(e) {
  const s = claveSemilla(e), x = Math.floor(gato.x), no = t => { SFX.no(); aviso(t, 2.5); };
  if (!(inv[s] > 0) || MUNDO === 3 || !PLANO) return;
  let y = Math.floor(gato.y);
  while (y < gato.y + 9 && !solidoGato(tipo(x, y)) && tipo(x, y) !== AGUA) y++;
  const t = tipo(x, y);
  if (t === AGUA) return no('En el agua no crece: planta la semilla en tierra');
  if (!solidoGato(t)) return no('Baja al suelo para plantar la semilla');
  if (!esTierra(t) || !esTierra(tipo(x, y + 1))) return no('Aquí no crece: las semillas solo se plantan en tierra');
  for (let k = 1; k <= 30; k++) if (solidoGato(tipo(x, y - k))) return no('El árbol necesita más espacio hacia arriba');
  if (arboles.some(a => !a.cortado && Math.abs(difX(a.x, x)) < 14 && Math.abs(a.y - y) < 40)) return no('Muy cerca de otro árbol: aléjate un poco');
  arboles = arboles.filter(a => !(a.cortado && a.id === null && Math.abs(difX(a.x, x)) < 8)); // el tocón de uno plantado deja su lugar
  const nac = Math.floor(relojMundo());
  arboles.push({ x: x + 0.5, y, e, s: Math.floor(Math.random() * 1e9), nac, f0: nac + CRECER, cortado: false, hp: null, id: null });
  inv[s]--;
  gato.cavando = 0.2; SFX.cavar();
  for (let k = 0; k < 10; k++) particula(x, y - 1, (Math.random() - 0.5) * 30, -10 - Math.random() * 20, RAMP.tierra[k % 2 ? 3 : 4], 0.5);
  aviso(`¡Plantaste un ${ESPECIES[e].arbol}! Dará fruta en unos ${Math.round(CRECER / 60)} minutos`, 3);
  asegurarMano(); guardarArboles(); guardarPartida();
}

// ---------- arañar, disparar y derribar ----------
function arbolCerca() {
  arbolSel = null;
  let dm = 9;
  for (const a of arboles) {
    if (a.cortado || a.cae || esBrote(a) || gato.y > a.y + 3 || gato.y < a.y - 12) continue;
    const d = Math.abs(difX(a.x, gato.x));
    if (d < dm) { dm = d; arbolSel = a; }
  }
  return !!arbolSel;
}
// junto a un árbol solo se cava hacia abajo o hacia arriba: arañarlo no debe hacer hoyos
const cavaJuntoAlArbol = () => Math.abs(ent.y) > 0.3 && Math.abs(ent.y) > Math.abs(ent.x);
const textoArbol = () => arbolSel ? `arañar el ${ESPECIES[arbolSel.e].arbol}` : '';
function aranarArbol(dt) { // con A mantenido, un arañazo cada tanto
  tAranar -= dt;
  const a = arbolSel;
  if (!a || a.cae || cavaJuntoAlArbol() || tAranar > 0) return;
  tAranar = vidaLenta() ? 0.6 : 0.3;
  gato.cavando = 0.2;
  const dx = difX(a.x, gato.x);
  if (Math.abs(dx) > 1) gato.miraLocal = [Math.sign(dx), 0];
  ruidoS(0.06, 0.07, 2200);
  golpearArbol(a, 1, gato.y - 1, Math.sign(dx) || 1);
}
function golpearArbol(a, cuanto, y, lado) {
  if (a.hp === null) a.hp = vidaArbol(a);
  a.hp -= cuanto; a.tGolpe = 0.25; a.sana = 20;
  const r = RAMP[ESPECIES[a.e].tronco], [dx] = dibujoArbol(a).eje(a.y - y);
  for (let k = 0; k < 4; k++) particula(a.x + dx, y, -lado * (10 + Math.random() * 25), -Math.random() * 25, r[3 + (k & 1)], 0.4);
  soltarHojas(a, 2);
  if (a.hp <= 0) { derribarArbol(a, lado); return; }
  if (Math.random() < 0.3) soltarFruta(a);
  if (!mapa.supoArbol) { mapa.supoArbol = true; aviso('¡Se tambalea! Sigue así hasta derribarlo, o usa la pistola láser', 3); }
}
function soltarHojas(a, n) {
  const D = dibujoArbol(a), h = ESPECIES[a.e].hojas;
  for (let k = 0; k < n; k++) particula(a.x + (Math.random() - 0.5) * D.alto * 0.7, a.y - D.alto * (0.5 + Math.random() * 0.4), (Math.random() - 0.5) * 14, 8 + Math.random() * 10, h[3 + (k & 1)], 1.2);
}
function derribarArbol(a, lado) { // cae hacia el lado contrario al golpe
  if (a.cae || a.cortado) return;
  if (esBrote(a)) { // un brote arrancado devuelve su semilla
    arboles = arboles.filter(q => q !== a);
    soltarCosa(claveSemilla(a.e), a.x, a.y - 3, 0, -15);
  } else {
    a.quedan = frutasDe(a); // las que caen con él
    a.cae = { ang: 0.02, vel: 0.12, lado: lado || 1, t: 0 };
    ruidoS(0.35, 0.14, 900); setTimeout(() => ruidoS(0.25, 0.12, 600), 220);
  }
  guardarArboles();
}
function terminarCaida(a) { // toca el suelo: se deshace en tablas y fruta
  const D = dibujoArbol(a), c = a.cae, s = Math.sin(c.ang) * c.lado, co = Math.cos(c.ang);
  const punto = (dx, dy) => [a.x + dx * co - dy * s, Math.min(a.y - 4, a.y + dx * s * 0.3 + dy * co - 4)];
  const tablas = Math.max(1, Math.round(D.alto / (a.e === 'platano' ? 12 : 7)));
  for (let k = 0; k < tablas; k++) { const [x, y] = punto(0, -D.alto * 0.75 * (k + 0.5) / tablas); soltarCosa('ramas', x, y, (Math.random() - 0.5) * 20, -20 - Math.random() * 25); }
  for (let k = 0; k < a.quedan; k++) { const [x, y] = punto(...D.frutos[a.orden[k]]); soltarCosa(a.e, x, y, (Math.random() - 0.5) * 30, -20 - Math.random() * 25); }
  for (let k = 0; k < 40; k++) { const [x, y] = punto((Math.random() - 0.5) * D.alto * 0.5, -D.alto * (0.3 + Math.random() * 0.7)); particula(x, y, (Math.random() - 0.5) * 50, -Math.random() * 30, ESPECIES[a.e].hojas[2 + k % 3], 0.6 + Math.random() * 0.8); }
  camara.temblor = 0.2; SFX.golpe();
}
function laserAArbol(l) { // devuelve si el disparo dio en una fruta o en un tronco (mano.js)
  for (const a of arboles) {
    if (a.cortado || a.cae || esBrote(a)) continue;
    const dx = difX(l.x, a.x), h = a.y - l.y;
    if (Math.abs(dx) > 46 || h < -1 || h > 90) continue;
    const D = dibujoArbol(a), n = frutasDe(a);
    for (let k = 0; k < n; k++) { const f = D.frutos[a.orden[k]]; if (Math.hypot(f[0] - dx, f[1] + h) < 3) { soltarFruta(a, k); tono(500, 0.08, 'triangle', 0.05, 300); return true; } }
    if (h > D.tronco) continue;
    const [ex, r] = D.eje(h);
    if (Math.abs(dx - ex) > r + 1) continue;
    for (let k = 0; k < 4; k++) particula(l.x, l.y, (Math.random() - 0.5) * 40, (Math.random() - 0.5) * 40, RAMP.oro[2], 0.3);
    ruidoS(0.08, 0.08, 1200);
    golpearArbol(a, DANIO_LASER, l.y, Math.sign(l.vx) || 1);
    return true;
  }
  return false;
}
function explosionArboles(bx, by, r) {
  for (const a of [...arboles]) if (!a.cortado && !a.cae && Math.abs(difX(a.x, bx)) < r + 4 && by > a.y - dibujoArbol(a).tronco - r && by < a.y + r) derribarArbol(a, Math.sign(difX(a.x, bx)) || 1);
}

// ---------- lo que cae: fruta, tablas y semillas ----------
function soltarCosa(k, x, y, vx, vy) { caidos.push({ k, x, y, vx, vy, t: 0, quieta: false }); }
function actualizarCaidos(dt) {
  for (const c of caidos) {
    c.t += dt;
    if (c.quieta) { if (!solidoGato(tipo(Math.floor(c.x), Math.floor(c.y + 1)))) c.quieta = false; } // le cavaron el suelo
    else {
      const agua = tipo(Math.floor(c.x), Math.floor(c.y)) === AGUA;
      c.vy = Math.min(c.vy + 130 * dt, agua ? 8 : 90);
      const nx = envolverX(c.x + c.vx * dt), ny = c.y + c.vy * dt;
      if (solidoGato(tipo(Math.floor(nx), Math.floor(c.y)))) c.vx *= -0.4; else c.x = nx;
      if (!solidoGato(tipo(Math.floor(c.x), Math.floor(ny)))) c.y = ny;
      else if (c.vy > 35) { c.vy *= -0.35; c.vx *= 0.6; }
      else { c.vy = 0; if (solidoGato(tipo(Math.floor(c.x), Math.floor(c.y + 1)))) c.quieta = true; }
      if (tipo(Math.floor(c.x), Math.floor(c.y)) === LAVA) { c.fuera = true; particula(c.x, c.y, 0, -20, RAMP.oro[2], 0.6); }
    }
    if (c.t > 0.35 && gato.vivo && Math.hypot(difX(c.x, gato.x), c.y - gato.y) < 8) {
      c.fuera = true; inv[c.k] = (inv[c.k] || 0) + 1; SFX.rama();
      juntado[c.k] = (juntado[c.k] || 0) + 1; juntadoT = 1.6;
      aviso(Object.keys(juntado).map(textoJuntado).join(' · '), 1.8);
      if (!objetoUsable(inv.sel)) asegurarMano();
    }
    if (c.t > 240) c.fuera = true;
  }
  if (caidos.some(c => c.fuera)) caidos = caidos.filter(c => !c.fuera);
  if (juntadoT > 0 && (juntadoT -= dt) <= 0) juntado = {};
}
function textoJuntado(k) {
  const n = juntado[k];
  if (k === 'ramas') return `+${n} tabla${n > 1 ? 's' : ''}`;
  return ESPECIES[k] && n > 1 ? `+${n} ${ESPECIES[k].plural}` : `+${n} ${OBJETOS[k].nombre.toLowerCase()}`;
}

// ---------- cada cuadro ----------
function actualizarArboles(dt) {
  actualizarCaidos(dt);
  const revisa = (tArboles -= dt) <= 0;
  if (revisa) tArboles = 0.4;
  for (const a of [...arboles]) {
    if (a.tGolpe > 0) a.tGolpe -= dt;
    if (a.hp !== null && a.hp > 0 && !a.cae && (a.sana -= dt) <= 0) a.hp = null; // si lo dejan en paz, se recupera
    if (a.cae) {
      const c = a.cae;
      if (c.ang < ACOSTADO) { c.vel += Math.sin(c.ang + 0.08) * 5 * dt; c.ang = Math.min(ACOSTADO, c.ang + c.vel * dt); if (c.ang >= ACOSTADO) terminarCaida(a); }
      else if ((c.t += dt) > 0.6) { a.cae = null; a.cortado = true; }
    } else if (revisa && !conSuelo(a)) { // sin suelo se cae; un tocón desaparece con su tierra
      if (a.cortado) { arboles = arboles.filter(q => q !== a); if (a.id === null) guardarArboles(); } else derribarArbol(a, Math.random() < 0.5 ? -1 : 1);
    }
  }
}
function dibujarArboles() {
  for (const a of arboles) {
    const x = Math.round(a.x), y = Math.round(a.y);
    if (a.cortado) { const im = imagenTocon(a); ctx.drawImage(im, x - (im.width >> 1), y - im.height + 1); continue; }
    if (esBrote(a)) { ctx.drawImage(cvBrote, x - 3, y - 5); continue; }
    const D = dibujoArbol(a), c = a.cae;
    if (c) {
      const im = imagenTocon(a);
      ctx.drawImage(im, x - (im.width >> 1), y - im.height + 1);
      ctx.save();
      ctx.globalAlpha *= clamp(1 - c.t / 0.6, 0, 1);
      ctx.translate(x, y - 3); ctx.rotate(c.ang * c.lado); ctx.translate(-x, 3 - y);
    }
    const tiembla = a.tGolpe > 0 ? Math.round(Math.sin(a.tGolpe * 60)) : 0;
    ctx.drawImage(D.cv, x - BASE_ARBOL + tiembla, y - LADO_ARBOL + 1);
    const fruta = SPR['chico_' + a.e], n = c ? (c.ang < ACOSTADO ? a.quedan : 0) : frutasDe(a);
    for (let k = 0; k < n; k++) { const f = D.frutos[a.orden[k]]; ctx.drawImage(fruta, x + Math.round(f[0]) - 1 + tiembla, y + Math.round(f[1]) - 1); }
    if (a.hp !== null && a.hp > 0) { // las marcas de garras en la base
      const m = Math.ceil((1 - a.hp / vidaArbol(a)) * 5);
      for (let k = 0; k < m; k++) { const h = 3 + k * 1.6, [ex, r] = D.eje(h), q = Math.round(r * 0.8); ctx.fillStyle = k & 1 ? RAMP.arena[2] : RAMP.arena[3]; for (let j = -q; j <= q; j++) ctx.fillRect(x + Math.round(ex) + j + tiembla, y - Math.round(h + j * 0.5), 1, 1); }
    }
    if (c) ctx.restore();
  }
}
function dibujarCaidos() {
  for (const c of caidos) {
    if (c.t > 230 && Math.floor(c.t * 6) % 2) continue; // avisa que va a desaparecer
    const im = imagenCosa(c.k);
    ctx.drawImage(im, Math.round(c.x - im.width / 2), Math.round(c.y) - im.height + 1);
  }
}
if (window.AM) Object.defineProperties(window.AM, Object.getOwnPropertyDescriptors({ crecerArbol, plantarSemilla, derribarArbol, frutasDe, restaurarArboles, guardarArboles, ESPECIES, PIGMENTOS, get caidos() { return caidos; } }));
