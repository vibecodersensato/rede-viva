import fase01 from '../data/fase-01.json';
import fase02 from '../data/fase-02.json';
import fase03 from '../data/fase-03.json';
import fase04 from '../data/fase-04.json';
import fase05 from '../data/fase-05.json';
import fase06 from '../data/fase-06.json';
import fase07 from '../data/fase-07.json';
import fase08 from '../data/fase-08.json';
import fase09 from '../data/fase-09.json';
import fase10 from '../data/fase-10.json';
import fase11 from '../data/fase-11.json';
import fase12 from '../data/fase-12.json';

export const FASES = [
  fase01,
  fase02,
  fase03,
  fase04,
  fase05,
  fase06,
  fase07,
  fase08,
  fase09,
  fase10,
  fase11,
  fase12,
];

export const TOTAL_ESTRELAS_CAMPANHA = FASES.length * 3;

export function obterFasePorId(id) {
  return FASES.find((fase) => fase.id === id) ?? null;
}

export function obterIndiceFase(id) {
  return FASES.findIndex((fase) => fase.id === id);
}

export function obterNumeroFase(id) {
  const idx = obterIndiceFase(id);
  return idx >= 0 ? idx + 1 : null;
}

export function obterProximaFaseId(id) {
  const idx = obterIndiceFase(id);
  if (idx < 0 || idx >= FASES.length - 1) return null;
  return FASES[idx + 1].id;
}

export function descreverCondicaoEspecial(condicao) {
  if (!condicao) return 'Concluir a fase';

  switch (condicao.tipo) {
    case 'sem-perdas':
      return 'Zero pacotes perdidos';
    case 'percentual-minimo':
      return `Entregar pelo menos ${condicao.valor ?? 100}%`;
    case 'hospital-100':
      return 'Atender o hospital 100%';
    case 'max-pecas':
      return `Usar no máximo ${condicao.valor ?? 0} peças`;
    case 'sem-gargalo':
      return 'Zero gargalos no teste';
    default:
      return 'Cumprir condição especial';
  }
}

export function listarCriteriosEstrelas(fase) {
  const minimo = fase?.objetivo?.percentualMinimo ?? 100;
  const economiaMax = fase?.estrelas?.economiaMax ?? fase?.orcamento ?? 0;
  const especial = descreverCondicaoEspecial(fase?.estrelas?.especial);

  return [
    { numero: 1, titulo: `Objetivo: entregar pelo menos ${minimo}%` },
    { numero: 2, titulo: `Economia: gastar até ${economiaMax} moedas` },
    { numero: 3, titulo: `Especial: ${especial}` },
  ];
}
