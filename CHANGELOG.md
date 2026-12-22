# Registro de alterações

Todas as mudanças relevantes deste projeto são documentadas neste arquivo.

## [Não lançado]

### Adicionado

- Persistência local no navegador com chaves versionadas (`rede-viva:`): salva e restaura automaticamente fases vencidas, estrelas, melhores redes, última fase e montagem em andamento, estrutura da cidade livre e preferências, com recuperação segura de dados antigos/corrompidos, aviso caso o armazenamento esteja indisponível e opção **Recomeçar progresso** com confirmação que apaga apenas as chaves do próprio jogo.
- Dica automática exibida a partir da 3ª tentativa seguida sem cumprir o objetivo na mesma fase (apontando prédio sem entrega, gargalo ou orientação da fase) e zerada ao vencer ou trocar de fase.
- Fichas curtas de conceito para todas as 12 fases, com explicação simples sem jargões e nota comparativa **Na vida real**, podendo ser abertas ao vencer ou reabertas a qualquer momento, com aviso seguro em caso de falha de leitura sem perder progresso.
- Campanha completa de 12 fases progressivas (primeira ligação, curvas e distância, roteador, gargalo, fibra óptica, orçamento apertado, antena além do rio, antena cheia, rota alternativa, cabo rompido automático, prioridade do hospital e cidade inteira) com até 3 estrelas por fase (total de 36), exibição de objetivo e critérios antes de ligar, preservação do maior recorde de estrelas/melhor rede e botão **Próxima fase** após vencer.
- Tela **Mapa de fases** com as 12 fases em ordem, total de estrelas (`0 / 36`), desbloqueio sequencial e alternância discreta **Modo professor** no rodapé (que libera todas as fases na sessão sem alterar o progresso real e retorna à última fase liberada ao desativar).
- Execução animada da simulação em 30 batidas com controles de pausa, retomada, velocidade (1× e 2×) e retorno à edição, bloqueio de edição no mapa com aviso durante o teste, sinalização visual de gargalos (cor laranja, ícone de alerta e contagem de pacotes passando/esperando) mantida no resumo final e painel com totais e tabela detalhada por prédio.
- Controles de desfazer, refazer e limpar toda a montagem (com confirmação acessível), indicadores em tempo real de saldo, gasto e prédios pendentes, aviso listando prédios desconectados antes de ligar a rede e resumo rápido da simulação em 30 batidas.
- Construção e edição de peças de rede (cabo comum, fibra, roteador e antena) com conexões visuais ortogonais, controle de orçamento em tempo real, aviso exato de moedas faltando, remoção por botão dedicado ou clique repetido (toggle) e avisos visuais/textuais para antena sem cabo e encontro de 3 ou mais caminhos sem roteador.
- Base isométrica em Phaser 4 (losango 64×32) com ordenação de profundidade, texturas pixel-art de terrenos e prédios, seletor de prévia de mapas (`fase-01`, `fase-02`, `fase-03` e `20×20`), zoom inteiro (`1×`, `2×`, `3×`), arraste com limites (mouse e toque) e botão de centralizar.
- Destaque visual e validação de casa antes de confirmar (com segundo indicador visual e mensagem clara sem descontar moedas) e confirmação em 2 toques no celular.
- Interface HTML/CSS responsiva (barra de peças abaixo do mapa no celular em pé), tema claro/escuro automático e carregamento local de logo, fontes e ícones.
- Estrutura inicial do projeto com Vite, Vitest, ESLint e workflow de publicação para o GitHub Pages.
- Núcleo de simulação determinística de 30 batidas com roteamento por caminho mais curto, filas com limite de espera de 5 batidas, capacidade por trecho/antena, prioridade hospital > escola > casa e suporte a cabo rompido.
- Montagem do grafo de rede com regra de roteador para 3 ou mais saídas e alcance em cruz da antena.
- Cálculo de custo em moedas, avaliação das 3 estrelas e verificador automático de fases com fases-modelo e suíte de testes automatizados.
