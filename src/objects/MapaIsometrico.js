import {
  TILE_HEIGHT,
  TILE_WIDTH,
  getCellDepth,
  getCellTerrain,
  getPieceDepth,
  gridToIso,
} from '../logic/isometric.js';

const CORES = {
  grama: { topo: 0xc5d8b6, esq: 0xa1b892, dir: 0x8ea67f, borda: 0x6f8760 },
  areia: { topo: 0xede4d0, esq: 0xd5c9af, dir: 0xc4b79b, borda: 0xa49679 },
  rio: { topo: 0x7cc6e8, esq: 0x56a3c7, dir: 0x458fb2, borda: 0x2f6d8c },
  central: { topo: 0x0277bd, esq: 0x005e96, dir: 0x004670, detalhe: 0x00b4d8 },
  casa: { topo: 0xd9822b, esq: 0xc2593f, dir: 0x9b432e, detalhe: 0xfef9ef },
  escola: { topo: 0xd97706, esq: 0x0277bd, dir: 0x005e96, detalhe: 0xfef9ef },
  hospital: { topo: 0xffffff, esq: 0xe7e2d8, dir: 0xc0c7d2, detalhe: 0xba1a1a },
  destaqueValido: 0x00b4d8,
  destaqueInvalido: 0xba1a1a,
  gargaloLaranja: 0xe65100,
  caboRompido: 0xba1a1a,
  pacoteCasa: 0x00b4d8,
  pacoteEscola: 0xd97706,
  pacoteHospital: 0xba1a1a,
};

function drawDiamond(graphics, cx, cy, width, height, fill, stroke, lineWidth = 1) {
  const hw = width / 2;
  const hh = height / 2;
  graphics.fillStyle(fill, 1);
  graphics.beginPath();
  graphics.moveTo(cx, cy);
  graphics.lineTo(cx + hw, cy + hh);
  graphics.lineTo(cx, cy + height);
  graphics.lineTo(cx - hw, cy + hh);
  graphics.closePath();
  graphics.fillPath();

  if (stroke !== null && stroke !== undefined) {
    graphics.lineStyle(lineWidth, stroke, 1);
    graphics.strokePath();
  }
}

function drawIsoBlock(graphics, cx, topY, width, height, depth, colors) {
  const hw = width / 2;
  const hh = height / 2;

  // Face esquerda
  graphics.fillStyle(colors.esq, 1);
  graphics.beginPath();
  graphics.moveTo(cx - hw, topY + hh);
  graphics.lineTo(cx, topY + height);
  graphics.lineTo(cx, topY + height + depth);
  graphics.lineTo(cx - hw, topY + hh + depth);
  graphics.closePath();
  graphics.fillPath();

  // Face direita
  graphics.fillStyle(colors.dir, 1);
  graphics.beginPath();
  graphics.moveTo(cx + hw, topY + hh);
  graphics.lineTo(cx, topY + height);
  graphics.lineTo(cx, topY + height + depth);
  graphics.lineTo(cx + hw, topY + hh + depth);
  graphics.closePath();
  graphics.fillPath();

  // Face superior
  drawDiamond(graphics, cx, topY, width, height, colors.topo, colors.borda ?? null, 1);
}

/**
 * Gera texturas isometricas pixel-art (64x32) reutilizaveis para terreno e predios.
 */
export function garantirTexturasIsometricas(scene) {
  const espessura = 10;
  const tileCanvasH = TILE_HEIGHT + espessura + 2;

  for (const tipo of ['grama', 'areia', 'rio']) {
    const key = `tile-${tipo}`;
    if (scene.textures.exists(key)) continue;

    const g = scene.make.graphics({ x: 0, y: 0, add: false });
    drawIsoBlock(g, TILE_WIDTH / 2, 1, TILE_WIDTH - 2, TILE_HEIGHT - 2, espessura, CORES[tipo]);
    g.generateTexture(key, TILE_WIDTH, tileCanvasH);
    g.destroy();
  }

  const prediosConfig = [
    { tipo: 'central', altura: 28, largura: 42, baseH: 21 },
    { tipo: 'casa', altura: 16, largura: 36, baseH: 18 },
    { tipo: 'escola', altura: 22, largura: 44, baseH: 22 },
    { tipo: 'hospital', altura: 26, largura: 42, baseH: 21 },
  ];

  for (const cfg of prediosConfig) {
    const key = `predio-${cfg.tipo}`;
    if (scene.textures.exists(key)) continue;

    const texW = 64;
    const texH = 68;
    const topY = texH - cfg.altura - cfg.baseH - 8;
    const g = scene.make.graphics({ x: 0, y: 0, add: false });

    drawIsoBlock(g, texW / 2, topY, cfg.largura, cfg.baseH, cfg.altura, CORES[cfg.tipo]);

    // Detalhe caracteristico para diferenciar sem depender so da cor
    g.fillStyle(CORES[cfg.tipo].detalhe, 1);
    if (cfg.tipo === 'hospital') {
      g.fillRect(texW / 2 - 2, topY + 5, 4, 10);
      g.fillRect(texW / 2 - 5, topY + 8, 10, 4);
    } else if (cfg.tipo === 'central') {
      g.fillRect(texW / 2 - 2, topY - 12, 4, 12);
      g.fillCircle(texW / 2, topY - 12, 4);
    } else if (cfg.tipo === 'escola') {
      g.fillRect(texW / 2 - 12, topY + cfg.baseH + 4, 6, 6);
      g.fillRect(texW / 2 - 4, topY + cfg.baseH + 8, 6, 6);
    } else {
      g.fillRect(texW / 2 - 9, topY + cfg.baseH + 4, 5, 5);
    }

    g.generateTexture(key, texW, texH);
    g.destroy();
  }
}

