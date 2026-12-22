'use strict';
// ============================================================
//  LA NAVE DETALLADA
//  El mismo contorno que el dibujo naveLado, pero al doble de resolución:
//  cada pieza se sombrea como un panel abombado con luz desde arriba a la
//  izquierda, con borde fino, remaches en el casco y brillo en el vidrio.
//  La imagen se dibuja al mismo tamaño que antes (1 píxel = 1 celda de la nave
//  varada), y la nave varada usa estos mismos colores en sus celdas.
// ============================================================
const MATERIAL_NAVE = { // letra del dibujo -> [rampa, tono base]
  r: ['rojo', 2], R: ['rojo', 3], w: ['hueso', 4], W: ['azul', 5],
  g: ['piedra', 4], G: ['piedra', 3], b: ['azul', 2], B: ['azul', 3],
};
const PORTILLA = [27, 12]; // centro del ojo de buey (en píxeles al doble)
function naveDetallada(filas) { return dibujoDetallado(filas, MATERIAL_NAVE, detalleNave); }
// detalles propios de la nave: remaches en el casco rojo, reflejo en el vidrio y el ojo de buey
function detalleNave(x, y, rampa, base, i, D, costura) {
  const R = RAMP[rampa];
  if (rampa === 'rojo' && D[y][x] === 2 && x % 6 === 3 && !costura) i = Math.min(R.length - 1, base + 2);
  if (rampa === 'rojo' && D[y - 1] && D[y - 1][x] === 2 && D[y][x] === 3 && x % 6 === 3) i = Math.max(0, base - 1);
  if (rampa === 'azul' && (x + y) % 11 < 2 && D[y][x] >= 2) i = Math.min(R.length - 1, i + 1);
  const ox = x - PORTILLA[0], oy = y - PORTILLA[1], od = Math.hypot(ox + 0.5, oy + 0.5);
  if (rampa === 'hueso' && od < 4.2) return od > 3 ? RAMP.piedra[1] : od > 2.2 ? RAMP.piedra[4] : (ox < 0 && oy < 0 && od > 1 ? RAMP.cian[4] : RAMP.cian[2]);
  return R[i];
}
// un dibujo de letras, al doble y sombreado: cada pieza como un panel abombado, borde fino y costuras en sombra
function dibujoDetallado(filas, MATERIAL_NAVE, detalle) {
  const w = Math.max(...filas.map(f => f.length)) * 2, h = filas.length * 2;
  const ch = (x, y) => (x < 0 || y < 0 || x >= w || y >= h) ? '.' : (filas[y >> 1][x >> 1] || '.');
  const dentro = (x, y) => ch(x, y) !== '.';
  // material de cada píxel; las líneas negras interiores toman el material vecino
  const mat = [];
  for (let y = 0; y < h; y++) {
    mat.push([]);
    for (let x = 0; x < w; x++) mat[y].push(MATERIAL_NAVE[ch(x, y)] ? ch(x, y) : null);
  }
  const borde = (x, y) => dentro(x, y) && (!dentro(x - 1, y) || !dentro(x + 1, y) || !dentro(x, y - 1) || !dentro(x, y + 1));
  const costura = [];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    if (ch(x, y) !== 'k' || borde(x, y)) continue;
    // el material más cercano (primero arriba y a la izquierda: la costura queda en sombra)
    let m = null;
    for (const [dx, dy] of [[0, -1], [-1, 0], [0, 1], [1, 0], [0, -2], [-2, 0], [0, 2], [2, 0], [1, 1], [-1, -1], [1, -1], [-1, 1]]) {
      const yy = y + dy, xx = x + dx;
      if (yy >= 0 && yy < h && xx >= 0 && xx < w && MATERIAL_NAVE[ch(xx, yy)]) { m = ch(xx, yy); break; }
    }
    if (m) { mat[y][x] = m; costura.push([x, y]); }
  }
  // distancia al borde de cada pieza (para abombarla)
  const D = [];
  for (let y = 0; y < h; y++) D.push(new Array(w).fill(0));
  const tope = 5;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const m = mat[y][x];
    if (!m) continue;
    let d = tope;
    for (let r = 1; r < tope && d === tope; r++) {
      for (let k = -r; k <= r; k++) {
        const pares = [[x + k, y - r], [x + k, y + r], [x - r, y + k], [x + r, y + k]];
        if (pares.some(([xx, yy]) => xx < 0 || yy < 0 || xx >= w || yy >= h || mat[yy][xx] === null || (MATERIAL_NAVE[mat[yy][xx]][0] !== MATERIAL_NAVE[m][0]))) { d = r; break; }
      }
    }
    D[y][x] = d;
  }
  const alto = (x, y) => (x < 0 || y < 0 || x >= w || y >= h) ? 0 : Math.sqrt(D[y][x] / tope);
  const esCostura = new Set(costura.map(([x, y]) => y * w + x));
  const L = [-0.5, -0.72, 0.48];
  const col = [];
  const cv = document.createElement('canvas');
  cv.width = w; cv.height = h;
  const cx = cv.getContext('2d');
  for (let y = 0; y < h; y++) {
    col.push([]);
    for (let x = 0; x < w; x++) {
      let hex = null;
      if (borde(x, y)) hex = CONTORNO;
      else if (mat[y][x]) {
        const [rampa, base] = MATERIAL_NAVE[mat[y][x]], R = RAMP[rampa];
        const gx = alto(x + 1, y) - alto(x - 1, y), gy = alto(x, y + 1) - alto(x, y - 1);
        const n = [-gx * 2.2, -gy * 2.2, 1], nl = Math.hypot(...n);
        const lam = (n[0] * L[0] + n[1] * L[1] + n[2] * L[2]) / nl;
        // bandas limpias: tramado solo en una franja angosta entre una y otra
        const v = lam - (y / h - 0.45) * 0.25, tr = (bayer(x, y) - 0.5) * 0.08;
        let s = v + tr > 0.86 ? 1 : v + tr > 0.46 ? 0 : v + tr > 0.26 ? -1 : -2;
        if (rampa === 'hueso') s = Math.max(-1, s);
        if (esCostura.has(y * w + x)) s = Math.min(s, -2); // las uniones entre piezas, en sombra
        let i = Math.max(0, Math.min(R.length - 1, base + s));
        hex = detalle ? detalle(x, y, rampa, base, i, D, esCostura.has(y * w + x)) : R[i];
      }
      col[y].push(hex);
      if (hex) { cx.fillStyle = hex; cx.fillRect(x, y, 1, 1); }
    }
  }
  return { cv, col, w, h };
}
const NAVE_HD = naveDetallada(SPRITES.naveLado), NAVE_HD_SIN_ALAS = naveDetallada(SPRITES.naveSinAlas);
function naveHD() { return nave.sinAlas ? NAVE_HD_SIN_ALAS : NAVE_HD; }
// la nave varada: sus celdas toman los colores detallados
function pintarNaveVaradaHD(x0, y0) {
  const n = naveHD();
  for (let y = 0; y < n.h; y++) for (let x = 0; x < n.w; x++) {
    const c = n.col[y][x];
    if (!c) continue;
    const cx = mxc(x0 + x), cy = y0 + y;
    if (!enMundo(cx, cy)) continue;
    const k = idx(cx, cy);
    if (T[k] === NAVE) { colExtra[k] = rgb(c); pintar(k); }
  }
}
// color detallado de una celda de la nave varada (para poner o quitar las alas)
function colorNaveHD(conAlas, x, y) { const n = conAlas ? NAVE_HD : NAVE_HD_SIN_ALAS; return (n.col[y] && n.col[y][x]) || null; }

