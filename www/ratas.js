// ============================================================
//  CAPÍTULO 4: PEPITAS, NAVE VARADA Y RATAS DEL ESPACIO
// ============================================================

// ---------- pepitas: minerales sueltos que sobreviven a las explosiones ----------
let pepitas = [];
const COL_PEPITA = {
  hierro: ['#d98b5a', '#e8e8e8'], polvora: ['#4a4a55', '#9e9e9e'], carbon: ['#2b2b30', '#6a6a78'],
  hojas: ['#4a8a20', '#00e436'], cristal: ['#29adff', '#ff77a8'], oro: ['#ffa300', '#ffec27'], madera: ['#6b3e26', '#ab5236'],
};
function soltarPepita(x, y, k, vx = 0, vy = 0, n = 1) { // n: cuántas unidades trae (litium-max)
  if (pepitas.length < 150) pepitas.push({ x, y, k, vx, vy, n, t: 0, quieta: false });
}
// la explosión deja los minerales como pepitas que se pueden recoger
function pepitasDeExplosion(sueltas, bx, by) {
  const porTipo = {};
  for (const s of sueltas) (porTipo[s[2]] = porTipo[s[2]] || []).push(s);
  for (const k in porTipo) {
    const l = porTipo[k];
    if (k === 'litio') { for (let q = l.length; q > 0; q -= 9) soltarPepita(l[q - 1][0] + 0.5, l[q - 1][1] + 0.5, k, (Math.random() - 0.5) * 24, -20, Math.min(9, q)); continue; } // cada píxel vale 1 (cucanave.js)
    if (l.length < 3) continue;
    const n = Math.max(1, Math.round(l.length / 9));
    for (let j = 0; j < n; j++) {
      const [x, y] = l[Math.floor(Math.random() * l.length)];
      soltarPepita(x + 0.5, y + 0.5, k, (x - bx) * 3 + (Math.random() - 0.5) * 10, (y - by) * 3 + (Math.random() - 0.5) * 10);
    }
  }
}
function actualizarPepitas(dt) {
  for (const p of pepitas) {
    p.t += dt;
    const up = arribaLocal(p.x, p.y);
    if (p.quieta) {
      // si cavan debajo, vuelve a caer
      if (!solidoGato(tipo(Math.floor(p.x - up[0] * 2), Math.floor(p.y - up[1] * 2)))) p.quieta = false;
    } else {
      p.vx -= up[0] * 90 * dt; p.vy -= up[1] * 90 * dt;
      const nx = p.x + p.vx * dt, ny = p.y + p.vy * dt;
      if (solidoGato(tipo(Math.floor(nx), Math.floor(ny)))) {
        p.vx *= -0.25; p.vy *= -0.25;
        if (Math.hypot(p.vx, p.vy) < 10) { p.quieta = true; p.vx = p.vy = 0; }
      } else { p.x = nx; p.y = ny; }
    }
    if (gato.vivo && gato.visible && p.t > 0.4 && Math.hypot(p.x - gato.x, p.y - gato.y) < 7) {
      p.fuera = true;
      if (recogerEspecial(p.k, p.n)) continue; // (cucanave.js)
      inv.bolsa[p.k] = (inv.bolsa[p.k] || 0) + 1;
      p.k === 'oro' ? SFX.comprar() : SFX.hierro();
      aviso(`+1 ${MATERIALES[p.k]}`, 1.2);
    }
    if (!enMundo(Math.floor(p.x), Math.floor(p.y))) p.fuera = true;
  }
  pepitas = pepitas.filter(p => !p.fuera);
}
function dibujarPepitas() {
  for (const p of pepitas) {
    if (p.k === 'litio') { ctx.drawImage(cvLitio, Math.round(p.x - 1.5), Math.round(p.y - 3)); continue; }
    if (p.k === 'huevo') { ctx.drawImage(SPR.huevoCuca, Math.round(p.x - 2), Math.round(p.y - 5)); continue; }
    const c = COL_PEPITA[p.k] || ['#fff', '#fff'], x = Math.round(p.x - 1.5), y = Math.round(p.y - 1.5);
    ctx.fillStyle = c[0]; ctx.fillRect(x, y, 3, 3);
    ctx.fillStyle = Math.floor(tiempo * 4 + p.x) % 4 ? c[1] : '#fff'; ctx.fillRect(x, y, 1, 1);
  }
}

// ============================================================
//  NAVE VARADA: sin energía en pleno viaje, la nave se vuelve un mundito
// ============================================================
let varado = null;
let ratas = [], laseres = [], restos = [], tLaser = 0;
const CARGA_VARADO = 50; // la nave no se mueve hasta tener esta carga

