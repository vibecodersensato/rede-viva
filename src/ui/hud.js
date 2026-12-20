export function iniciarHud() {
  const faseSubtitulo = document.getElementById('fase-subtitulo');
  const mapaSelect = document.getElementById('mapa-select');
  const btnZoomIn = document.getElementById('btn-zoom-in');
  const btnZoomOut = document.getElementById('btn-zoom-out');
  const btnCentralizar = document.getElementById('btn-centralizar');
  const zoomValor = document.getElementById('zoom-valor');
  const saldoValor = document.getElementById('saldo-valor');
  const gastoValor = document.getElementById('gasto-valor');
  const pendentesValor = document.getElementById('pendentes-valor');
  const btnDesfazer = document.getElementById('btn-desfazer');
  const btnRefazer = document.getElementById('btn-refazer');
  const btnLimpar = document.getElementById('btn-limpar');
  const btnLigar = document.getElementById('btn-ligar');
  const modalLimpar = document.getElementById('modal-limpar');
  const btnLimparCancelar = document.getElementById('btn-limpar-cancelar');
  const btnLimparConfirmar = document.getElementById('btn-limpar-confirmar');
  const modalPendentes = document.getElementById('modal-pendentes');
  const modalPendentesTexto = document.getElementById('modal-pendentes-texto');
  const modalPendentesLista = document.getElementById('modal-pendentes-lista');
  const btnPendentesVoltar = document.getElementById('btn-pendentes-voltar');
  const btnPendentesContinuar = document.getElementById('btn-pendentes-continuar');
  const cardFeedback = document.getElementById('celula-feedback');
  const feedbackIcone = document.getElementById('feedback-icone');
  const feedbackTitulo = document.getElementById('feedback-titulo');
  const feedbackDetalhe = document.getElementById('feedback-detalhe');
  const botoesPeca = Array.from(document.querySelectorAll('.peca-item'));

  let cenaAtual = null;
  let resultadoFixado = false;

  function atualizarFeedback(info, confirmado = false) {
    if (!confirmado && resultadoFixado) {
      return;
    }
    if (confirmado) {
      resultadoFixado = false;
    }
    cardFeedback.classList.remove('estado-valido', 'estado-invalido', 'estado-aviso');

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
        resultadoFixado = false;
        faseSubtitulo.textContent = fase.nome;
        saldoValor.textContent = fase.orcamento > 0 ? String(fase.orcamento) : 'Livre';
      },
      onNetworkChange(estadoRede) {
        saldoValor.textContent = estadoRede.orcamentoIlimitado ? 'Livre' : String(estadoRede.saldo);
        gastoValor.textContent = String(estadoRede.gasto ?? 0);
        pendentesValor.textContent = String(estadoRede.pendencias?.pendentes?.length ?? 0);
        btnDesfazer.disabled = !estadoRede.podeDesfazer;
        btnRefazer.disabled = !estadoRede.podeRefazer;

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

  function mostrarResultadoRapido() {
    if (!cenaAtual) return;
    const resultado = cenaAtual.executarTesteRapido();
    const totalPedidos = resultado.totalPedidos ?? 0;
    const totalEntregues = resultado.totalEntregues ?? 0;
    const pct = totalPedidos > 0 ? Math.round((totalEntregues / totalPedidos) * 100) : 0;

    resultadoFixado = true;
    cardFeedback.classList.remove('estado-invalido', 'estado-aviso');
    cardFeedback.classList.add('estado-valido');
    feedbackIcone.textContent = 'star';
    feedbackTitulo.textContent = `Resultado rápido: ${totalEntregues} de ${totalPedidos} (${pct}%)`;
    feedbackDetalhe.textContent =
      'Simulação determinística concluída em 30 batidas. A animação dos pacotes entra na próxima etapa.';
  }

  btnDesfazer.addEventListener('click', () => {
    resultadoFixado = false;
    cenaAtual?.desfazerAcao();
  });

  btnRefazer.addEventListener('click', () => {
    resultadoFixado = false;
    cenaAtual?.refazerAcao();
  });

  btnLimpar.addEventListener('click', () => {
    modalLimpar.hidden = false;
  });

  btnLimparCancelar.addEventListener('click', () => {
    modalLimpar.hidden = true;
  });

  btnLimparConfirmar.addEventListener('click', () => {
    modalLimpar.hidden = true;
    resultadoFixado = false;
    cenaAtual?.limparTudo();
    cardFeedback.classList.remove('estado-invalido', 'estado-aviso');
    cardFeedback.classList.add('estado-valido');
    feedbackIcone.textContent = 'info';
    feedbackTitulo.textContent = 'Montagem limpa';
    feedbackDetalhe.textContent = 'Todas as peças foram retiradas e o orçamento voltou ao inicial.';
  });

  btnLigar.addEventListener('click', () => {
    if (!cenaAtual) return;
    const info = cenaAtual.obterPendencias();
    if (info.pendentes.length > 0) {
      modalPendentesTexto.textContent = `Ainda ${info.pendentes.length === 1 ? 'falta 1 prédio' : `faltam ${info.pendentes.length} prédios`} sem ligação até a Central:`;
      modalPendentesLista.innerHTML = '';
      for (const predio of info.pendentes) {
        const li = document.createElement('li');
        li.textContent = `${predio.nome} (casa ${predio.x + 1}, ${predio.y + 1})`;
        modalPendentesLista.appendChild(li);
      }
      modalPendentes.hidden = false;
      return;
    }
    mostrarResultadoRapido();
  });

  btnPendentesVoltar.addEventListener('click', () => {
    modalPendentes.hidden = true;
  });

  btnPendentesContinuar.addEventListener('click', () => {
    modalPendentes.hidden = true;
    mostrarResultadoRapido();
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
