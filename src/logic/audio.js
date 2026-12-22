const EFEITOS = {
  colocar: { freq: 520, freqFim: 660, duracao: 0.08, tipo: 'triangle', ganho: 0.16 },
  remover: { freq: 380, freqFim: 240, duracao: 0.09, tipo: 'triangle', ganho: 0.14 },
  erro: { freq: 190, freqFim: 140, duracao: 0.14, tipo: 'sawtooth', ganho: 0.1 },
  romper: { freq: 280, freqFim: 95, duracao: 0.18, tipo: 'square', ganho: 0.1 },
  iniciar: { freq: 440, freqFim: 880, duracao: 0.16, tipo: 'sine', ganho: 0.16 },
  vitoria: { freq: 523, freqFim: 784, duracao: 0.28, tipo: 'triangle', ganho: 0.18 },
};

export function normalizarVolume(valor) {
  const num = Number(valor);
  if (!Number.isFinite(num)) return 0.7;
  return Math.max(0, Math.min(1, num));
}

function obterAudioContextPadrao() {
  if (typeof window === 'undefined') return null;
  return window.AudioContext || window.webkitAudioContext || null;
}

/**
 * Cria um gerenciador de audio leve via Web Audio API.
 * Nenhum som eh reproduzido antes de desbloquear() no primeiro gesto do usuario.
 */
export function criarGerenciadorAudio(
  preferenciasIniciais = {},
  AudioContextClass = obterAudioContextPadrao()
) {
  let volume = normalizarVolume(preferenciasIniciais.volume ?? 0.7);
  let mudo = Boolean(preferenciasIniciais.mudo);
  let desbloqueado = false;
  let contexto = null;

  function obterContexto() {
    if (!desbloqueado || !AudioContextClass) return null;
    if (!contexto) {
      try {
        contexto = new AudioContextClass();
      } catch {
        return null;
      }
    }
    if (contexto.state === 'suspended' && typeof contexto.resume === 'function') {
      try {
        contexto.resume();
      } catch {
        // Ignora erro de retomada em navegadores restritivos
      }
    }
    return contexto;
  }

  function podeTocar() {
    return desbloqueado && !mudo && volume > 0;
  }

  function desbloquear() {
    if (!desbloqueado) {
      desbloqueado = true;
      obterContexto();
    }
    return desbloqueado;
  }

  function definirVolume(novoVolume) {
    volume = normalizarVolume(novoVolume);
    return volume;
  }

  function definirMudo(novoMudo) {
    mudo = Boolean(novoMudo);
    return mudo;
  }

  function alternarMudo() {
    mudo = !mudo;
    return mudo;
  }

  function tocarEfeito(nome) {
    const cfg = EFEITOS[nome];
    if (!cfg || !podeTocar()) return false;
    const ctx = obterContexto();
    if (!ctx) return false;

    try {
      const agora = ctx.currentTime ?? 0;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = cfg.tipo;
      osc.frequency.setValueAtTime(cfg.freq, agora);
      if (typeof osc.frequency.exponentialRampToValueAtTime === 'function') {
        osc.frequency.exponentialRampToValueAtTime(cfg.freqFim, agora + cfg.duracao);
      }
      const amp = Math.max(0.0001, cfg.ganho * volume);
      gain.gain.setValueAtTime(amp, agora);
      if (typeof gain.gain.exponentialRampToValueAtTime === 'function') {
        gain.gain.exponentialRampToValueAtTime(0.0001, agora + cfg.duracao);
      }
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(agora);
      osc.stop(agora + cfg.duracao + 0.02);
      return true;
    } catch {
      return false;
    }
  }

  function getEstado() {
    return {
      volume,
      mudo,
      desbloqueado,
      podeTocar: podeTocar(),
    };
  }

  return {
    desbloquear,
    definirVolume,
    definirMudo,
    alternarMudo,
    podeTocar,
    tocarEfeito,
    getEstado,
  };
}
