import { describe, expect, it } from 'vitest';
import {
  FERRAMENTA_REMOVER,
  analisarAvisosRede,
  criarEstadoRede,
  obterPeca,
  tentarAplicarAcao,
} from '../src/logic/construcao.js';

const faseBase = {
  id: 'fase-teste',
  mapa: { largura: 6, altura: 5, celulasBloqueadas: [{ x: 4, y: 4, tipo: 'rio' }] },
  predios: [
    { id: 'central', tipo: 'central', x: 0, y: 2 },
    { id: 'casa-1', tipo: 'casa', x: 3, y: 1 },
    { id: 'casa-2', tipo: 'casa', x: 4, y: 2 },
    { id: 'casa-3', tipo: 'casa', x: 3, y: 3 },
  ],
  orcamento: 10,
};

describe('construcao da rede', () => {
  it('coloca cabo comum e fibra debitando o custo correto', () => {
    let estado = criarEstadoRede(faseBase);

    const r1 = tentarAplicarAcao(faseBase, estado, 1, 2, 'cabo-comum');
    expect(r1.ok).toBe(true);
    expect(r1.acao).toBe('colocar');
    estado = r1.estado;
    expect(estado.gasto).toBe(1);
    expect(estado.saldo).toBe(9);
    expect(obterPeca(estado, 1, 2)).toEqual({ tipo: 'cabo-comum', x: 1, y: 2 });

    const r2 = tentarAplicarAcao(faseBase, estado, 2, 2, 'fibra');
    expect(r2.ok).toBe(true);
    estado = r2.estado;
    expect(estado.gasto).toBe(4);
    expect(estado.saldo).toBe(6);
  });

  it('impede colocacao sem saldo e informa moedas faltando', () => {
    const estado = criarEstadoRede({ ...faseBase, orcamento: 2 });
    const res = tentarAplicarAcao({ ...faseBase, orcamento: 2 }, estado, 1, 2, 'fibra');

    expect(res.ok).toBe(false);
    expect(res.acao).toBe('recusar');
    expect(res.moedasFaltando).toBe(1);
    expect(res.motivo).toContain('Faltam 1 moeda');
    expect(res.estado.saldo).toBe(2);
    expect(res.estado.pecas).toHaveLength(0);
  });

  it('remove peca por ferramenta ou toggle devolvendo o custo', () => {
    let estado = criarEstadoRede(faseBase);
    estado = tentarAplicarAcao(faseBase, estado, 1, 2, 'cabo-comum').estado;
    estado = tentarAplicarAcao(faseBase, estado, 2, 2, 'fibra').estado;
    expect(estado.saldo).toBe(6);

    // Toggle com a mesma peca
    const rToggle = tentarAplicarAcao(faseBase, estado, 1, 2, 'cabo-comum');
    expect(rToggle.ok).toBe(true);
    expect(rToggle.acao).toBe('remover');
    estado = rToggle.estado;
    expect(estado.saldo).toBe(7);

    // Ferramenta dedicada remover
    const rRemover = tentarAplicarAcao(faseBase, estado, 2, 2, FERRAMENTA_REMOVER);
    expect(rRemover.ok).toBe(true);
    expect(rRemover.acao).toBe('remover');
    estado = rRemover.estado;
    expect(estado.saldo).toBe(10);
    expect(estado.pecas).toHaveLength(0);
  });

  it('coloca e remove roteador e antena com custo integral', () => {
    const faseRica = { ...faseBase, orcamento: 20 };
    let estado = criarEstadoRede(faseRica);

    estado = tentarAplicarAcao(faseRica, estado, 1, 1, 'roteador').estado;
    expect(estado.saldo).toBe(15);

    estado = tentarAplicarAcao(faseRica, estado, 2, 1, 'antena').estado;
    expect(estado.saldo).toBe(7);

    estado = tentarAplicarAcao(faseRica, estado, 1, 1, FERRAMENTA_REMOVER).estado;
    estado = tentarAplicarAcao(faseRica, estado, 2, 1, FERRAMENTA_REMOVER).estado;
    expect(estado.saldo).toBe(20);
  });

  it('detecta encontro de 3 ou mais caminhos sem roteador', () => {
    const pecasSemRoteador = [
      { tipo: 'cabo-comum', x: 2, y: 2 },
      { tipo: 'cabo-comum', x: 3, y: 2 },
    ];
    const avisos = analisarAvisosRede(faseBase, pecasSemRoteador);
    expect(avisos.some((a) => a.tipo === 'sem-roteador' && a.x === 3 && a.y === 2)).toBe(true);

    const pecasComRoteador = [
      { tipo: 'cabo-comum', x: 2, y: 2 },
      { tipo: 'roteador', x: 3, y: 2 },
    ];
    const avisosOk = analisarAvisosRede(faseBase, pecasComRoteador);
    expect(avisosOk.some((a) => a.tipo === 'sem-roteador')).toBe(false);
  });

  it('detecta antena sem cabo conectado adjacente', () => {
    const avisosSolta = analisarAvisosRede(faseBase, [{ tipo: 'antena', x: 5, y: 0 }]);
    expect(avisosSolta.some((a) => a.tipo === 'antena-sem-cabo' && a.x === 5 && a.y === 0)).toBe(
      true,
    );

    const avisosLigada = analisarAvisosRede(faseBase, [
      { tipo: 'cabo-comum', x: 1, y: 2 },
      { tipo: 'antena', x: 2, y: 2 },
    ]);
    expect(avisosLigada.some((a) => a.tipo === 'antena-sem-cabo')).toBe(false);
  });
});
