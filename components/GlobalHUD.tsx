"use client";

import { useGameStore } from "@/lib/store";
import {
  Settings,
  Coins,
  Trophy,
  Pause,
  Play,
  X,
  Volume2,
  Music,
  Target,
  Globe,
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { useState } from "react";
import Button from "./ui/Button";

export default function GlobalHUD() {
  const {
    profile,
    screen,
    currentScore,
    currentCoins,
    currentLevel,
    setScreen,
    isPaused,
    setIsPaused,
    isSettingsOpen,
    setIsSettingsOpen,
    isAdminOpen,
    setIsAdminOpen,
    updateProfile,
    gainCoins
  } = useGameStore();

  const [showAdminAuth, setShowAdminAuth] = useState(false);
  const [adminPassword, setAdminPassword] = useState("");
  const [authError, setAuthError] = useState(false);

  const handleAdminAuth = () => {
    if (adminPassword === "estelar2024") {
      setShowAdminAuth(false);
      setAdminPassword("");
      setAuthError(false);
      setIsAdminOpen(true);
    } else {
      setAuthError(true);
    }
  };

  const handleSettingsClick = () => {
    setIsSettingsOpen(true);
    if (screen === "game" && !isPaused) {
      setIsPaused(true);
    }
  };

  const toggleSound = () => {
    const current = profile.settings?.soundEnabled ?? true;
    updateProfile({
      settings: { ...profile.settings, soundEnabled: !current }
    });
  };

  const setSensitivity = (val: number) => {
    updateProfile({
      settings: { ...profile.settings, mobileControlSensitivity: val }
    });
  };

  return (
    <>
      <div className="absolute top-0 left-0 w-full p-4 z-50 flex justify-between items-start pointer-events-none">
        {/* Player Info (Left) */}
        <motion.div
          initial={{ y: -50, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          className="glass rounded-2xl p-2.5 flex items-center gap-3 pointer-events-auto cursor-pointer border border-[#00d2ff]/30 shadow-[0_0_15px_rgba(0,210,255,0.2)]"
          onClick={() => {
            if (screen !== "game") setScreen("profile");
          }}
        >
          <div className="w-10 h-10 rounded-full bg-gradient-to-br from-[#00d2ff] to-[#c084fc] flex items-center justify-center text-xl shadow-[0_0_15px_rgba(0,210,255,0.5)] border border-white/20 relative overflow-hidden">
            <span className="relative z-10">{profile.avatar}</span>
            <div className="absolute inset-0 bg-black/20" />
          </div>
          <div className="flex flex-col pr-2">
            <span className="text-[10px] text-[#00d2ff] uppercase tracking-[0.2em] font-orbitron font-bold">
              {profile.name}
            </span>
            <div className="flex items-center gap-3 mt-0.5">
              <span className="text-white text-sm font-bold flex items-center gap-1 drop-shadow-[0_0_8px_rgba(255,215,0,0.8)]">
                <Coins className="w-3 h-3 text-yellow-500" />
                {screen === "game" ? profile.coins + currentCoins : profile.coins}
              </span>
              {screen === "game" && (
                <span className="text-white text-sm font-bold flex items-center gap-1 drop-shadow-[0_0_8px_rgba(0,255,170,0.8)]">
                  <Trophy className="w-3 h-3 text-[#00ffaa]" />
                  {currentScore}
                </span>
              )}
            </div>
          </div>
        </motion.div>

        {/* Action (Right) */}
        <div className="flex flex-col gap-3 pointer-events-auto items-end">
          {screen === "game" ? (
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => setIsPaused(!isPaused)}
              className="w-12 h-12 glass rounded-2xl flex items-center justify-center text-white border border-[#00d2ff]/30 shadow-[0_0_15px_rgba(0,210,255,0.2)]"
            >
              {isPaused ? (
                <Play className="w-6 h-6 text-[#00ffaa]" fill="currentColor" />
              ) : (
                <Pause className="w-6 h-6 text-[#00d2ff]" fill="currentColor" />
              )}
            </motion.button>
          ) : (
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={handleSettingsClick}
              className="w-11 h-11 glass rounded-2xl flex items-center justify-center text-white border border-[#00d2ff]/30 shadow-[0_0_15px_rgba(0,210,255,0.2)]"
            >
              <Settings className="w-5 h-5 text-[#00d2ff]" />
            </motion.button>
          )}

          {screen === "game" && (
            <div className="glass rounded-xl px-3 py-1.5 flex flex-col items-end border border-[#00d2ff]/30">
              <span className="text-[10px] text-[#9aaec2] uppercase tracking-[0.2em] font-orbitron font-bold">
                Nível
              </span>
              <span className="text-[#a0e9ff] text-sm font-bold drop-shadow-[0_0_8px_rgba(0,210,255,0.8)]">
                {currentLevel}
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Screen Dimmer for Pause */}
      <AnimatePresence>
        {screen === "game" && isPaused && !isSettingsOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 bg-black/80 backdrop-blur-md z-[60] flex flex-col items-center justify-center p-6 gap-6"
          >
            <h2 className="text-4xl font-bold font-orbitron uppercase tracking-[0.4em] text-[#00f2ff] drop-shadow-[0_0_15px_rgba(0,242,255,0.6)]">
              PAUSADO
            </h2>
            <div className="flex flex-col gap-3 w-full max-w-xs">
              <Button variant="primary" onClick={() => setIsPaused(false)}>
                Continuar
              </Button>
              <Button variant="secondary" onClick={handleSettingsClick}>
                Ajustes
              </Button>
              <Button
                variant="danger"
                onClick={() => {
                  setIsPaused(false);
                  setScreen("menu");
                }}
              >
                Sair
              </Button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Settings Modal (Global) - Above Pause Screen */}
      <AnimatePresence>
        {isSettingsOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 bg-[#05020a]/90 backdrop-blur-lg z-[100] flex flex-col items-center justify-center p-6"
          >
            <motion.div
              initial={{ scale: 0.9, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.9, y: 20 }}
              className="w-full max-w-sm glass p-6 rounded-[2rem] border-2 border-[#c084fc]/30 shadow-[0_0_30px_rgba(192,132,252,0.2)] relative"
            >
              <button
                onClick={() => setIsSettingsOpen(false)}
                className="absolute top-4 right-4 w-10 h-10 bg-white/5 rounded-full flex items-center justify-center text-white/50 hover:text-white border border-white/10 active:scale-95 transition-all"
              >
                <X className="w-5 h-5" />
              </button>

              <h2 className="text-2xl font-bold font-orbitron uppercase tracking-[0.2em] text-[#c084fc] mb-8 text-center drop-shadow-[0_0_10px_rgba(192,132,252,0.5)]">
                AJUSTES
              </h2>

              <div className="flex flex-col gap-4">
                <div className="flex items-center justify-between bg-black/40 p-4 rounded-2xl border border-white/5">
                  <div className="flex flex-col">
                    <span className="text-white font-bold text-sm">Sons e Efeitos</span>
                    <span className="text-white/40 text-[10px] uppercase tracking-wider">Explosões, Beeps</span>
                  </div>
                  <button 
                    onClick={toggleSound}
                    className={`w-12 h-12 rounded-xl flex items-center justify-center border transition-all ${
                       profile.settings?.soundEnabled !== false 
                       ? 'bg-[#00d2ff]/20 text-[#00d2ff] border-[#00d2ff]/30 shadow-[0_0_10px_rgba(0,210,255,0.2)]'
                       : 'bg-white/5 text-white/30 border-white/10'
                    }`}
                  >
                    <Volume2 className="w-5 h-5" />
                  </button>
                </div>

                  <div className="flex flex-col gap-2 bg-black/40 p-4 rounded-2xl border border-white/5">
                  <div className="flex items-center justify-between">
                    <div className="flex flex-col">
                      <span className="text-white font-bold text-sm">Sensibilidade do Toque</span>
                      <span className="text-white/40 text-[10px] uppercase tracking-wider">{profile.settings?.mobileControlSensitivity?.toFixed(1) || '1.0'}x</span>
                    </div>
                    <Target className="w-5 h-5 text-white/50" />
                  </div>
                  <div className="mt-2 text-center w-full">
                    <input 
                      type="range" 
                      min="0.5" 
                      max="2.0" 
                      step="0.1" 
                      value={profile.settings?.mobileControlSensitivity || 1.0} 
                      onChange={(e) => setSensitivity(parseFloat(e.target.value))} 
                      className="w-full accent-[#c084fc] cursor-pointer"
                    />
                    <div className="flex justify-between text-[10px] text-white/30 uppercase tracking-widest mt-1">
                      <span>Lento</span>
                      <span>Rápido</span>
                    </div>
                  </div>
                </div>

                <div className="mt-4 pt-4 border-t border-white/10 flex flex-col items-center justify-center relative">
                     <span className="text-xs text-white/40 font-mono tracking-widest flex items-center gap-2 mb-2">
                       <Globe className="w-3 h-3 text-[#00ffaa]" /> Firebase Integrado
                     </span>
                     <button
                        onClick={() => {
                          setIsSettingsOpen(false);
                          setShowAdminAuth(true);
                        }}
                        className="text-[10px] text-[#c084fc] font-orbitron uppercase tracking-widest underline opacity-80 hover:opacity-100"
                     >
                        Modo Admin (Avançado)
                     </button>
                  </div>
              </div>

              <div className="mt-8">
                <Button
                  variant="primary"
                  onClick={() => setIsSettingsOpen(false)}
                >
                  CONFIRMAR
                </Button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
      {/* Admin Auth Modal */}
      <AnimatePresence>
        {showAdminAuth && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 bg-[#05020a]/95 backdrop-blur-xl z-[110] flex flex-col items-center justify-center p-6"
          >
            <motion.div 
              initial={{ scale: 0.9, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.9, y: 20 }}
              className="w-full max-w-sm glass p-6 rounded-[2rem] border-2 border-red-500/50 shadow-[0_0_30px_rgba(255,0,0,0.2)] relative"
            >
              <button 
                onClick={() => {
                  setShowAdminAuth(false);
                  setAuthError(false);
                }}
                className="absolute top-4 right-4 w-10 h-10 bg-white/5 rounded-full flex items-center justify-center text-white/50 hover:text-white border border-white/10 active:scale-95 transition-all"
              >
                 <X className="w-5 h-5" />
              </button>
              
              <h2 className="text-xl font-bold font-orbitron uppercase tracking-[0.2em] text-red-500 mb-6 text-center drop-shadow-[0_0_10px_rgba(255,0,0,0.5)]">
                ACESSO RESTRITO
              </h2>

              <div className="flex flex-col gap-4">
                 <input
                   type="password"
                   placeholder="Senha do Administrador"
                   value={adminPassword}
                   onChange={(e) => setAdminPassword(e.target.value)}
                   onKeyDown={(e) => e.key === 'Enter' && handleAdminAuth()}
                   className="w-full bg-black/50 border border-white/10 rounded-xl px-4 py-3 text-white text-center font-mono focus:outline-none focus:border-red-500/50 transition-colors"
                 />
                 {authError && (
                   <span className="text-red-500 text-xs text-center font-bold">Senha Incorreta</span>
                 )}
                 <Button variant="danger" onClick={handleAdminAuth}>
                    AUTENTICAR
                 </Button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Admin Modal */}
      <AnimatePresence>
        {isAdminOpen && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 bg-[#05020a]/95 backdrop-blur-xl z-[110] flex flex-col items-center p-6 pb-20 justify-center"
          >
            <motion.div 
              initial={{ scale: 0.9, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.9, y: 20 }}
              className="w-full max-w-sm glass p-6 rounded-[2rem] border-2 border-red-500/50 shadow-[0_0_30px_rgba(255,0,0,0.2)] relative max-h-[80vh] overflow-y-auto"
            >
              <button 
                onClick={() => setIsAdminOpen(false)}
                className="sticky top-0 float-right w-10 h-10 bg-black/80 rounded-full flex items-center justify-center text-white/50 hover:text-white border border-white/10 active:scale-95 transition-all z-10"
              >
                <X className="w-5 h-5" />
              </button>

              <h2 className="text-2xl font-bold font-orbitron uppercase tracking-[0.2em] text-red-500 mb-8 text-center drop-shadow-[0_0_10px_rgba(255,0,0,0.5)]">
                ADMIN INFO
              </h2>

              <div className="flex flex-col gap-8">
                 
                 <div className="flex flex-col gap-2">
                    <h3 className="text-white/50 text-xs uppercase tracking-widest font-bold font-orbitron mb-2">Controles de Jogador</h3>
                    <Button variant="secondary" onClick={() => gainCoins(1000)}>
                      Adicionar +1000 Moedas
                    </Button>
                    <Button variant="secondary" onClick={() => {
                        const GameAPI = (window as any).GameAPI;
                        if(GameAPI) GameAPI.addScore(1000);
                        else alert('Você precisa estar jogando (Start Game)');
                    }}>
                      Aumentar +1000 Pontos
                    </Button>
                    <Button variant="secondary" onClick={() => {
                        const GameAPI = (window as any).GameAPI;
                        if(GameAPI) GameAPI.teleport();
                    }}>
                      Teleportar Nave
                    </Button>
                    <Button variant="danger" onClick={() => {
                        const GameAPI = (window as any).GameAPI;
                        if(GameAPI) GameAPI.resetScore();
                    }}>
                      Resetar Score da Partida
                    </Button>
                 </div>

                 <div className="flex flex-col gap-2">
                    <h3 className="text-white/50 text-xs uppercase tracking-widest font-bold font-orbitron mb-2">Gameplay</h3>
                    <Button variant="secondary" onClick={() => {
                        const GameAPI = (window as any).GameAPI;
                        if(GameAPI) {
                           const godModeActive = (window as any)._adminGodMode || false;
                           GameAPI.godMode(!godModeActive);
                           (window as any)._adminGodMode = !godModeActive;
                           alert(`God Mode: ${!godModeActive ? 'ON' : 'OFF'}`);
                        }
                    }}>
                      Alternar Invencibilidade (God Mode)
                    </Button>
                    <Button variant="secondary" onClick={() => {
                        const GameAPI = (window as any).GameAPI;
                        if(GameAPI) GameAPI.spawnMeteor();
                    }}>
                      Spawn Meteoro Imediato
                    </Button>
                    <Button variant="danger" onClick={() => {
                        const GameAPI = (window as any).GameAPI;
                        if(GameAPI) GameAPI.toggleDifficulty();
                    }}>
                      Alternar Dificuldade
                    </Button>
                 </div>

                 <div className="flex flex-col gap-2">
                    <h3 className="text-white/50 text-xs uppercase tracking-widest font-bold font-orbitron mb-2">Sistemas de Teste</h3>
                    <Button variant="secondary" onClick={() => updateProfile({ 
                        unlockedSkins: ['basic', 'alt', 'neon', 'rare', 'legendary'] 
                    })}>
                      Desbloquear Todas as Skins
                    </Button>
                    <Button variant="danger" onClick={() => {
                        setIsAdminOpen(false);
                        const GameAPI = (window as any).GameAPI;
                        if(GameAPI) GameAPI.killPlayer();
                    }}>
                      Forçar Game Over
                    </Button>
                    <Button variant="danger" onClick={() => {
                        const GameAPI = (window as any).GameAPI;
                        if(GameAPI) GameAPI.resetMatch();
                    }}>
                      Resetar Partida Completa
                    </Button>
                 </div>

              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
