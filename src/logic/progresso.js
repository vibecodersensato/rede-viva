import { FASES, TOTAL_ESTRELAS_CAMPANHA } from './fases.js';

export function criarProgressoInicial() {
  return {
    fases: {},
    modoProfessor: false,
  };
}

export function obterRegistroFase(progresso, faseId) {
  return (
    progresso?.fases?.[faseId] ?? {
      vencida: false,
      estrelas: 0,
      melhorRede: null,
      melhorCusto: null,
    }
  );
}

/**
 * Registra o resultado de uma fase preservando sempre o maior numero de estrelas
 * e a melhor rede (em empate de estrelas, vence o menor custo).
 */
export function registrarResultadoFase(progresso, faseId, avaliacao, rede) {
  const base = progresso ?? criarProgressoInicial();
  if (!faseId || !avaliacao) return base;

  const anterior = obterRegistroFase(base, faseId);
  const venceuAgora = Boolean(avaliacao.objetivoCumprido);
  const estrelasAgora = venceuAgora ? Math.max(0, Math.min(3, avaliacao.estrelas ?? 0)) : 0;
  const custoAgora = Number.isFinite(avaliacao.custoTotal) ? avaliacao.custoTotal : null;

  const deveSubstituirRecorde =
    estrelasAgora > anterior.estrelas ||
    (estrelasAgora === anterior.estrelas &&
      estrelasAgora > 0 &&
      custoAgora !== null &&
      (anterior.melhorCusto === null || custoAgora < anterior.melhorCusto));

  const novoRegistro = {
    vencida: anterior.vencida || venceuAgora,
    estrelas: Math.max(anterior.estrelas, estrelasAgora),
    melhorRede: deveSubstituirRecorde
      ? { pecas: (rede?.pecas ?? []).map((p) => ({ ...p })) }
      : anterior.melhorRede,
    melhorCusto: deveSubstituirRecorde ? custoAgora : anterior.melhorCusto,
  };

  return {
    ...base,
    fases: {
      ...base.fases,
      [faseId]: novoRegistro,
    },
  };
}

export function totalEstrelas(progresso) {
  let soma = 0;
  for (const fase of FASES) {
    soma += obterRegistroFase(progresso, fase.id).estrelas;
  }
  return Math.min(TOTAL_ESTRELAS_CAMPANHA, soma);
}

export function faseLiberada(progresso, faseIndex) {
  if (faseIndex < 0 || faseIndex >= FASES.length) return false;
  if (faseIndex === 0) return true;
  if (progresso?.modoProfessor) return true;
  const faseAnterior = FASES[faseIndex - 1];
  return obterRegistroFase(progresso, faseAnterior.id).vencida;
}

export function alternarModoProfessor(progresso, ativo) {
  const base = progresso ?? criarProgressoInicial();
  const proximoValor = typeof ativo === 'boolean' ? ativo : !base.modoProfessor;
  return {
    ...base,
    modoProfessor: proximoValor,
  };
}

/**
 * Retorna o id da fase mais avancada atualmente liberada para o jogador.
 */
export function obterUltimaFaseLiberadaId(progresso) {
  let ultima = FASES[0].id;
  for (let i = 0; i < FASES.length; i += 1) {
    if (faseLiberada(progresso, i)) {
      ultima = FASES[i].id;
    }
  }
  return ultima;
}
