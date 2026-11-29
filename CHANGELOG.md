# 🎖️ INVASÃO ESTELAR - v8.3 (LEGACY TABLET SUPPORT)
- Otimização de renderização e compatibilidade de texturas para navegadores e engines antigas (Android 4.4.4 / Chrome desatualizado).
- Ajuste de layout responsivo e posicionamento de controles para telas de tablet.
- Implementação de fallbacks visuais de segurança para evitar telas invisíveis ou sem textura.

---

# 🎖️ INVASÃO ESTELAR - v8.2 (UI REFINEMENT & STATS FIX)
- Título de patente posicionado ao lado do nome especificamente na aba de Perfil.
- Menu Inicial preservado conforme o design original solicitado.
- Varredura completa para remoção de valores 'hardcoded' de moedas e abates.
- Implementação de incrementos nativos do Firestore para estatísticas de combate.

---

# 🎖️ INVASÃO ESTELAR - v8.2 (REBOUT & LOGIN REPAIR)
- Corrigido erro crítico 'recoveryEmail is not defined' que impedia o acesso às contas.
- Implementada proteção contra campos nulos no carregamento do perfil.
- Estabilizado o fluxo de sincronização inicial com blocos try/catch.

---

# 🎖️ INVASÃO ESTELAR - v8.2 (SOCIAL EXPANSION & ROOM CLEANUP)
- Implementada auto-exclusão de salas vazias no Multiplayer.
- Corrigido suporte a fotos de perfil personalizadas em lobbies.
- Adicionado Modal de Status Social para espiar estatísticas de amigos.
- Títulos de Patente e Selo de Veterano (100+ partidas) integrados ao nome.
- Resolvidos bugs de persistência de e-mail e contagem de abates.

---

# 🎖️ INVASÃO ESTELAR - v8.1 (SECURE LOGOUT FLOW)
- Implementada desconexão obrigatória de listeners (Chat, Clima, Perfil) no evento de logout.
- Adicionada verificação de nulidade (if !user) nos callbacks de snapshot para evitar erros de permissão pós-sessão.
- Estabilização do fluxo de limpeza de estado global no Zustand.

---

# 🎖️ INVASÃO ESTELAR - v8.1 (FIREBASE SECURITY & CLEANUP)
- Corrigido erro de permissão negada após exclusão de conta.
- Implementada limpeza automática de listeners ativos para documentos inexistentes.
- Reforçada a estabilidade do fluxo de autenticação e carregamento de perfil.

---

# 🎖️ INVASÃO ESTELAR - v8.1 (GIFT DEFINITION FIX)
- Resolvido erro crítico de ReferenceError (gift is not defined).
- Implementado estado dinâmico para recebimento de presentes em tempo real.
- Estabilização do componente GlobalHUD e preservação do layout clássico.

---

# 🎖️ INVASÃO ESTELAR - v8.1 (ADMIN GIFTING & REAL-TIME NOTIFICATIONS)
- Restaurado feedback visual de envio para o Administrador no Painel de Admin.
- Implementado sistema de notificações "Você Recebeu" em tempo real para os jogadores (Pop-up dourado).
- Refinada a interface de doação (Moedas com input limpo e Níveis de Upgrade manuais).
- Design clássico preservado (Menu Principal e Botões Ovais).
- Sincronização total de variáveis dinâmicas via `GAME_CONFIG`.

---

# 🎖️ INVASÃO ESTELAR - v8.1 (ADMIN PRECISION TOOLS)
- Simplificada interface de doação de moedas no Painel de Admin.
- Implementada seleção manual de nível para doação de Upgrades.
- Garantida a persistência do design clássico e variáveis dinâmicas via `GAME_CONFIG`.

---

# 🎖️ INVASÃO ESTELAR - v8.1 (REWARD MANAGER & DYNAMIC CONFIG)
Data: 10 de Maio de 2026

