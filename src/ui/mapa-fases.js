import { cidadeLivreLiberada } from '../logic/cidade-livre.js';
import {
  FASES,
  TOTAL_ESTRELAS_CAMPANHA,
  descreverCondicaoEspecial,
} from '../logic/fases.js';
import {
  faseLiberada,
  obterRegistroFase,
  totalEstrelas,
} from '../logic/progresso.js';

const SVG_CADEADO =
  '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>';

function criarEstrelasHtml(quantidade) {
  let html = '';
  for (let i = 1; i <= 3; i += 1) {
    const cheia = i <= quantidade;
    html += `<span class="mapa-estrela ${cheia ? 'cheia' : 'vazia'}" aria-hidden="true">${cheia ? '★' : '☆'}</span>`;
  }
  return html;
}

export function criarPainelMapaFases({
  onSelecionarFase,
  onAlternarModoProfessor,
  onFechar,
}) {
  const backdrop = document.getElementById('modal-mapa-fases');
  const totalEl = document.getElementById('mapa-estrelas-total');
  const gradeEl = document.getElementById('mapa-fases-grade');
  const btnFechar = document.getElementById('btn-mapa-fechar');
  const toggleProfessor = document.getElementById('toggle-modo-professor');
  const avisoProfessor = document.getElementById('mapa-professor-aviso');
  const btnCidadeLivre = document.getElementById('btn-abrir-cidade-livre');

  function atualizar(progresso, faseAtualId) {
    if (!backdrop || !gradeEl || !totalEl) return;

    const soma = totalEstrelas(progresso);
    totalEl.textContent = `${soma} / ${TOTAL_ESTRELAS_CAMPANHA}`;

    const modoProfessor = Boolean(progresso?.modoProfessor);
    if (toggleProfessor) {
      toggleProfessor.checked = modoProfessor;
    }
    if (avisoProfessor) {
      avisoProfessor.hidden = !modoProfessor;
    }

    if (btnCidadeLivre) {
      const livre = cidadeLivreLiberada(progresso);
      btnCidadeLivre.disabled = !livre;
      btnCidadeLivre.textContent = livre
        ? 'Cidade livre (20×20)'
        : 'Cidade livre (vence a fase 6)';
    }

    gradeEl.innerHTML = '';
    FASES.forEach((fase, index) => {
      const numero = index + 1;
      const liberada = faseLiberada(progresso, index);
      const registro = obterRegistroFase(progresso, fase.id);
      const atual = fase.id === faseAtualId;

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'fase-card';
      if (atual) btn.classList.add('atual');
      if (registro.vencida) btn.classList.add('vencida');
      if (!liberada) btn.classList.add('bloqueada');
      btn.disabled = !liberada;
      btn.dataset.faseId = fase.id;

      const estrelasLabel = registro.vencida
        ? `${registro.estrelas} de 3 estrelas`
        : liberada
          ? 'Fase liberada'
          : `Bloqueada: vença a fase ${numero - 1}`;

      btn.setAttribute('aria-label', `Fase ${numero}: ${fase.nome}. ${estrelasLabel}.`);

      const topo = document.createElement('div');
      topo.className = 'fase-card-topo';

      const numSpan = document.createElement('span');
      numSpan.className = 'fase-numero';
      numSpan.textContent = String(numero).padStart(2, '0');
      topo.appendChild(numSpan);

      if (liberada) {
        const estrelasWrap = document.createElement('span');
        estrelasWrap.className = 'fase-card-estrelas';
        estrelasWrap.innerHTML = criarEstrelasHtml(registro.estrelas);
        topo.appendChild(estrelasWrap);
      } else {
        const lockWrap = document.createElement('span');
        lockWrap.className = 'fase-card-cadeado';
        lockWrap.innerHTML = SVG_CADEADO;
        topo.appendChild(lockWrap);
      }

      const titulo = document.createElement('strong');
      titulo.className = 'fase-card-titulo';
      titulo.textContent = fase.nome;

      const sub = document.createElement('span');
      sub.className = 'fase-card-sub';
      sub.textContent = liberada
        ? descreverCondicaoEspecial(fase.estrelas?.especial)
        : `Vença a fase ${numero - 1}`;

      btn.appendChild(topo);
      btn.appendChild(titulo);
      btn.appendChild(sub);

      if (liberada) {
        btn.addEventListener('click', () => {
          onSelecionarFase?.(fase.id);
        });
      }

      gradeEl.appendChild(btn);
    });
  }

  function abrir(progresso, faseAtualId) {
    if (!backdrop) return;
    atualizar(progresso, faseAtualId);
    backdrop.hidden = false;
  }

  function fechar() {
    if (!backdrop) return;
    backdrop.hidden = true;
    onFechar?.();
  }

  btnFechar?.addEventListener('click', fechar);

  toggleProfessor?.addEventListener('change', (event) => {
    onAlternarModoProfessor?.(Boolean(event.target.checked));
  });

  return { abrir, fechar, atualizar };
}
