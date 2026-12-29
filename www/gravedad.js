'use strict';
// ============================================================
//  TODAS LAS NAVES TIENEN GRAVEDAD
//  Con la nave detenida, cualquier otra nave que ande cerca (llegando,
//  yéndose o flotando al lado) atrae al michi hacia su casco: puede saltar
//  a ella, caminarla y viajar encima mientras se mueve.
//  Una nave que se le viene encima no lo aplasta: le pasa por delante.
//
//  gato.nave: la nave en movimiento que lo está atrayendo (null: la nuestra
//  y las que ya se engancharon, que son celdas del mundo).
// ============================================================
const ALCANCE_GRAVEDAD = 26, MARGEN_FORMA = 34;

// ---------- la forma de cada nave: qué es sólido, a qué distancia queda el casco y hacia dónde es "arriba" ----------
function borrosa(A, w, h, r, veces) {
  let a = Float32Array.from(A), b = new Float32Array(w * h);
  const pasada = (src, dst, n, m, paso, salto) => {
    for (let j = 0; j < m; j++) {
      let s = 0;
      for (let i = 0; i <= r && i < n; i++) s += src[j * salto + i * paso];
      for (let i = 0; i < n; i++) {
        dst[j * salto + i * paso] = s / (2 * r + 1);
        if (i - r >= 0) s -= src[j * salto + (i - r) * paso];
        if (i + r + 1 < n) s += src[j * salto + (i + r + 1) * paso];
      }
    }
  };
  for (let k = 0; k < veces; k++) { pasada(a, b, w, h, 1, w); pasada(b, a, h, w, w, 1); }
  return a;
}
function hacerForma(w0, h0, esSolido) {
  const M = MARGEN_FORMA, w = w0 + 2 * M, h = h0 + 2 * M, S = new Uint8Array(w * h), D = new Float32Array(w * h).fill(1e3), ux = new Float32Array(w * h), uy = new Float32Array(w * h);
  for (let y = 0; y < h0; y++) for (let x = 0; x < w0; x++) if (esSolido(x, y)) { const i = (y + M) * w + x + M; S[i] = 1; D[i] = 0; }
  const mirar = (i, j, c) => { if (D[j] + c < D[i]) D[i] = D[j] + c; };
  for (let y = 1; y < h; y++) for (let x = 1; x < w - 1; x++) { const i = y * w + x; mirar(i, i - 1, 1); mirar(i, i - w, 1); mirar(i, i - w - 1, 1.41); mirar(i, i - w + 1, 1.41); }
  for (let y = h - 2; y >= 0; y--) for (let x = w - 2; x > 0; x--) { const i = y * w + x; mirar(i, i + 1, 1); mirar(i, i + w, 1); mirar(i, i + w + 1, 1.41); mirar(i, i + w - 1, 1.41); }
  const cerca = borrosa(S, w, h, 5, 2), lejos = borrosa(S, w, h, 14, 2); // de cerca sigue el casco; de lejos, el bulto de la nave
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x;
    let gx = 0, gy = 0, m = 0;
    if (x && y && x < w - 1 && y < h - 1) for (const F of [cerca, lejos]) { gx = F[i + 1] - F[i - 1]; gy = F[i + w] - F[i - w]; m = Math.hypot(gx, gy); if (m > 0.0015) break; }
    if (m <= 1e-5) { gx = w / 2 - x; gy = h / 2 - y; m = Math.hypot(gx, gy) || 1; }
    ux[i] = -gx / m; uy[i] = -gy / m;
  }
  return { w0, h0, w, h, S, D, ux, uy };
}
const FORMAS = {}; // se calculan la primera vez que hacen falta
function formaNave(tipoNave) {
  if (FORMAS[tipoNave]) return FORMAS[tipoNave];
  if (tipoNave === 'barco') return FORMAS.barco = hacerForma(BARCO_HD.w, BARCO_HD.h, (x, y) => solidoBarco(x >> 1, y >> 1) && !!BARCO_HD.col[y][x]);
  const im = tipoNave === 'kiosko' ? KIOSKO_HD : CUCANAVE_HD;
  return FORMAS[tipoNave] = hacerForma(im.w, im.h, (x, y) => !!im.col[y][x]);
}