## 🛠️ REFORMA DE LÓGICA E ADMINISTRAÇÃO:
- **Reward Manager:** Nova seção no Painel de Admin para concessão direta de itens (Naves, Armas, Drones, Upgrades, Skins, Consumíveis e Moedas) com busca de usuários por E-mail ou ID.
- **Instant Rewards:** Sincronização via Firestore que garante que o usuário receba a doação instantaneamente sem relogar.
- **Redeem Centric:** Funcionalidade de 'Código de Resgate' movida exclusivamente para o Modal de Ajustes, mantendo o menu principal fiel ao design clássico.
- **Admin Command Center:** Controles de clima global (Nebulosa, Tempestade, etc.) unificados no `AdminPanel`.
- **Dynamic Scoring (GAME_CONFIG):** Todos os valores de pontuação e moedas agora são geridos via `GAME_CONFIG` no `GameCanvas`.
- **Logic Stabilization:** Repadronização de `coins` para `balance` e tratamento de `null profile` em componentes de UI.

---

# 🎖️ INVASÃO ESTELAR - v8.0 (ACHIEVEMENT PERSISTENCE FIX)
Data: 07 de Maio de 2026

## 🏆 CONQUISTAS:
- **Persistence Fix:** Corrigida falha no salvamento da conquista 'Veterano da Nebulosa' no Firestore.
- **Write Confirmation:** Implementada chamada direta ao `unlockAchievement` com confirmação de estado.
- **Sync de IDs:** Sincronizado o ID `VETERANO_NEBULOSA` entre o motor do jogo, store e interface do perfil.
- **Retroactive Sync:** Adicionada verificação retroativa para garantir que pilotos que já atingiram a pontuação necessária recebam suas medalhas.

---

# 🎖️ INVASÃO ESTELAR - v8.0 (AUDIO ARCHITECTURE SCAN)
Data: 07 de Maio de 2026

## 🛠️ ARQUITETURA DE SOM:
- **Audio Deep Scan:** Realizada varredura completa no sistema de som para corrigir o autoplay do menu.
- **Sincronização de Perfil:** Corrigida a sincronização entre o carregamento do perfil e o início da trilha sonora com fallbacks seguros.
- **Unlock de Interação:** Garantido o desbloqueio do áudio na primeira interação do usuário (clique/toque) com a interface global.
- **Guarda de Transição:** Implementada trava `isPlayingBgm` para evitar gagueira (stutter) durante trocas rápidas de tela.

---

# 🎖️ INVASÃO ESTELAR - v8.0 (AUDIO RESTORATION & MENU BGM)

# 🎖️ INVASÃO ESTELAR - v8.0 (THE GRAND FINALE)
Data: 07 de Maio de 2026

## 🛠️ FINALIZAÇÃO ÉPICA:
- **Tutorial para Iniciantes:** Sistema de overlays explicativos com pausa automática para novos pilotos.
- **Sonoplastia Dinâmica:** Lógica de áudio 2.0 com BGM variando por setor e SFX espaciais de alta fidelidade.
- **O Destruidor (Boss II):** Novo desafio aos 20.000 pontos com tiro triplo e suporte de drones.
- **Conquista de Elite:** Adicionada a medalha 'Veterano da Nebulosa' com recompensa massiva de 50k moedas.
- **Estabilização de Áudio:** Corrigido bug de inicialização ('s' is not defined) que travava o jogo.

---

# 🎖️ INVASÃO ESTELAR - v8.0 (DEEP CODE SCAN & RANKING FIX)
Data: 07 de Maio de 2026

## 🛠️ VARREDURA E CORREÇÃO DE FLUXO:
- **Fim da Restrição:** Removida a obrigatoriedade de e-mail verificado para visualizar o Ranking (debug mode).
- **Log de Diagnóstico:** Implementados logs em tempo real para rastrear a transição de telas e montagem de componentes.
- **Prioridade Crítica:** Elevado o Z-Index do Ranking para 10050, garantindo que ele se sobreponha a qualquer modal ou HUD.
- **Sincronização de Navegação:** Ajustada a função 'setScreen' p/ fechar automaticamente modais de Ajustes e Inventário antes de abrir o placar.
- **Verificação de Componente:** Validada a renderização condicional no roteador principal (page.tsx).

---

# 🎖️ INVASÃO ESTELAR - v8.0 (RANKING SYSTEM FIX)
Data: 07 de Maio de 2026

