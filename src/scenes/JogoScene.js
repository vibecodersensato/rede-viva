import Phaser from 'phaser';
import { FASES } from '../logic/fases.js';
import {
  FERRAMENTA_REMOVER,
  obterPeca,
  tentarAplicarAcao,
} from '../logic/construcao.js';
import {
  criarHistorico,
  desfazer,
  limparRede,
  listarPrediosPendentes,
  podeDesfazer,
  podeRefazer,
  refazer,
  registrarEstado,
} from '../logic/historico.js';
import {
  alternarPausaPlayback,
  alternarVelocidadePlayback,
  avancarPlayback,
  criarEstadoPlayback,
  encerrarPlayback,
  obterSnapshotVisual,
} from '../logic/playback.js';
import { simularRede } from '../logic/simulacao.js';
import {
  clampCameraTarget,
  getMapBounds,
  isoToGrid,
  validarCelula,
} from '../logic/isometric.js';
import { MapaIsometrico } from '../objects/MapaIsometrico.js';

const NIVEIS_ZOOM = [1, 2, 3];
const LIMITE_ARRASTE_PX = 8;

function criarMapaCidadeLivre20() {
  const largura = 20;
  const altura = 20;
  const celulasBloqueadas = [];

  for (let row = 0; row < altura; row += 1) {
    if (row === 9 || row === 10) continue;
    celulasBloqueadas.push({ x: 10, y: row, tipo: 'rio' });
  }

  return {
    id: 'cidade-livre-20',
    nome: 'Cidade livre (20×20)',
    conceito: 'Mapa amplo para testar navegacao e ordem visual',
    mapa: { largura, altura, celulasBloqueadas },
    predios: [
      { id: 'central', tipo: 'central', x: 2, y: 9 },
      { id: 'casa-1', tipo: 'casa', x: 5, y: 4 },
      { id: 'casa-2', tipo: 'casa', x: 7, y: 14 },
      { id: 'escola-1', tipo: 'escola', x: 14, y: 6 },
      { id: 'hospital-1', tipo: 'hospital', x: 16, y: 13 },
      { id: 'casa-3', tipo: 'casa', x: 17, y: 3 },
    ],
    orcamento: 0,
    pecasLiberadas: ['cabo-comum', 'fibra', 'roteador', 'antena'],
  };
}

export const MAPAS_DISPONIVEIS = Object.fromEntries([
  ...FASES.map((fase) => [fase.id, fase]),
  ['cidade-livre-20', criarMapaCidadeLivre20()],
]);

const FASE_INICIAL = FASES[0];

export class JogoScene extends Phaser.Scene {
  constructor() {
    super('JogoScene');
    this.mapaAtualId = FASE_INICIAL.id;
    this.ferramentaAtual = 'cabo-comum';
    this.historico = criarHistorico(FASE_INICIAL);
    this.estadoRede = this.historico.presente;
    this.playback = encerrarPlayback();
    this.velocidadePreferida = 1;
    this.zoomIndex = 0;
    this.celulaDestacada = null;
    this.arrastando = false;
    this.inicioPonteiro = null;
    this.inicioScroll = null;
    this.moveuArraste = false;
    this.callbacks = {};
  }

  setCallbacks(callbacks) {
    this.callbacks = callbacks ?? {};
  }

  getFaseAtual() {
    return MAPAS_DISPONIVEIS[this.mapaAtualId] ?? FASE_INICIAL;
  }

  create() {
    this.mapaVisual = new MapaIsometrico(this);
    this.cameras.main.setRoundPixels(true);

    this.carregarMapa(this.mapaAtualId);
    this.configurarEntrada();

    this.scale.on('resize', () => {
      this.aplicarLimitesCamera();
    });

    const onReady = this.game.registry.get('onSceneReady');
    if (typeof onReady === 'function') {
      onReady(this);
    }
  }