// estampa un dibujo como celdas sólidas del terreno; devuelve las celdas puestas
// la nave queda detenida apuntando hacia donde iba: si iba a la izquierda, todo se dibuja en espejo
let espejoVarado = false;
const mx = x => espejoVarado ? 2 * CX - x : x;           // un punto
const mxc = x => espejoVarado ? 2 * CX - 1 - x : x;      // una celda
function dibujarEspejado(im, x, y, w, h) {
  if (!espejoVarado) { ctx.drawImage(im, Math.round(x), Math.round(y), w, h); return; }
  ctx.save(); ctx.translate(2 * CX, 0); ctx.scale(-1, 1);
  ctx.drawImage(im, Math.round(x), Math.round(y), w, h);
  ctx.restore();
}
function estamparDibujo(filas, x0, y0, esc, esSolido, sinVoltear = false) {
  const puestas = [], ancho = Math.max(...filas.map(f => f.length)) * esc;
  const xEsp = sinVoltear && espejoVarado ? 2 * CX - x0 - ancho : null; // en espejo pero sin dar vuelta el dibujo (letras)
  filas.forEach((f, y) => {
    for (let x = 0; x < f.length; x++) {
      const col = PALETA[f[x]];
      if (!col || !esSolido(x, y)) continue;
      const c = rgb(col);
      for (let j = 0; j < esc; j++) for (let i = 0; i < esc; i++) {
        const cx = xEsp !== null ? xEsp + x * esc + i : mxc(x0 + x * esc + i), cy = y0 + y * esc + j;
        if (!enMundo(cx, cy)) continue;
        const k = idx(cx, cy);
        if (T[k] !== VACIO) continue;
        T[k] = NAVE; colExtra[k] = c; vis[k] = 1; pintar(k); puestas.push(k);
      }
    }
  });
  return puestas;
}
function generarNaveVarada() {
  MUNDO = 3;
  prepararMundo(125, 0, false); // la nave varada no se desenrolla
  rocas = []; andamios = []; ramas = []; arboles = []; peces = []; aguaAct = new Set(); lavaAct = new Set();
  naveCaida = null; pepitas = []; ratas = []; laseres = []; restos = [];
  atmosfera = null;
  const f = filasNave(), w = Math.max(...f.map(r => r.length)), h = f.length;
  const x0 = Math.round(CX - w), y0 = Math.round(CY - h);
  estamparDibujo(f, x0, y0, 2, () => true);
  pintarNaveVaradaHD(x0, y0); // los colores de la nave detallada (nave.js)
  calcularCampo();
  const pr = techo(mx(CX - 10)), pp = techo(mx(CX - 18));
  robot.x = pr[0]; robot.y = pr[1]; robot.panel = pp;
  const pc = techo(mx(CX + 2)); casa.x = pc[0]; casa.y = pc[1];
  for (let i = 0; i < N; i++) pintar(i);
}
// el Make-o-matic avisa de muchas formas distintas que se acabó la energía
const DIALOGOS_SIN_ENERGIA = [
  [['robot', '¡Bip! Parece que se nos acabó la energía. Voy a instalar los paneles solares.'], ['robot', 'Llévate la pistola láser de la nave, por si aparecen peligros afuera. El espacio es un lugar peligroso.']],
  [['robot', 'Bzzzt... Batería en cero. La nave se quedó flotando.'], ['robot', 'Despliego los paneles solares. Tú toma la pistola láser del compartimento: nunca se sabe quién anda por aquí.']],
  [['michi', '¿Miau? ¿Por qué se apagó todo?'], ['robot', 'Nos quedamos sin energía, michi. Instalaré los paneles solares.'], ['robot', 'Mientras tanto, lleva la pistola láser. El espacio está lleno de sorpresas... y no todas son amables.']],
  [['robot', 'Alerta: energía agotada. Repito: ENERGÍA AGOTADA.'], ['robot', 'Plan B: paneles solares. Plan C: tú con la pistola láser vigilando afuera. ¡El espacio es peligroso!']],
  [['robot', 'Uy. Ese sonido no me gustó nada. Creo que gastamos toda la batería.'], ['robot', 'Saco los paneles solares y esperamos. Toma la pistola láser de la nave, por si acaso.']],
  [['robot', 'Bip bup... la aguja de energía marca cero. ¡Cero!'], ['robot', 'Voy a armar los paneles solares. Agarra la pistola láser: las ratas del espacio huelen las naves apagadas.']],
  [['michi', '¡Miau! ¡Nos quedamos quietos!'], ['robot', 'Sí, se acabó la energía. Paneles solares, ¡despliéguense!'], ['robot', 'Toma la pistola láser, michi. Afuera puede pasar cualquier cosa.']],
  [['robot', 'Informe técnico: motor dormido, batería vacía, robot preocupado.'], ['robot', 'Solución: instalo los paneles solares. Recomendación: lleva la pistola láser. El espacio no perdona.']],
  [['robot', 'Creo que nos excedimos con el acelerador. No queda ni una chispa de energía.'], ['robot', 'Pondré los paneles al sol. Tú lleva la pistola láser de la nave, que estamos en medio de la nada.']],
  [['robot', 'Glup. La energía se terminó justo aquí, lejos de todo.'], ['robot', 'Instalo los paneles solares ahora mismo. Y tú, ¡no salgas sin la pistola láser! El espacio es un lugar peligroso.']],
  [['robot', 'Bip... bip... biiiip. Así suena una nave sin energía.'], ['robot', 'A cargar con los paneles solares. La pistola láser está en la nave: llévala, por si vienen visitas.']],
  [['michi', 'Make-o-matic, ¿qué fue ese ruido?'], ['robot', 'Era el motor apagándose. Se nos acabó la energía.'], ['robot', 'Despliego los paneles solares. Lleva la pistola láser: aquí afuera hay piratas, cometas y quién sabe qué más.']],
];
let ultimoDialogo = -1;
const DIALOGOS_EMBOSCADA = [
  [['robot', '¡Nos engancharon con un arpón! ¡Son las ratas del espacio!'], ['robot', '¡Toma la pistola láser de la nave! ¡Nos van a abordar!']],
  [['michi', '¡Miau! ¡Algo nos atrapó!'], ['robot', '¡Arpones de ratas! Agarra la pistola láser y defiende la nave.']],
  [['robot', 'Alerta: nave enganchada. Ratas del espacio a la vista.'], ['robot', 'La pistola láser está en la nave. ¡Que no se lleven nuestras cosas!']],
];
// la nave queda quieta en el espacio y se vuelve un mundito: sin energía, o enganchada por las ratas
function vararNave(tipoVarado = 'sinEnergia', barcoVuelo = null) {
  const v = vuelo, emboscada = tipoVarado === 'emboscada', parada = tipoVarado === 'comerciante', frenado = tipoVarado === 'frenado', sinEnergia = !emboscada && !parada && !frenado;
  // la nave queda mirando hacia donde iba (en la pantalla)
  // la nave ya quedó derecha en el espacio: la cámara no gira, solo se acerca
  espejoVarado = Math.cos(v.ang) < 0;
  const camAng = 0; // la cámara gira suave hasta dejar la nave derecha en pantalla
  vuelo = null;
  if (terrenoCargado) liberarTerreno();
  generarNaveVarada();
  terreno = { x: v.x, y: v.y }; terrenoCargado = true; terrenoDe = 'varado';
  const encuentro = emboscada ? 'ratas' : sortearEncuentro(); // frenado a voluntad: lo mismo que sin batería (pueden pasar cosas)
  varado = { tRatas: emboscada ? 0 : parada ? 25 + Math.random() * 20 : 3 + Math.random() * 4, lluvia: null, encuentro, barco: null, ganado: false, cofres: [], origen: v.origen, comerciante: null, rescateEmergencia: !!v.rescate && !v.remolque,
    minimo: !sinEnergia && v.energia > 15 ? 0 : CARGA_VARADO, emboscada, camAng, vuelo: v }; // el viaje queda en pausa, con todo lo que había alrededor
  nave.carga = sinEnergia ? 0 : Math.max(0, v.energia); nave.descubierta = true; nave.reparada = 2;
  nave.casco = v.casco === undefined ? 100 : v.casco;
  quesoSuelto = null; inv.sel = 'laser'; inv.laser = true; // la pistola láser queda con el michi
  gato.nave = null;
  aparecerEnCasa();
  { const pg = techo(mx(CX - 7)); gato.x = pg[0]; gato.y = pg[1] - 3; gato.vu = 0; } // el michi sigue donde iba sentado en vuelo
  { const c = aLocal(camara.x, camara.y); camara.x = c[0]; camara.y = c[1]; } // la cámara sigue donde estaba y gira de a poco
  gato.miraLocal = [1, 0];
  const up = arribaLocal(gato.x, gato.y); gato.mira = [-up[1], up[0]]; gato.apunta = gato.mira.slice();
  particulas = []; bombas = []; despegue = null;
  $('hud-vuelo').classList.add('oculto'); $('hud').classList.remove('oculto');
  etiquetasBotones('juego');
  estado = 'juego';
  if (emboscada) {
    SFX.golpe(); camara.temblor = 0.6;
    // el barco sigue a la vista mientras habla el Make-o-matic: el diálogo detiene el juego, así que se pone ahora y no después
    if (barcoVuelo) traerBarcoDeVuelo(varado, barcoVuelo, 1.6, true);
    decir(DIALOGOS_EMBOSCADA[Math.floor(Math.random() * DIALOGOS_EMBOSCADA.length)]);
    return;
  }
  if (parada) {
    decir([['robot', '¡Un kiosko espacial nos hace señas! Paremos un ratito a comprar.']]);
    return;
  }
  sonidoApagado();
  if (frenado) {
    setTimeout(() => { if (estado === 'juego' && MUNDO === 3) decir([['robot', cucanavesAtacando(varado && varado.vuelo) || cucasABordo() ? '¡Nave detenida! Las cucatrucas suben a pelear: ¡usa la pistola láser!' : '¡Nave detenida! Puedes salir a estirar las patas. Cuando quieras seguir, háblame y despegamos.']]); }, 1000);
    return;
  }
  let k = Math.floor(Math.random() * DIALOGOS_SIN_ENERGIA.length);
  if (k === ultimoDialogo) k = (k + 1) % DIALOGOS_SIN_ENERGIA.length;
  ultimoDialogo = k;
  setTimeout(() => {
    if (estado !== 'juego' || MUNDO !== 3) return;
    decir(DIALOGOS_SIN_ENERGIA[k], () => aviso(`Dispara con ${tecla('X')} · la nave se mueve con ${CARGA_VARADO}% de batería`, 4));
  }, 1400);
}
// el sonido de turbina apagándose
function sonidoApagado() {
  if (!actx || !sonidoOn) return;
  const t = actx.currentTime;
  const voz = (tipo, f0, f1, vol, dur) => {
    const o = actx.createOscillator(), g = actx.createGain();
    o.type = tipo; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.linearRampToValueAtTime(vol * 0.7, t + dur * 0.6); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g).connect(actx.destination); o.start(t); o.stop(t + dur);
  };
  voz('sawtooth', 620, 28, 0.07, 2.8);
  voz('square', 930, 40, 0.025, 2.6);
  voz('sine', 180, 22, 0.12, 3);
  setTimeout(() => { ruidoS(0.25, 0.15, 300); tono(70, 0.25, 'sine', 0.15, 40); }, 2700);
  setTimeout(() => tono(55, 0.2, 'sine', 0.1, 30), 3100);
}
// el primer punto sólido bajando en la columna x (gravedad plana)
function techo(x) {
  x = Math.round(x);
  for (let y = 1; y < H; y++) if (solidoGato(tipo(x, y))) return [x, y];
  return [x, CY];
}
// gravedad de la nave varada: cada lugar es atraído hacia el casco más cercano
let campoX = new Float32Array(0), campoY = new Float32Array(0);
function calcularCampo() {
  let A = new Float32Array(N), B2 = new Float32Array(N);
  for (let i = 0; i < N; i++) A[i] = solidoGato(T[i]) ? 1 : 0;
  const rr = 5, n = rr * 2 + 1;
  const pasada = (src, dst, horiz) => {
    for (let a = 0; a < (horiz ? H : W); a++) {
      let s = 0;
      const at = b => horiz ? src[a * W + b] : src[b * W + a];
      const L = horiz ? W : H;
      for (let b = -rr; b <= rr; b++) if (b >= 0 && b < L) s += at(b);
      for (let b = 0; b < L; b++) {
        if (horiz) dst[a * W + b] = s / n; else dst[b * W + a] = s / n;
        const sale = b - rr, entra = b + rr + 1;
        if (sale >= 0) s -= at(sale);
        if (entra < L) s += at(entra);
      }
    }
  };
  for (let k = 0; k < 2; k++) { pasada(A, B2, true); pasada(B2, A, false); }
  campoX = new Float32Array(N); campoY = new Float32Array(N);
  for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
    const i = y * W + x, gx = A[i + 1] - A[i - 1], gy = A[i + W] - A[i - W], m = Math.hypot(gx, gy);
    if (m > 0.0015) { campoX[i] = -gx / m; campoY[i] = -gy / m; }
  }
}
// dirección "arriba" del campo (suavizada), o null lejos de todo casco
function arribaCampo(x, y) {
  const x0 = Math.floor(x - 0.5), y0 = Math.floor(y - 0.5), fx = x - 0.5 - x0, fy = y - 0.5 - y0;
  let ux = 0, uy = 0;
  for (const [dx, dy, w] of [[0, 0, (1 - fx) * (1 - fy)], [1, 0, fx * (1 - fy)], [0, 1, (1 - fx) * fy], [1, 1, fx * fy]]) {
    const xx = x0 + dx, yy = y0 + dy;
    if (!enMundo(xx, yy)) continue;
    const i = idx(xx, yy); ux += campoX[i] * w; uy += campoY[i] * w;
  }
  const m = Math.hypot(ux, uy);
  return m > 0.2 ? [ux / m, uy / m] : null;
}
function arribaVarado(x, y) {
  const u = arribaCampo(x, y);
  if (u) return u;
  const dx = x - CX, dy = y - CY, l = Math.hypot(dx, dy) || 1; // lejos: hacia el centro de la nave
  return [dx / l, dy / l];
}
// con la cámara quieta, el joystick se lee en la pantalla; al dar la vuelta a una esquina se sigue caminando
function joystickPantalla(ix, iy, up, der) {
  if (Math.hypot(ix, iy) < 0.3) { gato.joyMemo = null; return [ix, iy]; }
  const ca = Math.cos(camara.ang), sa = Math.sin(camara.ang); // la pantalla puede estar girada
  [ix, iy] = [ix * ca - iy * sa, ix * sa + iy * ca];
  let lx = ix * der[0] + iy * der[1], ly = -(ix * up[0] + iy * up[1]);
  const mismo = gato.joyMemo && Math.hypot(ix - gato.joyMemo[0], iy - gato.joyMemo[1]) < 0.4;
  if (mismo) { lx = gato.pasoMem; ly = 0; } // mientras no cambie el joystick, sigue en la misma dirección
  else if (Math.abs(lx) >= 0.45) { gato.pasoMem = Math.sign(lx); gato.joyMemo = [ix, iy]; }
  return [lx, ly];
}
function camaraVarado(dt) {
  const B = varado && varado.barco, C = varado && varado.comerciante, k = Math.min(1, dt * 3);
  let tx = CX, ty = CY - 4, z = 1.65;
  if (kioskoCapturado()) { tx = mx(CX - 10); ty = CY - 26; z = 1.05; } // se abre para ver cómo se llevan el kiosko
  else {
    // encuadra nuestra nave y todas las que tiene al lado; con más visitas se abre
    const caja = [CX - 40, CY - 34, CX + 40, CY + 30], sumar = (x0, y0, x1, y1) => { caja[0] = Math.min(caja[0], x0); caja[1] = Math.min(caja[1], y0); caja[2] = Math.max(caja[2], x1); caja[3] = Math.max(caja[3], y1); };
    let visitas = 0;
    const nave1 = (cx, cy, w, h) => { visitas++; sumar(cx - w / 2, cy - h / 2, cx + w / 2, cy + h / 2); };
    if (B && (B.fase === 'atracado' || (B.fase === 'llega' && B.t > B.dur * 0.4))) nave1(mx(B.x0 + B.w / 2), B.y0 + B.h / 2, B.w, B.h);
    if (C && (C.fase === 'abierto' || (C.fase === 'llega' && C.t > 2.5))) nave1(mx(C.x0 + C.w / 2), C.y0 + C.h / 2, C.w, C.h);
    for (const c of (varado && varado.vuelo && varado.vuelo.cucanaves) || []) if (c.enNave && c.dSitio < 70) { const [x, y] = aLocal(c.x, c.y); nave1(x, y, CUCANAVE_HD.w, CUCANAVE_HD.h); }
    if (visitas) {
      tx = (caja[0] + caja[2]) / 2; ty = (caja[1] + caja[3]) / 2;
      z = clamp(Math.min(VW / (caja[2] - caja[0] + 16), VH / (caja[3] - caja[1] + 16)), 0.8, 1.65);
    }
    // el michi nunca se pierde de vista, aunque se vaya en otra nave
    if (gato.vivo) { const a = Math.max(0, VW / 2 / z - 28), b = Math.max(0, VH / 2 / z - 24); tx = clamp(tx, gato.x - a, gato.x + a); ty = clamp(ty, gato.y - b, gato.y + b); }
  }
  camara.x = lerp(camara.x, tx, k); camara.y = lerp(camara.y, ty, k);
  camara.z = lerp(camara.z, z, k);
  girarCamara(dt, varado ? varado.camAng : 0, 4);
}
// en el tutorial (hasta volver a casa por primera vez con el GPS) no hay ratas
function ratasPermitidas() { return !!mapa.volvio; }
function sortearEncuentro() {
  const r = Math.random();
  if (r < 0.2 && ratasPermitidas()) return 'ratas';
  if (r > 0.86 && ratasPermitidas()) return 'cucas'; // pasa una nave de cucatrucas (cucanave.js)
  return r < 0.52 ? 'comerciante' : r < 0.8 ? 'asteroides' : 'nada';
}
// los encuentros no se esperan unos a otros: apenas empieza uno, ya corre el reloj del siguiente
function programarOtro(V) { V.encuentro = sortearEncuentro(); V.tRatas = 25 + Math.random() * 20; }
function nuevoEncuentro(V, espera) {
  if (!V) return;
  V.encuentro = sortearEncuentro(); V.tRatas = espera;
  // a veces pasan dos cosas a la vez: ratas mientras está el comerciante (él ayuda), o meteoritos durante el abordaje
  V.doble = null;
  const r = Math.random();
  if (V.encuentro === 'comerciante' && ratasPermitidas() && r < 0.3) V.doble = 'ratas';
  else if ((V.encuentro === 'ratas' && r < 0.3) || (V.encuentro === 'comerciante' && r > 0.8)) V.doble = 'lluvia';
}
// ---------- lluvia de asteroides con la nave detenida ----------
function empezarLluvia(V) {
  V.lluvia = { t: 15, tSale: 0, ang: Math.random() * Math.PI * 2, ast: [] };
  aviso('¡Lluvia de asteroides! Dispárales: algunos traen minerales', 3);
  SFX.temblor();
}
function actualizarLluvia(V, dt) {
  const L = V.lluvia;
  if (!L) return;
  L.t -= dt; L.tSale -= dt;
  if (L.t > 0 && L.tSale <= 0) {
    L.tSale = 1.4 + Math.random() * 1;
    const a = L.ang + (Math.random() - 0.5) * 1.2, r = 3 + Math.random() * 4;
    const x = CX + Math.cos(a) * 170, y = CY + Math.sin(a) * 170;
    const tx = CX + (Math.random() - 0.5) * 90, ty = CY + (Math.random() - 0.5) * 50, d = Math.hypot(tx - x, ty - y), s = 14 + Math.random() * 8; // lentos: da tiempo a dispararles
    L.ast.push({ x, y, r, vx: (tx - x) / d * s, vy: (ty - y) / d * s, cv: hacerAsteroide(r, Math.random) });
  }
  for (const a of L.ast) {
    a.x += a.vx * dt; a.y += a.vy * dt;
    if (Math.hypot(a.x - CX, a.y - CY) > 240) { a.fuera = true; continue; }
    if (solidoGato(tipo(Math.floor(a.x), Math.floor(a.y)))) { // choca con la nave
      a.fuera = true; camara.temblor = Math.max(camara.temblor, 0.25); SFX.golpe();
      for (let k = 0; k < 10; k++) particula(a.x, a.y, (Math.random() - 0.5) * 50, (Math.random() - 0.5) * 50, '#a9aaaf', 0.6);
    } else if (ratas.some(r => !r.fuera && r.espera <= 0 && Math.hypot(a.x - r.x, a.y - r.y) < a.r + 4)) { // un meteorito aplasta a una rata
      a.fuera = true;
      const r = ratas.find(q => !q.fuera && q.espera <= 0 && Math.hypot(a.x - q.x, a.y - q.y) < a.r + 4);
      explotarRata(r); aviso('¡Un meteorito aplastó a una rata!', 2);
      for (let k = 0; k < 8; k++) particula(a.x, a.y, (Math.random() - 0.5) * 50, (Math.random() - 0.5) * 50, '#a9aaaf', 0.5);
    } else if (gato.vivo && Math.hypot(a.x - gato.x, a.y - gato.y) < a.r + 4) {
      a.fuera = true; SFX.golpe(); gato.vu = 50;
      aviso('¡Auch! Un asteroide le pegó al michi', 2);
      danarGato(2, 'asteroide'); // (cucas.js)
      for (let k = 0; k < 8; k++) particula(a.x, a.y, (Math.random() - 0.5) * 50, (Math.random() - 0.5) * 50, '#a9aaaf', 0.5);
    }
  }
  L.ast = L.ast.filter(a => !a.fuera);
  if (L.t <= 0 && !L.ast.length) { V.lluvia = null; aviso('Pasó la lluvia de asteroides', 2); nuevoEncuentro(V, 10 + Math.random() * 8); }
}
function laserAAsteroide(l) {
  const L = varado && varado.lluvia;
  if (!L) return false;
  for (const a of L.ast) {
    if (a.fuera || Math.hypot(a.x - l.x, a.y - l.y) > a.r + 2) continue;
    a.fuera = true;
    ruidoS(0.2, 0.12, 700);
    for (let k = 0; k < 12; k++) particula(a.x, a.y, (Math.random() - 0.5) * 60, (Math.random() - 0.5) * 60, k % 2 ? '#a9aaaf' : '#ffec27', 0.5);
    if (Math.random() < 0.55) soltarPepita(a.x, a.y, ['hierro', 'carbon', 'cristal', 'polvora'][Math.floor(Math.random() * 4)], a.vx * 0.3, a.vy * 0.3);
    return true;
  }
  return false;
}
function dibujarLluvia() {
  const L = varado && varado.lluvia;
  if (!L) return;
  for (const a of L.ast) ctx.drawImage(a.cv, Math.round(a.x - a.cv.width / 2), Math.round(a.y - a.cv.height / 2));
}
// ---------- lanzar explosivos (solo rompen por encima el barco de las ratas) ----------
function lanzarBomba() {
  if (!(inv.bombas > 0)) return;
  inv.bombas--;
  const d = gato.apunta || gato.mira, up = arribaGato();
  bombas.push({ x: gato.x + d[0] * 5, y: gato.y + d[1] * 5, t: 2.2, vx: d[0] * 90 + up[0] * 40, vy: d[1] * 90 + up[1] * 40, quieta: false });
  aviso('¡Explosivo lanzado! ¡Aléjate!', 1.6); tono(1200, 0.05);
}
function romperBarcoRatas(bx, by, rad) {
  const B = varado && varado.barco;
  if (MUNDO !== 3 || !B || B.fase !== 'atracado') return;
  const quitar = [];
  for (const k of B.celdas) {
    if (T[k] !== NAVE) continue;
    const x = k % W, y = (k / W) | 0;
    if (Math.hypot(x - bx, y - by) > rad) continue;
    if ([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => tipo(x + dx, y + dy) === VACIO)) quitar.push(k); // solo la capa de afuera
  }
  for (const k of quitar) {
    T[k] = VACIO; pintar(k);
    if (Math.random() < 0.3) particula(k % W, (k / W) | 0, (Math.random() - 0.5) * 50, (Math.random() - 0.5) * 50, '#ab5236', 0.8);
  }
  if (quitar.length) calcularCampo();
}
function cargaMinima() { return MUNDO === 3 ? (varado ? varado.minimo : CARGA_VARADO) : 100; }
function ratasABordo() { return cucasABordo() || MUNDO === 3 && ratas.some(r => !r.fuera && !r.derrotada); } // o cucatrucas (cucanave.js)
// despegar desde la nave varada: se sigue volando desde donde quedó
function despegarVarado() {
  recentrarGiro(); // (giro.js)
  const cam = aEspacio(camara.x, camara.y);
  camara.x = cam[0]; camara.y = cam[1];
  const x = terreno.x, y = terreno.y, origen = varado ? varado.origen : lugarActual;
  // el kiosko y el barco de las ratas se quedan donde estaban (y las ratas nos siguen)
  const quedan = { barcos: [], kioscos: [] }, V = varado;
  if (V && V.comerciante && V.comerciante.fase !== 'parte') {
    const c = V.comerciante, [kx, ky] = aEspacio(mx(c.x + c.w / 2), c.y + c.h / 2);
    quedan.kioscos.push({ x: kx, y: ky, vx: 0, vy: 0, t: 0, espera: 5, remolca: !!c.remolque });
  }
  if (V && V.barco && V.barco.fase !== 'parte') {
    const B = V.barco, [bx, by] = aEspacio(mx(B.x + B.w / 2), B.y + B.h / 2);
    if (V.ganado) { quedan.barcos.push({ x: bx, y: by, vx: (Math.random() - 0.5) * 8, vy: (Math.random() - 0.5) * 8, golpes: 0, blanco: 0, abandonado: true, cofres: 1 + cofresCerrados(V).length }); V.cofres = []; } // vacío, a la deriva, con los cofres que no abrimos
    else quedan.barcos.push({ x: bx, y: by, vx: 0, vy: 0, golpes: 0, huye: false, blanco: 0, cdArpon: 3 });
  } else if (V && V.barco) { // ya se iba: se sigue alejando
    const B = V.barco, [bx, by] = aEspacio(mx(B.x + B.w / 2), B.y + B.h / 2), lado = (B.cara < 0 ? -1 : 1) * (espejoVarado ? -1 : 1);
    quedan.barcos.push({ x: bx, y: by, vx: 60 * lado, vy: -30, golpes: 0, huye: true, blanco: 0 });
  }
  soltarCucanaves(V); // (convivencia.js)
  // los cofres que salieron de un barco roto y nadie abrió quedan flotando
  const sueltos = V ? cofresCerrados(V).map(c => { const [cx, cy] = aEspacio(c.x, c.y); return { tipo: 'tesoro', x: cx, y: cy, vx: (Math.random() - 0.5) * 8, vy: (Math.random() - 0.5) * 8, giro: 0, vgiro: Math.random() - 0.5, t: 180 }; }) : [];
  liberarTerreno();
  MUNDO = 2;
  varado = null; ratas = []; laseres = []; restos = []; pepitas = []; quesoSuelto = null; balasRata = [];
  const pausado = V && V.vuelo;
  if (pausado) { // se retoma el mismo viaje: los asteroides, barcos y kioskos siguen donde estaban
    vuelo = pausado;
    Object.assign(vuelo, { x, y, vx: 0, vy: 0, ang: espejoVarado ? Math.PI : 0, energia: Math.min(100, nave.carga), fase: 'volar', t: 3, rescate: false, casco: nave.casco === undefined ? 100 : nave.casco, avisoSin: false });
    if (V.rescateEmergencia) vuelo.rescate = true; // la nave sigue rota: el Make-o-matic retoma el aterrizaje de emergencia
    vuelo.barcos = (vuelo.barcos || []).concat(quedan.barcos); vuelo.kioscos = (vuelo.kioscos || []).concat(quedan.kioscos);
    for (const b of vuelo.barcos) { b.arpon = null; b.cdArpon = Math.max(b.cdArpon || 0, 3); }
  } else vuelo = {
    libre: true, origen, x, y, vx: 0, vy: 0, ang: espejoVarado ? Math.PI : 0, energia: Math.min(100, nave.carga), fase: 'volar', t: 3, giro: 0,
    balas: [], ast: [], part: [], tDisparo: 0, golpes: 0, casco: nave.casco === undefined ? 100 : nave.casco,
    barcos: quedan.barcos, tBarco: 25 + Math.random() * 15, kioscos: quedan.kioscos,
  };
  vuelo.flotantes = (vuelo.flotantes || []).concat(sueltos);

  gato.visible = false;
  $('hud').classList.add('oculto'); $('hud-vuelo').classList.remove('oculto');
  $('pista').classList.add('oculto'); $('cartel').classList.add('oculto');
  etiquetasBotones('vuelo');
  estado = 'vuelo';
  SFX.motor();
  aviso(mapa.destino ? `¡Seguimos! Rumbo a ${nombreDe(mapa.destino)}` : '¡Seguimos el viaje!', 3);
}