export class MapaIsometrico {
  constructor(scene) {
    this.scene = scene;
    this.sprites = [];
    this.pecasObjetos = [];
    this.fluxoLayer = scene.add.graphics();
    this.avisosLayer = scene.add.graphics();
    this.gargaloLayer = scene.add.graphics();
    this.gargaloLabels = [];
    this.ultimaChaveGargalos = null;
    this.rompidoLayer = scene.add.graphics();
    this.rompidoLabels = [];
    this.ultimaChaveRompidos = null;
    this.cursor = scene.add.graphics();
    this.cursor.setVisible(false);
  }

  renderizarRompidos(rompidos = []) {
    const centro = (pos) => {
      const iso = gridToIso(pos.x, pos.y);
      return { x: iso.x, y: iso.y + TILE_HEIGHT / 2 };
    };

    const chaveRompidos = (rompidos ?? []).map((r) => r.id).join(',');
    if (chaveRompidos === this.ultimaChaveRompidos) return;

    this.rompidoLayer.clear();
    for (const label of this.rompidoLabels) {
      label.destroy();
    }
    this.rompidoLabels = [];
    this.ultimaChaveRompidos = chaveRompidos;

    for (const trecho of rompidos ?? []) {
      if (!trecho.dePos || !trecho.paraPos) continue;
      const p1 = centro(trecho.dePos);
      const p2 = centro(trecho.paraPos);
      const mx = (p1.x + p2.x) / 2;
      const my = (p1.y + p2.y) / 2;

      // Traco vermelho interrompido sobre o cabo
      this.rompidoLayer.lineStyle(5, CORES.caboRompido, 0.95);
      this.rompidoLayer.beginPath();
      this.rompidoLayer.moveTo(p1.x, p1.y);
      this.rompidoLayer.lineTo(mx - (p2.x - p1.x) * 0.16, my - (p2.y - p1.y) * 0.16);
      this.rompidoLayer.moveTo(mx + (p2.x - p1.x) * 0.16, my + (p2.y - p1.y) * 0.16);
      this.rompidoLayer.lineTo(p2.x, p2.y);
      this.rompidoLayer.strokePath();

      // Emblema circular com X branco
      this.rompidoLayer.fillStyle(CORES.caboRompido, 1);
      this.rompidoLayer.fillCircle(mx, my - 4, 9);
      this.rompidoLayer.lineStyle(2, 0xffffff, 1);
      this.rompidoLayer.strokeCircle(mx, my - 4, 9);
      this.rompidoLayer.beginPath();
      this.rompidoLayer.moveTo(mx - 4, my - 8);
      this.rompidoLayer.lineTo(mx + 4, my);
      this.rompidoLayer.moveTo(mx + 4, my - 8);
      this.rompidoLayer.lineTo(mx - 4, my);
      this.rompidoLayer.strokePath();

      const label = this.scene.add.text(mx, my - 24, 'ROMPIDO', {
        fontFamily: 'Red Hat Mono, monospace',
        fontSize: '9px',
        fontStyle: 'bold',
        color: '#ffffff',
        backgroundColor: '#ba1a1a',
        padding: { x: 4, y: 2 },
      });
      label.setOrigin(0.5, 0.5);
      label.setDepth(6800);
      this.rompidoLabels.push(label);
    }

    this.rompidoLayer.setDepth(6700);
  }

