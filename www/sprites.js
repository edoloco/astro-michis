// Sprites copiados píxel a píxel de los dibujos originales (carpeta /arte).
// Cada letra es un color de la paleta; "." es transparente.
const PALETA = {
  k: '#000000', y: '#ffec27', c: '#29adff', B: '#29adff', b: '#5b6ee1', W: '#ebedfc',
  r: '#be1649', R: '#ff004d', w: '#ffffff', g: '#c2c3c7', G: '#9e9e9e',
  o: '#ffa300', l: '#c2c3c7', p: '#9d8fc0', P: '#4a3f6b', n: '#8a5a2b', N: '#5e3a1a',
  Y: '#ffec27', O: '#bfae1f', m: '#a87b4f', t: '#6b6b73', v: '#00e436', V: '#008751',
  D: '#6b3e26', L: '#ab5236', E: '#5f574f', // barco de las ratas
  Z: '#3b3b3b', C: '#5581f5', Q: '#ff3e78', q: '#ff9ebb', // comerciante y láser
};

const SPRITES = {
  // Michi de frente (dibujo 3)
  quieto: ['...k..k.', '...kkkk.', '...kyky.', '...kkkk.', '........', '...kkk..', 'kk.kkk..', '.k.kkk..', '..kkkk..', '...k.k..'],
  paso:   ['...k..k.', '...kkkk.', '...kyky.', '...kkkk.', '........', '...kkk..', 'kk.kkk..', '.k.kkk..', '..kkkk..', '....k...'],
  cavar:  ['...k..k.', '...kkkk.', '...kyky.', '...kkkk.', '........', '...kkk..', 'kk.kkkkk', '.k.kkk..', '..kkkk..', '...k.k..'],
  casco:  ['...cccc...', '..c....c..', '.c......c.', 'c..k..k..c', 'c..kkkk..c', 'c..kyky..c', '.c.kkkk.c.', '..cccccc..', '...kkk....', 'kk.kkk....', '.k.kkk....', '..kkkk....', '...k.k....'],
  // Trepando (cabeza abajo; se voltea para subir)
  trepaA: ['..k....', '...k...', '....k..', '..kkk..', '..kkk..', '.kkkk..', '.kkkk..', '.kk..k.', 'k..k.k.', 'kkkk.k.', 'kkkk...', 'ykyk...'],
  trepaB: ['........', '....kk..', '...k....', '..kkk...', '..kkk...', '..kkkk..', '..kkkk..', '..kk.k..', '.k..kk..', '.kkkkk..', 'kkkkk...', '.ykyk...'],
  // De lado, caminando (mira a la izquierda)
  caminaA: ['...........kk.', 'k..k......k..k', 'kkkk.kkkkk...k', 'ykyk.kkkkk....', 'kkkk.kkkkk....', '.....k...k....', '...k.k...k....'],
  caminaB: ['...........kk.', 'k..k......k..k', 'kkkk.kkkkk...k', 'ykyk.kkkkk....', 'kkkk.kkkkk....', '......k..k....', '....k.k.k.....'],
  // Nave (dibujo 2)
  naveLado: ['.......kkk........................', '.......krrkkkkkk..................', '.......krrRRRRRRkkkk..............', '.......krRkwwwwgggwwk.............', '.......krkwwwwwgwwwwwk............', '.......kkgwwwwwgwwbWWWk...........', '.......kGggwwwwgwwbBBWBk..........', '.......kGgwwwwwgwwbBBBWBk.........', '......kkGgwwwwwgwwBbbBBWBk........', '......kkGgwwwwwgwwwbbBBWWBk.......', '......kGGggwwwwgwwwbbbbbBWBk......', '......kGgggwwwwgwwwBBBbBBBWBk.....', '.....kkkkkkkkkkkkkwwwBBBbbbBBk....', '..kkkrrrRRRRRRRRRRkkkwwwBBbBBBk...', 'kkrrrrrrrRRRRRRRRRRRRkkwwwwBBBBk..', 'kkrrrrrrrrrrrRRRRRRRRkggwwwwwwBBk.', '..kkkrrrrrrrrrrRRRkkkwwwgggwwwwwk.', '.....kkkkkkkkkkkkkwwwwwwwwwggwwwk.', '..........kGGggggwwwwwwwwwwwwkkk..', '...........kkkGGggggwkkkkkkkk.....', '..............kkkkkkkkk...........'],
  naveArriba: ['...................kk....................', '...................kk....................', '..................krRk...................', '..................krRk...................', '.................kRrRRk..................', '................kkrrRRkk.................', '..............kkwkrrRRkwkk...............', '.............kwwwgkrrkgwwwk..............', '...........kkwwggwkrrkwggwwkk............', '...........kwggwwwwkkwwwwgwwk............', '..........kwgwwwwwwkkwwwwwggwk...........', '..........kgwwwwwwwggwwwwwwwgk...........', '......kkkkwwwwwwwwwggwwwwwwwwwkkkk.......', '...kkkRRRkwwwwwwwwwggwwwwwwwwwkRRRkkk....', '.kkRRRRRRRkwwkkkkwwggwwkkkkwwkRRRRRRRkk..', 'kRRRRRRRRRRkkyyyykkggkkyyyykkRRRRRRRRRrk.', 'kRrrrrRRrRrkyyyyyykggkyyyyyykRRRRRRRrrrk.', '.kkrrrrrrrrkkyyyykkggkkyyyykkRRRrrrrrkk..', '...kkkrrrrrkgkkkkggggggkkkkgkrrrrrkkk....', '......kkkkkkggggggggggggggggkkkkkk.......', '...........kkggGGGGggggGGGgkk............', '.............kGGGGGGGGGGGGk..............', '..............kkGGGGGGGGkk...............', '................kkkkkkkk.................'],
  // Make-o-matic (dibujo 6)
  makeomatic: ['GGGG', 'kGkG', '.ll.', 'oooo', 'oGGo', 'k..k'],
  // Caja-cama del michi en la superficie
  caja: ['.nnnnnnnnnn.', 'nNnnnnnnnnNn', 'nnNNNNNNNNnn', 'nnnnnnnnnnnn', 'nnnnnnnnnnnn', 'nNNNNNNNNNNn'],
  // Panel solar desplegado
  panel: ['cccccccc', 'cWcWcWcW', 'cccccccc', '...kk...', '...kk...'],
  // Andamio de madera (dibujo de la docente)
  andamio: ['Y.....Y', 'O.....O', 'OOOYYOO', 'OO...OO', 'Y.O.O.Y', 'O..O..O', 'Y.O.O.Y', 'OYOYOOO', 'O.....O', 'Y.....Y'],
  // Rama seca
  rama: ['.m..m.', '..mm..', 'nmmnmm', '...n..'],
  // Mesa de trabajo
  mesa: ['..t....kk...', '..tt..k..k..', 'mmmmmmmmmmmm', 'NnnnnnnnnnnN', '.N........N.', '.N.mmmmmm.N.', '.N........N.'],
  // Destello de carga sobre el panel
  chispa: ['y', '.', '.', '.', '.', '.', '.', '.'],
  // Árbol del planeta verde (y sin ramas, mientras vuelven a crecer)
  arbol: ['...vvvv...', '.vvvVvvvv.', 'vvVvvvvVvv', 'vvvvvVvvvv', '.vVvvvvvV.', '..vvnnvv..', '....nN....', '....nN....', '....nN....', '...nnNN...'],
  arbolPelado: ['..........', '..........', '...vvvv...', '..vvVvvv..', '...vvvv...', '.....n....', '....nN....', '....nN....', '....nN....', '...nnNN...'],
  // Pez del lago (mira a la izquierda)
  pez: ['.ooo..o', 'okoooOo', '.ooo..o'],
  // Ratas del espacio con casco (dibujo de la docente; miran a la izquierda)
  ratonA: ['..cccccc..', '.c......c.', 'c........c', 'c.GG..GG.c', 'c.GG..GG.c', 'c..GGGG..c', 'c..vGvG..c', 'ckGGGGG..c', '.cccccccc.', '...gRRR...', '....RRRG..', '....y.y.GG'],
  ratonB: ['..cccccc..', '.c......c.', 'c........c', 'c.GG..GG.c', 'c.GG..GG.c', 'c..GGGG..c', 'c..vGvG..c', 'ckGGGGG..c', '.cccccccc.', '...gRRR...', '....RRRG..', '.....y..GG'],
  // Barco espacial de las ratas (dibujo de la docente; la proa mira a la derecha)
  barcoRatas: ['...........ww.......................', '.........DD.www.....................', '.........DD..www......w.............', '.........DD...ww...D..ww............', '.........DD...www..DD..ww...........', '.........DD...www..DD...ww..........', '.........DD...www..DD...ww..........', '.........DD...www..DD...www.........', '.........DD...www..DD...www.........', '.........DD...www..DD...www.........', '.........DD...www..DD...www.........', '.........DD..www...DD...www.........', '.........DD.wwww...DD..www..........', '.........DDwwww....DD.wwww..........', '.........DDwww.....DD.www...........', '.........DDww......DD.ww........yyy.', '.........DD........DDww......yyyyLyy', '.........DD........DD.......yDDDLLLy', '.........DD........DD......yDDDDLLLL', '.........DD........DD....yyDDDDLLL..', '...yyyyyyyyyyyyyyyyyyyyyyyDDDDDLL...', '...yyyyyyyyyyyyyyyyyyyyyDDDDDDLL....', '...yyyyyyDDDDDDDDyyyDDDDDDDDDDLL....', '....DEEEEDDDDDDDDDDDDLLLLDLLDLLL....', 'RREEEEEEEEDDDDDDDDDDDDDDDDDDDLLL....', 'RREEEEEEEEEDLLLLLLLDLLLLLLLDLLL.....', 'RRGGGGGEEEEEDDDDDDDDDDDDDDDDLLL.....', 'RRGGGGGGGGGELLLLLLLLDLLLLLLDLL......', 'RRGGGGGGGGLLLLLLLDDDDDDDDDDDLL......', '........LLLLLLLLLLLLLLLDDDLLLL......', '.........LLLLLLLDDLLDDDDDLLLL.......', '............LLLLDDDDDDDLLLLLL.......', '..............LLLLLLLLLLLLL.........', '................LLLLLLLL............'],
  // Cofre del barco (cerrado y abierto)
  cofre: ['.DDDDDDDD.', 'DLLLLLLLLD', 'yyyyyyyyyy', 'DLLLyyLLLD', 'DLLLkkLLLD', 'DLLLLLLLLD', 'DDDDDDDDDD'],
  cofreAbierto: ['DDDDDDDDDD', 'DLLLLLLLLD', '.yyyyyyyy.', '..........', 'DkkkkkkkkD', 'DLLLLLLLLD', 'DDDDDDDDDD'],
  // Pistola láser y su rayo (dibujo de la docente)
  pistola: ['.GGb', 'GGGb', 'G...'],
  rayo: ['RQqQR'],
  // Comerciante del espacio y su nave-quiosco (dibujo de la docente)
  comerciante: ['...DD...', '..DZDD..', '.DoZZoD.', 'DZooooZD', 'DZkokoZD', 'DZooooZD', '.DDDDDD.', '.oDoDD..', '..DDDD..', '.DDDDDD.', 'DDDDDDDD'],
  naveComerciante: ['..........wwwwwww...........', '........wwwwwwwwwww.........', '.......wwwwwwwwwwwww........', '......wwZwZwZwZwZwZww.......', '.....wwwwwwwwwwwwwwwww......', '....wwwwwwwwwwwwwwwwwww.....', '....CCCCCCCCCCCCCCCCCCC.....', '...wwwwwwwwwwwwwwwwwwwww....', '...wGwGwGwGwwGwGGGGGwGwG....', '...wGGGwGwGGGGwGwGwGwGwG....', '...wGwGwGwgGgGwGwGwGwGww....', '...wGwGwGwGGGGwGwwwGwGwG....', '...wwwwwwwwwwwwwwwwwwwww....', '...CCCGCCCCCCCCCCCCCCCCC....', '....wwwwwwwGGGGGwwwwwww.....', '....wwwwwwwGwwwGwwwwwww.....', '..G..wwwwwwGwwwGwwwwww...G..', '..GGGGwwwwwGwwwGwwwwwGGGGG..', '..G....wwwwGwwwGwwww.....G..', '..G.....wwwGwwwGwww......G..', '.GGG......wGwwwGw.......GGG.', 'GGGGG..................GGGGG'],
  // Bomba
  bomba: ['..y.', '.k..', 'kkk.', 'kGkk', 'kkkk', '.kk.'],
};

function hacerSprite(filas, escala = 1) {
  const h = filas.length, w = Math.max(...filas.map(f => f.length));
  const cv = document.createElement('canvas');
  cv.width = w * escala; cv.height = h * escala;
  const cx = cv.getContext('2d');
  filas.forEach((f, y) => {
    for (let x = 0; x < f.length; x++) {
      const col = PALETA[f[x]];
      if (!col) continue;
      cx.fillStyle = col; cx.fillRect(x * escala, y * escala, escala, escala);
    }
  });
  return cv;
}
