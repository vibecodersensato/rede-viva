import { describe, expect, it } from 'vitest';
import creditosJson from '../src/data/creditos.json';
import { carregarCreditos, validarCreditos } from '../src/logic/creditos.js';

describe('creditos', () => {
  it('valida todos os itens de creditos.json e acusa campos obrigatorios ausentes', () => {
    const validacaoReal = validarCreditos(creditosJson);
    expect(validacaoReal.valido).toBe(true);
    expect(validacaoReal.erros).toEqual([]);

    const invalido = validarCreditos([
      {
        id: 'sem-licenca',
        categoria: 'visual',
        nome: 'Recurso de teste',
        autor: 'Autor',
        licenca: '',
      },
      {
        id: 'cat-ruim',
        categoria: 'inexistente',
        nome: 'Outro',
        autor: 'Autor',
        licenca: 'MIT',
      },
    ]);
    expect(invalido.valido).toBe(false);
    expect(invalido.erros.length).toBeGreaterThanOrEqual(2);
  });

  it('retorna erro seguro e mensagem clara quando dados de creditos sao invalidos ou vazios', () => {
    const vazio = carregarCreditos([]);
    expect(vazio.ok).toBe(false);
    expect(vazio.itens).toEqual([]);
    expect(vazio.mensagem).toContain('créditos');

    const nulo = carregarCreditos(null);
    expect(nulo.ok).toBe(false);
    expect(nulo.agrupados).toEqual([]);

    const valido = carregarCreditos();
    expect(valido.ok).toBe(true);
    expect(valido.agrupados.length).toBeGreaterThanOrEqual(2);
  });
});
