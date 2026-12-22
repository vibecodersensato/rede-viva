# Rede Viva

Um jogo educativo gratuito em visão isométrica para ajudar alunos, curiosos iniciantes e professores a entenderem por que uma rede fica lenta ou cai, sem jargões técnicos nem diagramas parados. Monte a rede com calma, ligue e observe os pacotes circulando para aprender na prática sobre gargalo, prioridade, rota alternativa e cabo rompido.

## Para quem é

- **Curioso iniciante:** entende visualmente o que faz a internet ficar rápida, lenta ou cair, sem exigir conhecimento prévio.
- **Jogador que busca as 3 estrelas:** encontra a rede mais econômica e resistente para cada desafio.
- **Professor em aula:** demonstra gargalos, prioridade e rotas alternativas abrindo diretamente qualquer fase.
- **Autor de fases novas:** cria e valida novos desafios dentro das regras do jogo.

## Tecnologias

- **Phaser 4** (mapa isométrico, sprites e áudio, sem física pronta)
- **JavaScript (ES Modules)**
- **Vite** (desenvolvimento e build) e **Vitest** (testes automatizados)
- **GitHub Pages** com **GitHub Actions** (hospedagem e publicação estática gratuita)

## Estado atual

**Versão atual:** `1.0.0` (2026-12-22)

- Efeitos sonoros leves sintetizados no navegador (liberados após o primeiro toque ou tecla), com controles de volume e silenciar salvos localmente.
- Modo **Cidade livre** (20×20), liberado após a fase 6 (antena após a fase 7, ou pelo **Modo professor**), sem limite de moedas nem estrelas, com prédios editáveis e rompimento/restauração manual de cabos com destaque visual imediato.
- Operação completa pelo teclado (setas/WASD, `Enter`/`Espaço`, `1`–`5`, `L`, `P`, `V`, `Z`/`Y`) e preferência **Movimento reduzido** salva localmente.
- Seção de **Créditos e licenças** acessível pelo rodapé do **Mapa de fases**, com validação automática de todos os recursos.
- Teste de cabo rompido automático e manual com indicador duplo (cor, ícone **X** e rótulo **ROMPIDO**) e resumo de impacto.
- Persistência local no navegador (progresso, estrelas, melhores redes, última fase e montagem em andamento, cidade livre e preferências) com versionamento, aviso se o armazenamento estiver bloqueado e botão **Recomeçar progresso** com confirmação.
- Dica automática após 3 falhas seguidas na mesma fase e 12 fichas curtas de conceito com explicação simples e nota **Na vida real** (reabríveis a qualquer momento e protegidas contra falhas de leitura sem perda de progresso).
- Campanha jogável de 12 fases progressivas com até 3 estrelas por fase (máximo de 36), **Mapa de fases** com desbloqueio sequencial, critérios visíveis antes de ligar, preservação do maior recorde e **Modo professor** discreto para liberar qualquer fase em aula sem alterar o progresso real.
- Execução animada da simulação em 30 batidas com pacotes circulando da central aos prédios, controles de pausa/retomada e duas velocidades (1× e 2×), bloqueio de edição com aviso durante o teste, destaque visual de gargalos (cor, triângulo de alerta e contagem passando/esperando) mantido ao final e painel de resumo total e por prédio.
- Controles de edição com desfazer, refazer e limpar tudo (com confirmação), painel em tempo real de saldo, gasto e prédios pendentes e aviso de prédios desconectados antes de ligar.
- Construção e remoção de cabo comum (1 moeda), fibra (3 moedas), roteador (5 moedas) e antena (8 moedas) com débito/devolução de moedas, toggle ao clicar na mesma peça, botão dedicado **Remover** e avisos visuais para antena sem cabo e encontro de 3 ou mais caminhos sem roteador.
- Base isométrica em Phaser 4 com visão de ângulo único (64×32), ordenação de profundidade, zoom inteiro (1×, 2×, 3×), arraste com limites, layout responsivo para celular em pé e destaque/validação de casa antes de confirmar.
- Identidade visual local (logo, fontes e ícones sem dependência de internet) com suporte automático a tema claro e escuro.
- Núcleo de simulação determinística de 30 batidas (capacidade, fila, perda, prioridade hospital > escola > casa e cabo rompido).
- Grafo de rede com regra de roteador obrigatório para 3 ou mais conexões e alcance de antena.
- Cálculo de custo, avaliação das 3 estrelas e verificador automático de fases com testes automatizados e publicação configurada para o GitHub Pages.

## Comandos

Execute dentro da pasta do código:

| Ação | Comando |
|---|---|
| Instalar dependências | `npm install` |
| Rodar em desenvolvimento | `npm run dev` |
| Gerar build | `npm run build` |
| Executar testes | `npx vitest run` |
| Verificar código (lint) | `npx eslint .` |
| Verificar atualizações | `npm outdated` |
| Auditoria de segurança | `npm audit` |

## Este projeto foi criado com Urdume

<a href="https://github.com/gustavoguanabara/urdume"><picture><source media="(prefers-color-scheme: dark)" srcset="urdume/imgs/urdume-flat-light.png"><img src="urdume/imgs/urdume-flat-dark.png" width="80" align="left" alt="Símbolo do Urdume"></picture></a>

Este projeto foi especificado e construído com o **Urdume**, uma estrutura para criar software conversando com agentes de IA, com a especificação antes do código. O Urdume foi criado pelo professor Gustavo Guanabara, do Curso em Vídeo. [Conheça o Urdume](https://github.com/gustavoguanabara/urdume).

<br clear="left">