  limparSimulacao() {
    this.fluxoLayer.clear();
    this.gargaloLayer.clear();
    for (const label of this.gargaloLabels) {
      label.destroy();
    }
    this.gargaloLabels = [];
    this.ultimaChaveGargalos = null;
    this.rompidoLayer.clear();
    for (const label of this.rompidoLabels) {
      label.destroy();
    }
    this.rompidoLabels = [];
    this.ultimaChaveRompidos = null;
  }

  limpar() {
    for (const sprite of this.sprites) {
      sprite.destroy();
    }
    this.sprites = [];
    this.limparPecas();
    this.avisosLayer.clear();
    this.limparSimulacao();
    this.cursor.clear();
    this.cursor.setVisible(false);
  }

  limparPecas() {
    for (const obj of this.pecasObjetos) {
      obj.destroy();
    }
    this.pecasObjetos = [];
  }

  renderizarSimulacao(snapshot, opcoes = {}) {
    if (!snapshot) {
      this.limparSimulacao();
      return;
    }

    this.fluxoLayer.clear();

    const centro = (pos) => {
      const iso = gridToIso(pos.x, pos.y);
      return { x: iso.x, y: iso.y + TILE_HEIGHT / 2 };
    };

    const gargalos = [];

    // 1. Destaque de trechos congestionados (gargalo)
    for (const trecho of snapshot.trechos ?? []) {
      if (!trecho.gargalo || !trecho.dePos || !trecho.paraPos) continue;
      const p1 = centro(trecho.dePos);
      const p2 = centro(trecho.paraPos);
      this.fluxoLayer.lineStyle(6, CORES.gargaloLaranja, 0.92);
      this.fluxoLayer.beginPath();
      this.fluxoLayer.moveTo(p1.x, p1.y);
      this.fluxoLayer.lineTo(p2.x, p2.y);
      this.fluxoLayer.strokePath();
      gargalos.push({ trecho, p1, p2 });
    }

    // 2. Pacotes circulando ao longo das rotas ativas da batida
    const progresso = opcoes.movimentoReduzido
      ? 0.5
      : Math.max(0, Math.min(1, snapshot.progresso ?? 0));
    for (const fluxo of snapshot.fluxos ?? []) {
      const coords = fluxo.rotaCoords ?? [];
      if (coords.length < 2) continue;

      const totalSegmentos = coords.length - 1;
      const posGlobal = progresso * totalSegmentos;
      const indiceSeg = Math.min(totalSegmentos - 1, Math.floor(posGlobal));
      const t = posGlobal - indiceSeg;
      const a = centro(coords[indiceSeg]);
      const b = centro(coords[indiceSeg + 1]);
      const px = a.x + (b.x - a.x) * t;
      const py = a.y + (b.y - a.y) * t - 4;

      if (fluxo.predioTipo === 'hospital') {
        this.fluxoLayer.fillStyle(CORES.pacoteHospital, 1);
        this.fluxoLayer.beginPath();
        this.fluxoLayer.moveTo(px, py - 5);
        this.fluxoLayer.lineTo(px + 5, py);
        this.fluxoLayer.lineTo(px, py + 5);
        this.fluxoLayer.lineTo(px - 5, py);
        this.fluxoLayer.closePath();
        this.fluxoLayer.fillPath();
        this.fluxoLayer.lineStyle(1.5, 0xffffff, 1);
        this.fluxoLayer.strokePath();
      } else if (fluxo.predioTipo === 'escola') {
        this.fluxoLayer.fillStyle(CORES.pacoteEscola, 1);
        this.fluxoLayer.fillRect(px - 4, py - 4, 8, 8);
        this.fluxoLayer.lineStyle(1.5, 0xffffff, 1);
        this.fluxoLayer.strokeRect(px - 4, py - 4, 8, 8);
      } else {
        this.fluxoLayer.fillStyle(CORES.pacoteCasa, 1);
        this.fluxoLayer.fillCircle(px, py, 4.5);
        this.fluxoLayer.lineStyle(1.5, 0xffffff, 1);
        this.fluxoLayer.strokeCircle(px, py, 4.5);
      }
    }

    this.fluxoLayer.setDepth(5500);

    // 3. Trechos rompidos (duplo indicador: cor de erro + simbolo X + rotulo)
    this.renderizarRompidos(snapshot.rompidos ?? []);

    // 4. Icone de alerta e numeros apenas quando o conjunto de gargalos mudar
    const chaveGargalos = `${snapshot.ehFinal ? 'F' : 'B'}${snapshot.batida}|${gargalos
      .map((g) => `${g.trecho.id}:${g.trecho.uso}:${g.trecho.esperando}`)
      .join(',')}`;

    if (chaveGargalos === this.ultimaChaveGargalos) return;

    this.gargaloLayer.clear();
    for (const label of this.gargaloLabels) {
      label.destroy();
    }
    this.gargaloLabels = [];
    this.ultimaChaveGargalos = chaveGargalos;

    for (const { trecho, p1, p2 } of gargalos) {
      const mx = (p1.x + p2.x) / 2;
      const my = (p1.y + p2.y) / 2 - 16;

      // Triangulo de alerta laranja com contorno branco
      this.gargaloLayer.fillStyle(CORES.gargaloLaranja, 1);
      this.gargaloLayer.beginPath();
      this.gargaloLayer.moveTo(mx, my - 10);
      this.gargaloLayer.lineTo(mx + 9, my + 5);
      this.gargaloLayer.lineTo(mx - 9, my + 5);
      this.gargaloLayer.closePath();
      this.gargaloLayer.fillPath();
      this.gargaloLayer.lineStyle(1.5, 0xffffff, 1);
      this.gargaloLayer.strokePath();

      // Exclamacao interna
      this.gargaloLayer.fillStyle(0xffffff, 1);
      this.gargaloLayer.fillRect(mx - 1, my - 4, 2, 5);
      this.gargaloLayer.fillRect(mx - 1, my + 2, 2, 2);

      const texto = snapshot.ehFinal
        ? `pico ${trecho.uso}/${trecho.capacidade} · +${trecho.esperando}`
        : `${trecho.uso}/${trecho.capacidade} · +${trecho.esperando}`;

      const label = this.scene.add.text(mx, my - 18, texto, {
        fontFamily: 'Red Hat Mono, monospace',
        fontSize: '10px',
        fontStyle: 'bold',
        color: '#ffffff',
        backgroundColor: '#e65100',
        padding: { x: 4, y: 2 },
      });
      label.setOrigin(0.5, 0.5);
      label.setDepth(6600);
      this.gargaloLabels.push(label);
    }

    this.gargaloLayer.setDepth(6500);
  }

