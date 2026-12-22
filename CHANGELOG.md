# Registro de alterações

Todas as mudanças relevantes deste projeto são documentadas neste arquivo.

## [1.0.0] - 2026-12-22

### Adicionado

- Efeitos sonoros leves sintetizados no próprio navegador (sem arquivos pesados externos), liberados somente após o primeiro toque ou tecla, com controles de **Volume** e **Silenciar** salvos localmente e creditados na seção de créditos.
- Modo **Cidade livre** (20×20), liberado ao vencer a fase 6 (ou pelo **Modo professor**), sem limite de moedas, objetivo ou estrelas, permitindo posicionar e remover prédios (casa, escola e hospital), usar as peças já aprendidas (liberando antena após a fase 7) e romper ou restaurar cabos manualmente com destaque visual imediato durante a edição.
- Operação completa pelo teclado (setas/WASD para navegar, `Enter`/`Espaço` para confirmar, `1`–`5` para trocar peça, `L` para ligar/encerrar, `P` para pausar, `V` para velocidade, `Z`/`Y` para desfazer/refazer), sem conflitar com modais ou campos de entrada.
- Preferência **Movimento reduzido** (respeitando também a configuração do aparelho e salva localmente), simplificando o deslocamento dos pacotes e transições sem perder os alertas e números de gargalo e entrega.
- Seção de **Créditos e licenças** acessível pelo rodapé do **Mapa de fases**, listando recursos visuais, tipografia, ícones e áudio com autor e licença, acompanhada de validação automática.
- Teste de cabo rompido automático (fases com redundância, como a fase 10) e manual (cidade livre), com marcador visual duplo (cor de alerta, emblema **X** e rótulo **ROMPIDO**) e aviso de impacto no resumo final (desvio pela rota alternativa ou perdas).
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

### Corrigido

- Ordenação isométrica de cabos e peças em relação aos prédios: cabos passando por trás de um prédio agora ficam corretamente ocultos pelo volume dele.
