// ============================================================
//  PLANETA DESENROLLADO
//  Al caminar, cada planeta o asteroide es un mundo plano que da la
//  vuelta por los costados (como Terraria): la gravedad siempre apunta
//  hacia abajo y la grilla de minado calza con ella. Desde el espacio
//  se sigue viendo redondo: se dibuja "enrollando" el mundo plano.
//
//  Coordenadas del mundo plano: x = 0..W (da la vuelta), y = 0 arriba.
//  La superficie queda cerca de y = CIELO y el centro del planeta
//  estaría en y = CY = CIELO + R (abajo de todo está el núcleo).
//  Ángulo: x = W/2 es "arriba" del planeta (ángulo -π/2).
// ============================================================
let PLANO = false;
const CIELO = 80;
// ángulo (del planeta, como se ve desde el espacio) de la columna x
const anguloDeX = x => -1.5 * Math.PI + (x / W) * 2 * Math.PI;
const xDeAngulo = a => { const k = ((a + 1.5 * Math.PI) / (2 * Math.PI)) % 1; return (k < 0 ? k + 1 : k) * W; };
// distancia al centro y ángulo de un punto del mundo (plano o redondo)
function polarDe(x, y) {
  if (PLANO) return [CY - (y + 0.5), anguloDeX(x + 0.5)];
  const dx = x + 0.5 - CX, dy = y + 0.5 - CY;
  return [Math.hypot(dx, dy), Math.atan2(dy, dx)];
}
// el punto del mundo a cierta distancia del centro y en cierto ángulo
function dePolar(a, d) {
  if (PLANO) return [xDeAngulo(a), CY - d];
  return [CX + Math.cos(a) * d, CY + Math.sin(a) * d];
}
const anguloDe = (x, y) => polarDe(x, y)[1];
// "arriba" visto desde el espacio (para orientar la nave al despegar y aterrizar)
function arribaEspacio(x, y) {
  if (!PLANO) return arribaLocal(x, y);
  const a = anguloDeX(x);
  return [Math.cos(a), Math.sin(a)];
}
// un poco más adentro del suelo que el punto p de la superficie
function debajoDe(p, k = 0.97) {
  if (PLANO) return [Math.floor(p[0]), Math.floor(p[1] + (CY - p[1]) * (1 - k))];
  return [Math.floor(CX + (p[0] - CX) * k), Math.floor(CY + (p[1] - CY) * k)];
}
// la x dentro del mundo (da la vuelta)
const envolverX = x => PLANO ? ((x % W) + W) % W : x;

// ---------- el mismo mundo, enrollado (para verlo desde el espacio) ----------
let discoCv = null, discoSucio = true;
function radioDisco() { return R + 24; }
// dibuja el planeta redondo a partir del mundo plano (cada píxel del disco busca su celda)
function enrollarImagen(exterior) {
  const Rd = radioDisco(), n = Math.ceil(Rd * 2), cv = document.createElement('canvas');
  cv.width = cv.height = n;
  const c = cv.getContext('2d'), im = c.createImageData(n, n), p = new Uint32Array(im.data.buffer);
  const c1 = rgb('#8f553b');
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const dx = x + 0.5 - n / 2, dy = y + 0.5 - n / 2, d = Math.hypot(dx, dy);
    if (d > Rd) continue;
    const u = Math.floor(xDeAngulo(Math.atan2(dy, dx))) % W, v = Math.floor(CY - d);
    if (v < 0 || v >= H) continue;
    const i = v * W + u;
    if (!exterior && fachada && fachada.px[i]) p[y * n + x] = fachada.px[i]; // las fachadas de los refugios (construccion.js)
    else if (exterior) { if (dentro[i]) p[y * n + x] = T[i] === CORTEZA || T[i] === PASTO ? colExtra[i] : c1; }
    else p[y * n + x] = px[i];
  }
  c.putImageData(im, 0, 0);
  return cv;
}
function imagenDisco() {
  if (!discoCv || discoSucio) { discoCv = enrollarImagen(false); discoSucio = false; }
  return discoCv;
}
// el terreno visto desde el espacio: centrado en el centro del planeta (coordenadas del disco)
function dibujarTerrenoEspacio() {
  if (!PLANO) { ctx.save(); ctx.translate(terreno.x - CX, terreno.y - CY); dibujarTerreno(); ctx.restore(); return; }
  const im = imagenDisco();
  ctx.drawImage(im, Math.round(terreno.x - im.width / 2), Math.round(terreno.y - im.height / 2));
  const so = sombraEsfera(R + 14); // el lado de noche, como en la imagen lejana (cosmos.js)
  ctx.drawImage(so, Math.round(terreno.x - so.width / 2), Math.round(terreno.y - so.height / 2));
}
// pasar entre el mundo plano y el espacio (el centro del planeta está en terreno)
function planoAEspacio(x, y) {
  const d = CY - y, a = anguloDeX(x);
  return [terreno.x + Math.cos(a) * d, terreno.y + Math.sin(a) * d];
}
function espacioAPlano(sx, sy) {
  const dx = sx - terreno.x, dy = sy - terreno.y;
  return [xDeAngulo(Math.atan2(dy, dx)), CY - Math.hypot(dx, dy)];
}

// ---------- el mundo plano repetido a los costados ----------
// dibuja algo tres veces (corrido una vuelta a cada lado) para que no se vea el borde
function dibujarEnvuelto(fn) {
  if (!PLANO) { fn(); return; }
  for (const o of [-W, 0, W]) {
    if (Math.abs(camara.x - o - W / 2) > W / 2 + VW / Math.max(0.3, camara.z)) continue;
    ctx.save(); ctx.translate(o, 0); fn(); ctx.restore();
  }
}
// el cielo de los planetas con aire, en el mundo plano
function dibujarAtmosferaPlana() {
  if (!atmosfera) return;
  const [a, b, c] = atmosfera, sup = CY - R;
  const g = ctx.createLinearGradient(0, sup + 12, 0, sup - 170);
  g.addColorStop(0, `rgb(${a + 30},${b + 25},${Math.min(255, c + 10)})`);
  g.addColorStop(0.3, `rgb(${a},${b},${c})`);
  g.addColorStop(0.6, `rgba(${a * 0.6 | 0},${b * 0.6 | 0},${c * 0.85 | 0},.8)`);
  g.addColorStop(1, 'rgba(40,50,110,0)');
  ctx.fillStyle = g;
  ctx.fillRect(camara.x - 2000, sup - 400, 4000, 420);
}
// bajo el mundo plano (donde estaría el resto del núcleo) todo es negro, para que no se vea el truco
function dibujarFondoNucleo(alfa) {
  ctx.globalAlpha = alfa;
  ctx.fillStyle = '#0d0916';
  ctx.fillRect(camara.x - 3000, H - 1, 6000, 3000);
  ctx.globalAlpha = 1;
}
if (window.AM) Object.assign(window.AM, { polarDe, dePolar, get PLANO() { return PLANO; } });
