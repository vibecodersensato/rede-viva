import {
  alternarRompimentoTrecho,
  limparRompidosInvalidos,
} from './cabo-rompido.js';
import { montarGrafo } from './grafo.js';

export const ID_CIDADE_LIVRE = 'cidade-livre';
export const TAMANHO_CIDADE_LIVRE = 20;
export const CENTRAL_CIDADE_LIVRE = {
  id: 'central',
  tipo: 'central',
  x: 9,
  y: 9,
};

export const TIPOS_PREDIO_LIVRE = ['casa', 'escola', 'hospital'];
export const FERRAMENTA_ROMPER = 'romper';

/**
 * A Cidade livre eh liberada ao vencer a fase 6 (ou no modo professor).
 */
export function cidadeLivreLiberada(progresso) {
  if (progresso?.modoProfessor) return true;
  return Boolean(progresso?.fases?.['fase-06']?.vencida);
}

/**
 * Retorna as pecas liberadas na Cidade livre de acordo com o avanco na campanha.
 */
export function pecasLiberadasCidadeLivre(progresso) {
  if (progresso?.modoProfessor) {
    return ['cabo-comum', 'fibra', 'roteador', 'antena'];
  }
  const base = ['cabo-comum', 'fibra', 'roteador'];
  const venceuFaseComAntena = ['fase-07', 'fase-08', 'fase-12'].some((id) =>
    Boolean(progresso?.fases?.[id]?.vencida)
  );
  if (venceuFaseComAntena) {
    base.push('antena');
  }
  return base;
}

/**
 * Garante que a lista de predios da Cidade livre contenha exatamente a Central fixa.
 */
export function normalizarPrediosCidadeLivre(predios = []) {
  const resultado = [{ ...CENTRAL_CIDADE_LIVRE }];
  const ocupados = new Set([`${CENTRAL_CIDADE_LIVRE.x},${CENTRAL_CIDADE_LIVRE.y}`]);

  for (const p of Array.isArray(predios) ? predios : []) {
    if (!p || !TIPOS_PREDIO_LIVRE.includes(p.tipo)) continue;
    if (!Number.isInteger(p.x) || !Number.isInteger(p.y)) continue;
    if (p.x < 0 || p.y < 0 || p.x >= TAMANHO_CIDADE_LIVRE || p.y >= TAMANHO_CIDADE_LIVRE) continue;
    const chave = `${p.x},${p.y}`;
    if (ocupados.has(chave)) continue;
    ocupados.add(chave);
    resultado.push({
      id: p.id || `${p.tipo}-${p.x}-${p.y}`,
      tipo: p.tipo,
      x: p.x,
      y: p.y,
    });
  }

  return resultado;
}

/**
 * Cria a definicao de fase compativel com o motor isometrico e a simulacao.
 */
export function criarDefinicaoCidadeLivre(predios = [], progresso = null) {
  return {
    id: ID_CIDADE_LIVRE,
    nome: 'Cidade livre',
    conceito: 'Construa sua cidade, teste rotas e rompa cabos manualmente',
    modoLivre: true,
    mapa: {
      largura: TAMANHO_CIDADE_LIVRE,
      altura: TAMANHO_CIDADE_LIVRE,
      celulasBloqueadas: [],
    },
    predios: normalizarPrediosCidadeLivre(predios),
    orcamento: Infinity,
    pecasLiberadas: pecasLiberadasCidadeLivre(progresso),
    objetivo: { percentualMinimo: 0 },
    estrelas: null,
  };
}

/**
 * Adiciona um predio em celula livre ou remove se ja houver predio editavel ali.
 * A Central fixa nunca eh removida.
 */
export function alternarPredioCidadeLivre(predios, pecas, tipo, x, y) {
  const listaAtual = normalizarPrediosCidadeLivre(predios);
  if (x === CENTRAL_CIDADE_LIVRE.x && y === CENTRAL_CIDADE_LIVRE.y) {
    return { alterou: false, motivo: 'A Central fixa não pode ser alterada.', predios: listaAtual };
  }

  const idx = listaAtual.findIndex((p) => p.x === x && p.y === y);
  if (idx >= 0) {
    const proximo = listaAtual.filter((_, i) => i !== idx);
    return { alterou: true, acao: 'remover', motivo: 'Prédio removido.', predios: proximo };
  }

  if ((pecas ?? []).some((p) => p.x === x && p.y === y)) {
    return {
      alterou: false,
      motivo: 'Remova a peça desta casa antes de colocar um prédio.',
      predios: listaAtual,
    };
  }

  if (!TIPOS_PREDIO_LIVRE.includes(tipo)) {
    return { alterou: false, motivo: 'Tipo de prédio inválido.', predios: listaAtual };
  }

  const novo = {
    id: `${tipo}-${x}-${y}`,
    tipo,
    x,
    y,
  };
  return {
    alterou: true,
    acao: 'colocar',
    motivo: 'Prédio adicionado.',
    predios: [...listaAtual, novo],
  };
}

/**
 * Alterna o rompimento do primeiro trecho fisico conectado a celula (x, y).
 */
export function alternarRompimentoNaCelula(fase, pecas, rompidos, x, y) {
  const chave = `${x},${y}`;
  const grafo = montarGrafo(fase, { pecas, rompidos });
  const no = grafo.nos.get(chave);
  const arestasFisicas = (no?.arestas ?? []).filter((a) => !a.virtual);

  if (arestasFisicas.length === 0) {
    return {
      alterou: false,
      motivo: 'Não há cabo conectado nesta casa para romper ou restaurar.',
      rompidos: limparRompidosInvalidos(rompidos, grafo.arestas),
    };
  }

  const alvo = arestasFisicas[0];
  const validos = limparRompidosInvalidos(rompidos, grafo.arestas);
  const novos = alternarRompimentoTrecho(validos, alvo.id);
  const rompeu = novos.includes(alvo.id);

  return {
    alterou: true,
    trechoId: alvo.id,
    rompeu,
    motivo: rompeu ? 'Trecho de cabo rompido.' : 'Trecho de cabo restaurado.',
    rompidos: novos,
  };
}
