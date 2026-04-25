# 🎖️ INVASÃO ESTELAR - v6.0 ALPHA (MEGA EXPANSÃO: ARSENAL & MODOS)
Data: 25 de Abril de 2026

## 🛡️ SISTEMA DE ARSENAL (WEAPON SHOP):
- **Nova Aba na Loja:** Adicionada aba 'ARMAS' com 3 tipos de armamentos iniciais.
- **Armas Disponíveis:**
  - **Laser Padrão:** Tiro linear clássico (inicial).
  - **Tiro Triplo (5.000 moedas):** Dispara 3 feixes em leque para cobertura máxima.
  - **Canhão de Plasma (8.000 moedas):** Tiro lento mas com área de impacto massiva e dano x3 (atravessa inimigos).
- **Sincronização Multiplayer:** O tipo de arma equipada é transmitido em tempo real para o parceiro, incluindo efeitos visuais dos tiros.

## 🕹️ NOVOS MODOS DE JOGO (ENTREGA FINAL):
- **Invasão Armada:** Introdução de naves alienígenas que se movem lateralmente e revidam fogo contra o jogador.
- **Defesa da Frota:** O jogador deve proteger a base (barra de HP inferior). Inimigos que escapam pela parte de baixo causam dano à base.
- **Corrida Temporal:** O tempo é o limite. Comece com 15s e destrua cristais azuis para ganhar +3s de fôlego.
- **Roleta do Caos:** A arma do jogador muda aleatoriamente a cada 10 segundos, forçando adaptação constante.
- **Duelo Estelar (PvP):** O primeiro modo competitivo. Destruir inimigos na sua tela gera novos inimigos na tela do seu oponente instantaneamente.

## 🖥️ REDESIGN DE UI & ADMIN:
- **Menu Compacto:** Redesign total do seletor de modos para Grid 2-colunas (mobile-friendly), permitindo visualização de todos os 9 modos com mínima rolagem.
- **Cheats de Teste:** Novo botão "🚀 DESBLOQUEAR TUDO" no Painel Admin que libera skins, armas e concede 1 milhão de moedas instantaneamente.

---

# 🎖️ INVASÃO ESTELAR - v5.2 (MULTI HUB & SERVER BROWSER)
Data: 25 de Abril de 2026

## 🛰️ MULTIPLAYER HUB (SERVER BROWSER):
- **Hub Central:** Nova interface dedicada para navegação multiplayer, acessível via menu principal ou escolha de modo Co-op.
- **Salas Públicas:** Sistema de Server Browser que lista salas abertas marcadas como públicas.
- **Salas Privadas:** Criação de salas protegidas por código de 4 dígitos para partidas entre amigos.
- **Filtros e Status:** O hub filtra automaticamente por salas em espera (`status: waiting`) e de visibilidade pública.
- **UI Refinada:** Novo design polido para o hub com cards de salas, avatares de hosts e animações orbitais.

---

# 🎖️ INVASÃO ESTELAR - v5.0 (MULTIPLAYER ALPHA)
Data: 25 de Abril de 2026

## 🔧 CORREÇÕES E AJUSTES:
- **Fix do Lobby:** Resolvida a falha de renderização de avatares na `LobbyScreen`. Agora URLs de imagem são carregadas corretamente e fotos de perfil não vazam mais do container (`overflow-hidden`).
- **Placeholder de Avatar:** Implementado fallback visual (ícone) para jogadores sem foto definida no multiplayer.

## 🌐 MULTIPLAYER CO-OP:
- **Sistema de Lobby:** Lógica completa de matchmaking via códigos de 4 dígitos (ex: "X7K2").
- **Criação de Salas:** Hosts podem criar salas e aguardar parceiros com feedback visual de conexão.
- **Entrada em Sala:** Jogadores podem entrar em salas existentes inserindo o código curto.
- **Sincronização de Estado:** Integração com Firestore para monitorar status da sala (Waiting/Ready/Starting).
- **Lobby UI:** Nova tela de Lobby com avatares dos jogadores e botão de início para o Host.

---

# 🎖️ INVASÃO ESTELAR - v4.8 (UX & BUGFIX)
Data: 25 de Abril de 2026

## 🛠️ FIX DE RESGATE (BUG ZERO):
- **Correção de Rollback:** Erradicada a falha de "Stale State" no resgate de missões. A função `claimMissionReward` agora utiliza EXCLUSIVAMENTE o operador `increment()` no Firebase, garantindo que o saldo de moedas nunca sofra rollback por dados antigos de cache.
- **Segurança de Recompensa:** Isolamento atômico do campo `coins` e do status da missão (`claimed`) na mesma transação de banco.