// ---------- el barco de las ratas, también detallado ----------
const MATERIAL_BARCO = {
  D: ['madera', 2], L: ['madera', 4], E: ['gris', 3], G: ['gris', 4], R: ['rojo', 3], y: ['oro', 3], w: ['hueso', 4],
};
function detalleBarco(x, y, rampa, base, i, D, costura) {
  const R = RAMP[rampa], casco = y >= 46;
  if (rampa === 'madera' && casco) {
    if (y % 4 === 1) i--; // tablas del casco
    if ((x + ((y >> 2) * 7)) % 13 === 0) i--; // uniones entre tablas
    if (y >= 49 && y <= 51 && x >= 24 && x <= 54 && x % 10 >= 3 && x % 10 <= 5) return RAMP.madera[0]; // troneras
    if (y === 48 && x >= 24 && x <= 54 && x % 10 >= 3 && x % 10 <= 5) return RAMP.oro[2]; // su marco
  } else if (rampa === 'madera' && D[y][x] <= 1) i--; // mástiles: veta oscura en los bordes
  if (rampa === 'hueso') { // velas de tela: pliegues verticales, más sucias abajo
    if ((x >> 1) % 3 === 0) i--;
    if (hash2(x, y) > 0.93) i--;
  }
  if (rampa === 'oro' && (x & 3) === 0) i++; // remaches dorados en la baranda
  return R[Math.max(0, Math.min(R.length - 1, i))];
}
const BARCO_HD = dibujoDetallado(SPRITES.barcoRatas, MATERIAL_BARCO, detalleBarco);
const BARCO_MASTILES_HD = dibujoDetallado(SPRITES.barcoRatas.map((f, y) => [...f].map((c, x) => solidoBarco(x, y) ? '.' : c).join('')), MATERIAL_BARCO, detalleBarco);
// las celdas del barco atracado toman los colores detallados
function pintarBarcoHD(celdas, x0, y0) {
  const S = new Set(celdas);
  for (let y = 0; y < BARCO_HD.h; y++) for (let x = 0; x < BARCO_HD.w; x++) {
    const c = BARCO_HD.col[y][x], cx = mxc(x0 + x), cy = y0 + y;
    if (!c || !enMundo(cx, cy)) continue;
    const k = idx(cx, cy);
    if (S.has(k) && T[k] === NAVE) { colExtra[k] = rgb(c); pintar(k); }
  }
}