// ---------- el barco de las ratas que llega y se pega a la nave ----------
const BARCO_ESC = 2;
SPR.barcoMastiles = hacerSprite(SPRITES.barcoRatas.map((f, y) => [...f].map((c, x) => solidoBarco(x, y) ? '.' : c).join('')));
function solidoBarco(x, y) { return y >= 20 || (y >= 15 && x >= 27); } // mástiles y velas no se pisan
// el barco viene desde (xi, yi) y en 'dur' segundos queda pegado a la nave
function ponerBarcoQueLlega(V, xi, yi, dur) {
  const f = SPRITES.barcoRatas, w = f[0].length * BARCO_ESC, h = f.length * BARCO_ESC;
  const x0 = Math.round(CX + 30), y0 = Math.round(CY + 8 - 26.5 * BARCO_ESC);
  V.ganado = false; // barco nuevo, pelea nueva
  return V.barco = { fase: 'llega', t: 0, dur, x0, y0, x: xi, y: yi, xi, yi, w, h, celdas: [], voltear: false, cuerda: false };
}
// un barco del viaje pasa a ser el que nos aborda, sin moverse de donde se veía ni dejar de dibujarse
function traerBarcoDeVuelo(V, b, dur, cuerda = false) {
  const [lx, ly] = aLocal(b.x, b.y), im = SPR.barcoRatas;
  const B = ponerBarcoQueLlega(V, mx(lx) - im.width, ly - im.height, dur);
  mismaNave(b, B); // si el michi venía encima, sigue encima (gravedad.js)
  B.voltear = (caraDeBarco(b) < 0) !== espejoVarado; // venía mirando al otro lado: se da vuelta mientras se acerca
  B.cuerda = cuerda; // el arpón nos sigue teniendo enganchados
  B.golpes = b.golpes || 0; B.semGrietas = b.semGrietas; // y conserva sus grietas
  V.emboscada = false; V.llegaYa = false;
  programarOtro(V);
}
// una nave que llega frena de a poco: los últimos segundos queda tan cerca que se puede saltar a ella
const acercarse = k => 1 - (1 - k) ** 3;
function actualizarVarado(dt) {
  const V = varado;
  if (!V) return;
  tLaser -= dt;
  if (V.encuentro === 'comerciante' && !V.comerciante && (V.tRatas -= dt) <= 0) { llegarComerciante(); programarOtro(V); } // (vida.js)
  if (V.encuentro === 'cucas' && (V.tRatas -= dt) <= 0) { if (V.vuelo) pasarCucanave(V.vuelo); programarOtro(V); } // (cucanave.js)
  if (V.encuentro === 'nada' && (V.tRatas -= dt) <= 0) programarOtro(V);
  if (V.encuentro === 'ratas' && !V.barco && (V.emboscada || V.llegaYa || nave.carga < CARGA_VARADO - 8) && (V.tRatas -= dt) <= 0) {
    V.llegaYa = false;
    ponerBarcoQueLlega(V, CX + 520, CY - 300, 8); // desde bien lejos, fuera de la vista
    aviso('¡Se acerca un barco de ratas del espacio!', 3); SFX.temblor();
    V.emboscada = false;
    programarOtro(V);
  }
  actualizarVueloPausado(V, dt); // (espacio.js)
  actualizarComerciante(dt);
  actualizarQueso(dt);
  if (V.encuentro === 'asteroides' && !V.lluvia && (V.tRatas -= dt) <= 0) { empezarLluvia(V); programarOtro(V); }
  // eventos dobles
  const C0 = V.comerciante;
  if (V.doble === 'ratas' && C0 && C0.fase === 'abierto' && C0.t > 7 && !V.barco) {
    V.doble = Math.random() < 0.35 ? 'lluvia' : null; V.encuentro = 'ratas'; V.llegaYa = true; V.tRatas = 0;
  }
  if (V.doble === 'lluvia' && !V.lluvia && ((V.barco && V.barco.fase === 'atracado') || (C0 && C0.fase === 'abierto' && C0.t > 20))) { V.doble = null; empezarLluvia(V); }
  actualizarLluvia(V, dt);
  // los explosivos lanzados vuelan hasta caer en un casco
  for (const b of bombas) if (b.vx !== undefined && !b.quieta) {
    const up = arribaLocal(b.x, b.y);
    b.vx -= up[0] * 90 * dt; b.vy -= up[1] * 90 * dt;
    const nx = b.x + b.vx * dt, ny = b.y + b.vy * dt;
    if (solidoGato(tipo(Math.floor(nx), Math.floor(ny)))) b.quieta = true; else { b.x = nx; b.y = ny; }
  }
  const B = V.barco;
  if (B && B.fase === 'llega') {
    B.t += dt;
    const k = Math.min(1, B.t / B.dur), e = acercarse(k);
    B.x = lerp(B.xi, B.x0, e); B.y = lerp(B.yi, B.y0, e);
    if (k >= 1) atracarBarco(B);
  } else if (B && B.fase === 'atracado') {
    for (const r of ratas) if (r.espera > 0) r.espera -= dt;
    decidirAbordaje(V, B); // (abordaje.js)
  } else if (B && B.fase === 'parte') {
    moverBarcoQueParte(V, B, dt); // (abordaje.js)
  }
  if (gato.vivo && (gato.y > H - 8 || gato.y < 8 || gato.x < 8 || gato.x > W - 8)) { gato.nave = null; aparecerEnCasa(); aviso('¡El Make-o-matic te atrapó con su brazo extensible!', 3); }
  // con poca vitalidad se apunta más lento
  const rap = vidaLenta() ? 2.5 : 30, aObj = Math.atan2(gato.mira[1], gato.mira[0]);
  if (!gato.apunta) gato.apunta = gato.mira.slice();
  const aAct = Math.atan2(gato.apunta[1], gato.apunta[0]), da = ((aObj - aAct + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
  const aN = aAct + clamp(da, -rap * dt, rap * dt); gato.apunta = [Math.cos(aN), Math.sin(aN)];
  actualizarRatas(dt);
  actualizarAlas(dt); // (alas.js)
  actualizarLaseres(dt);
  actualizarBalasRata(dt); // (cucas.js)
  for (const p of restos) { p.x += p.vx * dt; p.y += p.vy * dt; p.t -= dt; }
  restos = restos.filter(p => p.t > 0);
  michiEntreNaves(); // (gravedad.js)
}
function atracarBarco(B) {
  B.fase = 'atracado';
  B.x = B.x0; B.y = B.y0;
  B.celdas = estamparDibujo(SPRITES.barcoRatas, B.x0, B.y0, BARCO_ESC, solidoBarco);
  pintarBarcoHD(B.celdas, B.x0, B.y0); // colores del barco detallado (nave.js)
  // una pasarela de abordaje tapa el hueco entre las dos naves
  const tabla = ['#5f574f', '#6b3e26', '#4a3f6b'].map(rgb);
  for (let y = B.y0 + 40; y <= CY + 24; y++) for (let x = Math.round(CX + 14); x <= B.x0 + 36; x++) {
    if (!enMundo(x, y)) continue;
    const k = idx(mxc(x), y);
    if (T[k] !== VACIO) continue;
    T[k] = NAVE; colExtra[k] = tabla[(y - B.y0) % 4 === 0 ? 2 : (x >> 2) & 1]; vis[k] = 1; pintar(k); B.celdas.push(k);
  }
  calcularCampo();
  camara.temblor = 0.4; SFX.golpe();
  B.puerta = techo(mx(B.x0 + 52));
  B.set = new Set(B.celdas); B.danio = 0;
  ratas = ratas.filter(r => r.de && !r.fuera); // las del otro barco siguen
  varado.comidas = 0;
  { const c = varado.comerciante; varado.ayuda = !!c && c.fase === 'abierto' && !c.muerto; }
  const n = 2 + Math.floor(Math.random() * 3) + (varado.ayuda ? 3 : 0), propias = []; // con el comerciante ayudando vienen más
  for (let i = 0; i < n; i++) {
    const up = arribaLocal(B.puerta[0], B.puerta[1]);
    propias.push({ x: B.puerta[0] + up[0] * 3, y: B.puerta[1] + up[1] * 3, vt: 0, vu: 0, vx: 0, vy: 0, hp: 3, estado: 'camina', botin: {}, cd: 0, anim: Math.random(), mira: -1, golpeT: 0, espera: i * 1.6, giro: 0, vaTienda: !!varado.ayuda && i % 2 === 1, armada: Math.random() < 0.3 });
  }
  ratas.push(...propias);
  elegirRataAlas(propias); // una va directo a desatornillar el ala (alas.js)
  aviso(`¡Abordaje! ${n} ratas del espacio. Dispárales con ${tecla('X')}`, 3.5);
}
function zarparBarco(B) {
  B.fase = 'parte'; B.t = 0;
  for (const k of B.celdas) if (T[k] === NAVE) { T[k] = VACIO; pintar(k); }
  B.celdas = [];
  calcularCampo();
  for (const p of pepitas) p.quieta = false;
  if (kioskoCapturado()) B.presa = varado.comerciante; // van por el kiosko (abordaje.js)
  const T0 = timonel();
  for (const r of ratas) if (r !== T0 && !r.de && !r.fuera && !r.derrotada) { // la que no alcanzó a subir queda flotando
    r.estado = 'flota'; r.derrotada = true; r.t = 0; r.vgiro = 2; r.vx = (Math.random() - 0.5) * 16; r.vy = -12;
  }
  aviso(B.presa ? '¡Las ratas zarparon por el comerciante! ¡Dispárale a la del timón!' : 'Las ratas se van con lo que robaron...', 3);
}
function ganarBatalla(B) {
  varado.ganado = true;
  premioTienda(); // si el comerciante peleó con nosotros (tienda.js)
  const p = techo(mx(B.x0 + 29));
  varado.cofres.push({ x: p[0], y: p[1], abierto: false }); // el de bonificación; el otro sigue escondido en el casco
  nuevoEncuentro(varado, 20 + Math.random() * 10);
  SFX.comprar();
  if (varado.comidas > 0) { aviso('¡Las cucatrucas acabaron con las ratas! Su barco quedó vacío, con un cofre en la cubierta y otro escondido en el casco', 4); return; }
  if (varado.cucas || varado.lluvia) { aviso('¡Derrotaste a las ratas! Dejaron un cofre en la cubierta y otro escondido en el casco', 3.5); return; } // sin diálogo: todavía hay pelea
  decir([
    ['robot', '¡Bip bup! ¡Derrotaste a las ratas del espacio!'],
    ['robot', 'Su barco quedó vacío. En la cubierta dejaron un cofre: ¡es tuyo!'],
    ['robot', 'Dicen que las ratas siempre esconden otro dentro del casco... Habría que romper el barco para sacarlo.'],
  ]);
}
function cercaCofre() {
  return (varado && varado.cofres.find(c => !c.abierto && !c.flota && Math.hypot(gato.x - c.x, gato.y - c.y) < 12)) || null;
}
// lo que trae un tesoro de las ratas: minerales variados o algo de oro
function premiosTesoro(lanzar, minerales) {
  const partes = [];
  if (minerales) {
    const tipos = ['hierro', 'carbon', 'polvora', 'cristal', 'hojas'].sort(() => Math.random() - 0.5).slice(0, 2 + Math.floor(Math.random() * 2));
    for (const k of tipos) { const n = 1 + Math.floor(Math.random() * 4); for (let j = 0; j < n; j++) lanzar(k); partes.push(`${n} ${MATERIALES[k]}`); }
  } else {
    const n = 1 + Math.floor(Math.random() * 4);
    for (let j = 0; j < n; j++) lanzar('oro');
    partes.push(`${n} de ORO`);
  }
  return partes;
}
function abrirCofre() {
  const c = cercaCofre();
  if (!c) return;
  c.abierto = true;
  const r = Math.random();
  if (r < 0.25) {
    SFX.no();
    decir([['michi', 'Está vacío... Solo hay migas de queso.']]);
    return;
  }
  const up = arribaLocal(c.x, c.y), lanzar = k => soltarPepita(c.x + up[0] * 4, c.y + up[1] * 4, k, up[0] * 25 + (Math.random() - 0.5) * 30, up[1] * 25 + (Math.random() - 0.5) * 30);
  const partes = premiosTesoro(lanzar, r < 0.6);
  SFX.comprar();
  aviso(`¡El cofre tenía ${partes.join(', ')}! Recógelo`, 3.5);
}

// un cofre se rompe con el láser o un explosivo: si estaba cerrado suelta lo que tenía; el abierto se deshace solo
function romperCofre(c, sinBotin) {
  varado.cofres = varado.cofres.filter(o => o !== c);
  ruidoS(0.3, 0.2, 600); SFX.golpe();
  for (let k = 0; k < 18; k++) particula(c.x, c.y - 2, (Math.random() - 0.5) * 60, (Math.random() - 0.5) * 60, ['#6b3e26', '#ab5236', '#ffec27'][k % 3], 0.8);
  if (c.abierto || sinBotin) return;
  const lanzar = k => soltarPepita(c.x, c.y - 3, k, (Math.random() - 0.5) * 40, (Math.random() - 0.5) * 40);
  const partes = premiosTesoro(lanzar, Math.random() < 0.6);
  aviso(`¡Rompiste el cofre! Soltó ${partes.join(', ')}`, 3);
}
function actualizarCofreAbierto(dt) {
  for (const c of varado ? varado.cofres : []) {
    if (!c.abierto) continue;
    c.tAbierto = (c.tAbierto || 0) + dt;
    if (c.tAbierto > 8) romperCofre(c, true); // ya vacío: se desarma
  }
}
// ---------- las ratas ----------
function moverCuerpo(o, d, cant, escalon, up) {
  const signo = Math.sign(cant);
  let rest = Math.abs(cant);
  while (rest > 0) {
    const p = Math.min(1, rest) * signo;
    const nx = o.x + d[0] * p, ny = o.y + d[1] * p;
    rest -= 1;
    if (!chocaGato(nx, ny)) { o.x = nx; o.y = ny; continue; }
    let ok = false;
    if (escalon) for (let k = 1; k <= 3 && !ok; k++) {
      const sx = nx + up[0] * k, sy = ny + up[1] * k;
      if (!chocaGato(sx, sy) && !chocaGato(o.x + up[0] * k, o.y + up[1] * k)) { o.x = sx; o.y = sy; ok = true; }
    }
    if (!ok) return false;
  }
  return true;
}
function actualizarRatas(dt) {
  for (const r of ratas) {
    if (r.fuera) continue;
    r.cd -= dt; r.golpeT -= dt;
    if (r.espera > 0) continue;
    if (r.estado === 'timon') { moverTimonel(r, dt); continue; } // (abordaje.js)
    if (r.estado === 'flota') { // empujada fuera del suelo: flota en el vacío
      const nx = r.x + r.vx * dt, ny = r.y + r.vy * dt;
      if (Math.abs(r.t) > 1.2 && chocaGato(nx, ny) && !r.fuera) { // tocó una superficie: se agarra y vuelve a la pelea
        r.estado = 'camina'; r.derrotada = false; r.vx = r.vy = 0; r.vu = 0; r.giro = 0; r.huye = false; r.tq = 0;
        if (!ratas.avisoAgarre) { ratas.avisoAgarre = true; aviso('¡Una rata que flotaba se agarró de la nave!', 2.5); }
        continue;
      }
      r.x = nx; r.y = ny; r.giro += r.vgiro * dt; r.t += dt;
      if (r.t > 30 || !enMundo(Math.floor(r.x), Math.floor(r.y))) r.fuera = true;
      continue;
    }
    const up = arribaLocal(r.x, r.y), der = [-up[1], up[0]];
    if (r.estado !== 'aire') r.tAire = 0;
    if (r.estado === 'aire') {
      if ((r.tAire = (r.tAire || 0) + dt) > 2.5) { r.estado = 'jet'; r.tj = 1.2; continue; } // dando vueltas en un hueco: sale con el propulsor
      r.vx -= up[0] * 60 * dt; r.vy -= up[1] * 60 * dt;
      const nx = r.x + r.vx * dt, ny = r.y + r.vy * dt;
      if (chocaGato(nx, ny)) { r.estado = 'camina'; r.vx = r.vy = 0; r.vu = 0; }
      else { r.x = nx; r.y = ny; }
      if (r.estado === 'aire' && !arribaCampo(r.x, r.y)) {
        r.estado = 'flota'; r.derrotada = true; r.t = 0; r.vgiro = (Math.random() < 0.5 ? -1 : 1) * (2 + Math.random() * 2);
        const s = Math.hypot(r.vx, r.vy) || 1;
        r.vx = r.vx / s * 14 + up[0] * 8; r.vy = r.vy / s * 14 + up[1] * 8;
        for (const k in r.botin) for (let j = 0; j < r.botin[k]; j++) soltarPepita(r.x, r.y, k, (Math.random() - 0.5) * 30, (Math.random() - 0.5) * 30);
        r.botin = {};
        aviso('¡La rata salió flotando al vacío y soltó lo que robó!', 2);
        tono(600, 0.4, 'sine', 0.05, 150);
      }
      continue;
    }
    // camina: hacia el michi, o de vuelta al barco si ya robó
    const casa = casaDeRata(r); // (abordaje.js)
    if (r.huye && !casa) r.huye = false; // no tiene a dónde volver: sigue peleando
    const cu = !r.huye && !r.alas ? cucaCercaDe(r) : null; // las cucatrucas se las comen: se defienden (convivencia.js)
    const C = varado && varado.comerciante, vaC = !cu && r.vaTienda && enPeleaTienda(C); // algunas van por el comerciante (tienda.js)
    const obj = r.huye && casa ? casa : cu ? [cu.x, cu.y] : vaC ? [C.px, C.py] : r.alas === 'va' ? puntaAla() : quesoSuelto ? [quesoSuelto.x, quesoSuelto.y] : [gato.x, gato.y]; // el queso las atrae (vida.js)
    if (r.estado === 'jet') { // atascada: usa el propulsor del traje y vuela derecho
      const hacia = haciaDondeVuela(r, obj), dx = hacia[0] - r.x, dy = hacia[1] - r.y, d = Math.hypot(dx, dy) || 1, vj = r.huye ? 36 : 32;
      r.x += dx / d * vj * dt; r.y += dy / d * vj * dt; r.tj -= dt; r.mira = Math.sign(dx * der[0] + dy * der[1]) || r.mira;
      if (Math.random() < 0.5) particula(r.x - up[0] * 2, r.y - up[1] * 2, (Math.random() - 0.5) * 20, (Math.random() - 0.5) * 20, '#ffa300', 0.3);
      if (!r.huye && d < 6) for (let k = 0; k < 6 && chocaGato(r.x, r.y); k++) { r.x += up[0]; r.y += up[1]; } // llegó rozando el casco: se para encima en vez de quedarse zumbando
      if (!r.huye && (r.tj <= 0 || d < 6) && !chocaGato(r.x, r.y)) { r.estado = 'camina'; r.vu = 0; }
      if (r.huye && Math.hypot(obj[0] - r.x, obj[1] - r.y) < 8) llegarACasa(r);
      else if (!enMundo(Math.floor(r.x), Math.floor(r.y)) && !r.de) { r.fuera = true; r.escapo = true; } // se fue volando
      continue;
    }
    if (r.huye) { revisarHuida(r, casa, dt); if (r.estado === 'jet') continue; }
    r.tq = (r.tq || 0) + dt;
    if (r.tq > 1.5) {
      const quieta = Math.hypot(r.x - (r.qx || 0), r.y - (r.qy || 0)) < 3, lejos = Math.hypot(obj[0] - r.x, obj[1] - r.y) > 10;
      if (quieta && lejos && (r.huye || gato.vivo)) { r.estado = 'jet'; r.tj = 1.2; }
      r.tq = 0; r.qx = r.x; r.qy = r.y;
    }
    const da = (obj[0] - r.x) * der[0] + (obj[1] - r.y) * der[1], dist = Math.abs(da);
    // algunas ratas tienen láser: se quedan a distancia y disparan si tienen al michi a tiro (cucas.js)
    const bl = cu || gato;
    r.apunta = r.armada && !r.huye && !r.alas && !vaC && (cu || gato.vivo) && estado === 'juego' && Math.hypot(bl.x - r.x, bl.y - r.y) < 75 && aTiro(r.x + up[0] * 3, r.y + up[1] * 3, bl.x + up[0] * 2, bl.y + up[1] * 2);
    if (r.apunta) { r.mira = Math.sign(da) || r.mira; if (r.cd <= 0) dispararRata(r, up, bl); }
    let vt = dist > 3 && !r.apunta && (r.huye || gato.vivo) ? Math.sign(da) * (r.huye ? 30 : 24) : 0;
    if (vt) { r.mira = Math.sign(vt); r.anim += dt; }
    const suelo = chocaGato(r.x - up[0] * 1.2, r.y - up[1] * 1.2);
    r.vu = suelo && r.vu <= 0 ? 0 : Math.max(r.vu - GRAV * dt, -120);
    if (suelo && !r.huye && Math.random() < dt * 0.3) r.vu = 45; // saltitos
    if (!moverCuerpo(r, der, vt * dt, suelo, up) && suelo && vt) r.vu = 55; // un obstáculo: salta
    if (!moverCuerpo(r, up, r.vu * dt, false, up)) r.vu = 0;
    if (r.huye && Math.hypot(r.x - casa[0], r.y - casa[1]) < 8) { llegarACasa(r); continue; }
    if (cu) { if (r.cd <= 0 && Math.hypot(r.x - cu.x, r.y - cu.y) < 8) { r.cd = 1.4; golpearCucaNave(cu, cu.x - r.x, cu.y - r.y, 1, 'ratas'); } }
    else if (vaC && !r.huye && r.cd <= 0 && Math.hypot(r.x - C.px, r.y - C.py) < 8) golpearComerciante(r, C);
    else if (!r.huye && !r.alas && gato.vivo && r.cd <= 0 && Math.hypot(r.x - gato.x, r.y - gato.y) < 8) robar(r);
  }
}
function robar(r) {
  r.cd = 1.6;
  const ks = Object.keys(MATERIALES).filter(k => inv.bolsa[k] > 0);
  // el golpe empuja al michi
  const up = arribaGato(), der = [-up[1], up[0]], lado = Math.sign((gato.x - r.x) * der[0] + (gato.y - r.y) * der[1]) || 1;
  gato.vu = 45; moverDir(der, lado * 6, true, up);
  SFX.golpe(); camara.temblor = 0.25;
  for (let k = 0; k < 8; k++) particula(gato.x, gato.y, (Math.random() - 0.5) * 50, (Math.random() - 0.5) * 50, '#ffec27', 0.4);
  if (ks.length) {
    const k = ks[Math.floor(Math.random() * ks.length)], n = Math.min(inv.bolsa[k], 1 + Math.floor(Math.random() * 3));
    inv.bolsa[k] -= n; r.botin[k] = (r.botin[k] || 0) + n; r.huye = true;
    aviso(`¡Una rata te robó ${n} ${MATERIALES[k]}! Dispárale antes de que llegue a su barco`, 3);
  } else aviso('¡Una rata te golpeó! Por suerte tu mochila estaba vacía', 2.5);
}
function dispararLaser() {
  if (tLaser > 0 || !gato.vivo) return;
  tLaser = vidaLenta() ? 0.65 : 0.25;
  const d = gato.apunta || gato.mira, o = puntaPistola();
  laseres.push({ x: o[0], y: o[1], vx: d[0] * 230, vy: d[1] * 230, t: 1.1, prende: true }); // llega lejos: alcanza a lo que flota alrededor
  tono(1500, 0.09, 'sawtooth', 0.04, 400);
}
function actualizarLaseres(dt) {
  for (const l of laseres) {
    for (let k = 0; k < 4 && l.t > 0; k++) {
      l.x += l.vx * dt / 4; l.y += l.vy * dt / 4;
      if (solidoGato(tipo(Math.floor(l.x), Math.floor(l.y)))) {
        l.t = 0;
        impactoConstruccion(l.x, l.y, l.prende); // (construccion.js)
        danarBarcoAtracado(idx(Math.floor(l.x), Math.floor(l.y)), l.x, l.y); // (espacio.js)
        for (let j = 0; j < 4; j++) particula(l.x, l.y, (Math.random() - 0.5) * 40, (Math.random() - 0.5) * 40, '#ff004d', 0.3);
        break;
      }
      if (laserAAsteroide(l) || laserAEntidades(l)) { l.t = 0; break; } // (mano.js)
      for (const r of ratas) {
        if (r.fuera || r.espera > 0 || Math.hypot(r.x - l.x, r.y - 1 - l.y) > 6) continue;
        golpearRata(r, l); l.t = 0; break;
      }
    }
    l.t -= dt;
  }
  laseres = laseres.filter(l => l.t > 0);
}
// la mano del michi (a la altura del pecho) y la punta de la pistola
function manoGato() {
  const up = arribaGato();
  return [gato.x + up[0] * 1, gato.y + up[1] * 1];
}
function puntaPistola() {
  const d = gato.apunta || gato.mira, [mx, my] = manoGato();
  return [mx + d[0] * 4.5, my + d[1] * 4.5];
}
function golpearRata(r, l) {
  r.hp--; r.golpeT = 0.25;
  if (r.hp <= 0) { explotarRata(r); return; }
  tono(300, 0.1, 'square', 0.06, 150);
  const s = Math.hypot(l.vx, l.vy) || 1, up = arribaLocal(r.x, r.y);
  if (r.estado === 'flota') { r.vx += l.vx / s * 20; r.vy += l.vy / s * 20; return; }
  r.vx = l.vx / s * 100 + up[0] * 35; r.vy = l.vy / s * 100 + up[1] * 35;
  r.estado = 'aire';
}
function explotarRata(r) {
  r.fuera = true; r.derrotada = true;
  ruidoS(0.4, 0.2, 900); tono(200, 0.3, 'sawtooth', 0.06, 50);
  const cols = ['#9e9e9e', '#29adff', '#ff004d', '#c2c3c7', '#00e436', '#ffec27'];
  for (let k = 0; k < 40; k++) {
    const a = Math.random() * Math.PI * 2, v = 3 + Math.random() * 14;
    if (restos.length < 700) restos.push({ x: r.x, y: r.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, c: cols[k % cols.length], t: 150 + Math.random() * 60 });
  }
  // lo robado vuelve como pepitas
  for (const k in r.botin) for (let j = 0; j < r.botin[k]; j++) soltarPepita(r.x, r.y, k, (Math.random() - 0.5) * 40, (Math.random() - 0.5) * 40);
  aviso('¡Rata desintegrada!', 1.5);
}
// los explosivos también desintegran ratas
function explosionRatas(bx, by, rad) {
  if (MUNDO !== 3) return;
  romperBarcoRatas(bx, by, rad);
  explosionCucasNave(bx, by, rad); // (cucanave.js)
  for (const r of ratas) if (!r.fuera && Math.hypot(r.x - bx, r.y - by) < rad + 4) explotarRata(r);
}

// ---------- dibujo ----------
function dibujarLejanosVarado() {
  // los planetas y asteroides cercanos se ven de fondo
  ctx.save();
  ctx.translate(CX - terreno.x, CY - terreno.y);
  for (const id in LUGARES) if (desdeLugar(id, terreno.x, terreno.y).s < 1000) dibujarLugar(id, terreno, camara.z); // igual que en vuelo (llegada.js)
  if (varado && varado.vuelo) dibujarAlrededor(varado.vuelo); // (espacio.js)
  ctx.restore();
}
// lo que va debajo del michi: las naves enganchadas, la que lo lleva y los cofres
function dibujarVarado() {
  const V = varado;
  if (!V) return;
  if (V.vuelo) enElEspacio(() => dibujarBarcosVuelo(V.vuelo, vaDebajo, false)); // (gravedad.js)
  if (V.barco && (V.barco.fase === 'atracado' || vaDebajo(V.barco))) dibujarBarcoLocal(V.barco);
  for (const c of V.cofres) {
    if (c.flota) ctx.drawImage(c.abierto ? SPR.cofreAbierto : SPR.cofre, Math.round(c.x - 5), Math.round(c.y - 3));
    else dibujarEnSuperficie(c.abierto ? SPR.cofreAbierto : SPR.cofre, c.x, c.y);
  }
  if (V.comerciante && (V.comerciante.fase === 'abierto' || vaDebajo(V.comerciante))) dibujarComerciante(); // (vida.js)
}
// las que se mueven pasan por encima de nuestra nave y de todo lo que hay en ella
function dibujarNavesEncima(V) {
  if (V.comerciante && V.comerciante.fase !== 'abierto' && vaEncima(V.comerciante)) dibujarComerciante();
  if (V.barco && V.barco.fase !== 'atracado' && vaEncima(V.barco)) dibujarBarcoLocal(V.barco);
  if (V.vuelo) enElEspacio(() => dibujarBarcosVuelo(V.vuelo, vaEncima, true));
}
function dibujarBarcoLocal(B) {
  const im = SPR.barcoRatas;
  if (B.fase === 'parte' && !B.presa) ctx.globalAlpha = clamp(1 - (B.t - 4) / 2, 0, 1);
  const im2 = B.fase === 'atracado' ? BARCO_MASTILES_HD.cv : BARCO_HD.cv; // atracado, el casco son celdas (se pueden romper); detallado (nave.js)
  const llega = B.fase === 'llega', cx = B.x + B.w / 2;
  ctx.save();
  if (llega && B.voltear) { // se da vuelta de a poco al acercarse
    const s = -Math.cos(Math.min(1, B.t / B.dur) * Math.PI);
    ctx.translate(mx(cx), 0); ctx.scale(Math.abs(s) < 0.08 ? 0.08 : s, 1); ctx.translate(-mx(cx), 0);
  }
  if (B.cara !== undefined) { // se da vuelta para ir por el kiosko (abordaje.js)
    ctx.translate(mx(cx), 0); ctx.scale(Math.abs(B.cara) < 0.08 ? 0.08 : B.cara, 1); ctx.translate(-mx(cx), 0);
  }
  dibujarEspejado(im2, B.x, B.y, im.width * BARCO_ESC, im.height * BARCO_ESC);
  if (llega && B.golpes > 0) dibujarGrietas((u, w) => [mx(B.x + u * BARCO_ESC), B.y + w * BARCO_ESC], B.golpes / GOLPES_EXPLOTAR, B.semGrietas || (B.semGrietas = 1 + Math.floor(Math.random() * 1e6)));
  ctx.restore();
  dibujarCuerdaPresa(B);
  if (llega && B.cuerda) { // la cuerda del arpón
    ctx.strokeStyle = '#c2c3c7'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(mx(cx), B.y + B.h / 2); ctx.lineTo(CX, CY); ctx.stroke();
    ctx.fillStyle = '#ffec27'; ctx.fillRect(CX - 1, CY - 1, 3, 3);
  }
  ctx.globalAlpha = 1;
}
function dibujarRata(r) {
  if (r.fuera || r.espera > 0) return;
  if (r.golpeT > 0 && Math.floor(tiempo * 30) % 2) return;
  const up = arribaRata(r), im = Math.floor(r.anim * 8) % 2 ? SPR.ratonA : SPR.ratonB;
  ctx.save();
  ctx.translate(Math.round(r.x), Math.round(r.y));
  ctx.rotate(Math.atan2(up[0], -up[1]) + (r.estado === 'flota' ? r.giro : 0));
  ctx.translate(0, 3 - im.height / 2);
  ctx.scale(r.mira > 0 ? -1 : 1, 1);
  ctx.drawImage(im, -Math.floor(im.width / 2), -Math.floor(im.height / 2));
  if (r.armada && r.estado !== 'flota') { ctx.fillStyle = '#5f574f'; ctx.fillRect(-Math.floor(im.width / 2) - 2, 1, 3, 1); ctx.fillStyle = '#ff004d'; ctx.fillRect(-Math.floor(im.width / 2) - 3, 1, 1, 1); } // su pistolita
  ctx.restore();
}
function dibujarEncimaVarado() {
  if (!varado) return;
  dibujarQueso();
  dibujarLluvia();
  for (const r of ratas) if (r.estado !== 'timon') dibujarRata(r);
  dibujarCucasNave(); // (cucanave.js)
  dibujarNavesEncima(varado);
  { const B = varado.barco, T0 = timonel(); if (B && T0) { dibujarTimon(B); dibujarRata(T0); } } // gira (abordaje.js)
  dibujarBalasRata(); // (cucas.js)
  { const B = varado.barco; // el barco atracado se va agrietando con los disparos
    const roto = B && Math.max(B.danio / DANIO_BARCO_ATRACADO, (B.golpes || 0) / GOLPES_EXPLOTAR); // también lo que ya le pegaste en vuelo
    if (B && B.fase === 'atracado' && roto > 0) dibujarGrietas((u, w) => [mx(B.x0 + u * BARCO_ESC), B.y0 + w * BARCO_ESC], roto, B.semGrietas || (B.semGrietas = 1 + Math.floor(Math.random() * 1e6)));
  }
  dibujarAlasRobadas(); // (alas.js)
  for (const p of restos) {
    ctx.globalAlpha = clamp(p.t / 10, 0, 1);
    ctx.fillStyle = p.c; ctx.fillRect(Math.round(p.x), Math.round(p.y), 1, 1);
  }
  ctx.globalAlpha = 1;
  halosVarado(); // luces del láser y las explosiones (cosmos.js)
}
function textoPistaVarado() {
  const V = varado;
  if (!V) return '';
  if (timonel()) return '¡Dispárale a la rata del timón antes de que escapen!';
  if (ratas.some(r => r.alas === 'lleva' && !r.fuera)) return '¡Dispárale a la rata que lleva el ala!';
  if (V.cucas && !V.cucas.c.enojada && V.cucas.lista.length) return 'Las cucatrucas vienen por las ratas: si no les disparas, no te harán nada';
  if (cucasABordo()) return `¡Cucatrucas! Dispárales con ${tecla('X')}: también puedes romper su nave`;
  if (ratas.some(r => !r.fuera && !r.derrotada)) return `¡Ratas! Dispárales con ${tecla('X')}: el láser las empuja`;
  if (nave.sinAlas) return V.comerciante && V.comerciante.remolque ? 'Habla con el comerciante: ofrece remolcarte' : 'Sin alas no podemos volar... ¿pasará alguien a ayudarnos?';
  if (V.lluvia) return `¡Asteroides! Dispárales con ${tecla('X')}`;
  { const n = cofresCerrados(V).length; if (n) return n > 1 ? `Abre los ${n} cofres de las ratas` : V.barco ? 'Abre el cofre de la cubierta. Dicen que hay otro escondido en el casco...' : 'Abre el cofre de las ratas'; }
  if (V.vuelo && (V.vuelo.cucanaves || []).some(c => c.enNave && c.fase === 'vacia')) return `La nave de las cucatrucas quedó vacía: destrúyela con ${tecla('X')} o un explosivo`;
  if (pepitas.length) return 'Recoge lo que quedó flotando';
  if (nave.carga < CARGA_VARADO) return `Cargando la batería: ${Math.floor(nave.carga)}% de ${CARGA_VARADO}%`;
  return '¡Ya hay energía! Habla con el Make-o-matic para seguir el viaje';
}

// ============================================================
//  BARCOS DE RATAS EN EL ESPACIO (se pueden chocar)
// ============================================================
function actualizarBarcosVuelo(v, dt) {
  if (!v.barcos) { v.barcos = []; v.tBarco = 25 + Math.random() * 15; }
  eventosDeViaje(v, dt);
  if (!vuelo) return;
  if (v.fase === 'volar' && !v.rescate) {
    v.tBarco -= dt;
    if (v.tBarco <= 0) {
      v.tBarco = 35 + Math.random() * 25; // las ratas aparecen de vez en cuando, no todo el tiempo
      // sale de lejos, fuera de la vista, y viene a buscarnos (abordaje.js)
      if (ratasPermitidas() && !v.barcos.some(b => !b.abandonado && !b.huye)) {
        const p = puntoDeLlegada(v);
        if (p) { v.barcos.push({ x: p[0], y: p[1], vx: 0, vy: 0, golpes: 0, huye: false, blanco: 0 }); aviso('¡Un barco de ratas viene desde lejos! No choques con él', 3); }
        else v.tBarco = 6; // hay un planeta en medio: lo intenta en un ratito
      }
    }
  }
  for (const b of v.barcos) {
    const dx = v.x - b.x, dy = v.y - b.y, d = Math.hypot(dx, dy) || 1;
    const engancha = v.fase === 'nivelar' && v.varar && v.varar.barco === b;
    if (balasABarco(v, b)) { // explotó (espacio.js)
      if (engancha) { v.fase = 'volar'; v.varar = null; } // sin barco ya no hay abordaje
      continue;
    }
    if (engancha) { ponerseAlCostado(v, b, dt); continue; }
    if (estrellarEnPlaneta(v, b)) continue;
    if (b.abandonado) { moverAbandonado(v, b, dt); continue; }
    if (b.cae) { caerBarco(v, b, dt); continue; } // nos siguió a la atmósfera (llegada.js)
    if (b.duelo) continue; // la mueve su rival (cucanave.js)
    if (b.pelea && peleaConCucas(v, b, dt)) continue; // está peleando con las cucatrucas de un planeta (cucas.js)
    const acc = b.huye ? -70 : d > 400 ? 110 : 55;
    b.vx += dx / d * acc * dt; b.vy += dy / d * acc * dt;
    const s = Math.hypot(b.vx, b.vy), max = b.huye ? 120 : velocidadBarco(d);
    if (s > max) { b.vx *= max / s; b.vy *= max / s; }
    b.x += b.vx * dt; b.y += b.vy * dt;
    b.blanco -= dt; if (b.tChoque > 0) b.tChoque -= dt;
    if (d > (b.huye ? 1100 : 1700)) b.fuera = true;
    if (actualizarArpon(v, b, d, dt)) return; // nos engancharon y abordan
    if (v.fase === 'volar' && !v.rescate && !b.huye && d < 44 && !(b.arpon && b.arpon.estado === 'enganchado')) chocarConBarco(v, b);
  }
  v.barcos = v.barcos.filter(b => !b.fuera);
}
// las ratas disparan arpones con cuerda para detener la nave y abordarla
function distSegmento(px, py, ax, ay, bx, by) {
  const dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy || 1;
  const t = clamp(((px - ax) * dx + (py - ay) * dy) / l2, 0, 1);
  return Math.hypot(px - ax - dx * t, py - ay - dy * t);
}
function actualizarArpon(v, b, d, dt) {
  b.cdArpon = (b.cdArpon === undefined ? 2 : b.cdArpon) - dt;
  if (!b.arpon && !b.huye && v.fase === 'volar' && !v.remolque && d < 180 && d > 40 && b.cdArpon <= 0) {
    const tLleg = d / 170, px = v.x + v.vx * tLleg, py = v.y + v.vy * tLleg, l = Math.hypot(px - b.x, py - b.y) || 1;
    b.arpon = { x: b.x, y: b.y, vx: (px - b.x) / l * 170, vy: (py - b.y) / l * 170, t: 0, estado: 'vuela' };
    b.cdArpon = 4;
    tono(400, 0.2, 'square', 0.05, 900);
    if (!v.avisoArpon) { v.avisoArpon = true; aviso('¡Arpón! Esquívalo o dispárale a la cuerda', 3); }
  }
  const a = b.arpon;
  if (!a) return false;
  a.t += dt;
  if (a.estado === 'vuela') {
    a.x += a.vx * dt; a.y += a.vy * dt;
    if (Math.hypot(a.x - v.x, a.y - v.y) < 24 && v.fase === 'volar' && !v.remolque) { // también con la nave rota (piloto automático)
      a.estado = 'enganchado'; a.t = 0; SFX.golpe(); camara.temblor = 0.3;
      aviso('¡Nos engancharon! Dispara a la cuerda para soltarte', 3);
    } else if (a.t > 1.5) b.arpon = null;
  } else {
    // enganchados: la cuerda tira de la nave hacia el barco
    a.x = v.x; a.y = v.y;
    const ux = (b.x - v.x) / (d || 1), uy = (b.y - v.y) / (d || 1);
    v.vx += ux * 110 * dt; v.vy += uy * 110 * dt;
    v.vx *= 1 - 1.8 * dt; v.vy *= 1 - 1.8 * dt;
    if (d < 42 && a.t > 1) { emboscar(v, b); return true; }
  }
  // un disparo a la cuerda la corta
  for (const l of v.balas) {
    if (l.t <= 0 || !b.arpon || distSegmento(l.x, l.y, b.x, b.y, a.x, a.y) > 4) continue;
    l.t = 0; b.arpon = null; b.cdArpon = 5;
    for (let k = 0; k < 8; k++) chispa(l.x, l.y, (Math.random() - 0.5) * 50, (Math.random() - 0.5) * 50, '#c2c3c7', 0.5);
    tono(1200, 0.08, 'square', 0.04, 600);
    if (a.estado === 'enganchado') aviso('¡Cortaste la cuerda! ¡Escapa!', 2);
  }
  return false;
}
function emboscar(v, b) {
  pedirVarado(v, 'emboscada', b);
}
// el barco que nos enganchó se acomoda al costado mientras la nave frena: así se ven los dos cuando habla el Make-o-matic
function sitioAlCostado(v) { const lado = Math.cos(v.ang) >= 0 ? 1 : -1; return [v.x + 72 * lado, v.y - 11, lado]; }
function ponerseAlCostado(v, b, dt) {
  const [sx, sy, lado] = sitioAlCostado(v), dx = sx - b.x, dy = sy - b.y, d = Math.hypot(dx, dy), paso = Math.min(d, Math.max(12, Math.min(95, d * 4)) * dt);
  if (d > 0) { b.x += dx / d * paso; b.y += dy / d * paso; }
  b.vx = lado; b.vy = 0; b.blanco -= dt;
  if (b.arpon) { b.arpon.x = v.x; b.arpon.y = v.y; }
}
function alCostado(v, b) { const [sx, sy] = sitioAlCostado(v); return Math.hypot(sx - b.x, sy - b.y) < 3; }
// la nave se endereza y frena en el mismo espacio; al terminar queda varada (fase 'nivelar' en capitulo3.js)
function pedirVarado(v, tipo, barco = null) {
  if (v.fase === 'nivelar') return;
  v.fase = 'nivelar'; v.varar = { tipo, barco }; v.tNivel = 0;
  for (const b of v.barcos || []) if (b.arpon && b !== barco) b.arpon = null;
}
// más cosas que pasan en el viaje: lluvias de asteroides y kioskos de comerciantes
function eventosDeViaje(v, dt) {
  if (v.tAst === undefined) { v.tAst = 15 + Math.random() * 10; v.tKiosko = 12 + Math.random() * 8; if (!v.kioscos) v.kioscos = []; }
  if (v.fase !== 'volar' || v.rescate) return;
  const lejosDeTodo = (x, y, m) => Object.values(LUGARES).every(L => Math.hypot(x - L.x, y - L.y) - L.r > m);
  const sp = Math.hypot(v.vx, v.vy), dir = sp > 10 ? [v.vx / sp, v.vy / sp] : [Math.cos(v.ang), Math.sin(v.ang)];
  if ((v.tAst -= dt) <= 0) {
    v.tAst = 25 + Math.random() * 15; // lluvias de asteroides de vez en cuando
    const cx = v.x + dir[0] * 330, cy = v.y + dir[1] * 330;
    if (lejosDeTodo(cx, cy, 120)) {
      const n = 3 + Math.floor(Math.random() * 3), lado = Math.random() < 0.5 ? -1 : 1;
      for (let i = 0; i < n; i++) {
        const r = 4 + Math.random() * 9, o = (Math.random() - 0.5) * 220;
        const x = cx - dir[1] * o - dir[0] * Math.random() * 120, y = cy + dir[0] * o - dir[1] * Math.random() * 120;
        v.ast.push({ x, y, r, vx: -dir[1] * lado * (15 + Math.random() * 25), vy: dir[0] * lado * (15 + Math.random() * 25), cv: hacerAsteroide(r, Math.random) });
      }
      aviso('¡Lluvia de asteroides adelante!', 2.2);
    }
  }
  if ((v.tKiosko -= dt) <= 0) {
    v.tKiosko = 18 + Math.random() * 17;
    const a = Math.atan2(dir[1], dir[0]) + (Math.random() - 0.5) * 1.2, x = v.x + Math.cos(a) * 220, y = v.y + Math.sin(a) * 220;
    if (lejosDeTodo(x, y, 150) && !v.kioscos.length) { v.kioscos.push({ x, y, vx: (Math.random() - 0.5) * 10, vy: (Math.random() - 0.5) * 10, t: 0 }); aviso('¡Un kiosko espacial! Acércate si quieres comprar', 3); }
  }
  for (const k of v.kioscos) {
    k.x += k.vx * dt; k.y += k.vy * dt; k.t += dt;
    const d = Math.hypot(k.x - v.x, k.y - v.y);
    if (d > 1300 || (k.t > 90 && d > 300)) k.fuera = true;
    if (k.espera > 0) k.espera -= dt;
    else if (d < 70) { pedirVarado(v, 'comerciante'); return; } // el kiosko se queda y llega a la nave sin cortes (espacio.js)
  }
  v.kioscos = v.kioscos.filter(k => !k.fuera);
  actualizarVendedorPerdido(v, dt); // (tienda.js)
  cucasContraRatas(v, dt); // (cucas.js)
}
// chocar con el barco daña el casco y rebota; solo destruye la nave si el casco llega a cero
function chocarConBarco(v, b) {
  if (b.tChoque > 0) return;
  b.tChoque = 1.5;
  v.casco = Math.max(0, (v.casco === undefined ? 100 : v.casco) - 35);
  const dx = v.x - b.x, dy = v.y - b.y, d = Math.hypot(dx, dy) || 1;
  v.vx = dx / d * 90; v.vy = dy / d * 90;
  b.vx = -dx / d * 60; b.vy = -dy / d * 60; b.golpes = (b.golpes || 0) + 2; b.blanco = 0.3;
  SFX.golpe(); camara.temblor = 0.5;
  for (let k = 0; k < 20; k++) chispa((v.x + b.x) / 2, (v.y + b.y) / 2, (Math.random() - 0.5) * 80, (Math.random() - 0.5) * 80, ['#ffec27', '#ab5236', '#c2c3c7'][k % 3], 0.6);
  if (v.casco <= 0) { b.huye = true; destruirNave(v, '¡Chocamos con el barco de las ratas! La nave quedó destrozada.'); }
  else aviso(`¡Choque con el barco de las ratas! Casco al ${Math.round(v.casco)}%`, 2.2);
}
// la nave queda destrozada: el Make-o-matic toma el control y busca dónde aterrizar
function destruirNave(v, frase) {
  if (v.rescate) return;
  v.rescate = true; v.casco = 0;
  v.vx = -v.vx * 0.3; v.vy = -v.vy * 0.3;
  SFX.boom(); camara.temblor = 0.8;
  for (let k = 0; k < 60; k++) {
    const a = Math.random() * Math.PI * 2, s = 20 + Math.random() * 90;
    chispa(v.x, v.y, Math.cos(a) * s, Math.sin(a) * s, ['#ffec27', '#ffa300', '#ff004d', '#6b3e26', '#9e9e9e'][k % 5], 0.9);
  }
  // sin cortes de diálogo: la nave se descontrola, gira y tiembla; el Make-o-matic intenta un viaje de emergencia
  v.descontrol = { t: 0 }; v.milagro = true;
  aviso('Make-o-matic: "¡Perdemos el control! Intentaré un viaje de emergencia... ¡agárrate!"', 4.5);
  tono(220, 1.2, 'sawtooth', 0.05, 60);
}
// la nave sin control: da vueltas, echa chispas y todo se va a blanco; aparecemos cerca del planeta más cercano
const DESCONTROL_T = 4.5;
function moverDescontrol(v, dt, Lc) {
  const D = v.descontrol;
  if (!D || D.listo) return false;
  D.t += dt;
  v.giro = (v.giro || 0); v.ang += (5 + D.t * 1.5) * dt;
  v.vx *= 1 - 0.6 * dt; v.vy *= 1 - 0.6 * dt;
  camara.temblor = Math.max(camara.temblor || 0, 0.25);
  if (Math.random() < 0.8) chispa(v.x + (Math.random() - 0.5) * 30, v.y + (Math.random() - 0.5) * 20, (Math.random() - 0.5) * 60, (Math.random() - 0.5) * 60, ['#ffec27', '#ffa300', '#5f574f'][Math.floor(Math.random() * 3)], 0.6);
  fundido.objetivo = 1; fundido.vel = 1 / (DESCONTROL_T - 1.5);
  if (D.t >= DESCONTROL_T && fundido.a >= 0.99) {
    D.listo = true;
    // aparecemos sobre el planeta más cercano, ya bajando (todo sigue en blanco)
    const dx = v.x - Lc.x, dy = v.y - Lc.y, d = Math.hypot(dx, dy) || 1;
    v.x = Lc.x + dx / d * (Lc.r + 70); v.y = Lc.y + dy / d * (Lc.r + 70); v.vx = v.vy = 0;
    v.ang = Math.atan2(-dy, -dx);
    for (const b of v.barcos || []) b.arpon = null;
    v.barcos = (v.barcos || []).filter(b => Math.hypot(b.x - v.x, b.y - v.y) > 300);
    v.ast = (v.ast || []).filter(a => Math.hypot(a.x - v.x, a.y - v.y) > 200);
    camara.x = v.x; camara.y = v.y;
  }
  return true;
}
// un velo blanco sobre toda la pantalla (solo para el salvamento de emergencia)
const fundido = { a: 0, objetivo: 0, vel: 1 };
function dibujarFundido(dt) {
  if (fundido.objetivo > 0 && !(vuelo && vuelo.descontrol)) { fundido.objetivo = 0; fundido.vel = 0.7; } // ya en tierra (o pasó otra cosa): se aclara
  if (fundido.objetivo > fundido.a) fundido.a = Math.min(fundido.objetivo, fundido.a + fundido.vel * dt);
  else if (fundido.objetivo < fundido.a) fundido.a = Math.max(fundido.objetivo, fundido.a - fundido.vel * dt);
  if (fundido.a <= 0) return;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalAlpha = fundido.a; ctx.fillStyle = '#fff1e8'; ctx.fillRect(0, 0, VW, VH); ctx.globalAlpha = 1;
}
// piloto automático del Make-o-matic hasta el lugar más cercano
function pilotoRescate(v, dt, Lc) {
  if (moverDescontrol(v, dt, Lc)) return;
  if ((v.barcos || []).some(b => b.arpon && b.arpon.estado === 'enganchado')) return; // nos tiene enganchados un arpón: nos llevan hacia su barco
  const dx = Lc.x - v.x, dy = Lc.y - v.y, d = Math.hypot(dx, dy) || 1;
  const objetivo = Math.atan2(dy, dx), da = ((objetivo - v.ang + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
  v.ang += clamp(da, -2 * dt, 2 * dt);
  const vel = v.remolque ? 120 : 70; // remolcados por el comerciante se va más rápido
  v.vx = lerp(v.vx, dx / d * vel, Math.min(1, dt)); v.vy = lerp(v.vy, dy / d * vel, Math.min(1, dt));
  if (v.remolque) { moverRemolque(v, dt); return; } // (alas.js)
  if (Math.random() < 0.4) chispa(v.x, v.y, (Math.random() - 0.5) * 20, (Math.random() - 0.5) * 20, '#5f5f66', 0.8);
}
// grietas en el casco de madera del barco de las ratas: más daño, más grietas (y más largas)
// pos(u, w) lleva una celda del dibujo del barco (36 x 34) a la pantalla
function dibujarGrietas(pos, frac, sem) {
  const rng = mulberry32(sem), n = Math.ceil(clamp(frac, 0, 1) * 10);
  ctx.lineWidth = 1; ctx.lineCap = 'square';
  for (let i = 0; i < 10; i++) {
    let u = 5 + rng() * 22, w = 22 + rng() * 8; // en el casco
    const pasos = 3 + Math.floor(rng() * 4), puntos = [[u, w]];
    let a = rng() * Math.PI * 2;
    for (let k = 0; k < pasos; k++) { a += (rng() - 0.5) * 1.6; u += Math.cos(a) * (1 + rng() * 1.5); w += Math.sin(a) * (1 + rng() * 1.5); puntos.push([clamp(u, 3, 28), clamp(w, 21, 31)]); }
    if (i >= n) continue; // las demás aparecen con más daño
    const largo = Math.min(puntos.length, 2 + Math.floor((frac * 10 - i) * 2));
    for (const [col, dx, dy, lw] of [['#f0b070', 1, 1, 1], ['#000000', 0, 0, 1.8]]) {
      ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.beginPath();
      for (let k = 0; k < largo; k++) { const [x, y] = pos(puntos[k][0], puntos[k][1]); k ? ctx.lineTo(Math.round(x) + 0.5 + dx * 0.5, Math.round(y) + 0.5 + dy * 0.5) : ctx.moveTo(Math.round(x) + 0.5 + dx * 0.5, Math.round(y) + 0.5 + dy * 0.5); }
      ctx.stroke();
    }
  }
}
// una flechita al borde de la vista apunta a lo que se acerca y aún no se ve
function marcarFuera(v, x, y, col) {
  const d = Math.hypot(x - v.x, y - v.y);
  if (d < 105) return;
  const ux = (x - v.x) / d, uy = (y - v.y) / d, px = v.x + ux * 95, py = v.y + uy * 95;
  if (Math.floor(tiempo * 4) % 2) return;
  ctx.save(); ctx.translate(px, py); ctx.rotate(Math.atan2(uy, ux));
  ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(5, 0); ctx.lineTo(-3, -4); ctx.lineTo(-3, 4); ctx.closePath(); ctx.fill();
  ctx.restore();
}
// cuales: qué naves dibujar (gravedad.js); conTodo: también cuerdas, disparos y tripulación
function dibujarBarcosVuelo(v, cuales = () => true, conTodo = true) {
  if (conTodo) dibujarCuerdaRemolque(v); // (alas.js)
  if (v === vuelo) { dibujarVendedorPerdido(v); dibujarRayosCuca(v); } // (tienda.js, cucas.js)
  for (const k of v.kioscos || []) {
    if (!cuales(k)) continue;
    marcarFuera(v, k.x, k.y, '#5581f5');
    const im = SPR.naveComerciante; // al doble: el mismo tamaño que cuando se pega a la nave
    ctx.drawImage(KIOSKO_HD.cv, Math.round(k.x - im.width), Math.round(k.y - im.height + Math.sin(tiempo * 2) * 1.5), im.width * KIOSKO_ESC, im.height * KIOSKO_ESC);
  }
  const im = SPR.barcoRatas;
  for (const b of v.barcos || []) {
    if (!cuales(b)) continue;
    if (b.blanco > 0 && Math.floor(tiempo * 30) % 2) continue;
    ctx.save();
    ctx.translate(Math.round(b.x), Math.round(b.y));
    ctx.scale(anchoDeCara(caraDeBarco(b)), 1); // se da vuelta de a poco (convivencia.js)
    ctx.drawImage(BARCO_HD.cv, -im.width, -im.height, im.width * BARCO_ESC, im.height * BARCO_ESC); // al doble, como atracado (detallado, nave.js)
    if (b.golpes > 0) dibujarGrietas((u, w) => [-im.width + u * BARCO_ESC, -im.height + w * BARCO_ESC], b.golpes / GOLPES_EXPLOTAR, b.semGrietas || (b.semGrietas = 1 + Math.floor(Math.random() * 1e6)));
    ctx.restore();
    marcarFuera(v, b.x, b.y, '#ff004d');
    if (b.arpon) { // la cuerda y la punta del arpón
      ctx.strokeStyle = '#c2c3c7'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(b.x, b.y); ctx.lineTo(b.arpon.x, b.arpon.y); ctx.stroke();
      ctx.fillStyle = '#ffec27'; ctx.fillRect(Math.round(b.arpon.x - 1), Math.round(b.arpon.y - 1), 3, 3);
    }
  }
  dibujarCucanaves(v, cuales, conTodo); // (cucanave.js)
}
// reparar la nave tras el choque: el Make-o-matic transmuta cualquier mineral
const MINERALES_REPARAR = ['hierro', 'polvora', 'carbon', 'hojas', 'cristal'];
function mineralesGuardados() { return MINERALES_REPARAR.reduce((s, k) => s + (inv[k] || 0), 0); }
// para las pruebas automáticas
if (window.AM) Object.defineProperties(window.AM, Object.getOwnPropertyDescriptors({
  vararNave, abrirCofre, dispararLaser, soltarPepita,
  get varado() { return varado; }, get ratas() { return ratas; }, get pepitas() { return pepitas; }, get restos() { return restos; },
}));
