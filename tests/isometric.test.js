import { describe, expect, it } from 'vitest';
import {
  TILE_HEIGHT,
  TILE_WIDTH,
  clampCameraTarget,
  getCellDepth,
  getMapBounds,
  getPieceDepth,
  gridToIso,
  isoToGrid,
  validarCelula,
} from '../src/logic/isometric.js';

describe('isometrico', () => {
  it('converte ida e volta entre celula e coordenada isometrica', () => {
    const amostras = [
      { col: 0, row: 0 },
      { col: 5, row: 3 },
      { col: 11, row: 11 },
      { col: 19, row: 0 },
      { col: 0, row: 19 },
      { col: 19, row: 19 },
    ];

    for (const { col, row } of amostras) {
      const top = gridToIso(col, row);
      const center = { x: top.x, y: top.y + TILE_HEIGHT / 2 };
      expect(isoToGrid(center.x, center.y)).toEqual({ col, row });
    }

    const origem = gridToIso(0, 0);
    expect(origem).toEqual({ x: 0, y: 0 });
    expect(gridToIso(1, 0)).toEqual({ x: TILE_WIDTH / 2, y: TILE_HEIGHT / 2 });
    expect(gridToIso(0, 1)).toEqual({ x: -TILE_WIDTH / 2, y: TILE_HEIGHT / 2 });
  });

  it('ordena profundidade de tras para frente em 12x12 e 20x20', () => {
    for (const tamanho of [12, 20]) {
      const fundo = getCellDepth(0, 0);
      const meio = getCellDepth(Math.floor(tamanho / 2), Math.floor(tamanho / 2));
      const frente = getCellDepth(tamanho - 1, tamanho - 1);

      expect(fundo).toBeLessThan(meio);
      expect(meio).toBeLessThan(frente);
      expect(getCellDepth(2, 2, 1)).toBeGreaterThan(getCellDepth(2, 2, 0));
    }
  });

  it('posiciona pecas e cabos atras ou na frente dos predios conforme profundidade', () => {
    const escolaProfundidade = getCellDepth(4, 2, 1);
    const caboAtras = getPieceDepth(4, 1);
    const caboAoLadoAtras = getPieceDepth(3, 2);
    const caboNaFrente = getPieceDepth(4, 3);
    const caboAoLadoFrente = getPieceDepth(5, 2);

    expect(caboAtras).toBeGreaterThan(getCellDepth(4, 1, 0));
    expect(caboAtras).toBeLessThan(escolaProfundidade);
    expect(caboAoLadoAtras).toBeLessThan(escolaProfundidade);
    expect(caboNaFrente).toBeGreaterThan(escolaProfundidade);
    expect(caboAoLadoFrente).toBeGreaterThan(escolaProfundidade);
  });

  it('limita alvo da camera para manter o mapa visivel', () => {
    const bounds = getMapBounds(12, 12);
    expect(bounds.width).toBe(12 * TILE_WIDTH);
    expect(bounds.height).toBe(12 * TILE_HEIGHT);

    expect(clampCameraTarget(-9999, -9999, bounds, 32)).toEqual({
      x: bounds.minX - 32,
      y: bounds.minY - 32,
    });
    expect(clampCameraTarget(9999, 9999, bounds, 32)).toEqual({
      x: bounds.maxX + 32,
      y: bounds.maxY + 32,
    });
    expect(clampCameraTarget(0, 160, bounds, 32)).toEqual({ x: 0, y: 160 });
  });

  it('valida celula livre para colocacao', () => {
    const fase = {
      mapa: { largura: 6, altura: 4, celulasBloqueadas: [{ x: 2, y: 2, tipo: 'rio' }] },
      predios: [{ id: 'central', tipo: 'central', x: 0, y: 1 }],
    };

    const resultado = validarCelula(fase, 1, 1, 'cabo-comum');
    expect(resultado.valida).toBe(true);
    expect(resultado.celula).toMatchObject({ col: 1, row: 1, predio: null });
  });

  it('recusa celula de rio, predio fixo ou fora da grade com motivo claro', () => {
    const fase = {
      mapa: { largura: 6, altura: 4, celulasBloqueadas: [{ x: 2, y: 2, tipo: 'rio' }] },
      predios: [
        { id: 'central', tipo: 'central', x: 0, y: 1 },
        { id: 'casa-1', tipo: 'casa', x: 3, y: 1 },
      ],
    };

    const rio = validarCelula(fase, 2, 2, 'fibra');
    expect(rio.valida).toBe(false);
    expect(rio.motivo).toContain('rio');

    const predio = validarCelula(fase, 3, 1, 'roteador');
    expect(predio.valida).toBe(false);
    expect(predio.motivo).toContain('casa');

    const fora = validarCelula(fase, 10, 0, 'antena');
    expect(fora.valida).toBe(false);
    expect(fora.motivo).toContain('fora');
  });
});
