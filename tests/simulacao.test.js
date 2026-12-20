import { describe, expect, it } from 'vitest';
import { calcularCustoRede } from '../src/logic/avaliacao.js';
import { simularRede } from '../src/logic/simulacao.js';

describe('simulacao deterministica', () => {
  it('produz resultados identicos em execucoes repetidas', () => {
    const fase = {
      id: 'det-01',
      predios: [
        { id: 'central', tipo: 'central', x: 0, y: 2 },
        { id: 'casa-a', tipo: 'casa', x: 3, y: 1 },
        { id: 'casa-b', tipo: 'casa', x: 4, y: 2 },
        { id: 'casa-c', tipo: 'casa', x: 3, y: 3 }
      ]
    };
    const rede = {
      pecas: [
        { tipo: 'cabo-comum', x: 1, y: 2 },
        { tipo: 'cabo-comum', x: 2, y: 2 },
        { tipo: 'roteador', x: 3, y: 2 }
      ]
    };

    const r1 = simularRede(fase, rede);
    const r2 = simularRede(fase, rede);
    const r3 = simularRede(fase, rede);

    expect(r2).toEqual(r1);
    expect(r3).toEqual(r1);
  });

  it('3 casas com cabo comum entregam 60/90 e com fibra 90/90', () => {
    const fase = {
      id: 'exemplo-3-casas',
      predios: [
        { id: 'central', tipo: 'central', x: 0, y: 2 },
        { id: 'casa-1', tipo: 'casa', x: 3, y: 1 },
        { id: 'casa-2', tipo: 'casa', x: 4, y: 2 },
        { id: 'casa-3', tipo: 'casa', x: 3, y: 3 }
      ]
    };

    const redeCaboComum = {
      pecas: [
        { tipo: 'cabo-comum', x: 1, y: 2 },
        { tipo: 'cabo-comum', x: 2, y: 2 },
        { tipo: 'roteador', x: 3, y: 2 }
      ]
    };

    const redeFibra = {
      pecas: [
        { tipo: 'fibra', x: 1, y: 2 },
        { tipo: 'fibra', x: 2, y: 2 },
        { tipo: 'roteador', x: 3, y: 2 }
      ]
    };

    expect(calcularCustoRede(redeCaboComum)).toBe(7);
    const resComum = simularRede(fase, redeCaboComum);
    expect(resComum.totalPedidos).toBe(90);
    expect(resComum.totalEntregues).toBe(60);
    expect(resComum.percentual).toBe(67);

    expect(calcularCustoRede(redeFibra)).toBe(11);
    const resFibra = simularRede(fase, redeFibra);
    expect(resFibra.totalPedidos).toBe(90);
    expect(resFibra.totalEntregues).toBe(90);
    expect(resFibra.percentual).toBe(100);
  });

  it('hospital tem prioridade sobre casas no trecho de capacidade 4', () => {
    const fase = {
      id: 'exemplo-prioridade',
      predios: [
        { id: 'central', tipo: 'central', x: 0, y: 1 },
        { id: 'hospital-1', tipo: 'hospital', x: 3, y: 0 },
        { id: 'casa-1', tipo: 'casa', x: 3, y: 1 },
        { id: 'casa-2', tipo: 'casa', x: 2, y: 2 }
      ]
    };

    const rede = {
      pecas: [{ tipo: 'roteador', x: 2, y: 1 }],
      conexoes: [
        { id: 'tronco', de: { x: 0, y: 1 }, para: { x: 2, y: 1 }, tipo: 'fibra', capacidade: 4 },
        { id: 'ramo-hospital', de: { x: 2, y: 1 }, para: { x: 3, y: 0 }, tipo: 'fibra', capacidade: 6 },
        { id: 'ramo-casa-1', de: { x: 2, y: 1 }, para: { x: 3, y: 1 }, tipo: 'cabo-comum', capacidade: 2 },
        { id: 'ramo-casa-2', de: { x: 2, y: 1 }, para: { x: 2, y: 2 }, tipo: 'cabo-comum', capacidade: 2 }
      ]
    };

    const res = simularRede(fase, rede);
    expect(res.totalPedidos).toBe(150);
    expect(res.totalEntregues).toBe(120);
    expect(res.percentual).toBe(80);
    expect(res.porPredio['hospital-1'].entregues).toBe(90);
    expect(res.porPredio['casa-1'].entregues + res.porPredio['casa-2'].entregues).toBe(30);
  });

  it('pacote aguardando 5 batidas sem espaco e perdido na 6a', () => {
    const fase = {
      id: 'exemplo-fila',
      predios: [
        { id: 'central', tipo: 'central', x: 0, y: 0 },
        { id: 'escola-1', tipo: 'escola', x: 2, y: 0 }
      ]
    };

    const rede = {
      pecas: [{ tipo: 'cabo-comum', x: 1, y: 0 }],
      conexoes: [
        { id: 'gargalo', de: { x: 0, y: 0 }, para: { x: 2, y: 0 }, tipo: 'cabo-comum', capacidade: 2 }
      ]
    };

    const res = simularRede(fase, rede);
    // Escola pede 3/batida e o cabo leva 2/batida:
    // com fila por maior espera e validade de 5 batidas, ha 60 entregues,
    // 15 perdidos apos esgotar a espera e 15 ainda aguardando ao fim da batida 30.
    expect(res.totalPedidos).toBe(90);
    expect(res.totalEntregues).toBe(60);
    expect(res.totalPerdidos).toBe(15);
    expect(res.emEsperaAoFinal).toBe(15);
    expect(res.trechos[0].gargalo).toBe(true);

    // Sem caminho livre, 1 pacote gerado na batida 1 espera 5 batidas e e perdido exatamente na 6a
    const resBloqueado = simularRede(
      { id: 'sem-saida', predios: [{ id: 'central', tipo: 'central', x: 0, y: 0 }, { id: 'casa-1', tipo: 'casa', x: 2, y: 0 }] },
      { pecas: [], conexoes: [] },
      { batidas: 6 }
    );
    expect(resBloqueado.historicoBatidas[4].perdidos).toBe(0);
    expect(resBloqueado.historicoBatidas[5].perdidos).toBe(1);
  });

  it('desempata rotas igualmente curtas por espaco livre e posicao topo-esquerda', () => {
    const fase = {
      id: 'exemplo-desempate-rota',
      predios: [
        { id: 'central', tipo: 'central', x: 0, y: 1 },
        { id: 'casa-1', tipo: 'casa', x: 2, y: 1 }
      ]
    };

    const rede = {
      pecas: [],
      conexoes: [
        { id: 'n1', de: { x: 0, y: 1 }, para: { x: 1, y: 0 }, tipo: 'cabo-comum', capacidade: 2 },
        { id: 'n2', de: { x: 1, y: 0 }, para: { x: 2, y: 1 }, tipo: 'cabo-comum', capacidade: 2 },
        { id: 's1', de: { x: 0, y: 1 }, para: { x: 1, y: 2 }, tipo: 'fibra', capacidade: 6 },
        { id: 's2', de: { x: 1, y: 2 }, para: { x: 2, y: 1 }, tipo: 'fibra', capacidade: 6 }
      ]
    };

    const res = simularRede(fase, rede);
    const trechoSul = res.trechos.find((t) => t.id === 's1');
    const trechoNorte = res.trechos.find((t) => t.id === 'n1');
    expect(trechoSul.enviados).toBe(30);
    expect(trechoNorte.enviados).toBe(0);

    // Com capacidades iguais, vence a rota topo-esquerda (y=0)
    const redeEmpate = {
      pecas: [],
      conexoes: [
        { id: 'n1', de: { x: 0, y: 1 }, para: { x: 1, y: 0 }, tipo: 'cabo-comum', capacidade: 2 },
        { id: 'n2', de: { x: 1, y: 0 }, para: { x: 2, y: 1 }, tipo: 'cabo-comum', capacidade: 2 },
        { id: 's1', de: { x: 0, y: 1 }, para: { x: 1, y: 2 }, tipo: 'cabo-comum', capacidade: 2 },
        { id: 's2', de: { x: 1, y: 2 }, para: { x: 2, y: 1 }, tipo: 'cabo-comum', capacidade: 2 }
      ]
    };
    const resEmpate = simularRede(fase, redeEmpate);
    expect(resEmpate.trechos.find((t) => t.id === 'n1').enviados).toBe(30);
    expect(resEmpate.trechos.find((t) => t.id === 's1').enviados).toBe(0);
  });

  it('desempata disputa de trecho por prioridade, espera, recebido e posicao', () => {
    const fase = {
      id: 'exemplo-desempate-prioridade',
      predios: [
        { id: 'central', tipo: 'central', x: 0, y: 1 },
        { id: 'casa-sul', tipo: 'casa', x: 3, y: 2 },
        { id: 'casa-norte', tipo: 'casa', x: 3, y: 0 },
        { id: 'escola-1', tipo: 'escola', x: 3, y: 1 }
      ]
    };

    const rede = {
      pecas: [{ tipo: 'roteador', x: 2, y: 1 }],
      conexoes: [
        { id: 'tronco', de: { x: 0, y: 1 }, para: { x: 2, y: 1 }, tipo: 'fibra', capacidade: 4 },
        { id: 'r-escola', de: { x: 2, y: 1 }, para: { x: 3, y: 1 }, tipo: 'fibra', capacidade: 6 },
        { id: 'r-norte', de: { x: 2, y: 1 }, para: { x: 3, y: 0 }, tipo: 'cabo-comum', capacidade: 2 },
        { id: 'r-sul', de: { x: 2, y: 1 }, para: { x: 3, y: 2 }, tipo: 'cabo-comum', capacidade: 2 }
      ]
    };

    const res = simularRede(fase, rede);
    // Escola tem prioridade maxima entre as tres -> recebe todos os 90
    expect(res.porPredio['escola-1'].entregues).toBe(90);
    // Sobra 1/batida (30 no total) alternando equilibradamente entre casa-norte e casa-sul
    expect(res.porPredio['casa-norte'].entregues).toBe(15);
    expect(res.porPredio['casa-sul'].entregues).toBe(15);
  });

  it('cabo rompido bloqueia passagem e redireciona por rota alternativa', () => {
    const fase = {
      id: 'exemplo-cabo-rompido',
      predios: [
        { id: 'central', tipo: 'central', x: 0, y: 1 },
        { id: 'escola-1', tipo: 'escola', x: 3, y: 1 }
      ]
    };

    const rede = {
      pecas: [],
      conexoes: [
        { id: 'rota-curta', de: { x: 0, y: 1 }, para: { x: 3, y: 1 }, tipo: 'cabo-comum', capacidade: 2 },
        { id: 'rota-alt-1', de: { x: 0, y: 1 }, para: { x: 1, y: 2 }, tipo: 'cabo-comum', capacidade: 2 },
        { id: 'rota-alt-2', de: { x: 1, y: 2 }, para: { x: 3, y: 1 }, tipo: 'cabo-comum', capacidade: 2 }
      ]
    };

    const res = simularRede(fase, rede, { trechosRompidos: ['rota-curta'] });
    expect(res.trechos.find((t) => t.id === 'rota-curta').enviados).toBe(0);
    expect(res.trechos.find((t) => t.id === 'rota-curta').rompido).toBe(true);
    expect(res.totalPedidos).toBe(90);
    expect(res.totalEntregues).toBe(60);
    expect(res.percentual).toBe(67);
  });

  it('registra detalhes por batida com fluxos agrupados e gargalos coerentes', () => {
    const fase = {
      id: 'exemplo-detalhes-batidas',
      predios: [
        { id: 'central', tipo: 'central', x: 0, y: 1 },
        { id: 'casa-1', tipo: 'casa', x: 2, y: 0 },
        { id: 'casa-2', tipo: 'casa', x: 2, y: 1 },
        { id: 'casa-3', tipo: 'casa', x: 2, y: 2 }
      ]
    };

    const redeCongestionada = {
      pecas: [{ tipo: 'roteador', x: 1, y: 1 }],
      conexoes: [
        { id: 'tronco', de: { x: 0, y: 1 }, para: { x: 1, y: 1 }, tipo: 'cabo-comum', capacidade: 2 },
        { id: 'r1', de: { x: 1, y: 1 }, para: { x: 2, y: 0 }, tipo: 'cabo-comum', capacidade: 2 },
        { id: 'r2', de: { x: 1, y: 1 }, para: { x: 2, y: 1 }, tipo: 'cabo-comum', capacidade: 2 },
        { id: 'r3', de: { x: 1, y: 1 }, para: { x: 2, y: 2 }, tipo: 'cabo-comum', capacidade: 2 }
      ]
    };

    const res = simularRede(fase, redeCongestionada);
    expect(res.detalhesBatidas).toHaveLength(30);
    const somaEntregues = res.detalhesBatidas.reduce((acc, d) => acc + d.entregues, 0);
    expect(somaEntregues).toBe(res.totalEntregues);

    const b1 = res.detalhesBatidas[0];
    expect(b1.batida).toBe(1);
    expect(b1.fluxos.reduce((acc, f) => acc + f.quantidade, 0)).toBe(b1.entregues);
    expect(b1.fluxos[0].rotaCoords.length).toBeGreaterThanOrEqual(2);
    const troncoB1 = b1.trechos.find((t) => t.id === 'tronco');
    expect(troncoB1).toBeTruthy();
    expect(troncoB1.uso).toBe(2);
    expect(troncoB1.esperando).toBe(1);
    expect(troncoB1.gargalo).toBe(true);
    expect(troncoB1.dePos).toEqual({ x: 0, y: 1 });
    expect(troncoB1.paraPos).toEqual({ x: 1, y: 1 });

    // Trocando o tronco para fibra, nenhuma batida marca gargalo
    const redeLivre = {
      pecas: redeCongestionada.pecas,
      conexoes: [
        { id: 'tronco', de: { x: 0, y: 1 }, para: { x: 1, y: 1 }, tipo: 'fibra', capacidade: 6 },
        ...redeCongestionada.conexoes.slice(1)
      ]
    };
    const resLivre = simularRede(fase, redeLivre);
    const algumGargalo = resLivre.detalhesBatidas.some((d) => d.trechos.some((t) => t.gargalo));
    expect(algumGargalo).toBe(false);
  });
});