## 🛠️ CORREÇÕES DEFINITIVAS:
- **Navegação Global:** O Painel de Ranking agora utiliza o roteador de telas global, resolvendo falhas de sobreposição e transição.
- **Prioridade de Camadas:** Implementado z-index dinâmico (z-[10001]) que garante que o Ranking apareça sobre o HUD e Modais.
- **Fechamento Automático:** Modais de Ajustes e Inventário agora fecham automaticamente ao solicitar o Ranking.
- **Diagnostic Logging:** Adicionados logs de confirmação de transição para monitoramento de bugs de UI.

---

# 🎖️ INVASÃO ESTELAR - v8.0 (UI & FEEDBACK POLISH)

# 🎖️ INVASÃO ESTELAR - v8.0 (PARTE 8: BALANCED SHIP CLASSES)
Data: 06 de Maio de 2026

## 🛠️ REBALANCEAMENTO E CLASSES:
- **Teto de Preço:** Limite máximo de 700.000 moedas para naves de elite.
- **Classes Técnicas:**
  - **Interceptadora:** Modelo básico gratuito e equilibrado.
  - **Sonda Exploradora (250k):** Magnetismo 2x maior para farm eficiente moedas.
  - **Fenix de Assalto (450k):** Cadência de tiro ampliada em 30% (projéteis vermelhos).
  - **Baluarte Pesada (700k):** Tanque com escudo de 12s, +1 vida extra e rastro laranja.
- **Interface da Garagem:** Novo sistema de comparação com barras de status (Velocidade, Ataque, Defesa).
- **Persistência Firestore:** Seleção de nave agora é salva na nuvem.

---

# 🎖️ INVASÃO ESTELAR - v8.0 (FINAL BUG FIX & INVENTORY)
Data: 06 de Maio de 2026

## 🛠️ CORREÇÕES E MELHORIAS:
- **Bug Fix:** Corrigido erro de referência `coins is not defined` no salvamento de partidas.
- **Mochila de Inventário:** Interface HUD renovada com botão retrátil no canto inferior direito.
- **Isolamento de Estoque:** Blindagem total contra subtração cruzada de itens e valores negativos.
- **Log de Salvamento:** Mensagens de debug traduzidas e corrigidas para maior estabilidade.

---

# 🎖️ INVASÃO ESTELAR - v8.0 (INVENTORY REFORM & CRITICAL BUG FIX)
Data: 06 de Maio de 2026

## 🛠️ CORREÇÕES E MELHORIAS:
- **Bug Fix:** Resolvido erro de referência `get is not defined` que impedia o salvamento de partidas.
- **Mochila Tática:** Nova interface de inventário retrátil, limpando o HUD e facilitando o uso estratégico.
- **Consumo Seguro:** Implementado sistema anti-vazamento de estoque, garantindo que o uso de itens seja preciso e isolado.
- **Proteção Anti-Negativo:** Travas de segurança impedem o consumo de cargas inexistentes no Firestore.

---

# 🎖️ INVASÃO ESTELAR - v8.0 (TOTAL INVENTORY REFORM)
Data: 06 de Maio de 2026

## 🎒 REFORMA DO INVENTÁRIO:
- **Botão de Mochila:** Interface simplificada com botão retrátil de acesso rápido para consumíveis.
- **Isolamento de Itens:** Corrigido bug de "subtração cruzada" onde o uso de um item afetava o estoque de outro.
- **Prevenção de Negativos:** Sistema mestre de consumo agora valida rigorosamente o estoque antes de qualquer ação.
- **Eficiência de Execução:** Efeitos visuais e lógicos de itens agora são processados de forma atômica, evitando spam e bugs de frames.

---

# 🎖️ INVASÃO ESTELAR - v8.0 (SECTOR CHECKPOINT SYSTEM)
Data: 06 de Maio de 2026

## 🚩 CHECKPOINTS E DIFICULDADE:
- **Checkpoint de Setor:** Pilotos que desbloquearam a `Nebulosa de Plasma` agora iniciam suas partidas diretamente com 10.000 pontos.
- **Progressão Geográfica:** O jogo carrega automaticamente o último setor salvo no seu perfil do Firebase.
- **Nebulosa Desafiadora:** Inimigos no Setor 2 são +20% mais rápidos e surgem com uma frequência +25% maior.
- **Prevenção de Spam de Boss:** Ajustada lógica de spawn para garantir que o Boss só surja após o progresso real dentro do novo setor.