  renderizarPecas(fase, pecas = [], avisos = []) {
    this.limparPecas();
    this.avisosLayer.clear();

    const mapaPecas = new Map();
    for (const peca of pecas) {
      mapaPecas.set(`${peca.x},${peca.y}`, peca);
    }

    const predios = fase?.predios ?? [];
    const temOcupante = (x, y) =>
      mapaPecas.has(`${x},${y}`) || predios.some((p) => p.x === x && p.y === y);

    // Cada peca e seus meios-segmentos sao desenhados na profundidade isometrica da propria celula
    // para que predios a frente ocultem corretamente os cabos atras deles.
    for (const peca of pecas) {
      const layer = this.scene.add.graphics();
      const pos = gridToIso(peca.x, peca.y);
      const cx = pos.x;
      const cy = pos.y + TILE_HEIGHT / 2;
      const corLinha =
        peca.tipo === 'fibra'
          ? 0x00b4d8
          : peca.tipo === 'roteador'
            ? 0x005e96
            : peca.tipo === 'antena'
              ? 0xd97706
              : 0x404751;
      const espessura = peca.tipo === 'fibra' ? 4 : 3;

      // 1. Meios-segmentos ortogonais para pecas e predios vizinhos
      for (const [dx, dy] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ]) {
        const nx = peca.x + dx;
        const ny = peca.y + dy;
        if (!temOcupante(nx, ny)) continue;
        const pViz = gridToIso(nx, ny);
        const mx = (cx + pViz.x) / 2;
        const my = (cy + (pViz.y + TILE_HEIGHT / 2)) / 2;
        layer.lineStyle(espessura, corLinha, 1);
        layer.beginPath();
        layer.moveTo(cx, cy);
        layer.lineTo(mx, my);
        layer.strokePath();
      }

      // 2. Desenho do no da peca
      if (peca.tipo === 'cabo-comum') {
        layer.fillStyle(0x404751, 1);
        layer.fillCircle(cx, cy, 4);
      } else if (peca.tipo === 'fibra') {
        layer.fillStyle(0x00b4d8, 1);
        layer.fillCircle(cx, cy, 5);
        layer.lineStyle(2, 0xffffff, 0.9);
        layer.strokeCircle(cx, cy, 5);
      } else if (peca.tipo === 'roteador') {
        layer.fillStyle(0x005e96, 1);
        layer.fillRoundedRect(cx - 10, cy - 8, 20, 14, 3);
        layer.lineStyle(2, 0xffffff, 0.9);
        layer.strokeRoundedRect(cx - 10, cy - 8, 20, 14, 3);
        layer.fillStyle(0x00b4d8, 1);
        layer.fillCircle(cx - 4, cy - 1, 2);
        layer.fillCircle(cx + 4, cy - 1, 2);
      } else if (peca.tipo === 'antena') {
        layer.fillStyle(0xd97706, 1);
        layer.fillRect(cx - 2, cy - 22, 4, 22);
        layer.fillCircle(cx, cy - 22, 5);
        layer.lineStyle(2, 0x00b4d8, 0.85);
        layer.strokeCircle(cx, cy - 22, 10);
      }

      layer.setDepth(getPieceDepth(peca.x, peca.y));
      this.pecasObjetos.push(layer);
    }

