import { CUSTO_PECA, TIPOS_PECA } from './constantes.js';
import { chaveCelula } from './grafo.js';
import { getBuildingAt, validarCelula } from './isometric.js';

export const FERRAMENTA_REMOVER = 'remover';

const NOMES_PECA = {
  [TIPOS_PECA.CABO_COMUM]: 'cabo comum',
  [TIPOS_PECA.FIBRA]: 'fibra',
  [TIPOS_PECA.ROTEADOR]: 'roteador',
  [TIPOS_PECA.ANTENA]: 'antena',
};

const VIZINHOS = [
  { dx: 1, dy: 0 },
  { dx: -1, dy: 0 },
  { dx: 0, dy: 1 },
  { dx: 0, dy: -1 },
];

export function criarEstadoRede(fase) {
  const orcamento = fase?.orcamento ?? 0;
  const orcamentoIlimitado = orcamento <= 0;
  return {
    pecas: [],
    gasto: 0,
    saldo: orcamentoIlimitado ? Infinity : orcamento,
    orcamentoIlimitado,
    avisos: [],
  };
}

export function obterPeca(estado, col, row) {
  return estado?.pecas?.find((p) => p.x === col && p.y === row) ?? null;
}

export function calcularGastoESaldo(fase, pecas) {
  const gasto = pecas.reduce((soma, peca) => soma + (CUSTO_PECA[peca.tipo] ?? 0), 0);
  const orcamento = fase?.orcamento ?? 0;
  const orcamentoIlimitado = orcamento <= 0;
  return {
    gasto,
    saldo: orcamentoIlimitado ? Infinity : orcamento - gasto,
    orcamentoIlimitado,
  };
}

function ehCabo(tipo) {
  return tipo === TIPOS_PECA.CABO_COMUM || tipo === TIPOS_PECA.FIBRA;
}

/**
 * Analisa avisos estruturais simples da rede:
 * - encontro de 3+ vizinhos (cabos/predios/pecas) numa celula de cabo sem roteador
 * - antena sem nenhum cabo (ou central) adjacente conectado
 */
export function analisarAvisosRede(fase, pecas) {
  const mapaPecas = new Map();
  for (const peca of pecas) {
    mapaPecas.set(chaveCelula(peca.x, peca.y), peca);
  }

  const avisos = [];

  for (const peca of pecas) {
    let vizinhosConectados = 0;
    let temCaboOuCentral = false;

    for (const { dx, dy } of VIZINHOS) {
      const nx = peca.x + dx;
      const ny = peca.y + dy;
      const pecaVizinha = mapaPecas.get(chaveCelula(nx, ny));
      const predioVizinho = getBuildingAt(fase, nx, ny);

      if (pecaVizinha || predioVizinho) {
        vizinhosConectados += 1;
      }

      if (
        (pecaVizinha && (ehCabo(pecaVizinha.tipo) || pecaVizinha.tipo === TIPOS_PECA.ROTEADOR)) ||
        predioVizinho?.tipo === 'central'
      ) {
        temCaboOuCentral = true;
      }
    }

    if (ehCabo(peca.tipo) && vizinhosConectados >= 3) {
      avisos.push({
        tipo: 'sem-roteador',
        x: peca.x,
        y: peca.y,
        mensagem: '3 ou mais caminhos se encontram aqui: coloque um roteador para dividir.',
      });
    }

    if (peca.tipo === TIPOS_PECA.ANTENA && !temCaboOuCentral) {
      avisos.push({
        tipo: 'antena-sem-cabo',
        x: peca.x,
        y: peca.y,
        mensagem: 'Antena sem cabo conectado: nenhum pacote passará por ela.',
      });
    }
  }

  return avisos;
}

function montarNovoEstado(fase, pecas) {
  const { gasto, saldo, orcamentoIlimitado } = calcularGastoESaldo(fase, pecas);
  const avisos = analisarAvisosRede(fase, pecas);
  return { pecas, gasto, saldo, orcamentoIlimitado, avisos };
}

/**
 * Tenta aplicar uma acao de colocacao, troca ou remocao em (col, row).
 * Retorna um novo estado sem mutar o anterior.
 */
export function tentarAplicarAcao(fase, estadoAtual, col, row, ferramenta) {
  const existente = obterPeca(estadoAtual, col, row);

  if (ferramenta === FERRAMENTA_REMOVER) {
    if (!existente) {
      return {
        ok: false,
        acao: 'recusar',
        estado: estadoAtual,
        motivo: 'Não há peça colocada nesta casa para remover.',
      };
    }

    const novasPecas = estadoAtual.pecas.filter((p) => !(p.x === col && p.y === row));
    const novoEstado = montarNovoEstado(fase, novasPecas);
    const nome = NOMES_PECA[existente.tipo] ?? 'peça';
    const valor = CUSTO_PECA[existente.tipo] ?? 0;
    return {
      ok: true,
      acao: 'remover',
      estado: novoEstado,
      motivo: `${nome} removido(a). ${valor} ${valor === 1 ? 'moeda devolvida' : 'moedas devolvidas'}.`,
    };
  }

  // Toggle: confirmar a mesma peca remove e devolve o custo
  if (existente && existente.tipo === ferramenta) {
    const novasPecas = estadoAtual.pecas.filter((p) => !(p.x === col && p.y === row));
    const novoEstado = montarNovoEstado(fase, novasPecas);
    const nome = NOMES_PECA[existente.tipo] ?? 'peça';
    const valor = CUSTO_PECA[existente.tipo] ?? 0;
    return {
      ok: true,
      acao: 'remover',
      estado: novoEstado,
      motivo: `${nome} removido(a). ${valor} ${valor === 1 ? 'moeda devolvida' : 'moedas devolvidas'}.`,
    };
  }

  const validacao = validarCelula(fase, col, row, ferramenta);
  if (!validacao.valida) {
    return {
      ok: false,
      acao: 'recusar',
      estado: estadoAtual,
      motivo: validacao.motivo,
    };
  }

  const custoNovo = CUSTO_PECA[ferramenta] ?? 0;
  const custoAntigo = existente ? (CUSTO_PECA[existente.tipo] ?? 0) : 0;
  const diferenca = custoNovo - custoAntigo;
  const nomeNovo = NOMES_PECA[ferramenta] ?? 'peça';

  if (!estadoAtual.orcamentoIlimitado && diferenca > estadoAtual.saldo) {
    const faltam = diferenca - estadoAtual.saldo;
    return {
      ok: false,
      acao: 'recusar',
      estado: estadoAtual,
      moedasFaltando: faltam,
      motivo: `Faltam ${faltam} ${faltam === 1 ? 'moeda' : 'moedas'} para colocar ${nomeNovo}.`,
    };
  }

  const semAntiga = estadoAtual.pecas.filter((p) => !(p.x === col && p.y === row));
  const novasPecas = [...semAntiga, { tipo: ferramenta, x: col, y: row }];
  const novoEstado = montarNovoEstado(fase, novasPecas);

  return {
    ok: true,
    acao: existente ? 'trocar' : 'colocar',
    estado: novoEstado,
    motivo: existente
      ? `Peça trocada para ${nomeNovo}.`
      : `${nomeNovo} colocado(a) (${custoNovo} ${custoNovo === 1 ? 'moeda' : 'moedas'}).`,
  };
}
