import { TOTAL_BATIDAS } from './constantes.js';

export const DURACAO_BATIDA_MS = {
  1: 600,
  2: 250,
};

const ORDEM_TIPO_PREDIO = {
  hospital: 0,
  escola: 1,
  casa: 2,
};

const NOME_TIPO_PREDIO = {
  hospital: 'Hospital',
  escola: 'Escola',
  casa: 'Casa',
};

const NOME_TIPO_TRECHO = {
  'cabo-comum': 'Cabo comum',
  fibra: 'Fibra',
  roteador: 'Roteador',
  antena: 'Antena',
};

export function encerrarPlayback() {
  return {
    modo: 'inativo',
    batidaAtual: 0,
    totalBatidas: TOTAL_BATIDAS,
    velocidade: 1,
    duracaoBatidaMs: DURACAO_BATIDA_MS[1],
    acumuladoMs: 0,
    progressoBatida: 0,
    resultado: null,
    resumoAberto: false,
  };
}

export function criarEstadoPlayback(resultado, velocidade = 1) {
  const vel = velocidade === 2 ? 2 : 1;
  const totalBatidas = resultado?.batidas ?? TOTAL_BATIDAS;
  return {
    modo: 'rodando',
    batidaAtual: totalBatidas > 0 ? 1 : 0,
    totalBatidas,
    velocidade: vel,
    duracaoBatidaMs: DURACAO_BATIDA_MS[vel],
    acumuladoMs: 0,
    progressoBatida: 0,
    resultado,
    resumoAberto: false,
  };
}

export function pausarPlayback(estado) {
  if (!estado || estado.modo !== 'rodando') return estado;
  return { ...estado, modo: 'pausado' };
}

export function retomarPlayback(estado) {
  if (!estado || estado.modo !== 'pausado') return estado;
  return { ...estado, modo: 'rodando' };
}

export function alternarPausaPlayback(estado) {
  if (!estado) return estado;
  if (estado.modo === 'rodando') return pausarPlayback(estado);
  if (estado.modo === 'pausado') return retomarPlayback(estado);
  return estado;
}

export function alternarVelocidadePlayback(estado) {
  if (!estado || estado.modo === 'inativo') return estado;
  const proximaVelocidade = estado.velocidade === 2 ? 1 : 2;
  const novaDuracao = DURACAO_BATIDA_MS[proximaVelocidade];
  const novoAcumulado = estado.progressoBatida * novaDuracao;
  return {
    ...estado,
    velocidade: proximaVelocidade,
    duracaoBatidaMs: novaDuracao,
    acumuladoMs: novoAcumulado,
  };
}

export function avancarPlayback(estado, deltaMs) {
  if (!estado || estado.modo !== 'rodando' || deltaMs <= 0) {
    return { estado, mudouBatida: false, concluiu: false };
  }

  let { batidaAtual, acumuladoMs } = estado;
  const { totalBatidas, duracaoBatidaMs } = estado;
  let mudouBatida = false;
  let concluiu = false;

  acumuladoMs += deltaMs;

  while (acumuladoMs >= duracaoBatidaMs) {
    if (batidaAtual >= totalBatidas) {
      acumuladoMs = duracaoBatidaMs;
      concluiu = true;
      break;
    }
    acumuladoMs -= duracaoBatidaMs;
    batidaAtual += 1;
    mudouBatida = true;
  }

  const progressoBatida = concluiu ? 1 : Math.min(1, Math.max(0, acumuladoMs / duracaoBatidaMs));
  const proximoEstado = {
    ...estado,
    modo: concluiu ? 'concluido' : 'rodando',
    batidaAtual,
    acumuladoMs,
    progressoBatida,
    resumoAberto: concluiu ? true : estado.resumoAberto,
  };

  return { estado: proximoEstado, mudouBatida, concluiu };
}

export function obterSnapshotVisual(estado) {
  if (!estado || estado.modo === 'inativo' || !estado.resultado) {
    return {
      batida: 0,
      progresso: 0,
      trechos: [],
      fluxos: [],
      rompidos: [],
      ehFinal: false,
    };
  }

  const rompidos = estado.resultado.rompimento?.detalhes ?? [];

  if (estado.modo === 'concluido') {
    const gargalosFinais = (estado.resultado.trechos ?? [])
      .filter((t) => !t.virtual && t.gargalo)
      .map((t) => ({
        id: t.id,
        de: t.de,
        para: t.para,
        dePos: t.dePos,
        paraPos: t.paraPos,
        tipo: t.tipo,
        capacidade: t.capacidade,
        uso: t.picoUso,
        esperando: t.esperando,
        gargalo: true,
      }));
    return {
      batida: estado.totalBatidas,
      progresso: 1,
      trechos: gargalosFinais,
      fluxos: [],
      rompidos,
      ehFinal: true,
    };
  }

  const detalhes = estado.resultado.detalhesBatidas ?? [];
  const indice = Math.max(0, Math.min(detalhes.length - 1, estado.batidaAtual - 1));
  const detalhe = detalhes[indice];

  if (!detalhe) {
    return {
      batida: estado.batidaAtual,
      progresso: estado.progressoBatida,
      trechos: [],
      fluxos: [],
      rompidos,
      ehFinal: false,
    };
  }

  return {
    batida: detalhe.batida,
    progresso: estado.progressoBatida,
    trechos: detalhe.trechos ?? [],
    fluxos: detalhe.fluxos ?? [],
    rompidos,
    ehFinal: false,
  };
}

export function resumirGargalos(resultado) {
  if (!resultado?.trechos) return [];
  return resultado.trechos
    .filter((t) => !t.virtual && t.gargalo)
    .map((t) => ({
      id: t.id,
      nomeTipo: NOME_TIPO_TRECHO[t.tipo] ?? t.tipo,
      dePos: t.dePos,
      paraPos: t.paraPos,
      posTexto:
        t.dePos && t.paraPos
          ? `(${t.dePos.x + 1}, ${t.dePos.y + 1}) ↔ (${t.paraPos.x + 1}, ${t.paraPos.y + 1})`
          : t.id,
      capacidade: t.capacidade,
      picoUso: t.picoUso,
      enviados: t.enviados,
      esperando: t.esperando,
      perdidos: t.perdidos,
    }))
    .sort((a, b) => {
      if (b.esperando !== a.esperando) return b.esperando - a.esperando;
      if (b.perdidos !== a.perdidos) return b.perdidos - a.perdidos;
      return a.id.localeCompare(b.id);
    });
}

export function formatarResumoPorPredio(resultado) {
  if (!resultado?.porPredio) return [];
  return Object.values(resultado.porPredio)
    .map((st) => ({
      id: st.id,
      tipo: st.tipo,
      nome: NOME_TIPO_PREDIO[st.tipo] ?? st.tipo,
      x: st.x,
      y: st.y,
      posTexto: `(${st.x + 1}, ${st.y + 1})`,
      pedidos: st.pedidos,
      entregues: st.entregues,
      perdidos: st.perdidos,
      pendentes: st.pendentes,
      porcentagem: st.porcentagem,
    }))
    .sort((a, b) => {
      const ordA = ORDEM_TIPO_PREDIO[a.tipo] ?? 99;
      const ordB = ORDEM_TIPO_PREDIO[b.tipo] ?? 99;
      if (ordA !== ordB) return ordA - ordB;
      if (a.y !== b.y) return a.y - b.y;
      if (a.x !== b.x) return a.x - b.x;
      return a.id.localeCompare(b.id);
    });
}