    // 3. Marcadores visuais de aviso (cor + simbolo)
    for (const aviso of avisos) {
      const pos = gridToIso(aviso.x, aviso.y);
      const cx = pos.x;
      const cy = pos.y + TILE_HEIGHT / 2 - 14;
      this.avisosLayer.fillStyle(0xe65100, 1);
      this.avisosLayer.fillCircle(cx, cy, 8);
      this.avisosLayer.lineStyle(2, 0xffffff, 1);
      this.avisosLayer.strokeCircle(cx, cy, 8);
      this.avisosLayer.fillStyle(0xffffff, 1);
      this.avisosLayer.fillRect(cx - 1, cy - 4, 2, 5);
      this.avisosLayer.fillRect(cx - 1, cy + 3, 2, 2);
    }

    this.avisosLayer.setDepth(6000);
  }

  renderizar(fase) {
    this.limpar();
    garantirTexturasIsometricas(this.scene);

    const largura = fase?.mapa?.largura ?? 0;
    const altura = fase?.mapa?.altura ?? 0;

    for (let row = 0; row < altura; row += 1) {
      for (let col = 0; col < largura; col += 1) {
        const pos = gridToIso(col, row);
        const terreno = getCellTerrain(fase, col, row);
        const tile = this.scene.add.image(pos.x, pos.y - 1, `tile-${terreno}`);
        tile.setOrigin(0.5, 0);
        tile.setDepth(getCellDepth(col, row, 0));
        this.sprites.push(tile);
      }
    }

    for (const predio of fase?.predios ?? []) {
      const pos = gridToIso(predio.x, predio.y);
      const sprite = this.scene.add.image(pos.x, pos.y + TILE_HEIGHT / 2 + 6, `predio-${predio.tipo}`);
      sprite.setOrigin(0.5, 1);
      sprite.setDepth(getCellDepth(predio.x, predio.y, 1));
      this.sprites.push(sprite);
    }
  }

  destacarCelula(col, row, valida, confirmada = false) {
    if (col === null || row === null) {
      this.cursor.setVisible(false);
      return;
    }

    const pos = gridToIso(col, row);
    const cor = valida ? CORES.destaqueValido : CORES.destaqueInvalido;
    const alphaFill = confirmada ? 0.42 : 0.25;
    const espessura = confirmada ? 3 : 2;

    this.cursor.clear();
    this.cursor.fillStyle(cor, alphaFill);
    this.cursor.beginPath();
    this.cursor.moveTo(pos.x, pos.y);
    this.cursor.lineTo(pos.x + TILE_WIDTH / 2, pos.y + TILE_HEIGHT / 2);
    this.cursor.lineTo(pos.x, pos.y + TILE_HEIGHT);
    this.cursor.lineTo(pos.x - TILE_WIDTH / 2, pos.y + TILE_HEIGHT / 2);
    this.cursor.closePath();
    this.cursor.fillPath();

    this.cursor.lineStyle(espessura, cor, 1);
    this.cursor.strokePath();

    if (!valida) {
      // Marca visual em X para nao depender apenas da cor vermelha
      this.cursor.lineStyle(2, cor, 1);
      this.cursor.beginPath();
      this.cursor.moveTo(pos.x - 10, pos.y + TILE_HEIGHT / 2 - 5);
      this.cursor.lineTo(pos.x + 10, pos.y + TILE_HEIGHT / 2 + 5);
      this.cursor.moveTo(pos.x + 10, pos.y + TILE_HEIGHT / 2 - 5);
      this.cursor.lineTo(pos.x - 10, pos.y + TILE_HEIGHT / 2 + 5);
      this.cursor.strokePath();
    }

    this.cursor.setDepth(getCellDepth(col, row, 2));
    this.cursor.setVisible(true);
  }
}
