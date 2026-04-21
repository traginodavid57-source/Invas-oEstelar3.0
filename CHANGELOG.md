🛰️ Changelog: Invasão Estelar v4.2

## [4.5.0] - Layout Ajustado e Social Integrado
### Alterado
- **HomeScreen (Menu)**: O botão de engrenagem flutuante no topo esquerdo foi removido para evitar sobreposição com o perfil.
- **Menu de Botões**: Integrado o novo botão "Social" diretamente na grade principal (Loja, Perfil, Ranking, Social), substituindo o marcador de versão futura.
- **Central Social**: O botão Social agora abre o modal flutuante da Central Social, permitindo gerenciamento rápido de amigos e convites.

### Melhorado
- **Cabeçalho de Perfil**: Agora totalmente limpo e isolado no topo esquerdo, garantindo visibilidade total das estatísticas do piloto.
- **Navegação**: Ajustes finais nos tamanhos e bordas dos botões do menu para uma interface 100% consistente.

## [4.4.0] - Reestruturação Social
### Alterado
- **Engrenagem de Ajustes**: Realocada do canto superior esquerdo para o superior direito para melhor equilíbrio visual.
- **Fluxo Social**: Removida a seção de amigos do Perfil. Centralizada agora em um novo Modal "Central Social".

### Adicionado
- **Central Social**: Novo modal flutuante com acesso rápido ao seu ID (UID), cópia com um clique, campo para adicionar novos pilotos e lista de amigos com convite rápido.
- **Design de Recompensa**: Refinamento final nas cartas de bônus pós-Boss para garantir que não sobreponham o status da missão.

## [4.3.0] - Refinamento de Design e Fluxo de Partida
### Adicionado
- **Janela de Seleção de Modo**: Agora o jogador escolhe entre "Solo" ou "Co-op" antes de iniciar qualquer módulo.
- **Convites Multiplayer**: Sistema de convites via UID integrado diretamente na seleção de modo.
- **Decisão Pós-Vitória**: Adicionada opção de continuar ou sair após a escolha de bônus na fase.

### Melhorado
- **Interface HomeScreen**: Botão social redimensionado para um círculo discreto e reintrodução do cabeçalho de perfil sincronizado.
- **Modal de Vitória**: Cards de bônus redimensionados para melhor legibilidade do progresso da fase.
- **Estilo Visual**: Adicionada transparência adaptativa ao botão social e refinamento de margens em modais.

## [4.2.0] - Aliança Estelar: Multiplayer Cooperativo e Fases
### Adicionado
- **Multiplayer Cooperativo**: Sincronização em tempo real de naves aliadas via Firestore.
- **Sistema de Ressurreição**: Mecânica de renascimento onde o aliado coleta um item ❤️ para trazer o amigo de volta.
- **Progressão por Fases**: Sistema de ondas que culminam em vitórias de fase com escolha de cartas de bônus.
- **Cartas de Recompensa**: Escolha entre bônus de Ataque (Cadência), Defesa (Escudo) ou Sorte (Dobro de Moedas).
- **Novos Módulos de Jogo**: 
  - **Chuva de Ouro**: Foco total em coleta de recursos por 45 segundos.
  - **Sobrevivência Extrema**: Gameplay focado em esquiva com taxa de meteoros crescente e sem tiros.
- **Central Social Flutuante**: Acesso rápido à lista de amizades e convites diretamente da tela inicial.

### Corrigido
- **Interface Limpa**: Remoção definitiva de cabeçalhos redundantes e unificação das etiquetas em Português-BR.
- **Balanceamento de Fase**: Dificuldade agora escala dinamicamente com o número da fase alcançada.

## [3.5.0] - Expansão Social e Combate
### Adicionado
- **Expansão Social**: Sistema de Amigos via UID. Adicione pilotos à sua lista galáctica para convidar para missões.
- **Batalha contra o Chefe**: Novo modo de jogo onde você enfrenta o "Meteoro Titã" após sobreviver por 30 segundos.
- **Sistema de Presentes Estelares**: Agora é possível enviar moedas com mensagens personalizadas para amigos.
- **Alertas em Tempo Real**: Notificações visuais imediatas ao receber recursos de outros jogadores.
- **Módulo de Seleção de Missão**: Nova interface para escolher entre Modo Clássico e Batalha contra o Chefe.

### Corrigido
- **Interface Limpa**: Removida a renderização duplicada do cabeçalho de perfil na tela inicial.
- **Sincronização**: Otimização nos ouvintes em tempo real do Firebase para balanceamento de moedas.

## [3.0.0] - A Grande Atualização Visual e de Sistemas (v3.0 Final - Edição Estelar)

🛡️ Jogabilidade e Dificuldade
- Dificuldade por Etapas: Velocidade dos meteoros agora aumenta apenas a cada 200 pontos, tornando o início mais equilibrado.
- Upgrades Reais (Lvl 15): 5 novas categorias de melhorias (Velocidade de Disparo, Cadência, Escudo, Multiplicador e Vidas) com limite de nível 15 e economia balanceada (máximo 80k moedas por item).

👤 Perfil e Identidade
- Unificação de Avatar: O avatar (emoji ou foto) agora é exibido consistentemente na Tela Inicial, HUD e Ranking.
- Galeria Estelar Expandida: Novos emojis (🚀, 🛸, 👾, 🤖, 🪐) disponíveis e sincronização real-time total.
- Identificação Facilitada: Exibição do UID no perfil com botão de cópia rápida.

🛡️ Defesa e Efeitos (GameCanvas)
- Dificuldade Escalonada: Aceleração de meteoros fixada em etapas de 200 pontos para melhor equilíbrio.

⚙️ Sistemas e Correções
- Correção de bug nos Power-Ups: IDs internos sincronizados entre Store e Loja (velocidadeTiro, cadenciaTiro, duracaoEscudo, multiplicador e vidasExtras).
- Inicialização Robusta: Todos os 5 itens de upgrade agora inicializam corretamente em novas contas.
- Progressão de Dificuldade: Ajuste final na aceleração escalonada (marco de 200 pontos).
- Estabilidade: Correção de erros de atualização de estado (React) e centralização da tela de carregamento.
