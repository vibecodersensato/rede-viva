import {
  armazenamentoDisponivel,
  carregarCidadeLivreLocal,
  carregarMontagensLocal,
  carregarPreferenciasLocal,
  carregarProgressoLocal,
  carregarUltimaFaseLocal,
  limparDadosRedeViva,
  salvarCidadeLivreLocal,
  salvarMontagemFase,
  salvarPreferenciasLocal,
  salvarProgressoLocal,
  salvarUltimaFaseLocal,
} from '../logic/armazenamento.js';
import { criarGerenciadorAudio } from '../logic/audio.js';
import { avaliarEstrelas } from '../logic/avaliacao.js';
import { carregarCreditos } from '../logic/creditos.js';
import {
  criarEstadoTentativas,
  deveExibirDica,
  gerarMensagemDica,
  registrarTentativa,
} from '../logic/dicas.js';
import {
  FASES,
  TOTAL_ESTRELAS_CAMPANHA,
  listarCriteriosEstrelas,
  obterIndiceFase,
  obterNumeroFase,
  obterProximaFaseId,
} from '../logic/fases.js';
import { carregarFichaConceito } from '../logic/fichas.js';
import {
  formatarResumoPorPredio,
  resumirGargalos,
} from '../logic/playback.js';
import {
  alternarModoProfessor,
  criarProgressoInicial,
  faseLiberada,
  obterRegistroFase,
  obterUltimaFaseLiberadaId,
  registrarResultadoFase,
  totalEstrelas,
} from '../logic/progresso.js';
import { criarPainelMapaFases } from './mapa-fases.js';

const ICONE_PAUSAR_SVG =
  '<svg width="14" height="14" viewBox="0 0 14 14" fill="currentColor"><rect x="2" y="2" width="3.5" height="10" rx="1"/><rect x="8.5" y="2" width="3.5" height="10" rx="1"/></svg>';
const ICONE_RETOMAR_HTML = '<span class="material-symbols-outlined" aria-hidden="true">play_arrow</span>';

