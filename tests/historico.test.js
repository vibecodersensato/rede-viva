import { describe, expect, it } from 'vitest';
import { criarEstadoRede, tentarAplicarAcao } from '../src/logic/construcao.js';
import {
  criarHistorico,
  desfazer,
  limparRede,
  listarPrediosPendentes,
  podeDesfazer,
  podeRefazer,
  refazer,
  registrarEstado,
} from '../src/logic/historico.js';

const faseTeste = {
  id: 'fase-01-teste',
  mapa: { largura: 6, altura: 4, celulasBloqueadas: [] },
  predios: [
    { id: 'central', tipo: 'central', x: 0, y: 1 },
    { id: 'casa-1', tipo: 'casa', x: 3, y: 1 },
  ],
  orcamento: 5,
};

describe('historico e predios pendentes', () => {
  it('desfaz e refaz acoes restaurando rede, gasto e saldo', () => {
    let hist = criarHistorico(faseTeste);
    expect(podeDesfazer(hist)).toBe(false);
    expect(podeRefazer(hist)).toBe(false);

    const r1 = tentarAplicarAcao(faseTeste, hist.presente, 1, 1, 'cabo-comum');
    hist = registrarEstado(hist, r1.estado);
    const r2 = tentarAplicarAcao(faseTeste, hist.presente, 2, 1, 'cabo-comum');
    hist = registrarEstado(hist, r2.estado);

    expect(hist.presente.gasto).toBe(2);
    expect(hist.presente.saldo).toBe(3);
    expect(podeDesfazer(hist)).toBe(true);

    hist = desfazer(hist);
    expect(hist.presente.gasto).toBe(1);
    expect(hist.presente.saldo).toBe(4);
    expect(hist.presente.pecas).toHaveLength(1);
    expect(podeRefazer(hist)).toBe(true);

    hist = refazer(hist);
    expect(hist.presente.gasto).toBe(2);
    expect(hist.presente.saldo).toBe(3);
    expect(hist.presente.pecas).toHaveLength(2);
  });

  it('limpa todas as pecas e restaura orcamento inicial', () => {
    let hist = criarHistorico(faseTeste);
    hist = registrarEstado(
      hist,
      tentarAplicarAcao(faseTeste, hist.presente, 1, 1, 'cabo-comum').estado,
    );
    hist = registrarEstado(
      hist,
      tentarAplicarAcao(faseTeste, hist.presente, 2, 1, 'cabo-comum').estado,
    );

    hist = limparRede(faseTeste, hist);
    expect(hist.presente.pecas).toHaveLength(0);
    expect(hist.presente.gasto).toBe(0);
    expect(hist.presente.saldo).toBe(5);

    // Permite desfazer a limpeza se o jogador mudar de ideia
    hist = desfazer(hist);
    expect(hist.presente.pecas).toHaveLength(2);
  });

  it('atualiza contagem de predios pendentes conforme a rede conecta', () => {
    const vazio = criarEstadoRede(faseTeste);
    const p0 = listarPrediosPendentes(faseTeste, vazio.pecas);
    expect(p0.total).toBe(1);
    expect(p0.conectados).toBe(0);
    expect(p0.pendentes).toHaveLength(1);

    const parcial = tentarAplicarAcao(faseTeste, vazio, 1, 1, 'cabo-comum').estado;
    const p1 = listarPrediosPendentes(faseTeste, parcial.pecas);
    expect(p1.conectados).toBe(0);
    expect(p1.pendentes).toHaveLength(1);

    const completa = tentarAplicarAcao(faseTeste, parcial, 2, 1, 'cabo-comum').estado;
    const p2 = listarPrediosPendentes(faseTeste, completa.pecas);
    expect(p2.conectados).toBe(1);
    expect(p2.pendentes).toHaveLength(0);
  });

  it('lista predios desconectados antes de ligar a rede', () => {
    const faseDupla = {
      id: 'fase-dupla',
      mapa: { largura: 6, altura: 5, celulasBloqueadas: [] },
      predios: [
        { id: 'central', tipo: 'central', x: 0, y: 1 },
        { id: 'casa-1', tipo: 'casa', x: 3, y: 1 },
        { id: 'hospital-1', tipo: 'hospital', x: 3, y: 3 },
      ],
      orcamento: 20,
    };

    const res = listarPrediosPendentes(faseDupla, [
      { tipo: 'cabo-comum', x: 1, y: 1 },
      { tipo: 'cabo-comum', x: 2, y: 1 },
    ]);

    expect(res.total).toBe(2);
    expect(res.conectados).toBe(1);
    expect(res.pendentes.map((p) => p.tipo)).toEqual(['hospital']);
  });
});
