import fichasPadrao from '../data/fichas.json';

const MENSAGEM_ERRO_FICHA =
  'Não foi possível abrir a ficha deste conceito agora. Você pode continuar jogando normalmente sem perder seu progresso.';

function validarFicha(ficha) {
  return Boolean(
    ficha &&
      typeof ficha === 'object' &&
      typeof ficha.titulo === 'string' &&
      ficha.titulo.trim() &&
      typeof ficha.explicacao === 'string' &&
      ficha.explicacao.trim() &&
      typeof ficha.vidaReal === 'string' &&
      ficha.vidaReal.trim()
  );
}

/**
 * Carrega uma ficha de conceito de forma segura.
 * Nunca lanca excecao: retorna sempre { ok: true, ficha } ou { ok: false, mensagem }.
 */
export function carregarFichaConceito(faseId, fonteDados = fichasPadrao) {
  try {
    if (!faseId) {
      return { ok: false, mensagem: MENSAGEM_ERRO_FICHA };
    }

    const dados = typeof fonteDados === 'function' ? fonteDados() : fonteDados;
    if (!dados || typeof dados !== 'object') {
      return { ok: false, mensagem: MENSAGEM_ERRO_FICHA };
    }

    const ficha = dados[faseId];
    if (!validarFicha(ficha)) {
      return { ok: false, mensagem: MENSAGEM_ERRO_FICHA };
    }

    return {
      ok: true,
      ficha: {
        titulo: ficha.titulo.trim(),
        explicacao: ficha.explicacao.trim(),
        vidaReal: ficha.vidaReal.trim(),
      },
    };
  } catch {
    return { ok: false, mensagem: MENSAGEM_ERRO_FICHA };
  }
}

export function listarIdsComFicha(fonteDados = fichasPadrao) {
  try {
    const dados = typeof fonteDados === 'function' ? fonteDados() : fonteDados;
    if (!dados || typeof dados !== 'object') return [];
    return Object.keys(dados).filter((id) => validarFicha(dados[id]));
  } catch {
    return [];
  }
}