// ---------- dónde está cada nave, en coordenadas de la nave varada ----------
// { x, y: su centro, rot: su giro, s: 1 o -1, hacia qué lado mira, F: su forma }
// El barco de las ratas se da vuelta de una vez, de un lado al otro: nunca se aplasta ni se estira.
// 'cara' va de a poco de -1 a 1 solo para que no parpadee si cambia de rumbo a cada rato; lo que se ve es su signo.
const ladoDe = s => s < 0 ? -1 : 1;
function ladoDeBarco(B) { // respecto de su dibujo atracado, sin contar el espejo de nuestra nave
  return (B.fase === 'llega' && B.voltear && B.t < B.dur / 2 ? -1 : 1) * ladoDe(B.cara); // el que venía al revés se da vuelta a medio camino
}
function posNave(o) {
  const V = varado, v = V && V.vuelo;
  if (!o || !V || o.fuera) return null;
  if (o === V.barco) return { x: mx(o.x + o.w / 2), y: o.y + o.h / 2, rot: 0, s: ladoDeBarco(o) * (espejoVarado ? -1 : 1), F: formaNave('barco') };
  if (o === V.comerciante) return { x: mx(o.x + o.w / 2), y: o.y + o.h / 2, rot: 0, s: 1, F: formaNave('kiosko') };
  if (!v) return null;
  const F = (v.cucanaves || []).includes(o) ? 'cuca' : (v.barcos || []).includes(o) ? 'barco' : (v.kioscos || []).includes(o) ? 'kiosko' : null;
  if (!F) return null;
  const [x, y] = aLocal(o.x, o.y);
  return { x, y, rot: F === 'cuca' ? o.ang + Math.PI / 2 : 0, s: F === 'barco' ? ladoDe(caraDeBarco(o)) : 1, F: formaNave(F) };
}
// las que se mueven (las enganchadas ya son parte del mundo)
function navesSueltas() {
  const V = varado, v = V && V.vuelo, l = [];
  if (!V) return l;
  if (V.barco && V.barco.fase !== 'atracado') l.push(V.barco);
  if (V.comerciante && V.comerciante.fase !== 'abierto') l.push(V.comerciante);
  if (v) l.push(...(v.barcos || []), ...(v.kioscos || []), ...(v.cucanaves || []));
  return l;
}
function aNave(p, x, y) { // del mundo al dibujo de la nave, desde su centro
  const dx = x - p.x, dy = y - p.y, c = Math.cos(p.rot), n = Math.sin(p.rot);
  return [(dx * c + dy * n) / p.s, dy * c - dx * n];
}
function deNave(p, u, w) {
  const c = Math.cos(p.rot), n = Math.sin(p.rot); u *= p.s;
  return [p.x + u * c - w * n, p.y + u * n + w * c];
}
function celdaNave(p, x, y) {
  const [u, w] = aNave(p, x, y), F = p.F, cx = Math.floor(u + F.w / 2), cy = Math.floor(w + F.h / 2);
  return cx < 0 || cy < 0 || cx >= F.w || cy >= F.h ? -1 : cy * F.w + cx;
}
function distanciaANave(p, x, y) { const i = celdaNave(p, x, y); return i < 0 ? 1e3 : p.F.D[i]; }
function tocaNave(p, x, y) { const i = celdaNave(p, x, y); return i >= 0 && p.F.S[i] === 1; }
function chocaConNave(p, x, y) { // el cuerpo del michi, igual que chocaGato
  if (Math.hypot(x - p.x, y - p.y) > Math.hypot(p.F.w0, p.F.h0) / 2 + 6) return false;
  const x0 = Math.floor(x - 3) + 0.5, y0 = Math.floor(y - 3) + 0.5;
  for (let j = 0; j < 6; j++) for (let i = 0; i < 6; i++) if (tocaNave(p, x0 + i, y0 + j)) return true;
  return false;
}
function arribaDeNave(p, x, y) {
  const i = celdaNave(p, x, y);
  let u, w;
  if (i < 0) { [u, w] = aNave(p, x, y); } else { u = p.F.ux[i]; w = p.F.uy[i]; }
  if (p.s < 0) u = -u;
  const c = Math.cos(p.rot), n = Math.sin(p.rot), a = u * c - w * n, b = u * n + w * c, l = Math.hypot(a, b) || 1;
  return [a / l, b / l];
}
// a qué distancia está el casco de nuestra nave (y de las enganchadas)
function distanciaAlCasco(x, y, max) {
  const x0 = Math.floor(x), y0 = Math.floor(y), r = Math.ceil(max);
  let m = max;
  for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { const d = Math.hypot(i, j); if (d < m && solidoGato(tipo(x0 + i, y0 + j))) m = d; }
  return m;
}

