import { describe, expect, it } from 'vitest';
import {
  CENTRAL_CIDADE_LIVRE,
  TAMANHO_CIDADE_LIVRE,
  alternarPredioCidadeLivre,
  alternarRompimentoNaCelula,
  cidadeLivreLiberada,
  criarDefinicaoCidadeLivre,
  pecasLiberadasCidadeLivre,
} from '../src/logic/cidade-livre.js';
import { executarSimulacaoComRompimento } from '../src/logic/cabo-rompido.js';

describe('cidade-livre', () => {
  it('mantem cidade livre bloqueada antes de vencer a fase 6', () => {
    expect(cidadeLivreLiberada({ fases: {}, modoProfessor: false })).toBe(false);
    expect(cidadeLivreLiberada({ fases: { 'fase-05': { vencida: true } }, modoProfessor: false })).toBe(false);
    expect(cidadeLivreLiberada({ fases: {}, modoProfessor: true })).toBe(true);
  });

  it('libera cidade livre apos fase 6 e antena apos fase 7', () => {
    const prog6 = { fases: { 'fase-06': { vencida: true } }, modoProfessor: false };
    expect(cidadeLivreLiberada(prog6)).toBe(true);
    expect(pecasLiberadasCidadeLivre(prog6)).toEqual(['cabo-comum', 'fibra', 'roteador']);

    const prog7 = {
      fases: {
        'fase-06': { vencida: true },
        'fase-07': { vencida: true },
      },
      modoProfessor: false,
    };
    expect(pecasLiberadasCidadeLivre(prog7)).toEqual(['cabo-comum', 'fibra', 'roteador', 'antena']);

    const fase = criarDefinicaoCidadeLivre([], prog7);
    expect(fase.mapa.largura).toBe(TAMANHO_CIDADE_LIVRE);
    expect(fase.mapa.altura).toBe(TAMANHO_CIDADE_LIVRE);
    expect(fase.orcamento).toBe(Infinity);
    expect(fase.predios[0]).toEqual(CENTRAL_CIDADE_LIVRE);
  });

  it('adiciona e remove predios na cidade livre preservando a central', () => {
    const rCentral = alternarPredioCidadeLivre([], [], 'casa', CENTRAL_CIDADE_LIVRE.x, CENTRAL_CIDADE_LIVRE.y);
    expect(rCentral.alterou).toBe(false);
    expect(rCentral.predios).toHaveLength(1);

    const rAdd = alternarPredioCidadeLivre(rCentral.predios, [], 'escola', 12, 9);
    expect(rAdd.alterou).toBe(true);
    expect(rAdd.acao).toBe('colocar');
    expect(rAdd.predios).toHaveLength(2);

    const rRem = alternarPredioCidadeLivre(rAdd.predios, [], 'escola', 12, 9);
    expect(rRem.alterou).toBe(true);
    expect(rRem.acao).toBe('remover');
    expect(rRem.predios).toHaveLength(1);
    expect(rRem.predios[0]).toEqual(CENTRAL_CIDADE_LIVRE);
  });

  it('alterna rompimento manual de cabo e limpa rompidos invalidos', () => {
    const predios = [CENTRAL_CIDADE_LIVRE, { id: 'casa-1', tipo: 'casa', x: 12, y: 9 }];
    const fase = criarDefinicaoCidadeLivre(predios);
    const pecas = [
      { tipo: 'cabo-comum', x: 10, y: 9 },
      { tipo: 'cabo-comum', x: 11, y: 9 },
    ];

    const rVazio = alternarRompimentoNaCelula(fase, pecas, [], 0, 0);
    expect(rVazio.alterou).toBe(false);

    const rRompe = alternarRompimentoNaCelula(fase, pecas, ['99,99<->99,98'], 10, 9);
    expect(rRompe.alterou).toBe(true);
    expect(rRompe.rompeu).toBe(true);
    expect(rRompe.rompidos).not.toContain('99,99<->99,98');

    const simRompida = executarSimulacaoComRompimento(fase, { pecas, rompidos: rRompe.rompidos });
    expect(simRompida.totalEntregues).toBe(0);

    const rRestaura = alternarRompimentoNaCelula(fase, pecas, rRompe.rompidos, 10, 9);
    expect(rRestaura.alterou).toBe(true);
    expect(rRestaura.rompeu).toBe(false);
    expect(rRestaura.rompidos).toEqual([]);
  });
});
