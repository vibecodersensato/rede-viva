import {
  DEMANDA_POR_BATIDA,
  LIMITE_ESPERA_BATIDAS,
  PRIORIDADE_PREDIO,
  TOTAL_BATIDAS
} from './constantes.js';
import { compararPosicao, montarGrafo, podeTransitarNoNo } from './grafo.js';

function capacidadeRestanteAresta(aresta, usoAresta, usoGrupo) {
  const capAresta = aresta.capacidade - (usoAresta.get(aresta.id) ?? 0);
  if (aresta.grupoCapacidade) {
    const capGrupo = aresta.capacidade - (usoGrupo.get(aresta.grupoCapacidade) ?? 0);
    return Math.min(capAresta, capGrupo);
  }
  return capAresta;
}

function compararAssinaturaRota(rotaA, rotaB, grafo) {
  for (let i = 0; i < Math.min(rotaA.length, rotaB.length); i++) {
    const noA = grafo.nos.get(rotaA[i]);
    const noB = grafo.nos.get(rotaB[i]);
    if (noA.y !== noB.y) return noA.y - noB.y;
    if (noA.x !== noB.x) return noA.x - noB.x;
  }
  return rotaA.length - rotaB.length;
}

/**
 * Encontra a melhor rota mais curta entre origem e destino:
 * 1. Menor numero de saltos.
 * 2. Maior espaco livre minimo (se exigirEspacoLivre = true, so aceita rotas com folga > 0).
 * 3. Celulas mais acima e a esquerda (y, x).
 */
export function encontrarMelhorRota(grafo, idOrigem, idDestino, usoAresta, usoGrupo, exigirEspacoLivre = true) {
  if (!idOrigem || !idDestino) return null;
  if (idOrigem === idDestino) return { nos: [idOrigem], arestas: [], espacoLivre: Infinity };

  const melhorDistancia = new Map([[idOrigem, 0]]);
  const candidatos = [];
  const fila = [{
    noId: idOrigem,
    ultimaAresta: null,
    nos: [idOrigem],
    arestas: [],
    visitados: new Set([idOrigem]),
    espacoLivre: Infinity
  }];

  let distanciaAlvo = Infinity;

  while (fila.length > 0) {
    const atual = fila.shift();
    const dist = atual.arestas.length;
    if (dist > distanciaAlvo) continue;

    if (atual.noId === idDestino) {
      distanciaAlvo = dist;
      candidatos.push(atual);
      continue;
    }

    const no = grafo.nos.get(atual.noId);
    if (!no) continue;

    for (const aresta of no.arestas) {
      if (aresta.rompido) continue;
      if (!podeTransitarNoNo(no, atual.ultimaAresta, aresta)) continue;

      const espaco = capacidadeRestanteAresta(aresta, usoAresta, usoGrupo);
      if (exigirEspacoLivre && espaco <= 0) continue;

      const proximoId = aresta.de === atual.noId ? aresta.para : aresta.de;
      if (atual.visitados.has(proximoId)) continue;

      const novaDist = dist + 1;
      const distPrev = melhorDistancia.get(proximoId);
      if (distPrev !== undefined && novaDist > distPrev) continue;
      melhorDistancia.set(proximoId, novaDist);

      const novosVisitados = new Set(atual.visitados);
      novosVisitados.add(proximoId);

      fila.push({
        noId: proximoId,
        ultimaAresta: aresta,
        nos: [...atual.nos, proximoId],
        arestas: [...atual.arestas, aresta],
        visitados: novosVisitados,
        espacoLivre: Math.min(atual.espacoLivre, espaco)
      });
    }
  }

  if (candidatos.length === 0) return null;

  candidatos.sort((a, b) => {
    if (b.espacoLivre !== a.espacoLivre) return b.espacoLivre - a.espacoLivre;
    return compararAssinaturaRota(a.nos, b.nos, grafo);
  });

  return candidatos[0];
}

function compararPrioridadePacotes(a, b, statsPredios) {
  const prioA = PRIORIDADE_PREDIO[a.predio.tipo] ?? 0;
  const prioB = PRIORIDADE_PREDIO[b.predio.tipo] ?? 0;
  if (prioB !== prioA) return prioB - prioA;

  if (b.espera !== a.espera) return b.espera - a.espera;

  const recA = statsPredios.get(a.predio.id)?.entregues ?? 0;
  const recB = statsPredios.get(b.predio.id)?.entregues ?? 0;
  if (recA !== recB) return recA - recB;

  const cmpPos = compararPosicao(a.predio, b.predio);
  if (cmpPos !== 0) return cmpPos;

  return a.id - b.id;
}

