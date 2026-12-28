'use strict';
// ============================================================
//  COCINAR CON FUEGO
//  La comida puesta cerca de una llama (en el suelo, sobre un mueble o en
//  una repisa) se cocina de a poco, y si se pasa de cocción se quema. El
//  metal deja pasar el calor: sirve de parrilla. El limón solo se quema.
// ============================================================
const T_COCER = 8, T_PASARSE = 16, T_LIMON = 10; // segundos cerca del fuego
const CALOR = { lado: 8, arriba: 13, abajo: 4 }; // píxeles hasta donde cocina, medidos desde lo que arde
// cada plato: { n, de: de qué sale, vit, listo: aviso, frase: al comerlo, cosa: dibujo puesto, item: dibujo en la mochila }
const PLATOS = {
  manzanaAsada: { n: 'Manzana asada', de: 'manzana', vit: 35, listo: '¡Manzana asada!', frase: '¡Manzana asada! Dulce y calentita.', rampas: ['tierra', 'madera', 'rojo'] },
  duraznoAsado: { n: 'Durazno asado', de: 'durazno', vit: 35, listo: '¡Durazno asado!', frase: '¡Durazno asado! Puro almíbar.', rampas: ['arena', 'madera', 'oro'] },
  platanoFrito: { n: 'Plátano frito', de: 'platano', vit: 50, listo: '¡Plátano frito!', frase: '¡Plátano frito! Crujiente y dulce.', rampas: ['arena', 'tierra'],
    cosa: ['.kkkk...', 'k4343kk.', 'k34343kk', '.kk3432k', '...kkkk.'],
    item: ['............', '..kkkkk.....', '.k43434kk...', 'k4343343kk..', 'k34k33433k..', '.kkkkk3433k.', '..k4343k33k.', '.k434334kk..', '.k3433432k..', '..kkkkkkk...', '............'] },
};
const platoDe = {};
for (const k in PLATOS) platoDe[PLATOS[k].de] = k;
Object.assign(CON_CALOR, platoDe, { limon: 'quemado' });
// lo que se pasó de cocción
DIBUJO_COSA.quemado = [['gris'], ['..kkk.', '.k232k', 'k2123k', 'k1212k', '.kkkk.']];
DIBUJO_ITEM.quemado = [['gris'], ['............', '....kkkk....', '..kk2322k...', '.k2321232k..', '.k3212321kk.', 'k21232123k..', 'k12321212k..', 'k2121k1212k.', '.k12121212k.', '..kk1211kk..', '....kkkk....']];
const COCINADOS = [...Object.keys(PLATOS), 'quemado'];
for (const k of COCINADOS) {
  const P = PLATOS[k] || { n: 'Comida quemada', vit: 3, frase: '¡Puaj! Pura ceniza...' };
  if (P.de) {
    const D = DIBUJO_FRUTA[P.de];
    DIBUJO_COSA[k] = [P.rampas, P.cosa || D.cosa[1]]; DIBUJO_ITEM[k] = [P.rampas, P.item || D.item[1]];
  }
  SPR[k] = dibujarItem(DIBUJO_COSA[k][0], DIBUJO_COSA[k][1]);
  COSAS_REPISA[k] = [k, P.n];
  COMIDAS[k] = { nombre: P.n.toLowerCase(), vit: P.vit, frase: P.frase };
  USO_ITEM[k] = `Se come: +${P.vit} de hambre.` + (k === 'quemado' ? ' Se pasó de cocción.' : '');
  const comer = () => comerDeLaMano(k);
  OBJETOS[k] = { nombre: P.n, cant: () => inv[k] || 0, usar: () => { if (MUNDO === 3) comer(); else usoLargo = { k, t: 0, comer }; } }; // un toque lo come; mantenido lo coloca (materiales.js)
  COMIBLES.push(k);
  if (inv[k] === undefined) inv[k] = 0;
}
const LISTO = { quesoFundido: '¡El queso se fundió!', pezCocido: '¡Pescado asado!', quemado: '¡Se quemó!' };
for (const k in PLATOS) LISTO[k] = PLATOS[k].listo;
const avisoCocido = k => aviso(LISTO[k], 1.8);
const sePasa = k => k === 'pezCocido' || k === 'quesoFundido' || k in PLATOS;

