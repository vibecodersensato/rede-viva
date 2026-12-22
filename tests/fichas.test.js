import { describe, expect, it } from 'vitest';
import { FASES } from '../src/logic/fases.js';
import { carregarFichaConceito, listarIdsComFicha } from '../src/logic/fichas.js';

describe('fichas curtas de conceito', () => {
  it('possui ficha valida com explicacao e nota da vida real para as 12 fases', () => {
    const ids = listarIdsComFicha();
    expect(ids).toHaveLength(12);
    for (const fase of FASES) {
      const resp = carregarFichaConceito(fase.id);
      expect(resp.ok).toBe(true);
      expect(resp.ficha.titulo.length).toBeGreaterThan(0);
      expect(resp.ficha.explicacao.length).toBeGreaterThan(10);
      expect(resp.ficha.vidaReal.length).toBeGreaterThan(10);
    }
  });

  it('retorna erro amigavel sem lancar excecao quando fonte falha ou ficha falta', () => {
    const ausente = carregarFichaConceito('fase-inexistente');
    expect(ausente.ok).toBe(false);
    expect(ausente.mensagem).toContain('Não foi possível abrir a ficha');

    const falha = carregarFichaConceito('fase-01', () => {
      throw new Error('falha de leitura');
    });
    expect(falha.ok).toBe(false);
    expect(falha.mensagem).toContain('sem perder seu progresso');
  });
});
