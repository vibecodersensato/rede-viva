import Phaser from 'phaser';
import './ui/tokens.css';
import './ui/estilo.css';
import { BootScene } from './scenes/BootScene.js';
import { JogoScene } from './scenes/JogoScene.js';
import { iniciarHud } from './ui/hud.js';

function mostrarErroRenderizacao(container) {
  container.innerHTML = '';
  const aviso = document.createElement('div');
  aviso.className = 'erro-renderizacao';
  aviso.setAttribute('role', 'alert');
  aviso.innerHTML = `
    <h2>Não foi possível abrir o mapa do jogo</h2>
    <p>Este aparelho ou navegador não conseguiu iniciar a área gráfica agora. Atualize a página ou tente abrir em Chrome ou Safari atualizado.</p>
  `;
  container.appendChild(aviso);
}

function iniciar() {
  const container = document.getElementById('game-root');
  if (!container) return;

  try {
    const hud = iniciarHud();

    const temaEscuro =
      window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
    const bgCanvas = temaEscuro ? '#15130e' : '#fef9ef';

    const config = {
      type: Phaser.AUTO,
      parent: 'game-root',
      backgroundColor: bgCanvas,
      pixelArt: true,
      antialias: false,
      roundPixels: true,
      scale: {
        mode: Phaser.Scale.RESIZE,
        width: '100%',
        height: '100%',
      },
      scene: [BootScene, JogoScene],
    };

    const game = new Phaser.Game(config);
    game.registry.set('onSceneReady', (scene) => {
      hud.conectarCena(scene);
    });
  } catch (err) {
    console.error('Falha ao iniciar renderizador:', err);
    mostrarErroRenderizacao(container);
  }
}

iniciar();
