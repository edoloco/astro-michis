// ============================================================
//  LO QUE EL MICHI LLEVA EN LA MANO
//  Se elige en la mochila y se usa con X: pistola láser, explosivo,
//  queso, pescado, catnip... (andamios y vigas se ponen, no se ven en la mano)
// ============================================================
function dibujarMano() {
  if (gato.visible && gato.vivo && (estado === 'juego' || estado === 'dialogo' && corteT > 0) && objetoUsable(inv.sel)) {
    const k = inv.sel;
    if (k !== 'andamio' && k !== 'viga') {
      const d = (MUNDO === 3 && gato.apunta) || gato.mira, [mx0, my0] = manoGato();
      ctx.save();
      ctx.translate(mx0, my0);
      ctx.rotate(Math.atan2(d[1], d[0]));
      if (d[0] * Math.cos(gato.ang) + d[1] * Math.sin(gato.ang) < 0) ctx.scale(1, -1);
      if (k === 'laser') ctx.drawImage(SPR.pistola, 0, -2);
      else if (k === 'bomba') ctx.drawImage(SPR.bomba, 0, -4);
      else if (k === 'queso') { ctx.fillStyle = '#ffec27'; ctx.fillRect(1, -2, 4, 3); ctx.fillStyle = '#ffa300'; ctx.fillRect(2, -1, 1, 1); }
      else if (k === 'pescado') ctx.drawImage(SPR.pez, 0, -3);
      else if (k === 'catnip') { ctx.fillStyle = '#00e436'; ctx.fillRect(1, -2, 2, 2); ctx.fillRect(3, -3, 2, 2); ctx.fillStyle = '#008751'; ctx.fillRect(2, 0, 1, 2); }
      ctx.restore();
    }
  }
  for (const l of laseres) {
    ctx.save();
    ctx.translate(l.x, l.y); ctx.rotate(Math.atan2(l.vy, l.vx));
    ctx.drawImage(SPR.rayo, -5, -0.5);
    ctx.restore();
  }
}