  carregarMapa(idMapa, pecasIniciais = null) {
    if (!MAPAS_DISPONIVEIS[idMapa]) return;
    this.mapaAtualId = idMapa;
    const fase = this.getFaseAtual();
    let historicoInicial = criarHistorico(fase);
    if (Array.isArray(pecasIniciais) && pecasIniciais.length > 0) {
      let estado = historicoInicial.presente;
      for (const peca of pecasIniciais) {
        if (!peca || typeof peca.tipo !== 'string') continue;
        const res = tentarAplicarAcao(fase, estado, peca.tipo, peca.x, peca.y);
        if (res.ok && res.estado) {
          estado = res.estado;
        }
      }
      historicoInicial = {
        passado: [],
        presente: estado,
        futuro: [],
      };
    }
    this.historico = historicoInicial;
    this.estadoRede = this.historico.presente;
    this.playback = encerrarPlayback();
    this.celulaDestacada = null;
    this.mapaVisual.renderizar(fase);
    this.mapaVisual.renderizarPecas(fase, this.estadoRede.pecas, this.estadoRede.avisos);

    const { largura, altura } = fase.mapa;
    this.bounds = getMapBounds(largura, altura);
    this.zoomIndex = 0;
    this.cameras.main.setZoom(NIVEIS_ZOOM[this.zoomIndex]);
    this.centralizarCamera();

    this.callbacks.onMapChange?.(fase);
    this.emitirEstadoRede();
    this.emitirEstadoPlayback();
    this.callbacks.onZoomChange?.(NIVEIS_ZOOM[this.zoomIndex]);
    this.callbacks.onCellHighlight?.(null);
  }

  update(_time, delta) {
    if (!this.playback || this.playback.modo !== 'rodando') return;
    const deltaSeguro = Math.min(100, Math.max(0, delta));
    const { estado, mudouBatida, concluiu } = avancarPlayback(this.playback, deltaSeguro);
    this.playback = estado;

    const snapshot = obterSnapshotVisual(this.playback);
    this.mapaVisual.renderizarSimulacao(snapshot);

    if (mudouBatida || concluiu) {
      this.emitirEstadoPlayback();
    }
  }

  emitirEstadoPlayback() {
    this.callbacks.onPlaybackChange?.(this.playback, this.getFaseAtual(), {
      pecas: this.estadoRede.pecas,
    });
  }

  iniciarSimulacao() {
    const fase = this.getFaseAtual();
    const rede = { pecas: this.estadoRede.pecas };
    let resultado = simularRede(fase, rede);
    if (fase.caboRompidoAutomatico && resultado.trechoMaisUsado) {
      resultado = simularRede(fase, rede, {
        trechosRompidos: [resultado.trechoMaisUsado],
      });
    }
    this.playback = criarEstadoPlayback(resultado, this.velocidadePreferida);
    this.mapaVisual.destacarCelula(null, null, false, false);
    this.mapaVisual.renderizarSimulacao(obterSnapshotVisual(this.playback));
    this.emitirEstadoPlayback();
    return resultado;
  }

  repetirSimulacao() {
    return this.iniciarSimulacao();
  }

  alternarPausaSimulacao() {
    if (!this.playback || this.playback.modo === 'inativo' || this.playback.modo === 'concluido') {
      return;
    }
    this.playback = alternarPausaPlayback(this.playback);
    this.emitirEstadoPlayback();
  }

  alternarVelocidadeSimulacao() {
    if (this.playback && this.playback.modo !== 'inativo') {
      this.playback = alternarVelocidadePlayback(this.playback);
      this.velocidadePreferida = this.playback.velocidade;
      this.emitirEstadoPlayback();
      return this.velocidadePreferida;
    }
    this.velocidadePreferida = this.velocidadePreferida === 2 ? 1 : 2;
    return this.velocidadePreferida;
  }

  encerrarSimulacao() {
    this.playback = encerrarPlayback();
    this.mapaVisual.limparSimulacao();
    this.emitirEstadoPlayback();
  }

  simulacaoAtiva() {
    return Boolean(this.playback && (this.playback.modo === 'rodando' || this.playback.modo === 'pausado'));
  }

  emitirEstadoRede() {
    const fase = this.getFaseAtual();
    const pendencias = listarPrediosPendentes(fase, this.estadoRede.pecas);
    this.callbacks.onNetworkChange?.({
      ...this.estadoRede,
      pendencias,
      podeDesfazer: podeDesfazer(this.historico),
      podeRefazer: podeRefazer(this.historico),
    });
  }

  desfazerAcao() {
    if (!podeDesfazer(this.historico)) return;
    if (this.playback && this.playback.modo !== 'inativo') {
      this.encerrarSimulacao();
    }
    this.historico = desfazer(this.historico);
    this.estadoRede = this.historico.presente;
    this.mapaVisual.renderizarPecas(this.getFaseAtual(), this.estadoRede.pecas, this.estadoRede.avisos);
    this.emitirEstadoRede();
  }

