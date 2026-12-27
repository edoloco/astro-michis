'use strict';
// ============================================================
//  LLEGAR A UN PLANETA (mundo abierto, sin cortes ni fundidos)
//  El planeta y su atmósfera están siempre ahí, y la nave se acerca:
//   · de lejos se ve entero y redondo, con su capa de aire alrededor;
//   · al acercarse crece: el horizonte se va aplanando y la capa de aire
//     se vuelve enorme, hasta que la nave se mete en ella;
//   · adentro se baja (o se sube) por cientos de píxeles de cielo hasta el
//     suelo, que ya es el mismo mundo plano donde camina el michi.
//  Todo sale de la distancia s entre la nave y la superficie, así que subir es
//  exactamente lo mismo al revés y nada aparece de golpe.
//
//  s = distancia en el espacio (la del mapa) · h = altura que se ve sobre el suelo.
//  Dentro de la atmósfera un paso de s son varios píxeles de h: por eso el cielo
//  es grande sin tener que mover los planetas de su sitio.
// ============================================================
const suave = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
const tieneAire = id => !!(LUGARES[id] && (LUGARES[id].atm || id === 'verde'));
// borde: donde empieza la atmósfera (s) · alto: su altura en píxeles · crece: desde dónde empieza a crecer · plano: altura en que el suelo ya se ve plano
// asoma: a cuántos píxeles se ve el suelo cuando empieza a crecer (los planetas con aire se ven un poco antes, para alcanzar a mirarlos enteros)
function perfilDe(id) {
  const L = LUGARES[id];
  if (tieneAire(id)) return { aire: true, borde: 120, alto: Math.max(400, Math.round(L.r * 1.6 + 180)), crece: 420, plano: 300, asoma: 260 };
  if (L.r < 70) return { aire: false, borde: 60, alto: 60, crece: 150, plano: 45, asoma: 150 };
  return { aire: false, borde: 100, alto: 100, crece: 300, plano: 70, asoma: 300 };
}
const CAPA_LEJOS = 56; // grosor de la atmósfera vista desde lejos
// cómo se ve un lugar desde la distancia s: altura, curva del horizonte (0 = plano), grosor del aire y cuánto ha crecido (0 a 1)
function formaLugar(id, s) {
  const L = LUGARES[id], p = perfilDe(id), t = clamp((p.crece - s) / (p.crece - p.borde), 0, 1);
  const lejos = 900; // desde aquí, la distancia que se ve es la del espacio
  const h = s <= p.borde ? s * p.alto / p.borde : s < p.crece ? lerp(p.asoma, p.alto, t) : s < lejos ? lerp(p.asoma, lejos, (s - p.crece) / (lejos - p.crece)) : s;
  let curva;
  if (!p.aire) curva = suave((s - p.plano) / (p.crece - p.plano)) / L.r;
  else if (s > p.borde) curva = Math.pow(5, -suave(t)) / L.r;
  else curva = suave((h - p.plano) / (p.alto - p.plano)) / (L.r * 5);
  return { p, t, h, curva: curva * L.r < 1.5e-3 ? 0 : curva, capa: p.aire ? lerp(CAPA_LEJOS, p.alto, t) : 0 };
}
// dónde está la nave respecto de un lugar: ángulo a y distancia s a la superficie
function desdeLugar(id, x, y) {
  const L = LUGARES[id], dx = x - L.x, dy = y - L.y;
  return { a: Math.atan2(dy, dx), s: Math.hypot(dx, dy) - L.r };
}
// el lugar que manda (el más cercano). Dentro de la atmósfera de un planeta, una luna cercana no se la roba
function lugarCercano(x, y) {
  let id = null, s = 1e9;
  for (const k in LUGARES) {
    const L = LUGARES[k], d = Math.hypot(x - L.x, y - L.y) - L.r;
    if (!L.luna && d <= perfilDe(k).borde) return { id: k, s: d };
    if (d < s) { s = d; id = k; }
  }
  return { id, s };
}