## 📱 INTERFACE E UX (HUD):
- **Botão de Missões no Pause:** Integração do acesso às missões diretamente no menu de pausa da partida. Agora o jogador pode conferir seu progresso sem precisar sair da gameplay.
- **Notificações In-Game:** Implementado sistema de "Toast de Conclusão". Um alerta visual ("✅ MISSÃO CUMPRIDA!") surge no topo do HUD assim que o objetivo de uma missão é atingido durante o voo.
- **Central de Recompensas:** Unificação do Modal de Recompensas (Check-in + Missões) para acesso global a partir de qualquer tela (Menu ou Jogo).

---

# 🏹 INVASÃO ESTELAR - v4.5 (CORE)
Data: 24 de Abril de 2026

## ⏱️ MOTOR DE TEMPO (DELTATIME):
- **Timers Precisos:** Implementada lógica baseada em `deltaTime` para todos os relógios do jogo, garantindo independência de FPS.
- **Contagem Regressiva:** Novo HUD de tempo para os modos Gold Rush (45s) e Chegada do Titã (30s).
- **Sincronização HUD/Store:** O tempo restante agora é sincronizado com o estado global para exibição em tempo real na interface React.

## 🔒 SEGURANÇA E ADMIN:
- **Blindagem do Cofre:** Eliminada qualquer sobrescrita de estado local de moedas; agora 100% das transações de jogo usam `increment()` atômico.
- **Ações Atômicas:** Novas funções `spendCoins`, `purchaseUpgrade` e `purchaseSkin` no Store para garantir integridade financeira.
- **Chave Mestra Admin:** Painel Administrativo agora possui função exclusiva `adminSetCoins` para ajustes manuais e testes de balanceamento, sendo a única via de sobrescrita autorizada.

---

# 🛸 INVASÃO ESTELAR - v4.0 ALPHA
Data: 24 de Abril de 2026

## 🎁 SISTEMA DE ENGAJAMENTO (DAILY REWARDS):
- **Check-in Diário:** Implementado calendário de 7 dias com recompensas progressivas (100 a 1000 moedas).
- **Missões Diárias:** Sistema de 3 desafios aleatórios renovados a cada 24 horas (Destruir Meteoros, Coletar Moedas, Jogar Partidas).
- **Painel de Recompensas:** Novo modal centralizado no menu para resgate de bônus e acompanhamento de progresso.
- **Blindagem de Dados:** Integração profunda com `saveMatchResults` para garantir que o progresso das missões seja salvo de forma atômica com o saldo de moedas.

---

# 🚀 INVASÃO ESTELAR - PREPARAÇÃO v4.0 (BETA)
Data: 24 de Abril de 2026

## 💰 CORREÇÃO CRÍTICA DE ECONOMIA:
- **Salvamento de Moedas:** Implementado uso de `increment()` do Firestore para garantir que moedas coletadas em todos os modos (Boss, Chuva de Ouro, Extreme) sejam somadas ao saldo total sem perdas.
- **Correção de Stale Closure:** Resolvido bug onde valores antigos (zero) eram enviados ao banco; agora capturamos o valor real do `useRef` no instante do Game Over.
- **Update Local Instantâneo:** O saldo do jogador no Menu/HUD agora atualiza imediatamente após a partida, sem depender do delay do snapshot do banco.
- **Consolidação de Stats:** Nova função `saveMatchResults` centralizada no Store para gerenciar Score, Moedas, Inimigos e Recordes de forma atômica.
- **Sincronização de Recompensas:** Corrigida a exibição de skins de maestria no Game Over, garantindo que o banner apareça mesmo após o sync do banco.

---

# 🚀 INVASÃO ESTELAR - CHANGELOG v3.5
Data: 21 de Abril de 2026

## 🌟 NOVIDADES SOCIAIS:
- **Sistema de Amizade:** Busca e adição de amigos via UID agora funcional.
- **Arquitetura de Real-time:** Refatoração completa com `social-listener` e `SocialProvider` global.
- **Listeners em Tempo Real:** Fix definitivo v3.5 com sincronização de UIDs e logs de debug.
- **Doações com Motivo:** Adicionado campo obrigatório de 'Motivo' no Modal Comando Central.
- **Convites de Batalha:** Sistema de notificações em tempo real otimizado com Long Polling.
- **Desbloqueio Admin:** Função de 'Desbloquear Tudo' aprimorada para liberar todas as skins (Loja + Maestria).

## 🛠️ INFRAESTRUTURA E SEGURANÇA:
- **Fix de Conexão:** Implementado `experimentalForceLongPolling: true` para 100% de estabilidade.
- **Proteção de Dados:** Corrigida a lógica de inicialização para impedir o reset de moedas e upgrades.
- **Filtro de Alertas:** Mensagens de 'Recursos Recebidos' agora só aparecem em transferências reais, ignorando compras na loja.

## 💎 STATUS DE RECUPERAÇÃO:
- **Saldo Restaurado:** 4110 moedas.
- **Recorde Mantido:** 7753 pontos.