// ---------- el michi entre las naves ----------
let navesCerca = [];               // [nave, posición] de las que tiene a mano en este cuadro
const pasanPorEncima = new WeakSet(), posAnterior = new WeakMap();
function arribaGato() {
  const p = MUNDO === 3 && gato.nave && posNave(gato.nave);
  return p ? arribaDeNave(p, gato.x, gato.y) : arribaLocal(gato.x, gato.y);
}
function chocaMichi(x, y) {
  if (chocaGato(x, y)) return true;
  return MUNDO === 3 && navesCerca.some(([o, p]) => !pasanPorEncima.has(o) && chocaConNave(p, x, y));
}
function cambiarDeNave(o) {
  if (gato.nave === o) return;
  const vx = gato.vx || 0, vy = gato.vy || 0; // el impulso del salto sigue igual, visto desde el nuevo casco
  gato.nave = o; gato.joyMemo = null;
  const up = arribaGato();
  gato.vu = gato.suelo ? 0 : clamp(vx * up[0] + vy * up[1], -120, 66);
}
// una nave del viaje pasa a ser la que se engancha (es la misma, con otra ficha)
function mismaNave(vieja, nueva) {
  if (gato.nave === vieja) gato.nave = nueva;
  if (posAnterior.has(vieja)) posAnterior.set(nueva, posAnterior.get(vieja));
  if (pasanPorEncima.has(vieja)) pasanPorEncima.add(nueva);
}
// el barco se dio vuelta con el michi encima: si el casco quedó donde estaba él, pasa al hueco más cercano
function salirDelCasco(p) {
  const { x, y } = gato;
  for (let r = 0; r <= 40; r++) for (let k = 0, n = r ? 16 : 1; k < n; k++) {
    const a = -Math.PI / 2 + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * Math.PI / 8, nx = x + Math.cos(a) * r, ny = y + Math.sin(a) * r; // primero hacia arriba
    if (!chocaConNave(p, nx, ny)) { gato.x = nx; gato.y = ny; return; }
  }
}
// después de mover las naves: la que lleva al michi lo arrastra, y se decide cuál lo atrae ahora
function michiEntreNaves() {
  if (!varado) { navesCerca = []; gato.nave = null; return; }
  const viaja = gato.nave, p1 = posNave(viaja), p0 = viaja && posAnterior.get(viaja);
  if (p1 && p0) {
    const [u, w] = aNave(p0, gato.x, gato.y), m = ALCANCE_GRAVEDAD + 8; // más lejos es que lo trajeron de vuelta a casa
    if (Math.abs(u * p0.s) < p1.F.w0 / 2 + m && Math.abs(w) < p1.F.h0 / 2 + m) {
      const gira = p1.s !== p0.s;
      [gato.x, gato.y] = deNave(p1, gira ? -u : u, w); // si el barco se da vuelta, el michi se queda donde estaba
      if (gira) salirDelCasco(p1);
    }
  }
  navesCerca = [];
  const sueltas = navesSueltas();
  let mejor = null, dm = 1e3;
  for (const o of sueltas) {
    const p = posNave(o);
    if (!p) continue;
    posAnterior.set(o, p);
    if (Math.hypot(p.x - gato.x, p.y - gato.y) > Math.hypot(p.F.w0, p.F.h0) / 2 + ALCANCE_GRAVEDAD + 10) { pasanPorEncima.delete(o); continue; }
    navesCerca.push([o, p]);
    if (chocaConNave(p, gato.x, gato.y)) {
      let libre = false;
      if (o === viaja) { const up = arribaDeNave(p, gato.x, gato.y); for (let k = 1; k <= 5 && !libre; k++) if (!chocaConNave(p, gato.x + up[0] * k, gato.y + up[1] * k)) { gato.x += up[0] * k; gato.y += up[1] * k; libre = true; } }
      if (!libre) { pasanPorEncima.add(o); continue; } // le pasa por delante
    } else pasanPorEncima.delete(o);
    const d = distanciaANave(p, gato.x, gato.y) - (o === viaja ? 5 : 0); // cuesta un poco soltarse de la que lo lleva
    if (d < dm) { dm = d; mejor = o; }
  }
  if (mejor && (dm > ALCANCE_GRAVEDAD || distanciaAlCasco(gato.x, gato.y, ALCANCE_GRAVEDAD) <= dm + 1)) mejor = null;
  if (mejor && mejor !== viaja && !mapa.saltoNave) { mapa.saltoNave = true; aviso('¡La gravedad de la otra nave atrae al michi! Puedes caminar por ella', 3); }
  if (!gato.vivo) mejor = null;
  cambiarDeNave(mejor);
}

// ---------- qué se dibuja encima ----------
// una nave que se mueve se ve por delante de todo, salvo la que lleva al michi y la que ya se acomodó al costado
const vaDebajo = o => o === gato.nave || !!(o.enNave && o.quieta);
const vaEncima = o => !vaDebajo(o);
function enElEspacio(fn) { ctx.save(); ctx.translate(CX - terreno.x, CY - terreno.y); fn(); ctx.restore(); }

if (window.AM) Object.defineProperties(window.AM, Object.getOwnPropertyDescriptors({ posNave, chocaConNave, formaNave, arribaGato, get navesCerca() { return navesCerca; } }));