// ---------- moverse cerca de un lugar ----------
// Lo que rodea a la nave (chispas, disparos, asteroides, barcos, la cámara) se mueve en el mismo marco que ella:
// así el horizonte queda siempre abajo y volar derecho es seguir a la misma altura, no salirse por la curva.
function moverMarco(v, x0, y0, x1, y1, giro) {
  const c = Math.cos(giro), s = Math.sin(giro);
  const mover = o => { const dx = o.x - x0, dy = o.y - y0; o.x = x1 + dx * c - dy * s; o.y = y1 + dx * s + dy * c; };
  const girar = o => { const a = o.vx, b = o.vy; o.vx = a * c - b * s; o.vy = a * s + b * c; };
  for (const k of ['part', 'balas', 'ast', 'barcos', 'kioscos', 'flotantes', 'cucanaves', 'tripCuca', 'tirosCuca']) for (const o of v[k] || []) {
    if (o.pelea || Math.abs(o.x - x0) > 600 || Math.abs(o.y - y0) > 600) continue;
    mover(o); girar(o);
    if (o.arpon) { mover(o.arpon); girar(o.arpon); }
  }
  mover(camara); camara.ang += giro;
  girar(v); v.ang += giro;
  v.x = x1; v.y = y1;
}
// mueve la nave lo que se ve en la pantalla: lado (a lo largo del suelo) y sube (alejándose de él)
function moverCerca(v, id, lado, sube) {
  const L = LUGARES[id], { a, s } = desdeLugar(id, v.x, v.y), { p, t } = formaLugar(id, s);
  const a1 = a + lado * lerp(1 / (L.r + s), 1 / L.r, t), s1 = s + sube * (s < p.borde ? p.borde / p.alto : 1);
  const x0 = v.x + Math.cos(a) * sube - Math.sin(a) * lado, y0 = v.y + Math.sin(a) * sube + Math.cos(a) * lado;
  moverMarco(v, x0, y0, L.x + Math.cos(a1) * (L.r + s1), L.y + Math.sin(a1) * (L.r + s1), (a1 - a) * t);
}
function avanzarNave(v, dt) {
  const { id, s } = lugarCercano(v.x, v.y);
  if (s > perfilDe(id).crece) { v.x += v.vx * dt; v.y += v.vy * dt; return; }
  const { a } = desdeLugar(id, v.x, v.y), c = Math.cos(a), n = Math.sin(a);
  moverCerca(v, id, (v.vy * c - v.vx * n) * dt, (v.vx * c + v.vy * n) * dt);
}
// la nave en el mundo plano del lugar cargado, y al revés
function naveEnPlano(v, id) {
  const { a, s } = desdeLugar(id, v.x, v.y);
  return [xDeAngulo(a), CIELO - formaLugar(id, s).h];
}
function planoANave(id, x, y) {
  const L = LUGARES[id], p = perfilDe(id), a = anguloDeX(x), d = L.r + (CIELO - y) * p.borde / p.alto;
  return [L.x + Math.cos(a) * d, L.y + Math.sin(a) * d];
}
// la cámara, que en vuelo está en el espacio, llevada al mundo plano (con la nave como referencia), y al revés
function camaraAPlano(v, id) {
  const [x, y] = naveEnPlano(v, id), [dx, dy] = rotarV(camara.x - v.x, camara.y - v.y, -(desdeLugar(id, v.x, v.y).a + Math.PI / 2));
  return [x + dx, y + dy];
}
function camaraDePlano(v, id, cx, cy) {
  const [x, y] = naveEnPlano(v, id), [dx, dy] = rotarV(difX(cx, x), cy - y, desdeLugar(id, v.x, v.y).a + Math.PI / 2);
  return [v.x + dx, v.y + dy];
}
// a qué altura (de las que se ven) está algo que anda cerca de la nave
function alturaVista(v, id, x, y) {
  const { a, s } = desdeLugar(id, v.x, v.y);
  return formaLugar(id, s).h + (x - v.x) * Math.cos(a) + (y - v.y) * Math.sin(a);
}
const alturaSuelo = a => CIELO - superficie(a)[1];

