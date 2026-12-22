import { simularRede } from './simulacao.js';

const NOME_TIPO_TRECHO = {
  'cabo-comum': 'Cabo comum',
  fibra: 'Fibra',
  roteador: 'Roteador',
  antena: 'Antena',
};

function normalizarListaRompidos(lista) {
  if (!Array.isArray(lista)) return [];
  const unicos = [];
  const vistos = new Set();
  for (const id of lista) {
    if (typeof id !== 'string' || !id || vistos.has(id)) continue;
    vistos.add(id);
    unicos.push(id);
  }
  return unicos;
}

/**
 * Adiciona um trecho a lista de rompidos de forma imutavel.
 */
export function romperTrecho(listaRompidos, trechoId) {
  const base = normalizarListaRompidos(listaRompidos);
  if (typeof trechoId !== 'string' || !trechoId || base.includes(trechoId)) {
    return base;
  }
  return [...base, trechoId];
}

/**
 * Remove um trecho da lista de rompidos de forma imutavel.
 */
export function restaurarTrecho(listaRompidos, trechoId) {
  const base = normalizarListaRompidos(listaRompidos);
  if (typeof trechoId !== 'string' || !trechoId) {
    return base;
  }
  return base.filter((id) => id !== trechoId);
}

/**
 * Alterna o estado de rompimento de um trecho de forma imutavel.
 */
export function alternarRompimentoTrecho(listaRompidos, trechoId) {
  const base = normalizarListaRompidos(listaRompidos);
  if (typeof trechoId !== 'string' || !trechoId) {
    return base;
  }
  return base.includes(trechoId)
    ? restaurarTrecho(base, trechoId)
    : romperTrecho(base, trechoId);
}

/**
 * Remove IDs de trechos rompidos que nao existem mais entre as arestas validas.
 */
export function limparRompidosInvalidos(listaRompidos, arestasValidas) {
  const base = normalizarListaRompidos(listaRompidos);
  const validos = new Set();
  for (const item of arestasValidas ?? []) {
    const id = typeof item === 'string' ? item : item?.id;
    if (typeof id === 'string' && id) validos.add(id);
  }
  return base.filter((id) => validos.has(id));
}

function formatarDetalhesRompidos(resultado, idsRompidos) {
  const porId = new Map((resultado.trechos ?? []).map((t) => [t.id, t]));
  return idsRompidos
    .map((id) => {
      const t = porId.get(id);
      if (!t) return null;
      return {
        id: t.id,
        tipo: t.tipo,
        nomeTipo: NOME_TIPO_TRECHO[t.tipo] ?? t.tipo,
        dePos: t.dePos,
        paraPos: t.paraPos,
        posTexto:
          t.dePos && t.paraPos
            ? `(${t.dePos.x + 1}, ${t.dePos.y + 1}) ↔ (${t.paraPos.x + 1}, ${t.paraPos.y + 1})`
            : t.id,
      };
    })
    .filter(Boolean);
}

/**
 * Executa a simulacao aplicando rompimento automatico (quando a fase exige)
 * ou manual (via rede.rompidos / opcoes.trechosRompidos), sem mutar a rede.
 */
export function executarSimulacaoComRompimento(fase, rede, opcoes = {}) {
  const manuais = normalizarListaRompidos(opcoes.trechosRompidos ?? rede?.rompidos);
  let automatico = false;
  let idsRompidos = manuais;
  let resultado;

  if (fase?.caboRompidoAutomatico && manuais.length === 0) {
    const previa = simularRede(fase, rede, { ...opcoes, trechosRompidos: [] });
    if (previa.trechoMaisUsado) {
      automatico = true;
      idsRompidos = [previa.trechoMaisUsado];
      resultado = simularRede(fase, rede, {
        ...opcoes,
        trechosRompidos: idsRompidos,
      });
    } else {
      resultado = previa;
    }
  } else {
    resultado = simularRede(fase, rede, {
      ...opcoes,
      trechosRompidos: idsRompidos,
    });
  }

  const detalhes = formatarDetalhesRompidos(resultado, idsRompidos);
  return {
    ...resultado,
    rompimento: {
      automatico,
      trechos: idsRompidos,
      detalhes,
    },
  };
}
