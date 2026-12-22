import { describe, expect, it } from 'vitest';
import {
  CHAVES_ARMAZENAMENTO,
  PREFIXO_CHAVES,
  armazenamentoDisponivel,
  carregarCidadeLivreLocal,
  carregarMontagensLocal,
  carregarPreferenciasLocal,
  carregarProgressoLocal,
  carregarUltimaFaseLocal,
  limparDadosRedeViva,
  salvarCidadeLivreLocal,
  salvarMontagemFase,
  salvarPreferenciasLocal,
  salvarProgressoLocal,
  salvarUltimaFaseLocal,
} from '../src/logic/armazenamento.js';

function criarStorageMock(inicial = {}) {
  const mapa = new Map(Object.entries(inicial));
  return {
    get length() {
      return mapa.size;
    },
    key(index) {
      return Array.from(mapa.keys())[index] ?? null;
    },
    getItem(chave) {
      return mapa.has(chave) ? mapa.get(chave) : null;
    },
    setItem(chave, valor) {
      mapa.set(chave, String(valor));
    },
    removeItem(chave) {
      mapa.delete(chave);
    },
    _mapa: mapa,
  };
}

describe('armazenamento local rede-viva:', () => {
  it('salva e restaura progresso, estrelas e melhor rede', () => {
    const storage = criarStorageMock();
    const progresso = {
      fases: {
        'fase-01': {
          vencida: true,
          estrelas: 3,
          melhorRede: { pecas: [{ tipo: 'cabo-comum', x: 1, y: 1 }] },
          melhorCusto: 2,
        },
      },
      modoProfessor: true,
    };
    expect(salvarProgressoLocal(progresso, storage)).toBe(true);
    const lido = carregarProgressoLocal(storage);
    expect(lido.fases['fase-01'].vencida).toBe(true);
    expect(lido.fases['fase-01'].estrelas).toBe(3);
    expect(lido.fases['fase-01'].melhorCusto).toBe(2);
    expect(lido.fases['fase-01'].melhorRede.pecas).toEqual([{ tipo: 'cabo-comum', x: 1, y: 1 }]);
    expect(lido.modoProfessor).toBe(false);
  });

  it('salva e restaura cidade livre e preferencias', () => {
    const storage = criarStorageMock();
    const cidade = {
      predios: [{ id: 'central', tipo: 'central', x: 2, y: 2 }],
      pecas: [{ tipo: 'fibra', x: 3, y: 2 }],
      rompidos: ['2,2<->3,2'],
    };
    expect(salvarCidadeLivreLocal(cidade, storage)).toBe(true);
    expect(carregarCidadeLivreLocal(storage)).toEqual(cidade);

    const prefs = { volume: 0.4, mudo: true, movimentoReduzido: true };
    expect(salvarPreferenciasLocal(prefs, storage)).toBe(true);
    expect(carregarPreferenciasLocal(storage)).toEqual(prefs);
  });

  it('salva e restaura montagem em andamento e ultima fase', () => {
    const storage = criarStorageMock();
    const pecas = [{ tipo: 'cabo-comum', x: 1, y: 1 }];
    expect(salvarMontagemFase('fase-02', pecas, storage)).toBe(true);
    expect(carregarMontagensLocal(storage)['fase-02'].pecas).toEqual(pecas);

    expect(salvarUltimaFaseLocal('fase-02', storage)).toBe(true);
    expect(carregarUltimaFaseLocal(storage)).toBe('fase-02');
  });

  it('detecta armazenamento indisponivel e opera sem lancar excecao', () => {
    const storageBloqueado = {
      get length() {
        return 0;
      },
      key() {
        return null;
      },
      getItem() {
        throw new Error('SecurityError');
      },
      setItem() {
        throw new Error('QuotaExceededError');
      },
      removeItem() {
        throw new Error('SecurityError');
      },
    };
    expect(armazenamentoDisponivel(null)).toBe(false);
    expect(armazenamentoDisponivel(storageBloqueado)).toBe(false);
    expect(salvarProgressoLocal({ fases: {} }, storageBloqueado)).toBe(false);
    expect(carregarProgressoLocal(storageBloqueado)).toEqual({ fases: {}, modoProfessor: false });
    expect(limparDadosRedeViva(storageBloqueado)).toBe(false);
  });

  it('recupera com seguranca dados corrompidos ou de versao antiga', () => {
    const storage = criarStorageMock({
      [CHAVES_ARMAZENAMENTO.PROGR]: '{json-invalido',
      [CHAVES_ARMAZENAMENTO.MONTAGENS]: JSON.stringify({ versao: 99, fases: { 'fase-01': { pecas: [] } } }),
      [CHAVES_ARMAZENAMENTO.PREFERENCIAS]: JSON.stringify({ versao: 0, mudo: true }),
    });
    expect(carregarProgressoLocal(storage)).toEqual({ fases: {}, modoProfessor: false });
    expect(carregarMontagensLocal(storage)).toEqual({});
    expect(carregarPreferenciasLocal(storage)).toEqual({
      volume: 1,
      mudo: false,
      movimentoReduzido: false,
    });
  });

  it('limparDadosRedeViva remove apenas chaves com prefixo rede-viva:', () => {
    const storage = criarStorageMock({
      [`${PREFIXO_CHAVES}progresso`]: JSON.stringify({ versao: 1, fases: {} }),
      [`${PREFIXO_CHAVES}ultima-fase`]: JSON.stringify({ versao: 1, faseId: 'fase-03' }),
      'outro-projeto:tema': 'escuro',
    });
    expect(limparDadosRedeViva(storage)).toBe(true);
    expect(storage.getItem(`${PREFIXO_CHAVES}progresso`)).toBeNull();
    expect(storage.getItem(`${PREFIXO_CHAVES}ultima-fase`)).toBeNull();
    expect(storage.getItem('outro-projeto:tema')).toBe('escuro');
  });
});