export function iniciarHud() {
  const faseSubtitulo = document.getElementById('fase-subtitulo');
  const btnAbrirMapa = document.getElementById('btn-abrir-mapa');
  const btnAbrirCidadeLivre = document.getElementById('btn-abrir-cidade-livre');
  const toggleMovimentoReduzido = document.getElementById('toggle-movimento-reduzido');
  const btnAudioMudo = document.getElementById('btn-audio-mudo');
  const inputAudioVolume = document.getElementById('input-audio-volume');
  const botoesSomenteLivre = Array.from(document.querySelectorAll('[data-somente-livre="true"]'));
  const btnAbrirCreditos = document.getElementById('btn-abrir-creditos');
  const modalCreditos = document.getElementById('modal-creditos');
  const creditosLista = document.getElementById('creditos-lista');
  const creditosErro = document.getElementById('creditos-erro');
  const creditosErroTexto = document.getElementById('creditos-erro-texto');
  const btnCreditosFechar = document.getElementById('btn-creditos-fechar');
  const topoEstrelasBadge = document.getElementById('topo-estrelas-badge');
  const avisoArmazenamento = document.getElementById('aviso-armazenamento');
  const btnRecomecarProgresso = document.getElementById('btn-recomecar-progresso');
  const modalRecomecar = document.getElementById('modal-recomecar');
  const btnRecomecarCancelar = document.getElementById('btn-recomecar-cancelar');
  const btnRecomecarConfirmar = document.getElementById('btn-recomecar-confirmar');
  const cardObjetivo = document.getElementById('card-objetivo');
  const objetivoFaseNum = document.getElementById('objetivo-fase-num');
  const objetivoEstrelasAtuais = document.getElementById('objetivo-estrelas-atuais');
  const objetivoLista = document.getElementById('objetivo-lista');
  const objetivoNota = document.getElementById('objetivo-nota');
  const btnVerFicha = document.getElementById('btn-ver-ficha');
  const modalFicha = document.getElementById('modal-ficha');
  const fichaFaseTag = document.getElementById('ficha-fase-tag');
  const fichaTitulo = document.getElementById('ficha-titulo');
  const fichaConteudo = document.getElementById('ficha-conteudo');
  const fichaExplicacao = document.getElementById('ficha-explicacao');
  const fichaVidaRealTexto = document.getElementById('ficha-vida-real-texto');
  const fichaErro = document.getElementById('ficha-erro');
  const fichaErroTexto = document.getElementById('ficha-erro-texto');
  const btnFichaFechar = document.getElementById('btn-ficha-fechar');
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
  const resumoEstrelas = document.getElementById('resumo-estrelas');
  const resumoDica = document.getElementById('resumo-dica');
  const resumoTotais = document.getElementById('resumo-totais');
  const resumoGargalos = document.getElementById('resumo-gargalos');
  const resumoTabelaCorpo = document.getElementById('resumo-tabela-corpo');
  const btnResumoFicha = document.getElementById('btn-resumo-ficha');
  const btnResumoEditar = document.getElementById('btn-resumo-editar');
  const btnResumoRepetir = document.getElementById('btn-resumo-repetir');
  const btnResumoProxima = document.getElementById('btn-resumo-proxima');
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
  const storageOk = armazenamentoDisponivel();
  if (avisoArmazenamento) {
    avisoArmazenamento.hidden = storageOk;
  }

  let progresso = storageOk ? carregarProgressoLocal() : criarProgressoInicial();
  let montagensSalvas = storageOk ? carregarMontagensLocal() : {};
  let cidadeLivreSalva = storageOk ? carregarCidadeLivreLocal() : { predios: [], pecas: [], rompidos: [] };
  const sistemaPrefereReduzido =
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let preferencias = storageOk
    ? carregarPreferenciasLocal()
    : { volume: 0.7, mudo: false, movimentoReduzido: sistemaPrefereReduzido };

  function aplicarMovimentoReduzido(ativo) {
    preferencias = { ...preferencias, movimentoReduzido: Boolean(ativo) };
    document.body.classList.toggle('movimento-reduzido', preferencias.movimentoReduzido);
    if (toggleMovimentoReduzido) {
      toggleMovimentoReduzido.checked = preferencias.movimentoReduzido;
    }
    cenaAtual?.setMovimentoReduzido?.(preferencias.movimentoReduzido);
    if (storageOk) {
      salvarPreferenciasLocal(preferencias);
    }
  }
  aplicarMovimentoReduzido(preferencias.movimentoReduzido);

  const audio = criarGerenciadorAudio(preferencias);

  function atualizarControlesAudio() {
    const est = audio.getEstado();
    if (btnAudioMudo) {
      btnAudioMudo.textContent = est.mudo ? 'Silenciado' : 'Som ativo';
      btnAudioMudo.setAttribute('aria-pressed', String(est.mudo));
    }
    if (inputAudioVolume) {
      inputAudioVolume.value = String(Math.round(est.volume * 100));
    }
  }
  atualizarControlesAudio();

  const desbloquearAudioNoPrimeiroGesto = () => {
    audio.desbloquear();
    window.removeEventListener('pointerdown', desbloquearAudioNoPrimeiroGesto);
    window.removeEventListener('keydown', desbloquearAudioNoPrimeiroGesto);
  };
  window.addEventListener('pointerdown', desbloquearAudioNoPrimeiroGesto, { passive: true });
  window.addEventListener('keydown', desbloquearAudioNoPrimeiroGesto, { passive: true });
  let estadoTentativas = criarEstadoTentativas(FASES[0].id);
  let faseAtualId = FASES[0].id;
  let resultadoRegistradoChave = null;
  let restaurandoBoot = true;

  function abrirFichaConceito(idFase) {
    if (!modalFicha) return;
    const numero = obterNumeroFase(idFase);
    fichaFaseTag.textContent = numero ? `Ficha · Fase ${numero} de ${FASES.length}` : 'Ficha do conceito';
    const resposta = carregarFichaConceito(idFase);
    if (resposta.ok) {
      fichaTitulo.textContent = resposta.ficha.titulo;
      fichaExplicacao.textContent = resposta.ficha.explicacao;
      fichaVidaRealTexto.textContent = resposta.ficha.vidaReal;
      fichaConteudo.hidden = false;
      fichaErro.hidden = true;
    } else {
      fichaTitulo.textContent = 'Ficha indisponível';
      fichaConteudo.hidden = true;
      fichaErroTexto.textContent = resposta.mensagem;
      fichaErro.hidden = false;
    }
    modalFicha.hidden = false;
  }

  function textoEstrelas(qtd) {
    return `${'★'.repeat(qtd)}${'☆'.repeat(Math.max(0, 3 - qtd))}`;
  }

  function atualizarBadgeTopo() {
    if (topoEstrelasBadge) {
      topoEstrelasBadge.textContent = `${totalEstrelas(progresso)}/${TOTAL_ESTRELAS_CAMPANHA}`;
    }
  }

  function atualizarCardObjetivo(fase) {
    if (!cardObjetivo || !fase) return;
    const numero = obterNumeroFase(fase.id);
    if (!numero) {
      cardObjetivo.hidden = true;
      return;
    }

    cardObjetivo.hidden = false;
    const registro = obterRegistroFase(progresso, fase.id);
    objetivoFaseNum.textContent = `Fase ${numero} de ${FASES.length}`;
    objetivoEstrelasAtuais.textContent = textoEstrelas(registro.estrelas);
    objetivoEstrelasAtuais.setAttribute('aria-label', `${registro.estrelas} de 3 estrelas conquistadas nesta fase`);

    objetivoLista.innerHTML = '';
    for (const criterio of listarCriteriosEstrelas(fase)) {
      const li = document.createElement('li');
      const star = document.createElement('span');
      star.className = 'objetivo-estrela-num';
      star.setAttribute('aria-hidden', 'true');
      star.textContent = '★';
      const txt = document.createElement('span');
      txt.textContent = criterio.titulo;
      li.appendChild(star);
      li.appendChild(txt);
      objetivoLista.appendChild(li);
    }

    if (fase.caboRompidoAutomatico) {
      objetivoNota.hidden = false;
      objetivoNota.textContent = 'Teste especial: o trecho mais usado será rompido automaticamente.';
    } else {
      objetivoNota.hidden = true;
    }
  }

  const painelMapa = criarPainelMapaFases({
    onSelecionarFase(idFase) {
      painelMapa.fechar();
      const pecas = montagensSalvas[idFase]?.pecas ?? null;
      cenaAtual?.carregarMapa(idFase, pecas);
    },
    onAlternarModoProfessor(ativo) {
      progresso = alternarModoProfessor(progresso, ativo);
      if (!ativo) {
        const idxAtual = obterIndiceFase(faseAtualId);
        if (idxAtual >= 0 && !faseLiberada(progresso, idxAtual)) {
          const destino = obterUltimaFaseLiberadaId(progresso);
          cenaAtual?.carregarMapa(destino);
        }
      }
      painelMapa.atualizar(progresso, faseAtualId);
    },
  });

  function atualizarPainelResumo(resultado, fase, rede) {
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

    if (resumoEstrelas && fase && obterNumeroFase(fase.id)) {
      const avaliacao = avaliarEstrelas(fase, resultado, rede);
      const registroAntes = obterRegistroFase(progresso, fase.id);
      const chave = `${fase.id}:${avaliacao.estrelas}:${avaliacao.custoTotal}:${pct}`;
      if (resultadoRegistradoChave !== chave) {
        resultadoRegistradoChave = chave;
        progresso = registrarResultadoFase(progresso, fase.id, avaliacao, rede);
        if (storageOk) {
          salvarProgressoLocal(progresso);
        }
        estadoTentativas = registrarTentativa(estadoTentativas, fase.id, {
          objetivoCumprido: avaliacao.objetivoCumprido,
        });
        atualizarBadgeTopo();
        atualizarCardObjetivo(fase);
      }
      const registroDepois = obterRegistroFase(progresso, fase.id);

      if (resumoDica) {
        if (!avaliacao.objetivoCumprido && deveExibirDica(estadoTentativas)) {
          resumoDica.hidden = false;
          resumoDica.innerHTML = '';
          const iconeDica = document.createElement('span');
          iconeDica.className = 'material-symbols-outlined';
          iconeDica.setAttribute('aria-hidden', 'true');
          iconeDica.textContent = 'info';
          const wrapDica = document.createElement('div');
          wrapDica.className = 'resumo-dica-texto';
          const tituloDica = document.createElement('strong');
          tituloDica.textContent = `Dica (tentativa ${estadoTentativas.falhasSeguidas})`;
          const msgDica = document.createElement('span');
          msgDica.textContent = gerarMensagemDica(fase, resultado);
          wrapDica.appendChild(tituloDica);
          wrapDica.appendChild(msgDica);
          resumoDica.appendChild(iconeDica);
          resumoDica.appendChild(wrapDica);
        } else {
          resumoDica.hidden = true;
        }
      }

      if (btnResumoFicha) {
        btnResumoFicha.hidden = !avaliacao.objetivoCumprido;
      }

      resumoEstrelas.hidden = false;
      resumoEstrelas.innerHTML = '';

      const linha = document.createElement('div');
      linha.className = 'resumo-estrelas-linha';

      const icones = document.createElement('span');
      icones.className = 'resumo-estrelas-icones';
      for (let i = 1; i <= 3; i += 1) {
        const s = document.createElement('span');
        s.className = `resumo-estrela ${i <= avaliacao.estrelas ? 'cheia' : 'vazia'}`;
        s.setAttribute('aria-hidden', 'true');
        s.textContent = i <= avaliacao.estrelas ? '★' : '☆';
        icones.appendChild(s);
      }

      const rotulo = document.createElement('strong');
      rotulo.textContent = avaliacao.objetivoCumprido
        ? `${avaliacao.estrelas} de 3 estrelas`
        : 'Objetivo ainda não atingido';

      linha.appendChild(icones);
      linha.appendChild(rotulo);
      resumoEstrelas.appendChild(linha);

      const nota = document.createElement('span');
      nota.className = 'resumo-recorde-nota';
      if (registroAntes.estrelas > avaliacao.estrelas) {
        nota.textContent = `Seu recorde de ${registroDepois.estrelas} estrela(s) foi preservado.`;
      } else {
        nota.textContent = `Custo: ${avaliacao.custoTotal} moeda(s) · Recorde: ${registroDepois.estrelas}/3`;
      }
      resumoEstrelas.appendChild(nota);

      const proximaId = obterProximaFaseId(fase.id);
      if (btnResumoProxima) {
        btnResumoProxima.hidden = !(avaliacao.objetivoCumprido && proximaId);
        btnResumoProxima.dataset.proximaFaseId = proximaId ?? '';
      }
    } else if (resumoEstrelas) {
      resumoEstrelas.hidden = true;
      if (resumoDica) resumoDica.hidden = true;
      if (btnResumoFicha) btnResumoFicha.hidden = true;
      if (btnResumoProxima) btnResumoProxima.hidden = true;
    }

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

    const rompidosDetalhes = resultado.rompimento?.detalhes ?? [];
    if (rompidosDetalhes.length > 0) {
      const badgeRompido = document.createElement('div');
      badgeRompido.className = 'badge-rompido';
      const iconeRompido = document.createElement('span');
      iconeRompido.className = 'material-symbols-outlined';
      iconeRompido.setAttribute('aria-hidden', 'true');
      iconeRompido.textContent = 'block';
      const textoRompido = document.createElement('span');
      const principalRompido = rompidosDetalhes[0];
      const impacto =
        totalPerdidos > 0
          ? `${totalEntregues} entregue(s) e ${totalPerdidos} perdido(s).`
          : `Rota alternativa manteve ${totalEntregues} entregue(s).`;
      if (resultado.rompimento?.automatico) {
        textoRompido.textContent = `Cabo rompido automaticamente: ${principalRompido.nomeTipo} ${principalRompido.posTexto}. ${impacto}`;
      } else {
        textoRompido.textContent =
          rompidosDetalhes.length === 1
            ? `Cabo rompido manualmente: ${principalRompido.nomeTipo} ${principalRompido.posTexto}. ${impacto}`
            : `${rompidosDetalhes.length} cabos rompidos manualmente. ${impacto}`;
      }
      badgeRompido.appendChild(iconeRompido);
      badgeRompido.appendChild(textoRompido);
      resumoGargalos.appendChild(badgeRompido);
    }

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

  function atualizarControlesPlayback(playback, fase, rede) {
    if (!playback || playback.modo === 'inativo') {
      modoPlaybackAtual = 'inativo';
      resultadoRegistradoChave = null;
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
      atualizarPainelResumo(playback.resultado, fase, rede);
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
    scene.setMovimentoReduzido?.(preferencias.movimentoReduzido);

    scene.setCallbacks({
      onMapChange(fase) {
        resultadoFixado = false;
        resultadoRegistradoChave = null;
        faseAtualId = fase.id;
        estadoTentativas = criarEstadoTentativas(fase.id);
        const modoLivre = Boolean(fase.modoLivre);
        for (const btn of botoesSomenteLivre) {
          btn.hidden = !modoLivre;
        }
        if (storageOk && !restaurandoBoot && !modoLivre) {
          salvarUltimaFaseLocal(fase.id);
        }
        faseSubtitulo.textContent = fase.nome;
        saldoValor.textContent = modoLivre || !Number.isFinite(fase.orcamento) || fase.orcamento <= 0
          ? 'Livre'
          : String(fase.orcamento);
        atualizarBadgeTopo();
        if (modoLivre && cardObjetivo) {
          cardObjetivo.hidden = true;
        } else {
          atualizarCardObjetivo(fase);
        }
      },
      onFreeCityChange(dados) {
        cidadeLivreSalva = dados;
        if (storageOk) {
          salvarCidadeLivreLocal(dados);
        }
      },
      onNetworkChange(estadoRede) {
        if (storageOk && !restaurandoBoot && faseAtualId && faseAtualId !== 'cidade-livre') {
          montagensSalvas[faseAtualId] = {
            pecas: (estadoRede.pecas ?? []).map((p) => ({ ...p })),
          };
          salvarMontagemFase(faseAtualId, estadoRede.pecas ?? []);
        }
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
        if (!info.valida) {
          audio.tocarEfeito('erro');
        } else if (info.acao === 'remover') {
          audio.tocarEfeito('remover');
        } else if (info.acao === 'romper') {
          audio.tocarEfeito('romper');
        } else {
          audio.tocarEfeito('colocar');
        }
      },
      onPlaybackChange(playback, fase, rede) {
        atualizarControlesPlayback(playback, fase, rede);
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

    const ultimaId = storageOk ? carregarUltimaFaseLocal() : null;
    const idxUltima = ultimaId ? obterIndiceFase(ultimaId) : -1;
    const destinoBoot =
      idxUltima >= 0 && faseLiberada(progresso, idxUltima) ? ultimaId : FASES[0].id;
    const pecasBoot = montagensSalvas[destinoBoot]?.pecas ?? null;

    restaurandoBoot = false;
    cenaAtual.carregarMapa(destinoBoot, pecasBoot);
  }

  btnRecomecarProgresso?.addEventListener('click', () => {
    if (modalRecomecar) modalRecomecar.hidden = false;
  });

  btnRecomecarCancelar?.addEventListener('click', () => {
    if (modalRecomecar) modalRecomecar.hidden = true;
  });

  btnRecomecarConfirmar?.addEventListener('click', () => {
    if (modalRecomecar) modalRecomecar.hidden = true;
    limparDadosRedeViva();
    progresso = criarProgressoInicial();
    montagensSalvas = {};
    estadoTentativas = criarEstadoTentativas(FASES[0].id);
    painelMapa.fechar();
    cenaAtual?.carregarMapa(FASES[0].id, []);
    atualizarBadgeTopo();
  });

  function abrirCreditos() {
    if (!modalCreditos || !creditosLista) return;
    const resposta = carregarCreditos();
    creditosLista.innerHTML = '';
    if (resposta.ok) {
      if (creditosErro) creditosErro.hidden = true;
      for (const grupo of resposta.agrupados) {
        const secao = document.createElement('section');
        const titulo = document.createElement('h3');
        titulo.className = 'creditos-grupo-titulo';
        titulo.textContent = grupo.titulo;
        const ul = document.createElement('ul');
        ul.className = 'creditos-itens';
        for (const item of grupo.itens) {
          const li = document.createElement('li');
          li.className = 'creditos-item';
          const nome = document.createElement('strong');
          nome.textContent = item.nome;
          const meta = document.createElement('span');
          meta.className = 'creditos-item-meta';
          meta.textContent = `${item.autor} · ${item.licenca}`;
          li.appendChild(nome);
          li.appendChild(meta);
          ul.appendChild(li);
        }
        secao.appendChild(titulo);
        secao.appendChild(ul);
        creditosLista.appendChild(secao);
      }
    } else if (creditosErro && creditosErroTexto) {
      creditosErroTexto.textContent = resposta.mensagem;
      creditosErro.hidden = false;
    }
    modalCreditos.hidden = false;
  }

  btnAbrirCreditos?.addEventListener('click', () => {
    abrirCreditos();
  });

  btnCreditosFechar?.addEventListener('click', () => {
    if (modalCreditos) modalCreditos.hidden = true;
  });

  btnAbrirCidadeLivre?.addEventListener('click', () => {
    painelMapa.fechar();
    cenaAtual?.carregarCidadeLivre(cidadeLivreSalva, progresso);
  });

  toggleMovimentoReduzido?.addEventListener('change', (e) => {
    aplicarMovimentoReduzido(Boolean(e.target.checked));
  });

  btnAudioMudo?.addEventListener('click', () => {
    audio.desbloquear();
    const novoMudo = audio.alternarMudo();
    preferencias = { ...preferencias, mudo: novoMudo };
    atualizarControlesAudio();
    if (storageOk) {
      salvarPreferenciasLocal(preferencias);
    }
    if (!novoMudo) audio.tocarEfeito('colocar');
  });

  inputAudioVolume?.addEventListener('input', (e) => {
    audio.desbloquear();
    const novoVol = audio.definirVolume(Number(e.target.value) / 100);
    preferencias = { ...preferencias, volume: novoVol };
    atualizarControlesAudio();
    if (storageOk) {
      salvarPreferenciasLocal(preferencias);
    }
  });

  window.addEventListener('keydown', (e) => {
    if (!cenaAtual) return;
    const tag = e.target?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
    if (document.querySelector('.modal-backdrop:not([hidden])')) return;

    const tecla = e.key;
    if (tecla === 'ArrowUp' || tecla === 'w' || tecla === 'W') {
      e.preventDefault();
      cenaAtual.moverCursorTeclado(0, -1);
    } else if (tecla === 'ArrowDown' || tecla === 's' || tecla === 'S') {
      e.preventDefault();
      cenaAtual.moverCursorTeclado(0, 1);
    } else if (tecla === 'ArrowLeft' || tecla === 'a' || tecla === 'A') {
      e.preventDefault();
      cenaAtual.moverCursorTeclado(-1, 0);
    } else if (tecla === 'ArrowRight' || tecla === 'd' || tecla === 'D') {
      e.preventDefault();
      cenaAtual.moverCursorTeclado(1, 0);
    } else if ((tecla === 'Enter' || tecla === ' ') && tag !== 'BUTTON') {
      e.preventDefault();
      cenaAtual.confirmarCelulaDestacada();
    } else if (tecla === '1') {
      atualizarPecaAtiva('cabo-comum');
      cenaAtual.selecionarFerramenta('cabo-comum');
    } else if (tecla === '2') {
      atualizarPecaAtiva('fibra');
      cenaAtual.selecionarFerramenta('fibra');
    } else if (tecla === '3') {
      atualizarPecaAtiva('roteador');
      cenaAtual.selecionarFerramenta('roteador');
    } else if (tecla === '4') {
      atualizarPecaAtiva('antena');
      cenaAtual.selecionarFerramenta('antena');
    } else if (tecla === '5') {
      atualizarPecaAtiva('remover');
      cenaAtual.selecionarFerramenta('remover');
    } else if (tecla === 'l' || tecla === 'L') {
      if (cenaAtual.simulacaoAtiva()) cenaAtual.encerrarSimulacao();
      else btnLigar?.click();
    } else if (tecla === 'p' || tecla === 'P') {
      cenaAtual.alternarPausaSimulacao();
    } else if (tecla === 'v' || tecla === 'V') {
      cenaAtual.alternarVelocidadeSimulacao();
    } else if (tecla === 'z' || tecla === 'Z') {
      btnDesfazer?.click();
    } else if (tecla === 'y' || tecla === 'Y') {
      btnRefazer?.click();
    }
  });

  btnAbrirMapa?.addEventListener('click', () => {
    painelMapa.abrir(progresso, faseAtualId);
  });

  btnVerFicha?.addEventListener('click', () => {
    abrirFichaConceito(faseAtualId);
  });

  btnResumoFicha?.addEventListener('click', () => {
    abrirFichaConceito(faseAtualId);
  });

  btnFichaFechar?.addEventListener('click', () => {
    if (modalFicha) modalFicha.hidden = true;
  });

  btnResumoProxima?.addEventListener('click', () => {
    const proximaId = btnResumoProxima.dataset.proximaFaseId;
    if (!proximaId) return;
    resultadoFixado = false;
    cenaAtual?.carregarMapa(proximaId);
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
    resultadoRegistradoChave = null;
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