---

# 🎖️ INVASÃO ESTELAR - v8.0 (CRITICAL BUG FIX)
Data: 06 de Maio de 2026

## 🛠️ CORREÇÕES E PERSISTÊNCIA:
- **ReferenceError Fix:** Corrigido erro de `sessionNotifiedAchievements` que travava o jogo ao derrotar o Boss ou ganhar medalhas.
- **Setor Persistente:** O seu progresso de setor agora é salvo no Firestore. Ao recarregar o jogo, você poderá continuar da `Nebulosa de Plasma` (se desbloqueada).
- **Lógica de Boss:** Refinamento na detecção de colisão e HP dos Chefões para garantir confrontos equilibrados e sem erros de script.

---

# 🎖️ INVASÃO ESTELAR - v8.0 (PARTE 6: BOSS PROGRESSION SYSTEM)
Data: 06 de Maio de 2026

## 🌌 EXPANSÃO GALÁCTICA:
- **Sistema de Setores:** O jogo agora possui progressão geográfica. Comece no `Cinturão de Asteroides` e desbloqueie a `Nebulosa de Plasma`.
- **Boss de Transição:** O Setor 2 é desbloqueado exclusivamente ao derrotar o Chefão que surge aos 10.000 pontos.
- **Dificuldade Evolutiva:** O Setor 2 aumenta a velocidade base dos inimigos em 20%.
- **Economia Avançada:** Multiplicador de pontos elevado para 1.5x no Setor 2.
- **Atmosfera Imersiva:** Transição dinâmica de cenário com fundo de nebulosa neon e visual roxo/azul ao entrar no novo setor.

---

# 🎖️ INVASÃO ESTELAR - v8.0 (PROMO CODE FEEDBACK FIX)
Data: 06 de Maio de 2026

## 📢 FEEDBACK E SEGURANÇA:
- **Mensagens de Status:** Implementado sistema de alertas visuais (sucesso, erro, duplicidade) com duração de 4 segundos.
- **Trava de Uso Único:** Reforçada a verificação para impedir que o mesmo piloto resgate o mesmo código mais de uma vez.
- **Limpeza de UI:** O campo de feedback agora limpa automaticamente após a validação.

---

# 🎖️ INVASÃO ESTELAR - v8.0 (ADMIN PROMO GENERATOR)
Data: 06 de Maio de 2026

## 👑 CONTROLE E GESTÃO:
- **Gerador de Promo Codes:** Nova interface no Painel de Admin para criação instantânea de códigos de recompensa.
- **Automação de Validade:** Códigos gerados pelo admin agora recebem automaticamente uma validade de 30 dias.
- **Integração Firestore:** Sincronização direta com a coleção de códigos globais para ativação imediata.

---

# 🎖️ INVASÃO ESTELAR - v8.0 (PARTE 5: FIREBASE PROMO CODES)
Data: 06 de Maio de 2026

## 🎖️ CÓDIGOS PROMOCIONAIS:
- **Promo Codes no Firestore:** Migração completa da lógica fixa para o servidor para segurança reforçada.
- **Validação Inteligente:** O sistema agora verifica automaticamente a existência, validade temporal e resgates prévios via UID.
- **Feedback UI:** Nova interface no Perfil com feedback em tempo real para o piloto.

---

# 🎖️ INVASÃO ESTELAR - v8.0 (UI REFINEMENT & CHAT VALIDATION)
Data: 06 de Mai de 2026

## 🏆 REFINAMENTOS FINAIS:
- **Ranking em Tela Cheia:** O placar global agora abre em um Modal premium (overlay) com efeito blur e animação de entrada.
- **Validação de Chat:** Adicionada mensagem de boas-vindas do Sistema Estelar para confirmar a integridade da comunicação multiplayer.
- **Emotes Dinâmicos:** Ajustada a física dos emotes e balões de fala para subirem suavemente sobre a nave com fade-out gradual.
- **UX Co-Op:** Melhorada a detecção de parceiros para exibição de mensagens no radar de combate.

