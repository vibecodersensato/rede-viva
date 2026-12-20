import { TIPOS_PREDIO } from './constantes.js';
import { criarEstadoRede } from './construcao.js';
import { montarGrafo, podeTransitarNoNo } from './grafo.js';

const NOMES_PREDIO = {
  [TIPOS_PREDIO.CASA]: 'Casa',
  [TIPOS_PREDIO.ESCOLA]: 'Escola',
  [TIPOS_PREDIO.HOSPITAL]: 'Hospital',
};

export function criarHistorico(fase) {
  return {
    passado: [],
    presente: criarEstadoRede(fase),
    futuro: [],
  };
}

export function podeDesfazer(historico) {
  return (historico?.passado?.length ?? 0) > 0;
}

export function podeRefazer(historico) {
  return (historico?.futuro?.length ?? 0) > 0;
}

export function registrarEstado(historico, novoEstado) {
  if (!novoEstado || novoEstado === historico.presente) {
    return historico;
  }
  return {
    passado: [...historico.passado, historico.presente],
    presente: novoEstado,
    futuro: [],
  };
}

export function desfazer(historico) {
  if (!podeDesfazer(historico)) {
    return historico;
  }
  const passado = historico.passado.slice(0, -1);
  const anterior = historico.passado[historico.passado.length - 1];
  return {
    passado,
    presente: anterior,
    futuro: [historico.presente, ...historico.futuro],
  };
}

export function refazer(historico) {
  if (!podeRefazer(historico)) {
    return historico;
  }
  const [proximo, ...futuro] = historico.futuro;
  return {
    passado: [...historico.passado, historico.presente],
    presente: proximo,
    futuro,
  };
}

export function limparRede(fase, historico) {
  if ((historico?.presente?.pecas?.length ?? 0) === 0) {
    return historico;
  }
  return registrarEstado(historico, criarEstadoRede(fase));
}

function nomeAmigavelPredio(predio, indice) {
  const base = NOMES_PREDIO[predio.tipo] ?? 'Prédio';
  return `${base} ${indice + 1}`;
}

function existeCaminhoAteCentral(grafo, destinoId) {
  if (!grafo.noCentral || !destinoId) return false;
  if (grafo.noCentral.id === destinoId) return true;

  const visitados = new Set();
  const fila = [{ no: grafo.noCentral, arestaEntrada: null }];

  while (fila.length > 0) {
    const { no, arestaEntrada } = fila.shift();
    for (const aresta of no.arestas) {
      if (aresta.rompido) continue;
      if (!podeTransitarNoNo(no, arestaEntrada, aresta)) continue;
      const proximoId = aresta.de === no.id ? aresta.para : aresta.de;
      const proximoNo = grafo.nos.get(proximoId);
      if (!proximoNo) continue;
      if (proximoNo.id === destinoId) return true;

      const chaveEstado = `${proximoNo.id}|${aresta.id}`;
      if (!visitados.has(chaveEstado)) {
        visitados.add(chaveEstado);
        fila.push({ no: proximoNo, arestaEntrada: aresta });
      }
    }
  }

  return false;
}

/**
 * Lista quais predios (casa, escola, hospital) ainda nao possuem caminho ate a central.
 */
export function listarPrediosPendentes(fase, pecas = []) {
  const prediosAlvo = (fase?.predios ?? []).filter((p) => p.tipo !== TIPOS_PREDIO.CENTRAL);
  const grafo = montarGrafo(fase, { pecas });
  const pendentes = [];

  for (let i = 0; i < prediosAlvo.length; i += 1) {
    const predio = prediosAlvo[i];
    const noPredio = grafo.nosPredios.find((n) => n.predio.id === predio.id);
    const conectado = noPredio ? existeCaminhoAteCentral(grafo, noPredio.id) : false;

    if (!conectado) {
      pendentes.push({
        id: predio.id,
        tipo: predio.tipo,
        nome: nomeAmigavelPredio(predio, i),
        x: predio.x,
        y: predio.y,
      });
    }
  }

  return {
    total: prediosAlvo.length,
    conectados: prediosAlvo.length - pendentes.length,
    pendentes,
  };
}
