import { formatarResumoPorPredio, resumirGargalos } from './playback.js';

export const LIMIAR_FALHAS_DICA = 3;

export function criarEstadoTentativas(faseId = null) {
  return {
    faseId,
    falhasSeguidas: 0,
  };
}

/**
 * Atualiza o contador de falhas seguidas.
 * Zera quando o jogador troca de fase ou cumpre o objetivo principal.
 */
export function registrarTentativa(estado, faseId, { objetivoCumprido } = {}) {
  if (!faseId) return criarEstadoTentativas(null);
  const mudouFase = !estado || estado.faseId !== faseId;
  if (objetivoCumprido) {
    return { faseId, falhasSeguidas: 0 };
  }
  const falhasAnteriores = mudouFase ? 0 : Math.max(0, estado.falhasSeguidas ?? 0);
  return {
    faseId,
    falhasSeguidas: falhasAnteriores + 1,
  };
}

export function deveExibirDica(estado) {
  return Boolean(estado && estado.falhasSeguidas >= LIMIAR_FALHAS_DICA);
}

/**
 * Gera uma dica objetiva apontando o problema principal da tentativa
 * ou usando a dica cadastrada na fase.
 */
export function gerarMensagemDica(fase, resultado) {
  const dicaBase = typeof fase?.dica === 'string' && fase.dica.trim()
    ? fase.dica.trim()
    : 'Revise o caminho entre a central e os prédios que não receberam pacotes.';

  const predios = resultado ? formatarResumoPorPredio(resultado) : [];
  const semEntrega = predios.find((p) => p.pedidos > 0 && p.entregues === 0);
  if (semEntrega) {
    return `${semEntrega.nome} ${semEntrega.posTexto} não recebeu nenhum pacote. ${dicaBase}`;
  }

  const gargalos = resultado ? resumirGargalos(resultado) : [];
  if (gargalos.length > 0) {
    const principal = gargalos[0];
    return `O trecho de ${principal.nomeTipo} em ${principal.posTexto} está sobrecarregado (pico ${principal.picoUso}/${principal.capacidade}, ${principal.esperando} esperando). ${dicaBase}`;
  }

  return dicaBase;
}
