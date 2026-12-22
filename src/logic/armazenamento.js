import { criarProgressoInicial } from './progresso.js';

export const PREFIXO_CHAVES = 'rede-viva:';
export const VERSAO_ESQUEMA = 1;

export const CHAVES_ARMAZENAMENTO = {
  PROGR: `${PREFIXO_CHAVES}progresso`,
  MONTAGENS: `${PREFIXO_CHAVES}montagens`,
  CIDADE_LIVRE: `${PREFIXO_CHAVES}cidade-livre`,
  PREFERENCIAS: `${PREFIXO_CHAVES}preferencias`,
  ULTIMA_FASE: `${PREFIXO_CHAVES}ultima-fase`,
};

const PREFERENCIAS_PADRAO = {
  volume: 1,
  mudo: false,
  movimentoReduzido: false,
};

function obterStoragePadrao() {
  try {
    return typeof globalThis !== 'undefined' ? globalThis.localStorage ?? null : null;
  } catch {
    return null;
  }
}

export function armazenamentoDisponivel(storage = obterStoragePadrao()) {
  if (!storage || typeof storage.setItem !== 'function' || typeof storage.getItem !== 'function') {
    return false;
  }
  const chaveTeste = `${PREFIXO_CHAVES}__teste__`;
  try {
    storage.setItem(chaveTeste, '1');
    storage.removeItem(chaveTeste);
    return true;
  } catch {
    return false;
  }
}

function lerJsonSeguro(chave, storage = obterStoragePadrao()) {
  if (!storage || typeof storage.getItem !== 'function') return null;
  try {
    const bruto = storage.getItem(chave);
    if (!bruto) return null;
    const dados = JSON.parse(bruto);
    if (!dados || typeof dados !== 'object') return null;
    if (dados.versao !== VERSAO_ESQUEMA) return null;
    return dados;
  } catch {
    return null;
  }
}

function salvarJsonSeguro(chave, valor, storage = obterStoragePadrao()) {
  if (!storage || typeof storage.setItem !== 'function') return false;
  try {
    storage.setItem(chave, JSON.stringify({ versao: VERSAO_ESQUEMA, ...valor }));
    return true;
  } catch {
    return false;
  }
}

export function carregarProgressoLocal(storage = obterStoragePadrao()) {
  const dados = lerJsonSeguro(CHAVES_ARMAZENAMENTO.PROGR, storage);
  if (!dados || !dados.fases || typeof dados.fases !== 'object') {
    return criarProgressoInicial();
  }
  const fasesLimpas = {};
  for (const [id, reg] of Object.entries(dados.fases)) {
    if (!reg || typeof reg !== 'object') continue;
    const estrelasNum = Number(reg.estrelas);
    fasesLimpas[id] = {
      vencida: Boolean(reg.vencida),
      estrelas: Number.isFinite(estrelasNum) ? Math.max(0, Math.min(3, Math.floor(estrelasNum))) : 0,
      melhorRede:
        reg.melhorRede && Array.isArray(reg.melhorRede.pecas)
          ? { pecas: reg.melhorRede.pecas.map((p) => ({ ...p })) }
          : null,
      melhorCusto: Number.isFinite(reg.melhorCusto) ? reg.melhorCusto : null,
    };
  }
  // modoProfessor e apenas de sessao; nao e persistido
  return {
    fases: fasesLimpas,
    modoProfessor: false,
  };
}

export function salvarProgressoLocal(progresso, storage = obterStoragePadrao()) {
  if (!progresso || typeof progresso !== 'object') return false;
  return salvarJsonSeguro(
    CHAVES_ARMAZENAMENTO.PROGR,
    { fases: progresso.fases ?? {} },
    storage
  );
}

export function carregarMontagensLocal(storage = obterStoragePadrao()) {
  const dados = lerJsonSeguro(CHAVES_ARMAZENAMENTO.MONTAGENS, storage);
  if (!dados || !dados.fases || typeof dados.fases !== 'object') {
    return {};
  }
  const limpas = {};
  for (const [id, entry] of Object.entries(dados.fases)) {
    if (entry && Array.isArray(entry.pecas)) {
      limpas[id] = { pecas: entry.pecas.map((p) => ({ ...p })) };
    }
  }
  return limpas;
}

