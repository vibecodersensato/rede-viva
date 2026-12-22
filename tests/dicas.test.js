import { describe, expect, it } from 'vitest';
import {
  criarEstadoTentativas,
  deveExibirDica,
  gerarMensagemDica,
  registrarTentativa,
} from '../src/logic/dicas.js';

describe('dica automatica apos 3 falhas', () => {
  it('nao dispara dica na 1a e 2a falha seguida', () => {
    let estado = criarEstadoTentativas('fase-01');
    estado = registrarTentativa(estado, 'fase-01', { objetivoCumprido: false });
    expect(estado.falhasSeguidas).toBe(1);
    expect(deveExibirDica(estado)).toBe(false);

    estado = registrarTentativa(estado, 'fase-01', { objetivoCumprido: false });
    expect(estado.falhasSeguidas).toBe(2);
    expect(deveExibirDica(estado)).toBe(false);
  });

  it('dispara dica a partir da 3a falha seguida e gera mensagem objetiva', () => {
    let estado = criarEstadoTentativas('fase-04');
    estado = registrarTentativa(estado, 'fase-04', { objetivoCumprido: false });
    estado = registrarTentativa(estado, 'fase-04', { objetivoCumprido: false });
    estado = registrarTentativa(estado, 'fase-04', { objetivoCumprido: false });
    expect(estado.falhasSeguidas).toBe(3);
    expect(deveExibirDica(estado)).toBe(true);

    estado = registrarTentativa(estado, 'fase-04', { objetivoCumprido: false });
    expect(estado.falhasSeguidas).toBe(4);
    expect(deveExibirDica(estado)).toBe(true);

    const msgBase = gerarMensagemDica(
      { dica: 'Use dois caminhos.' },
      { porPredio: {}, trechos: [] }
    );
    expect(msgBase).toBe('Use dois caminhos.');

    const msgDesconectado = gerarMensagemDica(
      { dica: 'Ligue a casa.' },
      {
        porPredio: {
          'casa-1': { id: 'casa-1', tipo: 'casa', x: 3, y: 1, pedidos: 30, entregues: 0, perdidos: 30, porcentagem: 0 },
        },
        trechos: [],
      }
    );
    expect(msgDesconectado).toContain('não recebeu nenhum pacote');
    expect(msgDesconectado).toContain('Ligue a casa.');
  });

  it('zera contador ao cumprir objetivo ou trocar de fase', () => {
    let estado = criarEstadoTentativas('fase-01');
    estado = registrarTentativa(estado, 'fase-01', { objetivoCumprido: false });
    estado = registrarTentativa(estado, 'fase-01', { objetivoCumprido: false });
    estado = registrarTentativa(estado, 'fase-01', { objetivoCumprido: true });
    expect(estado.falhasSeguidas).toBe(0);
    expect(deveExibirDica(estado)).toBe(false);

    estado = registrarTentativa(estado, 'fase-01', { objetivoCumprido: false });
    estado = registrarTentativa(estado, 'fase-01', { objetivoCumprido: false });
    estado = registrarTentativa(estado, 'fase-02', { objetivoCumprido: false });
    expect(estado.faseId).toBe('fase-02');
    expect(estado.falhasSeguidas).toBe(1);
    expect(deveExibirDica(estado)).toBe(false);
  });
});
