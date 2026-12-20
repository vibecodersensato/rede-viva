export function iniciarHud() {
  const faseSubtitulo = document.getElementById('fase-subtitulo');
  const mapaSelect = document.getElementById('mapa-select');
  const btnZoomIn = document.getElementById('btn-zoom-in');
  const btnZoomOut = document.getElementById('btn-zoom-out');
  const btnCentralizar = document.getElementById('btn-centralizar');
  const zoomValor = document.getElementById('zoom-valor');
  const saldoValor = document.getElementById('saldo-valor');
  const cardFeedback = document.getElementById('celula-feedback');
  const feedbackIcone = document.getElementById('feedback-icone');
  const feedbackTitulo = document.getElementById('feedback-titulo');
  const feedbackDetalhe = document.getElementById('feedback-detalhe');
  const botoesPeca = Array.from(document.querySelectorAll('.peca-item'));

  let cenaAtual = null;

  function atualizarFeedback(info, confirmado = false) {
    cardFeedback.classList.remove('estado-valido', 'estado-invalido');

    if (!info) {
      feedbackIcone.textContent = 'info';
      feedbackTitulo.textContent = 'Aponte ou toque em uma casa';
      feedbackDetalhe.textContent =
        'No celular, toque uma vez para destacar e toque de novo na mesma casa para confirmar.';
      return;
    }

    const posTexto = info.celula
      ? `Casa (${info.col + 1}, ${info.row + 1})`
      : 'Fora da grade';

    if (info.valida) {
      cardFeedback.classList.add('estado-valido');
      feedbackIcone.textContent = confirmado ? 'star' : 'info';
      if (confirmado && info.acao === 'remover') {
        feedbackTitulo.textContent = `${posTexto}: peça removida`;
      } else if (confirmado && info.acao === 'trocar') {
        feedbackTitulo.textContent = `${posTexto}: peça trocada`;
      } else if (confirmado) {
        feedbackTitulo.textContent = `${posTexto}: peça colocada`;
      } else {
        feedbackTitulo.textContent = `${posTexto} livre`;
      }
      feedbackDetalhe.textContent = info.motivo;
    } else {
      cardFeedback.classList.add('estado-invalido');
      feedbackIcone.textContent = 'warning';
      feedbackTitulo.textContent = `${posTexto} não permite esta ação`;
      feedbackDetalhe.textContent = `${info.motivo} Nenhuma moeda foi descontada.`;
    }
  }

  function atualizarPecaAtiva(idPeca) {
    for (const btn of botoesPeca) {
      const ativa = btn.dataset.peca === idPeca;
      btn.classList.toggle('ativa', ativa);
      btn.setAttribute('aria-checked', String(ativa));
    }
  }

  function conectarCena(scene) {
    cenaAtual = scene;

    scene.setCallbacks({
      onMapChange(fase) {
        faseSubtitulo.textContent = fase.nome;
        saldoValor.textContent = fase.orcamento > 0 ? String(fase.orcamento) : 'Livre';
      },
      onNetworkChange(estadoRede) {
        saldoValor.textContent = estadoRede.orcamentoIlimitado ? 'Livre' : String(estadoRede.saldo);
        if (estadoRede.avisos?.length > 0) {
          const aviso = estadoRede.avisos[0];
          cardFeedback.classList.remove('estado-valido');
          cardFeedback.classList.add('estado-aviso');
          feedbackIcone.textContent = 'warning';
          feedbackTitulo.textContent = `Atenção na casa (${aviso.x + 1}, ${aviso.y + 1})`;
          feedbackDetalhe.textContent = aviso.mensagem;
        } else {
          cardFeedback.classList.remove('estado-aviso');
        }
      },
      onZoomChange(zoom) {
        zoomValor.textContent = `${zoom}×`;
      },
      onCellHighlight(info) {
        atualizarFeedback(info, false);
      },
      onCellConfirm(info) {
        atualizarFeedback(info, true);
      },
    });

    const faseInicial = scene.getFaseAtual();
    faseSubtitulo.textContent = faseInicial.nome;
    saldoValor.textContent = faseInicial.orcamento > 0 ? String(faseInicial.orcamento) : 'Livre';
  }

  mapaSelect.addEventListener('change', (event) => {
    cenaAtual?.carregarMapa(event.target.value);
  });

  btnZoomIn.addEventListener('click', () => {
    cenaAtual?.ajustarZoom(1);
  });

  btnZoomOut.addEventListener('click', () => {
    cenaAtual?.ajustarZoom(-1);
  });

  btnCentralizar.addEventListener('click', () => {
    cenaAtual?.centralizarCamera();
  });

  for (const btn of botoesPeca) {
    btn.addEventListener('click', () => {
      const id = btn.dataset.peca;
      atualizarPecaAtiva(id);
      cenaAtual?.selecionarFerramenta(id);
    });
  }

  return { conectarCena };
}
