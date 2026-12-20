import {
  ALCANCE_ANTENA,
  CAPACIDADE_PECA,
  TIPOS_PECA,
  TIPOS_PREDIO
} from './constantes.js';

export function chaveCelula(x, y) {
  return `${x},${y}`;
}

export function distanciaManhattan(a, b) {
  return Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
}

export function compararPosicao(a, b) {
  if (a.y !== b.y) return a.y - b.y;
  if (a.x !== b.x) return a.x - b.x;
  return String(a.id ?? '').localeCompare(String(b.id ?? ''));
}

function idArestaCanonico(a, b) {
  const [p1, p2] = [chaveCelula(a.x, a.y), chaveCelula(b.x, b.y)].sort();
  return `${p1}<->${p2}`;
}

/**
 * Monta o grafo deterministico da rede a partir da fase e da montagem do jogador.
 * Respeita:
 * - Roteador obrigatorio para dividir em 3 ou mais caminhos.
 * - Antena com alcance Manhattan <= 2 e capacidade compartilhada de 3 pacotes/batida.
 * - Trechos marcados como rompidos ficam indisponiveis.
 */
export function montarGrafo(fase, rede, opcoes = {}) {
  const trechosRompidos = new Set(opcoes.trechosRompidos ?? []);
  const pecas = rede.pecas ?? [];
  const conexoesExplicitas = rede.conexoes ?? null;

  const mapaNos = new Map();
  const garantirNo = (x, y) => {
    const id = chaveCelula(x, y);
    if (!mapaNos.has(id)) {
      mapaNos.set(id, {
        id,
        x,
        y,
        predio: null,
        peca: null,
        permiteDivisao: false,
        arestas: []
      });
    }
    return mapaNos.get(id);
  };

  let noCentral = null;
  const nosPredios = [];

  for (const predio of fase.predios ?? []) {
    const no = garantirNo(predio.x, predio.y);
    no.predio = predio;
    if (predio.tipo === TIPOS_PREDIO.CENTRAL) {
      no.permiteDivisao = true;
      noCentral = no;
    } else {
      nosPredios.push(no);
    }
  }

  nosPredios.sort((a, b) => compararPosicao(a.predio, b.predio));

  const antenas = [];
  for (const peca of pecas) {
    const no = garantirNo(peca.x, peca.y);
    no.peca = peca;
    if (peca.tipo === TIPOS_PECA.ROTEADOR) {
      no.permiteDivisao = true;
    }
    if (peca.tipo === TIPOS_PECA.ANTENA) {
      no.permiteDivisao = true;
      antenas.push(no);
    }
  }

  const arestas = [];
  const adicionarAresta = (id, de, para, tipo, capacidade, rompido, grupoCapacidade = null) => {
    const aresta = {
      id,
      de: de.id,
      para: para.id,
      tipo,
      capacidade,
      rompido: Boolean(rompido || trechosRompidos.has(id)),
      grupoCapacidade,
      virtual: grupoCapacidade !== null
    };
    arestas.push(aresta);
    de.arestas.push(aresta);
    para.arestas.push(aresta);
  };

  if (Array.isArray(conexoesExplicitas) && conexoesExplicitas.length > 0) {
    for (const conn of conexoesExplicitas) {
      const noA = garantirNo(conn.de.x, conn.de.y);
      const noB = garantirNo(conn.para.x, conn.para.y);
      const id = conn.id ?? idArestaCanonico(conn.de, conn.para);
      const capacidade = conn.capacidade ?? CAPACIDADE_PECA[conn.tipo] ?? CAPACIDADE_PECA[TIPOS_PECA.CABO_COMUM];
      adicionarAresta(id, noA, noB, conn.tipo, capacidade, conn.rompido);
    }
  } else {
    // Inferencia automatica entre celulas vizinhas ortogonais
    const direcoes = [
      { dx: 1, dy: 0 },
      { dx: 0, dy: 1 }
    ];
    const mapaCabos = new Set();
    for (const no of mapaNos.values()) {
      for (const { dx, dy } of direcoes) {
        const viz = mapaNos.get(chaveCelula(no.x + dx, no.y + dy));
        if (!viz) continue;
        const tipoA = no.peca?.tipo;
        const tipoB = viz.peca?.tipo;
        const eCabo = (t) => t === TIPOS_PECA.CABO_COMUM || t === TIPOS_PECA.FIBRA;
        const validoA = Boolean(no.predio || no.peca);
        const validoB = Boolean(viz.predio || viz.peca);
        if (!validoA || !validoB) continue;
        const temRoteador = tipoA === TIPOS_PECA.ROTEADOR || tipoB === TIPOS_PECA.ROTEADOR;
        if (!eCabo(tipoA) && !eCabo(tipoB) && !temRoteador) continue;

        const id = idArestaCanonico(no, viz);
        if (mapaCabos.has(id)) continue;
        mapaCabos.add(id);

        // Capacidade do trecho e limitada pelo tipo de cabo mais fraco entre as duas pontas
        // Roteador ligado diretamente a predio/peca adjacente nao impoe limite proprio
        let tipo;
        let capacidade;
        if (eCabo(tipoA) && eCabo(tipoB)) {
          const capA = CAPACIDADE_PECA[tipoA];
          const capB = CAPACIDADE_PECA[tipoB];
          if (capA <= capB) {
            tipo = tipoA;
            capacidade = capA;
          } else {
            tipo = tipoB;
            capacidade = capB;
          }
        } else if (eCabo(tipoA)) {
          tipo = tipoA;
          capacidade = CAPACIDADE_PECA[tipoA];
        } else if (eCabo(tipoB)) {
          tipo = tipoB;
          capacidade = CAPACIDADE_PECA[tipoB];
        } else {
          tipo = TIPOS_PECA.ROTEADOR;
          capacidade = CAPACIDADE_PECA[TIPOS_PECA.ROTEADOR];
        }

        const rompido = Boolean(rede.rompidos?.includes?.(id));
        adicionarAresta(id, no, viz, tipo, capacidade, rompido);
      }
    }
  }

  // Conecta antenas aos predios dentro do alcance Manhattan <= 2
  for (const noAntena of antenas) {
    const grupo = `antena:${noAntena.id}`;
    for (const noPredio of nosPredios) {
      if (distanciaManhattan(noAntena, noPredio) <= ALCANCE_ANTENA) {
        const id = `sem-fio:${noAntena.id}->${noPredio.id}`;
        adicionarAresta(
          id,
          noAntena,
          noPredio,
          TIPOS_PECA.ANTENA,
          CAPACIDADE_PECA[TIPOS_PECA.ANTENA],
          false,
          grupo
        );
      }
    }
  }

  // Ordenacao deterministica das arestas de cada no
  const ordenarArestas = (a, b) => a.id.localeCompare(b.id);
  for (const no of mapaNos.values()) {
    no.arestas.sort(ordenarArestas);
  }
  arestas.sort(ordenarArestas);

  return {
    nos: mapaNos,
    arestas,
    noCentral,
    nosPredios,
    antenas
  };
}

/**
 * Verifica se um no permite passar de uma aresta de entrada para uma aresta de saida.
 * Sem roteador (ou predio/central), um encontro com 3+ arestas fisicas nao se divide.
 */
export function podeTransitarNoNo(no, arestaEntrada, arestaSaida) {
  if (arestaEntrada && arestaEntrada.id === arestaSaida.id) return false;
  if (no.permiteDivisao) return true;
  if (no.predio) return true;

  const arestasFisicas = no.arestas.filter((a) => !a.virtual);
  if (arestasFisicas.length <= 2) return true;

  // Em cruzamento sem roteador, apenas continua entre as duas primeiras arestas fisicas
  const permitidas = new Set([arestasFisicas[0].id, arestasFisicas[1].id]);
  return (!arestaEntrada || permitidas.has(arestaEntrada.id)) && permitidas.has(arestaSaida.id);
}