export function salvarMontagemFase(faseId, pecas, storage = obterStoragePadrao()) {
  if (!faseId || !Array.isArray(pecas)) return false;
  const todas = carregarMontagensLocal(storage);
  todas[faseId] = { pecas: pecas.map((p) => ({ ...p })) };
  return salvarJsonSeguro(CHAVES_ARMAZENAMENTO.MONTAGENS, { fases: todas }, storage);
}

export function carregarCidadeLivreLocal(storage = obterStoragePadrao()) {
  const dados = lerJsonSeguro(CHAVES_ARMAZENAMENTO.CIDADE_LIVRE, storage);
  if (!dados) {
    return { predios: [], pecas: [], rompidos: [] };
  }
  return {
    predios: Array.isArray(dados.predios) ? dados.predios.map((p) => ({ ...p })) : [],
    pecas: Array.isArray(dados.pecas) ? dados.pecas.map((p) => ({ ...p })) : [],
    rompidos: Array.isArray(dados.rompidos) ? [...dados.rompidos] : [],
  };
}

export function salvarCidadeLivreLocal(cidade, storage = obterStoragePadrao()) {
  if (!cidade || typeof cidade !== 'object') return false;
  return salvarJsonSeguro(
    CHAVES_ARMAZENAMENTO.CIDADE_LIVRE,
    {
      predios: Array.isArray(cidade.predios) ? cidade.predios : [],
      pecas: Array.isArray(cidade.pecas) ? cidade.pecas : [],
      rompidos: Array.isArray(cidade.rompidos) ? cidade.rompidos : [],
    },
    storage
  );
}

export function carregarPreferenciasLocal(storage = obterStoragePadrao()) {
  const dados = lerJsonSeguro(CHAVES_ARMAZENAMENTO.PREFERENCIAS, storage);
  if (!dados) return { ...PREFERENCIAS_PADRAO };
  const vol = Number(dados.volume);
  return {
    volume: Number.isFinite(vol) ? Math.max(0, Math.min(1, vol)) : PREFERENCIAS_PADRAO.volume,
    mudo: Boolean(dados.mudo),
    movimentoReduzido: Boolean(dados.movimentoReduzido),
  };
}

export function salvarPreferenciasLocal(preferencias, storage = obterStoragePadrao()) {
  if (!preferencias || typeof preferencias !== 'object') return false;
  return salvarJsonSeguro(
    CHAVES_ARMAZENAMENTO.PREFERENCIAS,
    {
      volume: preferencias.volume ?? PREFERENCIAS_PADRAO.volume,
      mudo: Boolean(preferencias.mudo),
      movimentoReduzido: Boolean(preferencias.movimentoReduzido),
    },
    storage
  );
}

export function carregarUltimaFaseLocal(storage = obterStoragePadrao()) {
  const dados = lerJsonSeguro(CHAVES_ARMAZENAMENTO.ULTIMA_FASE, storage);
  return typeof dados?.faseId === 'string' && dados.faseId.trim() ? dados.faseId.trim() : null;
}

export function salvarUltimaFaseLocal(faseId, storage = obterStoragePadrao()) {
  if (typeof faseId !== 'string' || !faseId.trim()) return false;
  return salvarJsonSeguro(CHAVES_ARMAZENAMENTO.ULTIMA_FASE, { faseId: faseId.trim() }, storage);
}

/**
 * Remove exclusivamente chaves com prefixo rede-viva:, preservando outros projetos no mesmo dominio.
 */
export function limparDadosRedeViva(storage = obterStoragePadrao()) {
  if (!armazenamentoDisponivel(storage) || typeof storage.key !== 'function') {
    return false;
  }
  try {
    const paraRemover = [];
    for (let i = 0; i < storage.length; i += 1) {
      const chave = storage.key(i);
      if (typeof chave === 'string' && chave.startsWith(PREFIXO_CHAVES)) {
        paraRemover.push(chave);
      }
    }
    for (const chave of paraRemover) {
      storage.removeItem(chave);
    }
    return true;
  } catch {
    return false;
  }
}
