import { avaliarEstrelas, calcularCustoRede } from './avaliacao.js';
import { CUSTO_PECA, ESTRELAS_MAXIMO, TIPOS_PREDIO } from './constantes.js';
import { simularRede } from './simulacao.js';

/**
 * Valida uma fase e sua solucao cadastrada de 3 estrelas.
 * Retorna mensagens claras indicando o identificador da fase e o motivo de cada erro.
 */
export function validarFase(fase) {
  const id = fase?.id ?? 'sem-id';
  const erros = [];

  if (!fase || typeof fase !== 'object') {
    return { valida: false, id, erros: [`Fase "${id}": estrutura de dados invalida.`], resultado: null, avaliacao: null };
  }

  if (!fase.mapa || !Number.isInteger(fase.mapa.largura) || !Number.isInteger(fase.mapa.altura)) {
    erros.push(`Fase "${id}": dimensoes do mapa invalidas.`);
  }

  const predios = Array.isArray(fase.predios) ? fase.predios : [];
  const centrais = predios.filter((p) => p.tipo === TIPOS_PREDIO.CENTRAL);
  if (centrais.length !== 1) {
    erros.push(`Fase "${id}": precisa ter exatamente 1 central (encontradas: ${centrais.length}).`);
  }

  const destinos = predios.filter((p) => p.tipo !== TIPOS_PREDIO.CENTRAL);
  if (destinos.length === 0) {
    erros.push(`Fase "${id}": precisa ter pelo menos 1 predio de destino.`);
  }

  if (!Number.isFinite(fase.orcamento) || fase.orcamento < 0) {
    erros.push(`Fase "${id}": orcamento invalido (${fase.orcamento}).`);
  }

  if (!fase.solucao || !Array.isArray(fase.solucao.pecas)) {
    erros.push(`Fase "${id}": solucao de referencia ausente.`);
    return { valida: false, id, erros, resultado: null, avaliacao: null };
  }

  const pecasLiberadas = new Set(fase.pecasLiberadas ?? Object.keys(CUSTO_PECA));
  for (const peca of fase.solucao.pecas) {
    if (!Object.prototype.hasOwnProperty.call(CUSTO_PECA, peca.tipo)) {
      erros.push(`Fase "${id}": peca desconhecida na solucao ("${peca.tipo}").`);
    } else if (!pecasLiberadas.has(peca.tipo)) {
      erros.push(`Fase "${id}": solucao usa peca nao liberada ("${peca.tipo}").`);
    }
  }

  const custoSolucao = calcularCustoRede(fase.solucao);
  if (Number.isFinite(fase.orcamento) && custoSolucao > fase.orcamento) {
    const excesso = custoSolucao - fase.orcamento;
    erros.push(
      `Fase "${id}": solucao ultrapassa o orcamento em ${excesso} moeda(s) (custo: ${custoSolucao}, orcamento: ${fase.orcamento}).`
    );
  }

  let resultado = simularRede(fase, fase.solucao);
  if (fase.caboRompidoAutomatico && resultado.trechoMaisUsado) {
    resultado = simularRede(fase, fase.solucao, {
      trechosRompidos: [resultado.trechoMaisUsado]
    });
  }

  const avaliacao = avaliarEstrelas(fase, resultado, fase.solucao);

  if (!avaliacao.objetivoCumprido) {
    const minimo = fase.objetivo?.percentualMinimo ?? 100;
    erros.push(
      `Fase "${id}": solucao nao atinge o objetivo principal (${resultado.percentual}% entregues, minimo exigido: ${minimo}%).`
    );
  }

  if (!avaliacao.economiaCumprida && avaliacao.objetivoCumprido) {
    const limite = fase.estrelas?.economiaMax ?? fase.orcamento;
    erros.push(
      `Fase "${id}": solucao nao atinge a estrela de economia (custo: ${custoSolucao}, limite: ${limite}).`
    );
  }

  if (!avaliacao.especialCumprida && avaliacao.objetivoCumprido) {
    erros.push(`Fase "${id}": solucao nao atinge a condicao especial da 3a estrela.`);
  }

  if (avaliacao.estrelas !== ESTRELAS_MAXIMO && erros.length === 0) {
    erros.push(`Fase "${id}": solucao obteve ${avaliacao.estrelas} de ${ESTRELAS_MAXIMO} estrelas.`);
  }

  return {
    valida: erros.length === 0,
    id,
    erros,
    resultado,
    avaliacao
  };
}

/**
 * Valida uma lista de fases e retorna o resumo consolidado.
 */
export function validarTodasFases(fases) {
  const relatorios = (fases ?? []).map((fase) => validarFase(fase));
  const erros = relatorios.flatMap((r) => r.erros);
  return {
    todasValidas: erros.length === 0,
    totalFases: relatorios.length,
    erros,
    relatorios
  };
}