/**
 * Executa a simulacao deterministica completa de 30 batidas.
 * Funcao pura: nao altera fase nem rede.
 */
export function simularRede(fase, rede, opcoes = {}) {
  const totalBatidas = opcoes.batidas ?? TOTAL_BATIDAS;
  const limiteEspera = opcoes.limiteEspera ?? LIMITE_ESPERA_BATIDAS;
  const grafo = montarGrafo(fase, rede, opcoes);

  const statsPredios = new Map();
  for (const no of grafo.nosPredios) {
    statsPredios.set(no.predio.id, {
      id: no.predio.id,
      tipo: no.predio.tipo,
      x: no.predio.x,
      y: no.predio.y,
      pedidos: 0,
      entregues: 0,
      perdidos: 0,
      pendentes: 0,
      porcentagem: 0
    });
  }

  const statsTrechos = new Map();
  for (const aresta of grafo.arestas) {
    const noDe = grafo.nos.get(aresta.de);
    const noPara = grafo.nos.get(aresta.para);
    statsTrechos.set(aresta.id, {
      id: aresta.id,
      de: aresta.de,
      para: aresta.para,
      dePos: noDe ? { x: noDe.x, y: noDe.y } : null,
      paraPos: noPara ? { x: noPara.x, y: noPara.y } : null,
      tipo: aresta.tipo,
      capacidade: aresta.capacidade,
      rompido: aresta.rompido,
      virtual: aresta.virtual,
      enviados: 0,
      picoUso: 0,
      esperando: 0,
      perdidos: 0,
      gargalo: false
    });
  }

  let proximoPacoteId = 1;
  let filaPacotes = [];
  const historicoBatidas = [];
  const detalhesBatidas = [];

  for (let batida = 1; batida <= totalBatidas; batida++) {
    // 1. Gerar novos pacotes demandados nesta batida
    for (const noPredio of grafo.nosPredios) {
      const demanda = DEMANDA_POR_BATIDA[noPredio.predio.tipo] ?? 0;
      const stats = statsPredios.get(noPredio.predio.id);
      stats.pedidos += demanda;
      for (let i = 0; i < demanda; i++) {
        filaPacotes.push({
          id: proximoPacoteId++,
          predio: noPredio.predio,
          destinoNoId: noPredio.id,
          espera: 0,
          trechoBloqueio: null
        });
      }
    }

    // 2. Ordenar por prioridade deterministica
    filaPacotes.sort((a, b) => compararPrioridadePacotes(a, b, statsPredios));

    const usoAresta = new Map();
    const usoGrupo = new Map();
    const esperaArestaBatida = new Map();
    const gargaloArestaBatida = new Set();
    const fluxosMap = new Map();
    const proximaFila = [];
    let entreguesBatida = 0;
    let perdidosBatida = 0;

    // 3. Tentar rotear cada pacote nesta batida
    for (const pacote of filaPacotes) {
      const rota = grafo.noCentral
        ? encontrarMelhorRota(grafo, grafo.noCentral.id, pacote.destinoNoId, usoAresta, usoGrupo, true)
        : null;

      if (rota) {
        for (const aresta of rota.arestas) {
          usoAresta.set(aresta.id, (usoAresta.get(aresta.id) ?? 0) + 1);
          if (aresta.grupoCapacidade) {
            usoGrupo.set(aresta.grupoCapacidade, (usoGrupo.get(aresta.grupoCapacidade) ?? 0) + 1);
          }
          const st = statsTrechos.get(aresta.id);
          st.enviados += 1;
          const usoAtual = usoAresta.get(aresta.id);
          if (usoAtual > st.picoUso) st.picoUso = usoAtual;
        }
        const chaveFluxo = `${pacote.predio.tipo}|${rota.nos.join('>')}`;
        const fluxoExistente = fluxosMap.get(chaveFluxo);
        if (fluxoExistente) {
          fluxoExistente.quantidade += 1;
        } else {
          fluxosMap.set(chaveFluxo, {
            rotaNos: rota.nos,
            rotaCoords: rota.nos.map((noId) => {
              const no = grafo.nos.get(noId);
              return no ? { x: no.x, y: no.y } : { x: 0, y: 0 };
            }),
            predioTipo: pacote.predio.tipo,
            quantidade: 1
          });
        }
        statsPredios.get(pacote.predio.id).entregues += 1;
        entreguesBatida += 1;
      } else {
        // Identifica o trecho congestionado para registrar fila/gargalo
        const rotaIdeal = grafo.noCentral
          ? encontrarMelhorRota(grafo, grafo.noCentral.id, pacote.destinoNoId, usoAresta, usoGrupo, false)
          : null;
        let trechoCongestionado = null;
        if (rotaIdeal) {
          for (const aresta of rotaIdeal.arestas) {
            if (capacidadeRestanteAresta(aresta, usoAresta, usoGrupo) <= 0) {
              trechoCongestionado = aresta.id;
              break;
            }
          }
        }

        pacote.trechoBloqueio = trechoCongestionado;
        if (trechoCongestionado) {
          const st = statsTrechos.get(trechoCongestionado);
          st.gargalo = true;
          st.esperando += 1;
          gargaloArestaBatida.add(trechoCongestionado);
          esperaArestaBatida.set(trechoCongestionado, (esperaArestaBatida.get(trechoCongestionado) ?? 0) + 1);
        }

        if (pacote.espera >= limiteEspera) {
          statsPredios.get(pacote.predio.id).perdidos += 1;
          if (trechoCongestionado) {
            statsTrechos.get(trechoCongestionado).perdidos += 1;
          }
          perdidosBatida += 1;
        } else {
          pacote.espera += 1;
          proximaFila.push(pacote);
        }
      }
    }

    const trechosBatida = [];
    for (const aresta of grafo.arestas) {
      if (aresta.virtual) continue;
      const uso = usoAresta.get(aresta.id) ?? 0;
      const esperando = esperaArestaBatida.get(aresta.id) ?? 0;
      const gargalo = gargaloArestaBatida.has(aresta.id) || esperando > 0;
      if (uso > 0 || esperando > 0 || gargalo) {
        const st = statsTrechos.get(aresta.id);
        trechosBatida.push({
          id: aresta.id,
          de: aresta.de,
          para: aresta.para,
          dePos: st.dePos,
          paraPos: st.paraPos,
          tipo: aresta.tipo,
          capacidade: aresta.capacidade,
          uso,
          esperando,
          gargalo
        });
      }
    }

    filaPacotes = proximaFila;
    historicoBatidas.push({
      batida,
      entregues: entreguesBatida,
      perdidos: perdidosBatida,
      emEspera: filaPacotes.length
    });
    detalhesBatidas.push({
      batida,
      entregues: entreguesBatida,
      perdidos: perdidosBatida,
      emEspera: filaPacotes.length,
      trechos: trechosBatida,
      fluxos: Array.from(fluxosMap.values())
    });
  }

  let totalPedidos = 0;
  let totalEntregues = 0;
  let totalPerdidos = 0;
  const porPredio = {};

  for (const [id, st] of statsPredios.entries()) {
    st.pendentes = st.pedidos - st.entregues - st.perdidos;
    st.porcentagem = st.pedidos > 0 ? Math.round((st.entregues / st.pedidos) * 100) : 100;
    porPredio[id] = st;
    totalPedidos += st.pedidos;
    totalEntregues += st.entregues;
    totalPerdidos += st.perdidos;
  }

  const trechos = Array.from(statsTrechos.values()).sort((a, b) => a.id.localeCompare(b.id));
  const trechosFisicos = trechos.filter((t) => !t.virtual && !t.rompido);
  trechosFisicos.sort((a, b) => {
    if (b.enviados !== a.enviados) return b.enviados - a.enviados;
    return a.id.localeCompare(b.id);
  });

  const percentual = totalPedidos > 0 ? Math.round((totalEntregues / totalPedidos) * 100) : 100;

  return {
    batidas: totalBatidas,
    totalPedidos,
    totalEntregues,
    totalPerdidos,
    emEsperaAoFinal: filaPacotes.length,
    percentual,
    porPredio,
    trechos,
    trechoMaisUsado: trechosFisicos[0]?.id ?? null,
    historicoBatidas,
    detalhesBatidas
  };
}