  refazerAcao() {
    if (!podeRefazer(this.historico)) return;
    if (this.playback && this.playback.modo !== 'inativo') {
      this.encerrarSimulacao();
    }
    this.historico = refazer(this.historico);
    this.estadoRede = this.historico.presente;
    this.mapaVisual.renderizarPecas(this.getFaseAtual(), this.estadoRede.pecas, this.estadoRede.avisos);
    this.emitirEstadoRede();
  }

  limparTudo() {
    if (this.playback && this.playback.modo !== 'inativo') {
      this.encerrarSimulacao();
    }
    const fase = this.getFaseAtual();
    this.historico = limparRede(fase, this.historico);
    this.estadoRede = this.historico.presente;
    this.mapaVisual.renderizarPecas(fase, this.estadoRede.pecas, this.estadoRede.avisos);
    this.emitirEstadoRede();
  }

  obterPendencias() {
    return listarPrediosPendentes(this.getFaseAtual(), this.estadoRede.pecas);
  }

  executarTesteRapido() {
    const fase = this.getFaseAtual();
    return simularRede(fase, { pecas: this.estadoRede.pecas });
  }

  selecionarFerramenta(idFerramenta) {
    this.ferramentaAtual = idFerramenta;
    if (this.celulaDestacada) {
      const resultado = validarCelula(
        this.getFaseAtual(),
        this.celulaDestacada.col,
        this.celulaDestacada.row,
        this.ferramentaAtual,
      );
      this.mapaVisual.destacarCelula(
        this.celulaDestacada.col,
        this.celulaDestacada.row,
        resultado.valida,
        false,
      );
      this.callbacks.onCellHighlight?.({
        col: this.celulaDestacada.col,
        row: this.celulaDestacada.row,
        ferramenta: this.ferramentaAtual,
        ...resultado,
      });
    }
  }

  ajustarZoom(delta) {
    const proximo = Math.max(0, Math.min(NIVEIS_ZOOM.length - 1, this.zoomIndex + delta));
    if (proximo === this.zoomIndex) return;
    this.zoomIndex = proximo;
    this.cameras.main.setZoom(NIVEIS_ZOOM[this.zoomIndex]);
    this.aplicarLimitesCamera();
    this.callbacks.onZoomChange?.(NIVEIS_ZOOM[this.zoomIndex]);
  }

  centralizarCamera() {
    if (!this.bounds) return;
    const cx = (this.bounds.minX + this.bounds.maxX) / 2;
    const cy = (this.bounds.minY + this.bounds.maxY) / 2;
    this.cameras.main.centerOn(cx, cy);
  }

  aplicarLimitesCamera() {
    if (!this.bounds) return;
    const cam = this.cameras.main;
    const atualX = cam.scrollX + cam.width / 2;
    const atualY = cam.scrollY + cam.height / 2;
    const limitado = clampCameraTarget(atualX, atualY, this.bounds, 96);
    cam.centerOn(limitado.x, limitado.y);
  }

  obterCelulaNoPonteiro(pointer) {
    const worldPoint = this.cameras.main.getWorldPoint(pointer.x, pointer.y);
    return isoToGrid(worldPoint.x, worldPoint.y);
  }

  destacarNoPonteiro(pointer, confirmada = false) {
    const { col, row } = this.obterCelulaNoPonteiro(pointer);
    const fase = this.getFaseAtual();
    const existente = obterPeca(this.estadoRede, col, row);
    const ehRemover =
      this.ferramentaAtual === FERRAMENTA_REMOVER ||
      (existente && existente.tipo === this.ferramentaAtual);
    const resultado = ehRemover
      ? {
          valida: Boolean(existente),
          motivo: existente
            ? 'Clique para remover esta peça e devolver as moedas.'
            : 'Não há peça colocada nesta casa para remover.',
          celula:
            col >= 0 && row >= 0 && col < fase.mapa.largura && row < fase.mapa.altura
              ? { col, row }
              : null,
        }
      : validarCelula(fase, col, row, this.ferramentaAtual);
    const dentro = col >= 0 && row >= 0 && col < fase.mapa.largura && row < fase.mapa.altura;

    if (dentro) {
      this.celulaDestacada = { col, row };
      this.mapaVisual.destacarCelula(col, row, resultado.valida, confirmada);
    } else {
      this.celulaDestacada = null;
      this.mapaVisual.destacarCelula(null, null, false, false);
    }

    const payload = { col, row, ferramenta: this.ferramentaAtual, ...resultado };
    this.callbacks.onCellHighlight?.(payload);
    return payload;
  }

