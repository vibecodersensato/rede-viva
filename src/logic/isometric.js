export const TILE_WIDTH = 64;
export const TILE_HEIGHT = 32;

const HALF_WIDTH = TILE_WIDTH / 2;
const HALF_HEIGHT = TILE_HEIGHT / 2;

const NOMES_FERRAMENTA = {
  'cabo-comum': 'cabo comum',
  fibra: 'fibra',
  roteador: 'roteador',
  antena: 'antena',
};

const NOMES_PREDIO = {
  central: 'a Central',
  casa: 'uma casa',
  escola: 'uma escola',
  hospital: 'um hospital',
};

/**
 * Converte coordenadas de grade (col, row) para o topo central do losango isometrico.
 */
export function gridToIso(col, row) {
  return {
    x: (col - row) * HALF_WIDTH,
    y: (col + row) * HALF_HEIGHT,
  };
}

/**
 * Converte coordenadas isometricas (x, y) no plano do chao (originTop) para (col, row).
 */
export function isoToGrid(x, y) {
  const col = Math.floor((x / HALF_WIDTH + y / HALF_HEIGHT) / 2);
  const row = Math.floor((y / HALF_HEIGHT - x / HALF_WIDTH) / 2);
  return { col, row };
}

/**
 * Calcula a profundidade deterministica de renderizacao (de tras para frente).
 */
export function getCellDepth(col, row, layer = 0) {
  return (row + col) * 100 + row + layer * 10;
}

/**
 * Calcula a profundidade isometrica de uma peca ou trecho de cabo sobre o chao.
 * Fica acima do terreno (layer 0) e abaixo dos predios da mesma celula ou a frente (layer 1).
 */
export function getPieceDepth(col, row) {
  return getCellDepth(col, row, 0.5);
}

/**
 * Calcula os limites do mapa isometrico em coordenadas de mundo.
 */
export function getMapBounds(largura, altura) {
  const minX = -altura * HALF_WIDTH;
  const maxX = largura * HALF_WIDTH;
  const minY = 0;
  const maxY = (largura + altura) * HALF_HEIGHT;

  return {
    minX,
    maxX,
    minY,
    maxY,
    width: maxX - minX,
    height: maxY - minY,
  };
}

/**
 * Mantem o alvo da camera dentro dos limites do mapa com margem de seguranca.
 */
export function clampCameraTarget(x, y, bounds, margin = 64) {
  const minX = bounds.minX - margin;
  const maxX = bounds.maxX + margin;
  const minY = bounds.minY - margin;
  const maxY = bounds.maxY + margin;

  return {
    x: Math.max(minX, Math.min(maxX, x)),
    y: Math.max(minY, Math.min(maxY, y)),
  };
}

/**
 * Determina o tipo de terreno de uma casa a partir dos dados da fase.
 */
export function getCellTerrain(fase, col, row) {
  const bloqueadas = fase?.mapa?.celulasBloqueadas ?? [];
  const bloqueada = bloqueadas.find((item) => item.x === col && item.y === row);
  if (bloqueada) {
    return bloqueada.tipo ?? 'rio';
  }
  const terreno = fase?.mapa?.terreno;
  if (Array.isArray(terreno) && terreno[row]?.[col]) {
    return terreno[row][col];
  }
  return (col + row) % 5 === 0 ? 'areia' : 'grama';
}

/**
 * Encontra o predio fixo em uma celula, se houver.
 */
export function getBuildingAt(fase, col, row) {
  const predios = fase?.predios ?? [];
  return predios.find((predio) => predio.x === col && predio.y === row) ?? null;
}

/**
 * Valida se uma casa pode receber a ferramenta selecionada e explica o motivo quando recusada.
 */
export function validarCelula(fase, col, row, ferramenta = 'cabo-comum') {
  const largura = fase?.mapa?.largura ?? 0;
  const altura = fase?.mapa?.altura ?? 0;

  if (col < 0 || row < 0 || col >= largura || row >= altura) {
    return {
      valida: false,
      motivo: 'Esta posição está fora do mapa da cidade.',
      celula: null,
    };
  }

  const terreno = getCellTerrain(fase, col, row);
  const predio = getBuildingAt(fase, col, row);
  const celula = { col, row, terreno, predio };

  if (terreno === 'rio') {
    const nomePeca = NOMES_FERRAMENTA[ferramenta] ?? 'esta peça';
    return {
      valida: false,
      motivo: `Não é possível colocar ${nomePeca} no rio.`,
      celula,
    };
  }

  if (predio) {
    const nomePredio = NOMES_PREDIO[predio.tipo] ?? 'um prédio fixo';
    return {
      valida: false,
      motivo: `Esta casa já está ocupada por ${nomePredio}.`,
      celula,
    };
  }

  return {
    valida: true,
    motivo: 'Casa livre para receber a peça selecionada.',
    celula,
  };
}