// ---------- volar en el aire ----------
// densidad del aire donde va la nave (0 en el espacio, 1 bien adentro)
function densidadAire(id, h) { const p = perfilDe(id); return p.aire ? clamp((p.alto - h) / (p.alto * 0.25), 0, 1) : 0; }
// las alas se apoyan en el aire: la nave va hacia donde apunta y pierde altura muy de a poco; sin aire solo tira la gravedad
function volarEnElAire(v, id, s, dt) {
  const p = perfilDe(id);
  if (s > p.borde) return 0;
  const h = formaLugar(id, s).h, aire = densidadAire(id, h), { a } = desdeLugar(id, v.x, v.y);
  // con velocidad, las alas la sostienen: apuntando derecho no pierde altura
  const dx = Math.cos(v.ang), dy = Math.sin(v.ang), ala = clamp((v.vx * dx + v.vy * dy) / 90, 0, 1);
  const g = p.aire ? 16 * aire * (1 - ala) : (LUGARES[id].luna ? 4 : 9) * clamp((p.alto - h) / (p.alto * 0.5), 0, 1);
  v.vx -= Math.cos(a) * g * dt; v.vy -= Math.sin(a) * g * dt;
  const lado = v.vy * dx - v.vx * dy, f = Math.min(1, 1.6 * aire * dt);
  v.vx += dy * lado * f; v.vy -= dx * lado * f;
  return aire;
}
// lo que venía con la nave: los asteroides se queman en el aire y los barcos de ratas no saben volar en él
function entrarConLaNave(v, id, s) {
  const p = perfilDe(id);
  if (s > p.borde) return;
  for (const a of v.ast) {
    if (Math.hypot(a.x - v.x, a.y - v.y) > 500) continue;
    const h = alturaVista(v, id, a.x, a.y);
    if (h > (p.aire ? p.alto * 0.6 : 0)) { if (p.aire && h < p.alto * 0.85 && Math.random() < 0.5) chispa(a.x, a.y, a.vx * 0.3, a.vy * 0.3, Math.random() < 0.5 ? '#ffa300' : '#ffec27', 0.5); continue; }
    a.muerto = true;
    for (let k = 0; k < 10; k++) chispa(a.x, a.y, (Math.random() - 0.5) * 70, (Math.random() - 0.5) * 70, ['#ffa300', '#ffec27', '#a9aaaf'][k % 3], 0.6);
  }
  for (const b of v.balas) if (alturaVista(v, id, b.x, b.y) < 0) b.t = 0;
  if (formaLugar(id, s).h > p.alto * 0.85) return;
  for (const b of v.barcos || []) {
    if (b.cae || b.abandonado || b.pelea || b.huye || Math.hypot(b.x - v.x, b.y - v.y) > 500) continue;
    b.cae = true; b.arpon = null;
    aviso('¡El barco de las ratas perdió el control al seguirnos y cae al planeta!', 3);
  }
}
// un barco de ratas que cae: echa humo y baja hasta estrellarse (espacio.js)
function caerBarco(v, b, dt) {
  const { id } = lugarCercano(v.x, v.y), { a } = desdeLugar(id, v.x, v.y);
  b.vx = b.vx * (1 - 0.4 * dt) - Math.cos(a) * 90 * dt; b.vy = b.vy * (1 - 0.4 * dt) - Math.sin(a) * 90 * dt;
  b.x += b.vx * dt; b.y += b.vy * dt;
  if (Math.random() < 0.6) chispa(b.x + (Math.random() - 0.5) * 30, b.y + (Math.random() - 0.5) * 16, b.vx * 0.3, b.vy * 0.3, ['#5f5f66', '#ffa300', '#8a8b91'][Math.floor(Math.random() * 3)], 0.9);
}

// ---------- aterrizar ----------
// cerca del suelo la nave se nivela y se posa un poco más adelante, siguiendo la velocidad que traía
function quiereAterrizar(v, id, s) {
  if (terrenoDe !== id || v.t < 2 || s > perfilDe(id).borde) return false;
  const { a } = desdeLugar(id, v.x, v.y), sube = v.vx * Math.cos(a) + v.vy * Math.sin(a);
  return sube < 12 && formaLugar(id, s).h - alturaSuelo(a) < 30 + Math.max(0, -sube) * 0.35;
}
function empezarAterrizaje(v, id) {
  const [x0, y0] = naveEnPlano(v, id), a = desdeLugar(id, v.x, v.y).a, T = 3;
  const lado = v.vy * Math.cos(a) - v.vx * Math.sin(a), sube = v.vx * Math.cos(a) + v.vy * Math.sin(a);
  const p = superficie(anguloLibre(anguloDeX(envolverX(x0 + lado * T * 0.4))));
  const rel = v.ang - a - Math.PI / 2, cara = Math.cos(rel) < 0 ? -1 : 1, dx = difX(p[0], x0), dh = p[1] - 8 - y0;
  v.fase = 'aterrizaje'; v.t3 = 0;
  const giro = Math.atan2(Math.sin((cara < 0 ? Math.PI : 0) - rel), Math.cos((cara < 0 ? Math.PI : 0) - rel));
  // mx, mh: la velocidad de llegada, que se va apagando
  v.dest = { id, lx: p[0], ly: p[1], cara, T, x0, h0: CIELO - y0, dx, dh, mx: lado * T, mh: clamp(sube * T, -2.5 * Math.max(0, dh), 0), rel, giro };
  v.vx = v.vy = 0;
}
function moverAterrizaje(v, dt) {
  const d = v.dest;
  v.t3 += dt;
  const k = Math.min(1, v.t3 / d.T), e = k * k * (3 - 2 * k), m = k * (1 - k) * (1 - k);
  const [x, y] = naveEnPlano(v, d.id);
  moverCerca(v, d.id, difX(envolverX(d.x0 + d.dx * e + d.mx * m), x), d.h0 - d.dh * e + d.mh * m - (CIELO - y));
  v.ang = desdeLugar(d.id, v.x, v.y).a + Math.PI / 2 + d.rel + d.giro * suave(k * 1.3);
  if (Math.random() < 0.7) chispa(v.x, v.y, (Math.random() - 0.5) * 30, (Math.random() - 0.5) * 30, '#c2c3c7', 0.5);
  return k >= 1;
}