// lo cocinado también tiñe (Picto-Miau); siempre al final de la lista: lo ya pintado guarda el número del color
for (const [k, plural, nombre, hex, n] of [
  ['quesoFundido', 'queso fundido', 'Dorado fundido', '#f2a62e', 1], ['manzanaAsada', 'manzanas asadas', 'Granate asado', '#8c3a2b', 3], ['duraznoAsado', 'duraznos asados', 'Caramelo', '#c97f3f', 3],
  ['platanoFrito', 'plátanos fritos', 'Dorado tostado', '#dcae62', 3], ['quemado', 'comida quemada', 'Ceniza', '#4a4450', 3]]) {
  NOMBRE_INSUMO[k] = plural;
  PIGMENTOS.push({ id: k, nombre, hex, cuesta: { [k]: n } });
  USO_ITEM[k] += ` Con ${n}, Picto-Miau hace pigmento.`;
}

// ---------- ¿hay fuego cerca? (también sirve para otras cosas que buscan o evitan el fuego) ----------
function calorEn(x, y, w = 1, h = 1) { // rectángulo de la comida, en celdas
  for (const p of muebles) if (p.item && p.fuego > 0 && !p.fuera && tocaMueble(p, x - CALOR.lado, y - CALOR.abajo, w + CALOR.lado * 2, h + CALOR.abajo + CALOR.arriba)) return true;
  if (fuegos.size) for (let b = Math.floor(y) - 2; b <= y + h + 5; b++) for (let a = Math.floor(x) - 4; a <= x + w + 4; a++) if (enMundo(a, b)) { const i = idx(a, b); for (let k = 0; k < 3; k++) if (fuegos.has(k * N + i)) return true; }
  return false;
}
// c: { k: la comida, t: segundos de calor }. Devuelve en qué se convierte ahora, o null
function calentarComida(c, dt, x, y) {
  c.t += dt;
  const cruda = CON_CALOR[c.k], fin = c.k === 'limon' ? T_LIMON : cruda ? T_COCER : T_PASARSE, humea = !cruda && c.t > fin * 0.55 || c.k === 'limon';
  if (Math.random() < 0.6) particula(x + (Math.random() - 0.5) * 4, y - 1, (Math.random() - 0.5) * 4, -10, humea ? RAMP.gris[2] : RAMP.hueso[4], 0.7); // vapor; humo oscuro si se está pasando
  if (c.t < fin) return null;
  const a = cruda || 'quemado';
  if (a === 'quemado') ruidoS(0.3, 0.08, 1200); else tono(500, 0.25, 'triangle', 0.05, 900);
  if (Math.abs(difX(x, gato.x)) < 80) { if (a === 'quemado') avisoCocido(a); else aviso(LISTO[a] + ' Sácalo del fuego antes de que se queme', 3); }
  return a;
}
const seCocina = k => !!CON_CALOR[k] || sePasa(k);
let tCocina = 0;
function actualizarCocina(dt) {
  if ((tCocina -= dt) > 0) return;
  tCocina = 0.4;
  if (!fuegos.size && !muebles.some(o => o.item && o.fuego > 0)) return;
  for (const o of muebles) {
    if (o.fuera) continue;
    if (o.item) {
      if (!seCocina(o.item) || !calorEn(o.x, o.y, o.w, o.h)) continue;
      if (!o.coc || o.coc.k !== o.item) o.coc = { k: o.item, t: 0 };
      const a = calentarComida(o.coc, 0.4, envolverX(o.x + o.w / 2), o.y);
      if (a) convertirCosa(o, a);
    } else if (o.comp === 'repisa' && o.cosas) {
      const r = ranurasDe(o);
      o.coc = o.coc || {};
      for (const j in o.cosas) {
        const k = o.cosas[j];
        if (!r[j] || !seCocina(k)) continue;
        const x = o.x + r[j][0], y = o.y + r[j][1] - 4;
        if (!calorEn(x - 2, y, 4, 4)) continue;
        if (!o.coc[j] || o.coc[j].k !== k) o.coc[j] = { k, t: 0 };
        const a = calentarComida(o.coc[j], 0.4, envolverX(x), y);
        if (a) o.cosas[j] = a;
      }
    }
  }
}
