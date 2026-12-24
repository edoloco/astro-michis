'use strict';
// ============================================================
//  VOLAR CON GIROSCOPIO (opcional, en la pausa)
//  Se inclina el teléfono como un volante para girar la nave. La nave
//  queda fija en la pantalla, de lado y mirando a la derecha, y es el fondo el
//  que gira alrededor de ella.
// ============================================================
let giroOn = false, giroLado = 0, giroCero = null;
try { giroOn = localStorage.getItem('am_giro') === '1'; } catch (e) { /* nada */ }
// cuánto está inclinado el teléfono hacia un lado, en la pantalla (gravedad de lado)
function ladoGravedad(e) {
  const g = e.accelerationIncludingGravity;
  if (!g || g.x === null) return null;
  const a = ((screen.orientation && screen.orientation.angle) || window.orientation || 0) * Math.PI / 180;
  return (g.x * Math.cos(a) - g.y * Math.sin(a)) / 9.8; // de -1 a 1
}
window.addEventListener('devicemotion', e => {
  if (!giroOn) return;
  const s = ladoGravedad(e);
  if (s === null) return;
  if (giroCero === null) giroCero = s; // la posición en que lo tienes al activarlo es el centro
  giroLado = s - giroCero;
});
function giroVolante() {
  if (!giroOn) return 0;
  const s = -giroLado, m = Math.abs(s);
  if (m < 0.06) return 0; // un poquito de margen para que no tiemble
  return clamp(Math.sign(s) * (m - 0.06) / 0.3, -1, 1);
}
function alternarGiro() {
  const activar = () => {
    giroOn = !giroOn; giroCero = null; giroLado = 0;
    try { localStorage.setItem('am_giro', giroOn ? '1' : '0'); } catch (e) { /* nada */ }
    SFX.bip();
    decirEnPanel(giroOn ? 'Giroscopio activado: en el viaje, inclina el teléfono como un volante. La nave queda fija y gira el espacio.' : 'Giroscopio desactivado: la nave se maneja con el control.');
    pintarLista();
  };
  // algunos teléfonos piden permiso para leer el giroscopio
  if (!giroOn && typeof DeviceMotionEvent !== 'undefined' && typeof DeviceMotionEvent.requestPermission === 'function') DeviceMotionEvent.requestPermission().then(r => { if (r === 'granted') activar(); }).catch(() => {});
  else activar();
}
// al volver a volar, el centro se toma de nuevo
function recentrarGiro() { giroCero = null; giroLado = 0; }
