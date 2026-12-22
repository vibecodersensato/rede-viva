import { describe, expect, it } from 'vitest';
import fase10 from '../src/data/fase-10.json';
import {
  alternarRompimentoTrecho,
  executarSimulacaoComRompimento,
  limparRompidosInvalidos,
  restaurarTrecho,
  romperTrecho,
} from '../src/logic/cabo-rompido.js';

describe('cabo-rompido', () => {
  it('rompe rota mais curta da escola e entrega 60 de 90 pacotes (67%)', () => {
    const faseDuasRotas = {
      id: 'teste-duas-rotas',
      mapa: { largura: 6, altura: 5 },
      predios: [
        { id: 'central', tipo: 'central', x: 0, y: 2 },
        { id: 'escola', tipo: 'escola', x: 4, y: 2 },
      ],
      caboRompidoAutomatico: true,
    };

    const rede = {
      pecas: [
        // Rota mais curta (y = 2, central 0,2 -> escola 4,2)
        { tipo: 'cabo-comum', x: 1, y: 2 },
        { tipo: 'cabo-comum', x: 2, y: 2 },
        { tipo: 'cabo-comum', x: 3, y: 2 },
        // Rota alternativa separada (y = 0)
        { tipo: 'cabo-comum', x: 0, y: 1 },
        { tipo: 'cabo-comum', x: 0, y: 0 },
        { tipo: 'cabo-comum', x: 1, y: 0 },
        { tipo: 'cabo-comum', x: 2, y: 0 },
        { tipo: 'cabo-comum', x: 3, y: 0 },
        { tipo: 'cabo-comum', x: 4, y: 0 },
        { tipo: 'cabo-comum', x: 4, y: 1 },
      ],
    };

    const resultado = executarSimulacaoComRompimento(faseDuasRotas, rede);

    expect(resultado.rompimento.automatico).toBe(true);
    expect(resultado.rompimento.trechos).toHaveLength(1);
    expect(resultado.totalPedidos).toBe(90);
    expect(resultado.totalEntregues).toBe(60);
    expect(resultado.percentual).toBe(67);
  });

  it('seleciona trecho mais usado de forma determinística sem alterar a rede do jogador', () => {
    const redeOriginal = {
      pecas: fase10.solucao.pecas.map((p) => ({ ...p })),
      rompidos: [],
    };
    const copiaAntes = JSON.stringify(redeOriginal);

    const r1 = executarSimulacaoComRompimento(fase10, redeOriginal);
    const r2 = executarSimulacaoComRompimento(fase10, redeOriginal);

    expect(r1.rompimento.automatico).toBe(true);
    expect(r1.rompimento.trechos).toEqual(r2.rompimento.trechos);
    expect(r1.rompimento.detalhes).toHaveLength(1);
    expect(r1.rompimento.detalhes[0].nomeTipo).toBe('Cabo comum');
    expect(r1.percentual).toBe(67);
    expect(JSON.stringify(redeOriginal)).toBe(copiaAntes);
  });

  it('rompe trecho manualmente e desvia pacotes ou contabiliza perda sem alternativa', () => {
    const fase = {
      id: 'teste-manual',
      mapa: { largura: 5, altura: 4 },
      predios: [
        { id: 'central', tipo: 'central', x: 0, y: 1 },
        { id: 'escola', tipo: 'escola', x: 3, y: 1 },
      ],
    };

    const redeDuasRotas = {
      pecas: [
        { tipo: 'cabo-comum', x: 1, y: 1 },
        { tipo: 'cabo-comum', x: 2, y: 1 },
        { tipo: 'cabo-comum', x: 0, y: 2 },
        { tipo: 'cabo-comum', x: 0, y: 3 },
        { tipo: 'cabo-comum', x: 1, y: 3 },
        { tipo: 'cabo-comum', x: 2, y: 3 },
        { tipo: 'cabo-comum', x: 3, y: 3 },
        { tipo: 'cabo-comum', x: 3, y: 2 },
      ],
      rompidos: romperTrecho([], '0,1<->1,1'),
    };

    const comDesvio = executarSimulacaoComRompimento(fase, redeDuasRotas);
    expect(comDesvio.rompimento.automatico).toBe(false);
    expect(comDesvio.rompimento.trechos).toEqual(['0,1<->1,1']);
    expect(comDesvio.totalEntregues).toBe(60);

    const redeSemAlternativa = {
      pecas: [
        { tipo: 'cabo-comum', x: 1, y: 1 },
        { tipo: 'cabo-comum', x: 2, y: 1 },
      ],
      rompidos: romperTrecho([], '0,1<->1,1'),
    };

    const semRota = executarSimulacaoComRompimento(fase, redeSemAlternativa);
    expect(semRota.totalEntregues).toBe(0);
    expect(semRota.totalPerdidos).toBeGreaterThan(0);
  });

  it('restaura trecho rompido e limpa trechos inválidos sem afetar demais cabos', () => {
    const inicial = ['0,1<->1,1'];
    const comDois = romperTrecho(inicial, '1,1<->2,1');
    expect(inicial).toEqual(['0,1<->1,1']);
    expect(comDois).toEqual(['0,1<->1,1', '1,1<->2,1']);

    const semPrimeiro = restaurarTrecho(comDois, '0,1<->1,1');
    expect(semPrimeiro).toEqual(['1,1<->2,1']);

    const alternado = alternarRompimentoTrecho(semPrimeiro, '1,1<->2,1');
    expect(alternado).toEqual([]);
    expect(alternarRompimentoTrecho(alternado, '2,1<->3,1')).toEqual(['2,1<->3,1']);

    const limpo = limparRompidosInvalidos(
      ['0,1<->1,1', '9,9<->9,8'],
      [{ id: '0,1<->1,1' }, { id: '1,1<->2,1' }]
    );
    expect(limpo).toEqual(['0,1<->1,1']);
  });
});