// ---------- la cámara ----------
// se aleja al acercarse a un planeta (para verlo entero) y vuelve a acercarse al bajar por su atmósfera
function camaraDeViaje(v, dt) {
  const nueva = vidaLista();
  if (nueva && nueva.completa && nueva.aire < 1) nueva.aire = Math.min(1, nueva.aire + dt / TIEMPO_AIRE); // el aire nuevo se sigue espesando aunque ya hayas despegado (vidaplaneta.js)
  const { id, s } = v.libre ? lugarCercano(v.x, v.y) : { id: 'verde', s: desdeLugar('verde', v.x, v.y).s };
  const { p, t, h } = formaLugar(id, s), { a } = desdeLugar(id, v.x, v.y);
  const lejos = LUGARES[id].luna ? 0.75 : 0.45, cerca = suave((p.crece + 380 - s) / 300);
  let z = s > p.borde ? lerp(lerp(1.3, lejos, cerca), p.aire ? 0.85 : 1.1, suave(t)) : lerp(1.25, p.aire ? 0.85 : 1.1, h / p.alto);
  let mira = cerca * clamp((h - 30) / 60, 0, 1) * (s > p.borde ? lerp(0.32, 0.2, suave(t)) : 0.2), rapidez = 1.5;
  if (v.fase === 'aterrizaje') { z = ZOOM; mira = 0; rapidez = 3; }
  if (v.fase === 'caida' && h < 160) { z = ZOOM; mira = 0; rapidez = 3; }
  if (v.fase === 'salida') z = lerp(ZOOM, z, clamp((v.t - 0.6) / 2.5, 0, 1));
  if (v.fase === 'nivelar') mira = 0;
  camara.z = lerp(camara.z, z, Math.min(1, dt * rapidez));
  const baja = mira * VH / camara.z, k = Math.min(1, dt * 8);
  v.baja = lerp(v.baja || 0, baja, Math.min(1, dt * 2)); // la nave queda más arriba en la pantalla: se ve hacia dónde vas
  camara.x = lerp(camara.x, v.x - Math.cos(a) * v.baja, k); camara.y = lerp(camara.y, v.y - Math.sin(a) * v.baja, k);
  const junto = s < p.crece + 80 && v.fase !== 'nivelar';
  girarCamara(dt, junto ? a + Math.PI / 2 : giroOn && v.fase === 'volar' ? v.ang : 0, giroOn && !junto ? 5 : s < p.borde ? 4 : 2); // con giroscopio la nave queda fija y gira el fondo
}

