import { describe, expect, it, vi } from 'vitest';
import { criarGerenciadorAudio, normalizarVolume } from '../src/logic/audio.js';

function criarMockAudioContext() {
  const start = vi.fn();
  const stop = vi.fn();
  return class FakeAudioContext {
    constructor() {
      this.state = 'running';
      this.currentTime = 0;
      this.destination = {};
    }
    createOscillator() {
      return {
        type: 'sine',
        frequency: { setValueAtTime: vi.fn(), exponentialRampToValueAtTime: vi.fn() },
        connect: vi.fn(),
        start,
        stop,
      };
    }
    createGain() {
      return {
        gain: { setValueAtTime: vi.fn(), exponentialRampToValueAtTime: vi.fn() },
        connect: vi.fn(),
      };
    }
    resume() {
      this.state = 'running';
    }
  };
}

describe('audio', () => {
  it('nao reproduz som antes do primeiro toque do jogador', () => {
    const FakeCtx = criarMockAudioContext();
    const audio = criarGerenciadorAudio({ volume: 0.8, mudo: false }, FakeCtx);

    expect(audio.getEstado().desbloqueado).toBe(false);
    expect(audio.podeTocar()).toBe(false);
    expect(audio.tocarEfeito('colocar')).toBe(false);
  });

  it('respeita volume e silenciar e normaliza limites', () => {
    expect(normalizarVolume(-1)).toBe(0);
    expect(normalizarVolume(2)).toBe(1);
    expect(normalizarVolume('abc')).toBe(0.7);

    const FakeCtx = criarMockAudioContext();
    const audio = criarGerenciadorAudio({ volume: 0.5, mudo: true }, FakeCtx);
    audio.desbloquear();

    expect(audio.podeTocar()).toBe(false);
    expect(audio.tocarEfeito('colocar')).toBe(false);

    audio.alternarMudo();
    expect(audio.podeTocar()).toBe(true);

    audio.definirVolume(0);
    expect(audio.podeTocar()).toBe(false);
  });

  it('dispara efeito sonoro somente quando desbloqueado e nao silenciado', () => {
    const FakeCtx = criarMockAudioContext();
    const audio = criarGerenciadorAudio({ volume: 0.7, mudo: false }, FakeCtx);

    audio.desbloquear();
    expect(audio.tocarEfeito('colocar')).toBe(true);
    expect(audio.tocarEfeito('iniciar')).toBe(true);
    expect(audio.tocarEfeito('inexistente')).toBe(false);

    const semContexto = criarGerenciadorAudio({ volume: 0.7, mudo: false }, null);
    semContexto.desbloquear();
    expect(semContexto.tocarEfeito('colocar')).toBe(false);
  });
});