---

# 🎖️ INVASÃO ESTELAR - v8.0 (PARTE 4: MULTIPLAYER SOCIAL)
Data: 06 de Maio de 2026

## 💬 COMUNICAÇÃO EM TEMPO REAL:
- **Chat Global:** Sistema de mensagens rápidas integrado ao Firestore com balões de fala sobre as naves.
- **Sistema de Emotes:** Menu de reações rápidas (🔥, 🚀, 🛡️, etc) com animação flutuante sobre o jogador.
- **Anti-Spam:** Proteção de cadência de mensagens (1 a cada 2s) para manter a harmonia galáctica.
- **Hierarquia Visual:** Pop-ups de chat e emotes integrados diretamente ao Canvas com efeito fade-out.

---

# 🎖️ INVASÃO ESTELAR - v8.0 (ACHIEVEMENT POP-UP HOTFIX)
Data: 06 de Maio de 2026

## 🏆 NOTIFICAÇÕES & UI REFORÇADAS:
- **Pop-up Premium:** Alerta de conquista redesenhado com tema dourado vibrante e animação de escala centralizada.
- **Fila de Celebração:** Conquistas antigas agora são detectadas e notificadas sequencialmente na primeira vez que o usuário loga no dia.
- **Hierarquia Visual:** Notificações de troféus agora possuem prioridade visual máxima (z-[300]) e foco central para maior impacto.
- **Sincronização session-aware:** O HUD monitora o estado de sessão para garantir que medalhas já conquistadas no passado sejam celebradas ao entrar no jogo.

---

# 🎖️ INVASÃO ESTELAR - v8.0 (MEDALS & CLIMATE)
Data: 06 de Maio de 2026

## 🎖️ SISTEMA DE CONQUISTAS:
- **Galeria de Medalhas:** Nova aba no perfil para visualizar progresso e medalhas desbloqueadas.
- **Conquistas Iniciais:**
  - `ASTEROIDE_HUNTER`: 500 inimigos destruídos.
  - `SOLAR_SURVIVOR`: Sobrevivência perfeita a tempestades solares.
  - `BOSS_SLAYER`: Vitória contra o Boss de Elite.
  - `SPACE_RICH`: Acúmulo de 1 milhão de moedas.
- **Feedbacks Visuais:** Alertas dinâmicos no HUD ao conquistar medalhas durante a partida.

## 🌪️ EVENTOS CLIMÁTICOS & ADMIN:
- **Painel de Controle:** Admin agora pode disparar eventos para todos os jogadores simultaneamente.
- **Alerta de Emergência:** UI de aviso aprimorada com z-index corrigido e desaparecimento automático em 5s.

---

# 🎖️ INVASÃO ESTELAR - v7.1 (FINAL DATA SYNC)
- Perfil user.n14p5g sincronizado com saldo de 4.1M e recorde de 19.099 pontos.
- Inventário 100% restaurado e GOD MODE ativado para o ID user.n14p5g.
- Correção de loop de carregamento infinito após o login.
- Varredura de códigos promocionais realizada para listagem oficial de divulgação.

---

# 🎖️ INVASÃO ESTELAR - v7.1 (ULTIMATE DATA RECOVERY & REBRAND)
- Perfil User.N14P5G restaurado com 4.1M de moedas e recorde de 19.099 pontos.
- Código de desenvolvedor atualizado para: User.N14P5G_DEV.
- Inventário 100% desbloqueado e lista de códigos promocionais gerada para divulgação.

---

# 🎖️ INVASÃO ESTELAR - v7.0 (LOGIC & SURVIVAL)
- Adicionado sistema de sobrevivência de 30s no Modo Boss.
- Estabilização do sistema de recuperação de conta.
- Correção de bugs na interface de combate (UI Clean-up).

---

# 🎖️ INVASÃO ESTELAR - v7.0 (SECURITY & BOSS SURVIVAL)
Data: 30 de Abril de 2026

## 🛡️ SISTEMA DE CONTA:
- **Recuperação Estelar:** Implementado fluxo completo de recuperação de senha via API Route e Firebase Admin.
- **EmailJS Sync:** Templates de verificação e recuperação integrados e corrigidos.