// ============================================================
//  DIBUJO
// ============================================================
// el suelo entero (con árboles, refugios y todo) en una tira, para poder curvarla; se recuerda al alejarse
// el terreno con lo que crece y lo que hay encima (sin el michi)
function dibujarSueloVivo() { dibujarTerreno(); dibujarMatas(false); dibujarCaidos(); dibujarMatas(true); dibujarFachada(); } // (vidaplaneta.js, arboles.js, construccion.js)
const tiras = new Map();
let sueloVisto = null; // el terreno que ya se vio de cerca: al despegar no tiene que aparecer de a poco // id -> { cv, W, R, desde, t }
// de lejos no se ve el corte de la tierra: lo que no has explorado se ve macizo, y se oscurece al acercarse
function rellenoDe(id) {
  const T0 = TIPOS[LUGARES[id].tipo], cols = (T0 ? T0.tierra : ['#8f553b', '#965a3e', '#894f37']).map(rgb), im = new ImageData(W, H), p = new Uint32Array(im.data.buffer);
  for (let i = 0; i < N; i++) if (dentro[i] && !vis[i]) p[i] = cols[ruido[i] % cols.length];
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  c.getContext('2d').putImageData(im, 0, 0);
  return c;
}
function tiraDe(id, macizo) {
  let q = tiras.get(id);
  if (terrenoDe !== id || !terrenoCargado || !PLANO) return q;
  if (!q || q.T !== T) {
    if (q) tiras.delete(id);
    q = { cv: document.createElement('canvas'), W, R, T, desde: sueloVisto === T ? tiempo - 9 : tiempo, t: -1, relleno: rellenoDe(id) };
    q.cv.width = W; q.cv.height = H; tiras.set(id, q);
    if (tiras.size > 4) tiras.delete(tiras.keys().next().value);
  }
  if (tiempo - q.t > (macizo > 0 && macizo < 1 ? 0.05 : 0.2) || tiempo < q.t) {
    q.t = tiempo;
    if (sucio) { mctx.putImageData(imgMundo, 0, 0); sucio = false; }
    const c = q.cv.getContext('2d'), pantalla = ctx, g = [camara.x, camara.y, camara.z];
    c.setTransform(1, 0, 0, 1, 0, 0); c.imageSmoothingEnabled = false; c.clearRect(0, 0, W, H);
    ctx = c; camara.x = W / 2; camara.y = H / 2; camara.z = VW / W / 2; // que nada se salte por estar fuera de la pantalla
    try { for (const o of [-W, W, 0]) { ctx.setTransform(1, 0, 0, 1, o, 0); dibujarSueloVivo(); } } finally { ctx = pantalla; [camara.x, camara.y, camara.z] = g; }
    if (macizo > 0) { c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = macizo; c.drawImage(q.relleno, 0, 0); c.globalAlpha = 1; }
  }
  return q;
}
const ANCHO_TIRA = 12;
// rellena un círculo cuyo borde de arriba pasa por y; si es enorme se traza solo lo que se ve (un arco gigante sale impreciso)
function rellenarCirculo(y, rad, vista) {
  if (rad <= 0) return;
  ctx.beginPath();
  if (rad < vista * 4) ctx.arc(0, y + rad, rad, 0, Math.PI * 2);
  else {
    for (let i = -16; i <= 16; i++) { const x = i / 16 * vista * 1.2; ctx.lineTo(x, y + x * x / (rad + Math.sqrt(rad * rad - x * x))); }
    ctx.lineTo(vista * 1.2, y + vista * 4); ctx.lineTo(-vista * 1.2, y + vista * 4);
  }
  ctx.fill();
}
// dibuja la tira curvada: cada franja se gira sobre el centro del círculo. Ejes: x a lo largo del suelo, y hacia abajo, la nave en 0, 0
function dibujarSueloCurvo(q, f, a, vista) {
  const rad = 1 / f.curva, cy = f.h + rad, x0 = (xDeAngulo2(a, q.W));
  const n = Math.min(Math.ceil(Math.PI * rad / ANCHO_TIRA), Math.ceil((vista + 60) * 1.7 / ANCHO_TIRA));
  ctx.fillStyle = '#0d0916'; rellenarCirculo(f.h + q.R * 0.5, rad - q.R * 0.5, vista);
  for (let i = n; i >= -n; i--) {
    const g = i * ANCHO_TIRA / rad;
    if (Math.abs(g) > Math.PI + ANCHO_TIRA / rad) continue;
    const sx = Math.sin(g) * rad, sy = cy - Math.cos(g) * rad;
    if (sx * sx + sy * sy > (vista + q.R) ** 2) continue;
    let u = Math.floor((((x0 + i * ANCHO_TIRA) % q.W) + q.W) % q.W);
    const resto = ((x0 % 1) + 1) % 1;
    ctx.save(); ctx.translate(0, cy); ctx.rotate(g);
    for (let ancho = ANCHO_TIRA + 2, dx = -ANCHO_TIRA / 2 - resto; ancho > 0;) { // la franja que cruza el borde del mundo va en dos partes
      const w = Math.min(ancho, q.W - u);
      ctx.drawImage(q.cv, u, 0, w, q.cv.height, dx, -rad - CIELO, w, q.cv.height);
      ancho -= w; dx += w; u = 0;
    }
    ctx.restore();
  }
}
const xDeAngulo2 = (a, ancho) => { const k = ((a + 1.5 * Math.PI) / (2 * Math.PI)) % 1; return (k < 0 ? k + 1 : k) * ancho - ANCHO_TIRA / 2; };

