import { describe, expect, it } from 'vitest';
import {
  alternarModoProfessor,
  criarProgressoInicial,
  faseLiberada,
  obterRegistroFase,
  obterUltimaFaseLiberadaId,
  registrarResultadoFase,
  totalEstrelas,
} from '../src/logic/progresso.js';
import { FASES } from '../src/logic/fases.js';

describe('progresso das fases e modo professor', () => {
  it('libera apenas a fase 1 no inicio', () => {
    const progresso = criarProgressoInicial();
    expect(faseLiberada(progresso, 0)).toBe(true);
    for (let i = 1; i < FASES.length; i += 1) {
      expect(faseLiberada(progresso, i)).toBe(false);
    }
    expect(totalEstrelas(progresso)).toBe(0);
  });

  it('libera a proxima fase ao vencer a anterior', () => {
    let progresso = criarProgressoInicial();
    progresso = registrarResultadoFase(
      progresso,
      'fase-01',
      { objetivoCumprido: true, estrelas: 1, custoTotal: 4 },
      { pecas: [{ tipo: 'cabo-comum', x: 1, y: 1 }] }
    );
    expect(faseLiberada(progresso, 0)).toBe(true);
    expect(faseLiberada(progresso, 1)).toBe(true);
    expect(faseLiberada(progresso, 2)).toBe(false);
  });

  it('registra vitoria com ate 3 estrelas e soma o total ate 36', () => {
    let progresso = criarProgressoInicial();
    for (const fase of FASES) {
      progresso = registrarResultadoFase(
        progresso,
        fase.id,
        { objetivoCumprido: true, estrelas: 3, custoTotal: fase.estrelas.economiaMax },
        fase.solucao
      );
    }
    expect(totalEstrelas(progresso)).toBe(36);
  });

  it('preserva maior numero de estrelas e melhor rede em tentativa pior', () => {
    const melhorRede = { pecas: [{ tipo: 'cabo-comum', x: 1, y: 1 }, { tipo: 'cabo-comum', x: 2, y: 1 }] };
    const piorRede = { pecas: [{ tipo: 'fibra', x: 1, y: 1 }, { tipo: 'fibra', x: 2, y: 1 }] };

    let progresso = criarProgressoInicial();
    progresso = registrarResultadoFase(
      progresso,
      'fase-01',
      { objetivoCumprido: true, estrelas: 3, custoTotal: 2 },
      melhorRede
    );
    progresso = registrarResultadoFase(
      progresso,
      'fase-01',
      { objetivoCumprido: true, estrelas: 1, custoTotal: 6 },
      piorRede
    );
    progresso = registrarResultadoFase(
      progresso,
      'fase-01',
      { objetivoCumprido: false, estrelas: 0, custoTotal: 0 },
      { pecas: [] }
    );

    const reg = obterRegistroFase(progresso, 'fase-01');
    expect(reg.vencida).toBe(true);
    expect(reg.estrelas).toBe(3);
    expect(reg.melhorCusto).toBe(2);
    expect(reg.melhorRede.pecas).toEqual(melhorRede.pecas);
  });

  it('modo professor libera todas as fases sem alterar progresso real', () => {
    let progresso = criarProgressoInicial();
    progresso = alternarModoProfessor(progresso, true);

    for (let i = 0; i < FASES.length; i += 1) {
      expect(faseLiberada(progresso, i)).toBe(true);
    }
    expect(totalEstrelas(progresso)).toBe(0);

    progresso = alternarModoProfessor(progresso, false);
    expect(faseLiberada(progresso, 0)).toBe(true);
    expect(faseLiberada(progresso, 1)).toBe(false);
    expect(faseLiberada(progresso, 11)).toBe(false);
    expect(obterUltimaFaseLiberadaId(progresso)).toBe('fase-01');
  });

  it('retorna a fase mais avancada desbloqueada no progresso real', () => {
    let progresso = criarProgressoInicial();
    progresso = registrarResultadoFase(
      progresso,
      'fase-01',
      { objetivoCumprido: true, estrelas: 2, custoTotal: 2 },
      { pecas: [{ tipo: 'cabo-comum', x: 1, y: 1 }] }
    );
    expect(obterUltimaFaseLiberadaId(progresso)).toBe('fase-02');
    progresso = alternarModoProfessor(progresso, true);
    expect(obterUltimaFaseLiberadaId(progresso)).toBe('fase-12');
    progresso = alternarModoProfessor(progresso, false);
    expect(obterUltimaFaseLiberadaId(progresso)).toBe('fase-02');
  });
});