  configurarEntrada() {
    const ehToque = (pointer) => pointer.pointerType === 'touch' || Boolean(pointer.wasTouch);

    this.input.on('pointerdown', (pointer) => {
      this.arrastando = true;
      this.moveuArraste = false;
      this.inicioPonteiro = { x: pointer.x, y: pointer.y };
      this.inicioScroll = { x: this.cameras.main.scrollX, y: this.cameras.main.scrollY };
    });

    this.input.on('pointermove', (pointer) => {
      if (this.arrastando && this.inicioPonteiro) {
        const dx = pointer.x - this.inicioPonteiro.x;
        const dy = pointer.y - this.inicioPonteiro.y;

        if (!this.moveuArraste && Math.hypot(dx, dy) > LIMITE_ARRASTE_PX) {
          this.moveuArraste = true;
        }

        if (this.moveuArraste && this.inicioScroll) {
          const zoom = this.cameras.main.zoom;
          this.cameras.main.setScroll(
            this.inicioScroll.x - dx / zoom,
            this.inicioScroll.y - dy / zoom,
          );
          this.aplicarLimitesCamera();
          return;
        }
      }

      if (!ehToque(pointer)) {
        this.destacarNoPonteiro(pointer, false);
      }
    });

    const finalizarArraste = () => {
      this.arrastando = false;
      this.inicioPonteiro = null;
      this.inicioScroll = null;
      this.moveuArraste = false;
    };

    this.input.on('pointerupoutside', finalizarArraste);

    this.input.on('pointerup', (pointer) => {
      const foiArraste = this.moveuArraste;
      finalizarArraste();

      if (foiArraste) return;

      const celulaPonteiro = this.obterCelulaNoPonteiro(pointer);
      const mesmaCelula =
        this.celulaDestacada &&
        this.celulaDestacada.col === celulaPonteiro.col &&
        this.celulaDestacada.row === celulaPonteiro.row;

      if (ehToque(pointer) && !mesmaCelula) {
        this.destacarNoPonteiro(pointer, false);
        return;
      }

      if (this.simulacaoAtiva()) {
        this.callbacks.onEditBlockedDuringPlayback?.({
          modo: this.playback.modo,
          batidaAtual: this.playback.batidaAtual,
        });
        return;
      }

      const fase = this.getFaseAtual();
      const acao = tentarAplicarAcao(
        fase,
        this.estadoRede,
        celulaPonteiro.col,
        celulaPonteiro.row,
        this.ferramentaAtual,
      );
      if (acao.ok) {
        this.historico = registrarEstado(this.historico, acao.estado);
        this.estadoRede = this.historico.presente;
      } else {
        this.estadoRede = acao.estado;
      }
      this.mapaVisual.renderizarPecas(fase, this.estadoRede.pecas, this.estadoRede.avisos);

      const dentro =
        celulaPonteiro.col >= 0 &&
        celulaPonteiro.row >= 0 &&
        celulaPonteiro.col < fase.mapa.largura &&
        celulaPonteiro.row < fase.mapa.altura;
      if (dentro) {
        this.celulaDestacada = { col: celulaPonteiro.col, row: celulaPonteiro.row };
        this.mapaVisual.destacarCelula(celulaPonteiro.col, celulaPonteiro.row, acao.ok, true);
      }

      this.callbacks.onCellConfirm?.({
        col: celulaPonteiro.col,
        row: celulaPonteiro.row,
        ferramenta: this.ferramentaAtual,
        valida: acao.ok,
        acao: acao.acao,
        motivo: acao.motivo,
        moedasFaltando: acao.moedasFaltando,
        celula: dentro ? { col: celulaPonteiro.col, row: celulaPonteiro.row } : null,
      });
      this.emitirEstadoRede();
    });

    this.input.on('wheel', (_pointer, _gameObjects, _dx, dy) => {
      if (dy < 0) this.ajustarZoom(1);
      else if (dy > 0) this.ajustarZoom(-1);
    });
  }
}
