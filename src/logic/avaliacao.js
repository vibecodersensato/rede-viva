import { CUSTO_PECA } from './constantes.js';

/**
 * Calcula o custo total em moedas das pecas posicionadas na rede.
 */
export function calcularCustoRede(rede) {
  let total = 0;
  for (const peca of rede?.pecas ?? []) {
    total += CUSTO_PECA[peca.tipo] ?? 0;
  }
  return total;
}

/**
 * Avalia se a condicao especial da 3a estrela foi atendida.
 * Tipos suportados:
 * - { tipo: 'sem-perdas' }
 * - { tipo: 'percentual-minimo', valor: number }
 * - { tipo: 'hospital-100' }
 * - { tipo: 'max-pecas', valor: number }
 * - { tipo: 'sem-gargalo' }
 */
export function avaliarCondicaoEspecial(condicao, resultado, rede) {
  if (!condicao) return true;

  switch (condicao.tipo) {
    case 'sem-perdas':
      return resultado.totalPerdidos === 0;
    case 'percentual-minimo':
      return resultado.percentual >= (condicao.valor ?? 100);
    case 'hospital-100': {
      const hospitais = Object.values(resultado.porPredio ?? {}).filter((p) => p.tipo === 'hospital');
      return hospitais.length > 0 && hospitais.every((h) => h.porcentagem === 100);
    }
    case 'max-pecas':
      return (rede?.pecas?.length ?? 0) <= (condicao.valor ?? Infinity);
    case 'sem-gargalo':
      return (resultado.trechos ?? []).every((t) => !t.gargalo);
    default:
      return false;
  }
}

/**
 * Avalia as 3 estrelas de uma fase:
 * 1a estrela: objetivo principal cumprido.
 * 2a estrela: objetivo cumprido dentro do limite economico.
 * 3a estrela: objetivo cumprido e condicao especial atendida.
 */
export function avaliarEstrelas(fase, resultado, rede) {
  const custoTotal = calcularCustoRede(rede);
  const minimo = fase.objetivo?.percentualMinimo ?? 100;
  const objetivoCumprido = resultado.percentual >= minimo;

  const limiteEconomia = fase.estrelas?.economiaMax ?? fase.orcamento ?? Infinity;
  const economiaCumprida = objetivoCumprido && custoTotal <= limiteEconomia;

  const especialCumprida = objetivoCumprido && avaliarCondicaoEspecial(fase.estrelas?.especial, resultado, rede);

  const estrelas = (objetivoCumprido ? 1 : 0) + (economiaCumprida ? 1 : 0) + (especialCumprida ? 1 : 0);

  return {
    custoTotal,
    objetivoCumprido,
    economiaCumprida,
    especialCumprida,
    estrelas
  };
}
