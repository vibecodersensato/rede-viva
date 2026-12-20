import { describe, expect, it } from 'vitest';
import fase01 from '../src/data/fase-01.json';
import fase02 from '../src/data/fase-02.json';
import fase03 from '../src/data/fase-03.json';
import { validarFase, validarTodasFases } from '../src/logic/validador-fases.js';

describe('verificador automatico de fases', () => {
  it('aprova fase com solucao valida dentro do orcamento e das 3 estrelas', () => {
    const relatorio = validarFase(fase01);
    expect(relatorio.valida).toBe(true);
    expect(relatorio.erros).toEqual([]);
    expect(relatorio.avaliacao.estrelas).toBe(3);

    const todos = validarTodasFases([fase01, fase02, fase03]);
    expect(todos.todasValidas).toBe(true);
    expect(todos.totalFases).toBe(3);
  });

  it('reprova fase invalida apontando identificador e motivo exato', () => {
    const faseEstourada = {
      ...fase01,
      id: 'fase-orcamento-ruim',
      orcamento: 1
    };
    const relOrc = validarFase(faseEstourada);
    expect(relOrc.valida).toBe(false);
    expect(relOrc.erros.some((e) => e.includes('fase-orcamento-ruim') && e.includes('orcamento'))).toBe(true);

    const fasePecaBloqueada = {
      ...fase02,
      id: 'fase-peca-bloqueada',
      pecasLiberadas: ['cabo-comum']
    };
    const relPeca = validarFase(fasePecaBloqueada);
    expect(relPeca.valida).toBe(false);
    expect(relPeca.erros.some((e) => e.includes('fase-peca-bloqueada') && e.includes('nao liberada'))).toBe(true);
  });
});
