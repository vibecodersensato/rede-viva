import creditosPadrao from '../data/creditos.json';

const TITULOS_CATEGORIA = {
  visual: 'Visual e ilustrações',
  tipografia: 'Fontes e ícones',
  audio: 'Sons e música',
};

const ORDEM_CATEGORIAS = ['visual', 'tipografia', 'audio'];

/**
 * Valida a lista de creditos garantindo que cada entrada tenha id, categoria,
 * nome, autor e licenca preenchidos.
 */
export function validarCreditos(lista) {
  const erros = [];
  if (!Array.isArray(lista) || lista.length === 0) {
    return { valido: false, erros: ['A lista de créditos está vazia ou inválida.'] };
  }

  const idsVistos = new Set();
  lista.forEach((item, indice) => {
    const rotulo = item?.id || `item ${indice + 1}`;
    if (!item || typeof item !== 'object') {
      erros.push(`Entrada inválida em "${rotulo}".`);
      return;
    }

    for (const campo of ['id', 'categoria', 'nome', 'autor', 'licenca']) {
      if (typeof item[campo] !== 'string' || item[campo].trim() === '') {
        erros.push(`Crédito "${rotulo}": campo obrigatório "${campo}" ausente ou vazio.`);
      }
    }

    if (typeof item.categoria === 'string' && !TITULOS_CATEGORIA[item.categoria]) {
      erros.push(`Crédito "${rotulo}": categoria desconhecida ("${item.categoria}").`);
    }

    if (typeof item.id === 'string' && item.id.trim() !== '') {
      if (idsVistos.has(item.id)) {
        erros.push(`Crédito "${rotulo}": identificador duplicado.`);
      }
      idsVistos.add(item.id);
    }
  });

  return { valido: erros.length === 0, erros };
}

/**
 * Carrega e agrupa os creditos por categoria de forma segura para exibicao na interface.
 */
export function carregarCreditos(dados = creditosPadrao) {
  const validacao = validarCreditos(dados);
  if (!validacao.valido) {
    return {
      ok: false,
      itens: [],
      agrupados: [],
      mensagem:
        'Não foi possível exibir os créditos agora. Recarregue a página ou tente novamente mais tarde.',
      erros: validacao.erros,
    };
  }

  const mapa = new Map();
  for (const item of dados) {
    if (!mapa.has(item.categoria)) {
      mapa.set(item.categoria, []);
    }
    mapa.get(item.categoria).push(item);
  }

  const agrupados = ORDEM_CATEGORIAS.filter((cat) => mapa.has(cat)).map((cat) => ({
    categoria: cat,
    titulo: TITULOS_CATEGORIA[cat],
    itens: mapa.get(cat),
  }));

  return {
    ok: true,
    itens: dados,
    agrupados,
    mensagem: '',
    erros: [],
  };
}
