import { describe, expect, it } from 'vitest';
import {
  FASES,
  TOTAL_ESTRELAS_CAMPANHA,
  descreverCondicaoEspecial,
  listarCriteriosEstrelas,
  obterFasePorId,
  obterProximaFaseId,
} from '../src/logic/fases.js';
import { validarTodasFases } from '../src/logic/validador-fases.js';

describe('fases da campanha', () => {
  it('valida todas as 12 fases com solucao de 3 estrelas', () => {
    const relatorio = validarTodasFases(FASES);
    if (!relatorio.todasValidas) {
      throw new Error(`Erros nas fases:\n${relatorio.erros.join('\n')}`);
    }
    expect(relatorio.totalFases).toBe(12);
    expect(TOTAL_ESTRELAS_CAMPANHA).toBe(36);
    expect(relatorio.todasValidas).toBe(true);
    for (const item of relatorio.relatorios) {
      expect(item.avaliacao.estrelas).toBe(3);
    }
  });

  it('retorna fase por id e proxima fase em ordem', () => {
    expect(obterFasePorId('fase-01')?.id).toBe('fase-01');
    expect(obterFasePorId('inexistente')).toBeNull();
    expect(obterProximaFaseId('fase-01')).toBe('fase-02');
    expect(obterProximaFaseId('fase-11')).toBe('fase-12');
    expect(obterProximaFaseId('fase-12')).toBeNull();
  });

  it('descreve criterios das 3 estrelas em portugues simples', () => {
    const fase = obterFasePorId('fase-11');
    const criterios = listarCriteriosEstrelas(fase);
    expect(criterios).toHaveLength(3);
    expect(criterios[0].titulo).toContain('80%');
    expect(criterios[1].titulo).toContain('8 moedas');
    expect(criterios[2].titulo).toContain('hospital 100%');
    expect(descreverCondicaoEspecial({ tipo: 'sem-gargalo' })).toContain('gargalos');
  });
});
