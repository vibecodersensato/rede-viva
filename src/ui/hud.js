import {
  formatarResumoPorPredio,
  resumirGargalos,
} from '../logic/playback.js';

const ICONE_PAUSAR_SVG =
  '<svg width="14" height="14" viewBox="0 0 14 14" fill="currentColor"><rect x="2" y="2" width="3.5" height="10" rx="1"/><rect x="8.5" y="2" width="3.5" height="10" rx="1"/></svg>';
const ICONE_RETOMAR_HTML = '<span class="material-symbols-outlined" aria-hidden="true">play_arrow</span>';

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
  const barraSimulacao = document.getElementById('barra-simulacao');
  const batidaAtualEl = document.getElementById('batida-atual');
  const batidaTotalEl = document.getElementById('batida-total');
  const btnSimPausar = document.getElementById('btn-sim-pausar');
  const simPausarIcone = document.getElementById('sim-pausar-icone');
  const simPausarTexto = document.getElementById('sim-pausar-texto');
  const btnSimVelocidade = document.getElementById('btn-sim-velocidade');
  const simVelocidadeTexto = document.getElementById('sim-velocidade-texto');
  const btnSimEditar = document.getElementById('btn-sim-editar');
  const modalResumo = document.getElementById('modal-resumo');
  const resumoSubtitulo = document.getElementById('resumo-subtitulo');
  const resumoPercentual = document.getElementById('resumo-percentual');
  const resumoTotais = document.getElementById('resumo-totais');
  const resumoGargalos = document.getElementById('resumo-gargalos');
  const resumoTabelaCorpo = document.getElementById('resumo-tabela-corpo');
  const btnResumoEditar = document.getElementById('btn-resumo-editar');
  const btnResumoRepetir = document.getElementById('btn-resumo-repetir');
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
  let modoPlaybackAtual = 'inativo';

  function atualizarPainelResumo(resultado) {
    if (!resultado) {
      modalResumo.hidden = true;
      return;
    }

    const totalPedidos = resultado.totalPedidos ?? 0;
    const totalEntregues = resultado.totalEntregues ?? 0;
    const totalPerdidos = resultado.totalPerdidos ?? 0;
    const emEspera = resultado.emEsperaAoFinal ?? 0;
    const pct = resultado.percentual ?? 0;

    resumoPercentual.textContent = `${pct}%`;
    resumoPercentual.classList.toggle('bom', pct >= 100);
    resumoSubtitulo.textContent = `${totalEntregues} de ${totalPedidos} pacotes entregues`;

    resumoTotais.innerHTML = '';
    for (const [label, valor] of [
      ['Pedidos', totalPedidos],
      ['Entregues', totalEntregues],
      ['Perdidos', totalPerdidos],
      ['Em espera', emEspera],
    ]) {
      const chip = document.createElement('span');
      chip.className = 'resumo-chip';
      chip.textContent = `${label}: ${valor}`;
      resumoTotais.appendChild(chip);
    }

    const gargalos = resumirGargalos(resultado);
    resumoGargalos.innerHTML = '';
    if (gargalos.length > 0) {
      const badge = document.createElement('div');
      badge.className = 'badge-gargalo';
      const icone = document.createElement('span');
      icone.className = 'material-symbols-outlined';
      icone.setAttribute('aria-hidden', 'true');
      icone.textContent = 'warning';
      const texto = document.createElement('span');
      const principal = gargalos[0];
      texto.textContent =
        gargalos.length === 1
          ? `1 gargalo: ${principal.nomeTipo} ${principal.posTexto} (pico ${principal.picoUso}/${principal.capacidade}, ${principal.esperando} esperando)`
          : `${gargalos.length} gargalos detectados (maior fila em ${principal.nomeTipo} ${principal.posTexto}: ${principal.esperando} esperando)`;
      badge.appendChild(icone);
      badge.appendChild(texto);
      resumoGargalos.appendChild(badge);
    } else {
      const badge = document.createElement('div');
      badge.className = 'badge-ok';
      const icone = document.createElement('span');
      icone.className = 'material-symbols-outlined';
      icone.setAttribute('aria-hidden', 'true');
      icone.textContent = 'info';
      const texto = document.createElement('span');
      texto.textContent = 'Nenhum gargalo encontrado nas 30 batidas.';
      badge.appendChild(icone);
      badge.appendChild(texto);
      resumoGargalos.appendChild(badge);
    }

    resumoTabelaCorpo.innerHTML = '';
    for (const predio of formatarResumoPorPredio(resultado)) {
      const tr = document.createElement('tr');
      for (const valor of [
        predio.nome,
        predio.posTexto,
        String(predio.pedidos),
        String(predio.entregues),
        String(predio.perdidos),
        `${predio.porcentagem}%`,
      ]) {
        const td = document.createElement('td');
        td.textContent = valor;
        tr.appendChild(td);
      }
      resumoTabelaCorpo.appendChild(tr);
    }

    modalResumo.hidden = false;
  }

  function atualizarControlesPlayback(playback) {
    if (!playback || playback.modo === 'inativo') {
      modoPlaybackAtual = 'inativo';
      barraSimulacao.hidden = true;
      modalResumo.hidden = true;
      cardFeedback.hidden = false;
      btnLigar.disabled = false;
      return;
    }

    modoPlaybackAtual = playback.modo;
    barraSimulacao.hidden = false;
    batidaAtualEl.textContent = String(playback.batidaAtual);
    batidaTotalEl.textContent = String(playback.totalBatidas);
    simVelocidadeTexto.textContent = `${playback.velocidade}×`;
    btnLigar.disabled = playback.modo === 'rodando' || playback.modo === 'pausado';

    if (playback.modo === 'pausado') {
      simPausarIcone.innerHTML = ICONE_RETOMAR_HTML;
      simPausarTexto.textContent = 'Retomar';
      btnSimPausar.disabled = false;
    } else if (playback.modo === 'concluido') {
      simPausarIcone.innerHTML = ICONE_PAUSAR_SVG;
      simPausarTexto.textContent = 'Pausar';
      btnSimPausar.disabled = true;
    } else {
      simPausarIcone.innerHTML = ICONE_PAUSAR_SVG;
      simPausarTexto.textContent = 'Pausar';
      btnSimPausar.disabled = false;
    }

    if (playback.modo === 'concluido' && playback.resumoAberto) {
      cardFeedback.hidden = true;
      atualizarPainelResumo(playback.resultado);
    } else {
      cardFeedback.hidden = false;
      modalResumo.hidden = true;
    }
  }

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
        if (modoPlaybackAtual === 'rodando' || modoPlaybackAtual === 'pausado') return;
        atualizarFeedback(info, false);
      },
      onCellConfirm(info) {
        atualizarFeedback(info, true);
      },
      onPlaybackChange(playback) {
        atualizarControlesPlayback(playback);
      },
      onEditBlockedDuringPlayback() {
        resultadoFixado = true;
        cardFeedback.classList.remove('estado-valido', 'estado-invalido');
        cardFeedback.classList.add('estado-aviso');
        feedbackIcone.textContent = 'warning';
        feedbackTitulo.textContent = 'Simulação em andamento';
        feedbackDetalhe.textContent =
          'Clique em "Editar rede" na barra acima para alterar as peças e o orçamento.';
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

  function iniciarTesteAnimado() {
    if (!cenaAtual) return;
    resultadoFixado = true;
    cardFeedback.classList.remove('estado-invalido', 'estado-aviso');
    cardFeedback.classList.add('estado-valido');
    feedbackIcone.textContent = 'play_arrow';
    feedbackTitulo.textContent = 'Simulação em andamento';
    feedbackDetalhe.textContent =
      'Acompanhe os pacotes nas 30 batidas. Use Pausar, 1×/2× ou Editar rede na barra acima.';
    cenaAtual.iniciarSimulacao();
  }

  btnSimPausar.addEventListener('click', () => {
    cenaAtual?.alternarPausaSimulacao();
  });

  btnSimVelocidade.addEventListener('click', () => {
    cenaAtual?.alternarVelocidadeSimulacao();
  });

  btnSimEditar.addEventListener('click', () => {
    resultadoFixado = false;
    cenaAtual?.encerrarSimulacao();
    atualizarFeedback(null, false);
  });

  btnResumoEditar.addEventListener('click', () => {
    resultadoFixado = false;
    cenaAtual?.encerrarSimulacao();
    atualizarFeedback(null, false);
  });

  btnResumoRepetir.addEventListener('click', () => {
    iniciarTesteAnimado();
  });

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
    iniciarTesteAnimado();
  });

  btnPendentesVoltar.addEventListener('click', () => {
    modalPendentes.hidden = true;
  });

  btnPendentesContinuar.addEventListener('click', () => {
    modalPendentes.hidden = true;
    iniciarTesteAnimado();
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
