import { describe, expect, it } from 'vitest';
import {
  DURACAO_BATIDA_MS,
  alternarPausaPlayback,
  alternarVelocidadePlayback,
  avancarPlayback,
  criarEstadoPlayback,
  encerrarPlayback,
  formatarResumoPorPredio,
  obterSnapshotVisual,
  pausarPlayback,
  resumirGargalos,
  retomarPlayback,
} from '../src/logic/playback.js';
import { simularRede } from '../src/logic/simulacao.js';

function criarResultadoComGargalo() {
  const fase = {
    id: 'teste-playback',
    predios: [
      { id: 'central', tipo: 'central', x: 0, y: 1 },
      { id: 'casa-1', tipo: 'casa', x: 2, y: 0 },
      { id: 'escola-1', tipo: 'escola', x: 2, y: 1 },
      { id: 'hospital-1', tipo: 'hospital', x: 2, y: 2 },
    ],
  };
  const rede = {
    pecas: [{ tipo: 'roteador', x: 1, y: 1 }],
    conexoes: [
      { id: 'tronco', de: { x: 0, y: 1 }, para: { x: 1, y: 1 }, tipo: 'cabo-comum', capacidade: 2 },
      { id: 'r1', de: { x: 1, y: 1 }, para: { x: 2, y: 0 }, tipo: 'cabo-comum', capacidade: 2 },
      { id: 'r2', de: { x: 1, y: 1 }, para: { x: 2, y: 1 }, tipo: 'fibra', capacidade: 6 },
      { id: 'r3', de: { x: 1, y: 1 }, para: { x: 2, y: 2 }, tipo: 'fibra', capacidade: 6 },
    ],
  };
  return simularRede(fase, rede);
}

describe('playback da simulacao', () => {
  it('inicia na batida 1 com velocidade 1x (600 ms) e alterna para 2x (250 ms)', () => {
    const resultado = criarResultadoComGargalo();
    let estado = criarEstadoPlayback(resultado, 1);

    expect(estado.modo).toBe('rodando');
    expect(estado.batidaAtual).toBe(1);
    expect(estado.duracaoBatidaMs).toBe(DURACAO_BATIDA_MS[1]);
    expect(DURACAO_BATIDA_MS[1]).toBe(600);
    expect(DURACAO_BATIDA_MS[2]).toBe(250);

    // Avanca metade da batida 1 em 1x
    const passo1 = avancarPlayback(estado, 300);
    estado = passo1.estado;
    expect(passo1.mudouBatida).toBe(false);
    expect(estado.progressoBatida).toBeCloseTo(0.5, 5);

    // Alterna para 2x preservando progresso proporcional
    estado = alternarVelocidadePlayback(estado);
    expect(estado.velocidade).toBe(2);
    expect(estado.duracaoBatidaMs).toBe(250);
    expect(estado.progressoBatida).toBeCloseTo(0.5, 5);

    // Mais 125 ms em 2x completa a batida 1 e avanca para a batida 2
    const passo2 = avancarPlayback(estado, 125);
    expect(passo2.mudouBatida).toBe(true);
    expect(passo2.estado.batidaAtual).toBe(2);
  });

  it('congela ao pausar e retoma do mesmo ponto', () => {
    const resultado = criarResultadoComGargalo();
    let estado = criarEstadoPlayback(resultado, 1);

    estado = avancarPlayback(estado, 240).estado;
    estado = pausarPlayback(estado);
    expect(estado.modo).toBe('pausado');

    const parado = avancarPlayback(estado, 1000);
    expect(parado.mudouBatida).toBe(false);
    expect(parado.estado.batidaAtual).toBe(1);
    expect(parado.estado.progressoBatida).toBeCloseTo(0.4, 5);

    estado = retomarPlayback(parado.estado);
    expect(estado.modo).toBe('rodando');
    estado = alternarPausaPlayback(estado);
    expect(estado.modo).toBe('pausado');
  });

  it('conclui na batida 30 mantendo marcadores de gargalo no snapshot final', () => {
    const resultado = criarResultadoComGargalo();
    let estado = criarEstadoPlayback(resultado, 2);

    // 30 batidas * 250 ms = 7500 ms -> garante conclusao
    const fim = avancarPlayback(estado, 8000);
    expect(fim.concluiu).toBe(true);
    expect(fim.estado.modo).toBe('concluido');
    expect(fim.estado.batidaAtual).toBe(30);
    expect(fim.estado.resumoAberto).toBe(true);

    const snapshotFinal = obterSnapshotVisual(fim.estado);
    expect(snapshotFinal.ehFinal).toBe(true);
    expect(snapshotFinal.fluxos).toHaveLength(0);
    expect(snapshotFinal.trechos.length).toBeGreaterThanOrEqual(1);
    expect(snapshotFinal.trechos.every((t) => t.gargalo)).toBe(true);

    const inativo = encerrarPlayback();
    expect(inativo.modo).toBe('inativo');
    expect(obterSnapshotVisual(inativo).trechos).toHaveLength(0);
  });

  it('resume gargalos e formata tabela por predio ordenada por prioridade', () => {
    const resultado = criarResultadoComGargalo();
    const gargalos = resumirGargalos(resultado);
    expect(gargalos.length).toBeGreaterThanOrEqual(1);
    expect(gargalos[0].id).toBe('tronco');
    expect(gargalos[0].esperando).toBeGreaterThan(0);
    expect(gargalos[0].posTexto).toBe('(1, 2) ↔ (2, 2)');

    const predios = formatarResumoPorPredio(resultado);
    expect(predios.map((p) => p.tipo)).toEqual(['hospital', 'escola', 'casa']);
    expect(predios[0].nome).toBe('Hospital');
    expect(predios[0].posTexto).toBe('(3, 3)');
    expect(predios[0].pedidos).toBe(90);
    expect(predios[0].entregues).toBe(60);
    expect(predios[0].perdidos).toBeGreaterThan(0);
  });
});