// los colores del aire, del suelo (0) al borde (1). De lejos es una capa brillante; de cerca, el mismo cielo que se ve al caminar
const CAPAS_AIRE = 22;
function opacoHasta(f) { return Math.max(200, f.p.alto * 0.4); } // hasta esta altura el cielo tapa las estrellas
function capasDeAire(id, f, z) {
  const L = LUGARES[id], c = climaDe(id), sol = solDe(c), tono = L.atm || [120, 190, 255];
  const cols = coloresCielo(c, sol, tono).map(q => hexARgb(enPaleta(q))), luz = 0.55 + 0.45 * sol.d, t = suave(f.t), r = [];
  const a0 = opacoHasta(f) / f.p.alto;
  for (let i = 0; i < CAPAS_AIRE; i++) {
    const a = (i + 0.5) / CAPAS_AIRE, g = clamp(a * f.p.alto / (160 / z), 0, 1) * 2;
    const dentro = g < 1 ? mezclar(cols[2], cols[1], g) : mezclar(cols[1], cols[0], g - 1);
    if (sol.d < 1 && a > a0) for (let j = 0; j < 3; j++) dentro[j] = lerp(dentro[j], tono[j], 0.3 * (1 - sol.d) * suave((a - a0) / 0.3)); // de noche el borde del aire brilla un poco
    const fuera = mezclar(tono, [255, 255, 255], 0.35 * (1 - a) ** 2).map(q => q * luz);
    const alfa = lerp(0.85 * Math.pow(1 - a, 1.4), a <= a0 ? 1 : Math.pow(1 - (a - a0) / (1 - a0), 1.3), t);
    r.push([mezclar(fuera, dentro, t).map(Math.round), alfa]);
  }
  return r;
}
// en un lugar recién terraformado el aire todavía se está espesando (vidaplaneta.js)
function espesorAire(id) { const v = terrenoDe === id ? vidaLista() : null; return v && v.completa ? v.aire : 1; }
let antesDelCielo = null;
function cieloDesdeNave(id, op) {
  const e = espesorAire(id);
  if (e < 1) {
    if (!antesDelCielo) antesDelCielo = document.createElement('canvas');
    antesDelCielo.width = VW; antesDelCielo.height = VH; antesDelCielo.getContext('2d').drawImage(cv, 0, 0);
  }
  dibujarCielo(op);
  if (e < 1) { ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1 - e; ctx.drawImage(antesDelCielo, 0, 0); ctx.globalAlpha = 1; }
}
function pintarAire(id, f, z, vista) {
  const e = espesorAire(id), plano = f.curva * vista * vista < 0.2, rad = plano ? 0 : 1 / f.curva;
  const g = plano ? ctx.createLinearGradient(0, f.h, 0, f.h - f.capa) : ctx.createRadialGradient(0, f.h + rad, rad, 0, f.h + rad, rad + f.capa);
  capasDeAire(id, f, z).forEach(([c, alfa], i) => { // franjas lisas, como el resto del cielo
    const col = `rgba(${c[0]},${c[1]},${c[2]},${(alfa * e).toFixed(3)})`;
    g.addColorStop(i / CAPAS_AIRE, col); g.addColorStop(Math.min(1, (i + 0.98) / CAPAS_AIRE), col);
    if (i === CAPAS_AIRE - 1) g.addColorStop(1, `rgba(${c[0]},${c[1]},${c[2]},0)`);
  });
  ctx.fillStyle = g; ctx.fillRect(-vista, -vista, vista * 2, vista * 2);
}
// nubes de verdad, repartidas por toda la atmósfera: siempre están en su sitio y se atraviesan al bajar
const nubesDe = new Map();
function hacerNubeGrande(rng) { // base plana y varios copos juntos, más altos al medio
  const w = 34 + Math.floor(rng() * 26), h = 18, cvs = document.createElement('canvas'), n = 7;
  cvs.width = w; cvs.height = h;
  const x = cvs.getContext('2d'), copos = Array.from({ length: n }, (_, i) => {
    const m = 1 - Math.abs(i / (n - 1) * 2 - 1), rad = 3.5 + m * 3.5 + rng() * 1.5;
    return [5 + (i / (n - 1)) * (w - 10), 14 - rad * 0.6 - m * rng() * 3, rad];
  });
  for (let yy = 0; yy < 15; yy++) for (let xx = 0; xx < w; xx++) {
    let luz = null;
    for (const [bx, by, br] of copos) { const u = (xx - bx) / br, q = (yy - by) / br; if (u * u + q * q <= 1) { const l = -u * 0.35 - q * 0.8; if (luz === null || l > luz) luz = l; } }
    if (luz === null) continue;
    x.fillStyle = RAMP.nieve[clamp(Math.floor((luz * 0.5 + 0.5) * 4) + 2, 2, 5)]; x.fillRect(xx, yy, 1, 1);
  }
  return cvs;
}
function nubesDelCielo(id) {
  let n = nubesDe.get(id);
  const L = LUGARES[id], alto = perfilDe(id).alto, clave = L.semilla + ':' + L.r;
  if (n && n.clave === clave) return n;
  const rng = mulberry32((L.semilla || 9) + 333), ancho = 2 * Math.round(Math.PI * L.r);
  n = Array.from({ length: Math.round(ancho / 26) }, () => { const a = rng(); return { x: rng() * ancho, a: (140 + a * (alto * 0.78 - 140)) / alto, esc: a > 0.65 ? 1 : rng() < 0.3 ? 3 : 2, cv: hacerNubeGrande(rng), deriva: 2 + rng() * 5 }; });
  for (const q of n) { // la misma nube sin sol
    const c = q.noche = document.createElement('canvas'); c.width = q.cv.width; c.height = q.cv.height;
    const x = c.getContext('2d'); x.drawImage(q.cv, 0, 0); x.globalCompositeOperation = 'source-atop'; x.globalAlpha = 0.72; x.fillStyle = CIELO_COLORES.noche[1]; x.fillRect(0, 0, c.width, c.height);
  }
  n.clave = clave; n.ancho = ancho; nubesDe.set(id, n);
  return n;
}
function dibujarNubesDelCielo(id, f, a, vista) {
  if (!f.p.aire) return;
  const n = nubesDelCielo(id), x0 = xDeAngulo2(a, n.ancho) + ANCHO_TIRA / 2, esc = f.capa / f.p.alto, e = espesorAire(id), luz = solDe(climaDe(id)).d;
  const poner = (q, x, y, w, h) => { // de noche son oscuras y azuladas
    ctx.globalAlpha = 0.85 * e; ctx.drawImage(q.noche, x, y, w, h);
    if (luz > 0) { ctx.globalAlpha = 0.95 * luz * e; ctx.drawImage(q.cv, x, y, w, h); }
  };
  for (const q of n) {
    const x = (((q.x + tiempo * q.deriva - x0) % n.ancho) + n.ancho * 1.5) % n.ancho - n.ancho / 2;
    const alt = q.a * f.capa, w = Math.max(3, q.cv.width * q.esc * esc), h = Math.max(1, q.cv.height * q.esc * esc);
    if (!f.curva) { if (Math.abs(x) < vista + w && Math.abs(f.h - alt) < vista + h) poner(q, Math.round(x - w / 2), Math.round(f.h - alt - h / 2), w, h); continue; }
    const rad = 1 / f.curva, g = x * f.curva, sx = Math.sin(g) * (rad + alt), sy = f.h + rad - Math.cos(g) * (rad + alt);
    if (Math.abs(g) > Math.PI || sx * sx + sy * sy > (vista + w) ** 2) continue;
    ctx.save(); ctx.translate(sx, sy); ctx.rotate(g); poner(q, -w / 2, -h / 2, w, h); ctx.restore();
  }
  ctx.globalAlpha = 1;
}
// un planeta o asteroide visto desde el punto o = {x, y} del espacio (la nave). El lienzo está en coordenadas del espacio
function dibujarLugar(id, o, z) {
  const L = LUGARES[id], { a, s } = desdeLugar(id, o.x, o.y), vista = Math.hypot(VW, VH) / z * 0.75;
  const f = formaLugar(id, s);
  if (f.h - f.capa > vista + 20) return;
  ctx.save(); ctx.translate(o.x, o.y); ctx.rotate(a + Math.PI / 2);
  if (f.p.aire) pintarAire(id, f, z, vista);
  const rad = f.curva ? 1 / f.curva : 1e5;
  if (f.h < vista + 100) {
    const q = tiraDe(id, 1 - suave(f.t * 1.2)), aparece = !q ? 0 : rad > L.r * 6 ? 1 : clamp((tiempo - q.desde) / 0.8, 0, 1); // de muy cerca, la imagen lejana se vería como bloques gigantes
    const redondo = (im, alfa) => { // un dibujo del planeta visto de lejos, al tamaño que se ve ahora
      const m = rad / L.r;
      ctx.save(); ctx.globalAlpha = alfa; ctx.translate(0, f.h + rad); ctx.rotate(-a - Math.PI / 2); ctx.scale(m, m);
      ctx.drawImage(im, -im.width / 2, -im.height / 2); ctx.restore();
    };
    if (q && f.curva) dibujarSueloCurvo(q, f, a, vista);
    if (aparece < 1) { // todavía no se conoce su terreno (o recién se está cargando)
      if (!imgsLejanas[id]) imgsLejanas[id] = hacerImagenLejana(L);
      redondo(imgsLejanas[id], 1 - aparece);
    }
    if (aparece > 0 && f.t < 1 && f.curva) redondo(sombraEsfera(L.r + 1), (1 - f.t) * aparece); // el lado de noche, mientras se ve como una esfera
    if (f.p.aire) { // el aire que hay entre la nave y el suelo lo vela
      const c = capasDeAire(id, f, z)[2][0];
      ctx.globalAlpha = (0.12 + 0.4 * f.t) * espesorAire(id); ctx.fillStyle = rgbAHex(c); rellenarCirculo(f.h, rad, vista); ctx.globalAlpha = 1;
    }
  }
  dibujarNubesDelCielo(id, f, a, vista);
  ctx.restore();
}