## 👾 GAMEPLAY:
- **Boss Time-Trial:** Agora o Chefão só aparece após 30s de sobrevivência intensa.
- **Victory Logic:** Correção de encerramento de fase, premiação de 10k moedas e limpeza de UI.

---

# 🎖️ INVASÃO ESTELAR - v6.0 ALPHA (MEGA EXPANSÃO: ARSENAL & MODOS)
Data: 25 de Abril de 2026

## 🛡️ SISTEMA DE ARSENAL (WEAPON SHOP):
- **Nova Aba na Loja:** Adicionada aba 'ARMAS' com 3 tipos de armamentos iniciais.
- **Armas Disponíveis:**
  - **Laser Padrão:** Tiro linear clássico (inicial).
  - **Tiro Triplo:** Dispara 3 feixes em leque para cobertura máxima.
  - **Canhão de Plasma:** Tiro lento mas com área de impacto massiva e dano x3.
- **Sincronização Multiplayer:** O tipo de arma equipada é transmitido em tempo real.

## 🕹️ NOVOS MODOS DE JOGO (ENTREGA FINAL):
- **Invasão Armada:** Introdução de naves alienígenas que revidam fogo.
- **Defesa da Frota:** Proteja a base; inimigos que escapam causam dano à barra de HP inferior.
- **Corrida Temporal:** Ative Cristais de Tempo (+3s) para sobreviver. **Fix: Cristais Azuis agora funcionam corretamente!**
- **Roleta do Caos:** Mudança aleatória de armas a cada 10 segundos.
- **Duelo Estelar (PvP):** Destrua meteoros para enviar "lixo espacial" ao oponente.

---

# 🚀 INVASÃO ESTELAR - v5.5 (STABILITY & SYNC)
Data: 25 de Abril de 2026

## 🛠️ INFRAESTRUTURA:
- **Build Fix:** Corrigido conflito de dependências do ESLint (ERESOLVE) no package.json.
- **Sync Melhorado:** Sincronização de timers e cristais de tempo no modo Multiplayer.

---

# 🎖️ INVASÃO ESTELAR - v5.0 (MULTIPLAYER REVOLUTION)
Data: 25 de Abril de 2026

## 🌐 MULTIPLAYER CO-OP:
- **Salas de Jogo:** Sistema de criação e entrada em salas via código de 4 dígitos.
- **Lobby Hub:** Interface para visualizar parceiros e status de prontidão.
- **Sincronização:** Movimentação, tiros e inimigos sincronizados via Firestore.

---

# 🎖️ INVASÃO ESTELAR - v4.0 (ECONOMIA ATÔMICA)
Data: 24 de Abril de 2026

## 💰 SISTEMA FINANCEIRO:
- **Incremento Atômico:** Uso de `increment()` para evitar perda de moedas.
- **Missões Diárias:** Sistema de 3 desafios diários com recompensas.
- **Check-in:** Recompensa progressiva por 7 dias de acesso.

---

# 🎖️ INVASÃO ESTELAR - v3.0 (UPGRADES & BOSSES)
Data: 20 de Abril de 2026

## 🆙 PROGRESSÃO:
- **Loja de Upgrades:** Melhorias permanentes para naves.
- **Chegada do Titã:** Modo Boss com barra de HP e padrões de ataque.

---

# 🎖️ INVASÃO ESTELAR - v2.0 (LOJA & SKINS)
Data: 15 de Abril de 2026

## 👕 PERSONALIZAÇÃO:
- **Skins:** Loja de visuais para as naves.
- **Skins de Maestria:** Desbloqueio por recorde de pontuação.

---

# 🚀 INVASÃO ESTELAR - v1.0 (LAUNCH)
Data: 10 de Abril de 2026

## 🛸 O INÍCIO:
- **Core:** Mecânicas de vôo, tiro e meteoros.
- **Auth:** Login com Google e perfil básico.

---

## 💎 STATUS DE RECUPERAÇÃO:
- **Saldo Restaurado:** 4110 moedas.
- **Recorde Mantido:** 7753 pontos.
- **Histórico Reconstruído:** Todas as versões v1-v6 documentadas.