// ---------- la nave-kiosko del comerciante, también detallada ----------
const MATERIAL_KIOSKO = { w: ['hueso', 4], Z: ['oro', 3], C: ['azul', 3], G: ['gris', 3], g: ['gris', 4] };
function detalleKiosko(x, y, rampa, base, i, D, costura) {
  const R = RAMP[rampa];
  if (rampa === 'azul') { // toldo de kiosko a rayas rojas y blancas
    const T2 = (x >> 2) & 1 ? RAMP.rojo : RAMP.hueso, b2 = (x >> 2) & 1 ? 3 : 4;
    return T2[Math.max(0, Math.min(T2.length - 1, b2 + (i - base) + (y % 2 === 1 && D[y][x] <= 1 ? -1 : 0)))];
  }
  if (rampa === 'oro') return RAMP.oro[(x >> 1) % 3 === 0 ? 4 : 3]; // lucecitas de la cúpula
  if (rampa === 'gris' && y >= 16 && y < 24) return RAMP.azul[1]; // el letrero: letras azul oscuro sobre blanco
  if (rampa === 'gris' && y >= 32) i = Math.max(0, i + ((x + y) % 4 === 0 ? 1 : 0)); // patas de metal con brillo
  if (rampa === 'hueso' && y < 12 && D[y][x] >= 3 && (x + y) % 9 === 0) i = Math.min(R.length - 1, i + 1); // brillo de la cúpula
  return R[Math.max(0, Math.min(R.length - 1, i))];
}
const KIOSKO_HD = dibujoDetallado(SPRITES.naveComerciante, MATERIAL_KIOSKO, detalleKiosko);
// las celdas del kiosko atracado (que no se da vuelta en espejo, por las letras)
function pintarKioskoHD(c) {
  const S = new Set(c.celdas), xEsp = espejoVarado ? 2 * CX - c.x0 - KIOSKO_HD.w : null;
  for (let y = 0; y < KIOSKO_HD.h; y++) for (let x = 0; x < KIOSKO_HD.w; x++) {
    const col = KIOSKO_HD.col[y][x], cx = xEsp !== null ? xEsp + x : mxc(c.x0 + x), cy = c.y0 + y;
    if (!col || !enMundo(cx, cy)) continue;
    const k = idx(cx, cy);
    if (S.has(k) && T[k] === NAVE) { colExtra[k] = rgb(col); pintar(k); }
  }
}