function dibujarViaje(v) {
  const z = camara.z, vista = Math.hypot(VW, VH) / z * 0.75;
  const { id, s } = v.libre ? lugarCercano(v.x, v.y) : { id: 'verde', s: desdeLugar('verde', v.x, v.y).s };
  const f = formaLugar(id, s), a = desdeLugar(id, v.x, v.y).a, plano = !f.curva && terrenoDe === id && terrenoCargado && PLANO;
  let tx = 0, ty = 0;
  if (camara.temblor > 0) { camara.temblor -= 1 / 60; tx = (Math.random() - 0.5) * 4; ty = (Math.random() - 0.5) * 4; }
  // con el suelo ya plano, la cámara queda derecha: los píxeles calzan con la pantalla
  const resto = Math.atan2(Math.sin(camara.ang - a - Math.PI / 2), Math.cos(camara.ang - a - Math.PI / 2));
  const ang = plano && Math.abs(resto) < 0.004 ? a + Math.PI / 2 : camara.ang;
  const espacio = () => {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.translate(VW / 2 + tx, VH / 2 + ty); ctx.scale(z, z); ctx.rotate(-ang); ctx.translate(-camara.x, -camara.y);
  };
  const camPlana = plano && camaraAPlano(v, id);
  const enPlano = fn => { // con la cámara en las coordenadas del mundo plano
    const g = [camara.x, camara.y, camara.ang];
    [camara.x, camara.y] = camPlana; camara.ang = ang - a - Math.PI / 2;
    try {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.translate(VW / 2 + tx, VH / 2 + ty); ctx.scale(z, z); ctx.rotate(-camara.ang); ctx.translate(-camara.x, -camara.y);
      fn();
    } finally { [camara.x, camara.y, camara.ang] = g; }
  };
  dibujarFondo(1);
  espacio();
  const otros = Object.keys(LUGARES).filter(k => (k !== id || !plano) && (v.libre || k === 'verde') && desdeLugar(k, v.x, v.y).s < 1000);
  otros.sort((p, q) => (p === id) - (q === id) || !!LUGARES[p].luna - !!LUGARES[q].luna); // las lunas delante de su planeta, y lo más cercano encima
  for (const k of otros) dibujarLugar(k, v, z);
  if (!v.libre) dibujarAsteroideHogar(v);
  if (plano) {
    sueloVisto = T;
    if (f.p.aire) { ctx.save(); ctx.translate(v.x, v.y); ctx.rotate(a + Math.PI / 2); pintarAire(id, f, z, vista); ctx.restore(); }
    if (sucio) { mctx.putImageData(imgMundo, 0, 0); sucio = false; }
    const astros = suave((f.p.plano - f.h) / (f.p.plano * 0.6));
    enPlano(() => {
      ctx.save();
      cieloDesdeNave(id, { limite: VH / 2 + (CIELO - opacoHasta(f) - camara.y) * z, astros });
      ctx.restore();
      dibujarFondoNucleo(1);
      dibujarEnvuelto(() => { dibujarSueloVivo(); dibujarAgua(); });
    });
    espacio(); ctx.save(); ctx.translate(v.x, v.y); ctx.rotate(a + Math.PI / 2); dibujarNubesDelCielo(id, f, a, vista); ctx.restore();
  }
  espacio();
  for (const q of v.ast) ctx.drawImage(q.cv, Math.round(q.x - q.cv.width / 2), Math.round(q.y - q.cv.height / 2));
  for (const b of v.balas) {
    ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(Math.atan2(b.vy, b.vx));
    ctx.fillStyle = RAMP.rojo[3]; ctx.fillRect(-5, -1, 7, 3); ctx.fillStyle = RAMP.oro[4]; ctx.fillRect(-3, -0.5, 6, 2);
    ctx.restore();
  }
  for (const p of v.part) { ctx.globalAlpha = clamp(p.t / p.t0 * 1.5, 0, 1); ctx.fillStyle = p.c; ctx.fillRect(Math.round(p.x), Math.round(p.y), 1, 1); }
  ctx.globalAlpha = 1;
  dibujarFlotantes(v); // (espacio.js)
  dibujarNaveConTripulacion(v.x, v.y, v.ang, v.giro);
  dibujarBarcosVuelo(v); // las demás naves pasan siempre por encima de la nuestra (ratas.js)
  // la misma luz que abajo en el planeta (día, noche, cuevas), que aumenta a medida que bajas (ambiente.js)
  if (plano) { const alta = f.p.aire ? 220 : f.p.plano; enPlano(() => aplicarLuz(clamp((alta - f.h) / (alta * 0.75), 0, 1))); espacio(); }
  halosEspacio(v); // luces de la turbina, disparos y explosiones (cosmos.js)
  const D = v.libre ? LUGARES[mapa.destino] : LUGARES.verde;
  if (D && v.fase === 'volar' && D !== (plano && LUGARES[id]) && Math.floor(tiempo * 3) % 3) dibujarFlecha(v.x, v.y, Math.atan2(D.y - v.y, D.x - v.x));
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  if (v.fase === 'volar' || v.fase === 'salida') dibujarMinimapa(v); // (cosmos.js)
}
// en el primer viaje el asteroide hogar es el que acabas de dejar, con el agujero de la nave
function dibujarAsteroideHogar(v) {
  const A = v.asteroide;
  if (terrenoCargado && MUNDO === 1) dibujarTerrenoEspacio();
  else if (A.img) ctx.drawImage(A.img, A.ox, A.oy);
}
if (window.AM) Object.assign(window.AM, { formaLugar, perfilDe, desdeLugar, lugarCercano, alturaVista, naveEnPlano });
