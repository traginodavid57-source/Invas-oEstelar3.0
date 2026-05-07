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
  Target,
  Globe,
  Briefcase,
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { useState, useEffect } from "react";
import Button from "./ui/Button";
import RewardsModal from "./RewardsModal";
import AdminPanel from "./AdminPanel";
import { 
  doc, 
  updateDoc, 
  increment, 
  getDoc, 
} from "firebase/firestore";
import { db } from "@/lib/firebase";
import { assertAuth } from "@/lib/firestore-debug";
import { SKINS_CONFIG } from "@/lib/skins";
import { useSocial } from "@/providers/SocialProvider";

export default function GlobalHUD() {
  const { activeInvite, handleResponse } = useSocial();
  const {
    profile,
    screen,
    currentScore,
    currentCoins,
    currentLevel,
    currentLives,
    maxLives,
    isShieldActive,
    shieldProgress,
    setScreen,
    isPaused,
    setIsPaused,
    setGameStatus,
    setGameMode,
    setPhase,
    isSettingsOpen,
    setIsSettingsOpen,
    isAdminOpen,
    setIsAdminOpen,
    activeEvent,
    updateProfile,
    gainCoins,
    gameMode,
    currentSector,
    isBossActive,
    bossHp,
    bossMaxHp,
    isInventoryOpen,
    setIsInventoryOpen,
    requestItemUse,
    multiplayer,
    gameTimer,
    showMissionAlert,
    showAchievementAlert,
    setShowAchievementAlert,
    setIsRewardsModalOpen,
    setRewardsTab,
    globalChat,
    sendChatMessage,
    sendEmote
  } = useGameStore();

  const [isChatOpen, setIsChatOpen] = useState(false);
  const [isEmoteMenuOpen, setIsEmoteMenuOpen] = useState(false);
  const [chatMessage, setChatMessage] = useState("");
  const [lastMessageTime, setLastMessageTime] = useState(0);

  // v8.0 Promo Code States
  const [promoCodeInput, setPromoCodeInput] = useState("");
  const [isRedeeming, setIsRedeeming] = useState(false);
  const [promoStatus, setPromoStatus] = useState<{ message: string, type: 'success' | 'warn' | 'error' } | null>(null);

  const emotes = ["🔥", "🚀", "🛡️", "👾", "💎", "💯", "😎", "👾"];

  const handleSendMessage = () => {
    if (!chatMessage.trim()) return;
    const now = Date.now();
    if (now - lastMessageTime < 2000) {
      alert("Aguarde um pouco antes de enviar outra mensagem.");
      return;
    }
    sendChatMessage(chatMessage);
    setChatMessage("");
    setLastMessageTime(now);
  };

  // v8.0 Session tracking for achievements hotfix
  const [celebratedIds, setCelebratedIds] = useState<Set<string>>(new Set());
  const [alertQueue, setAlertQueue] = useState<Achievement[]>([]);
  const [isProcessingQueue, setIsProcessingQueue] = useState(false);

  // Monitor profile achievements to populate the queue once per session
  useEffect(() => {
    if (profile && profile.achievements && profile.achievements.length > 0) {
      const newToCelebrate = profile.achievements.filter(ach => !celebratedIds.has(ach.id));
      if (newToCelebrate.length > 0) {
        setAlertQueue(prev => [...prev, ...newToCelebrate]);
        setCelebratedIds(prev => {
          const next = new Set(prev);
          newToCelebrate.forEach(ach => next.add(ach.id));
          return next;
        });
      }
    }
  }, [profile?.achievements, celebratedIds]);

  // Process the alert queue sequentially
  useEffect(() => {
    if (alertQueue.length > 0 && !showAchievementAlert && !isProcessingQueue) {
      setIsProcessingQueue(true);
      const nextAchievement = alertQueue[0];
      
      const timer = setTimeout(() => {
        setAlertQueue(prev => prev.slice(1));
        setShowAchievementAlert(nextAchievement);
        setIsProcessingQueue(false);
      }, 500); 

      return () => clearTimeout(timer);
    }
  }, [alertQueue, showAchievementAlert, isProcessingQueue, setShowAchievementAlert]);

  // Handle auto-close of achievement alert
  useEffect(() => {
    if (showAchievementAlert) {
      const timer = setTimeout(() => {
        setShowAchievementAlert(null);
      }, 4000);
      return () => clearTimeout(timer);
    }
  }, [showAchievementAlert, setShowAchievementAlert]);

  const gift = useGameStore(s => s.lastGift);
  const setLastGift = useGameStore(s => s.setLastGift);

  const [showAdminAuth, setShowAdminAuth] = useState(false);
  const [adminPassword, setAdminPassword] = useState("");
  const [authError, setAuthError] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [showClimateAlert, setShowClimateAlert] = useState(false);
  
  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    // Climate event alert timer
    if (activeEvent) {
      setShowClimateAlert(true);
      const timer = setTimeout(() => setShowClimateAlert(false), 5000);
      return () => clearTimeout(timer);
    } else {
      setShowClimateAlert(false);
    }
  }, [activeEvent]);

  useEffect(() => {
    if (gift && gift.timestamp) {
      const msg = `${gift.from || 'Um piloto'} te enviou ${gift.amount} moedas!\n\nMotivo: ${gift.message || "Presente Estelar"}`;
      window.alert(msg);
    }
  }, [gift]);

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

  const handleSendEmote = (emote: string) => {
    sendEmote(emote);
    setIsEmoteMenuOpen(false);
  };

  // v8.0 Diagnostic local message
  const [hasShownWelcome, setHasShownWelcome] = useState(false);
  const displayChat = [...globalChat];
  if (!hasShownWelcome && mounted) {
    displayChat.unshift({
      id: 'system-wel',
      userId: 'SYSTEM',
      userName: 'SISTEMA',
      text: '📡 Conexão restabelecida! Chat Global pronto para v8.0.',
      type: 'text',
      timestamp: Date.now()
    });
  }

  const setSensitivity = (val: number) => {
    updateProfile({
      settings: { ...profile.settings, mobileControlSensitivity: val }
    });
  };

  if (!mounted) return null;

  return (
    <>
      {/* Mission Completion Alert */}
      <AnimatePresence>
        {showMissionAlert && (
          <motion.div
            initial={{ opacity: 0, y: -50, scale: 0.8 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -50, scale: 0.8 }}
            className="fixed top-24 left-1/2 -translate-x-1/2 z-[60] flex flex-col items-center"
          >
            <div className="bg-gradient-to-r from-yellow-500/20 to-[#00ffaa]/20 backdrop-blur-xl border-2 border-yellow-500/50 rounded-2xl px-8 py-3 flex flex-col items-center gap-1 shadow-[0_0_30px_rgba(255,215,0,0.3)]">
              <span className="text-[10px] font-black text-white uppercase tracking-[0.3em]">✅ MISSÃO CUMPRIDA!</span>
              <span className="text-white font-bold text-sm">{showMissionAlert}</span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Achievement Unlocked Alert - v8.0 Gold Edition */}
      <AnimatePresence>
        {showAchievementAlert && (
          <motion.div
            initial={{ opacity: 0, scale: 0.5, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 1.1, y: -20 }}
            className={`fixed inset-0 flex items-center justify-center z-[300] pointer-events-none p-6 ${activeEvent ? 'pt-32' : ''}`}
          >
            <div className="bg-[#1a1a2e]/95 border-2 border-yellow-400 rounded-3xl p-6 flex flex-col items-center gap-4 shadow-[0_0_80px_rgba(255,215,0,0.4)] backdrop-blur-3xl relative overflow-hidden max-w-sm w-full border-yellow-500/60">
              {/* Animated Rays Background */}
              <div className="absolute inset-x-0 top-0 h-full bg-[radial-gradient(circle_at_center,rgba(255,215,0,0.15),transparent_70%)] animate-pulse" />
              
              <div className="w-24 h-24 bg-gradient-to-br from-yellow-400 via-orange-500 to-yellow-600 rounded-2xl flex items-center justify-center text-5xl shadow-[0_0_40px_rgba(255,215,0,0.7)] border-2 border-white/30 relative z-10 rotate-3 group-hover:rotate-0 transition-transform">
                 🎖️
                 <div className="absolute inset-0 bg-white/20 animate-pulse rounded-2xl" />
              </div>
              
              <div className="flex flex-col items-center text-center relative z-10">
                <div className="flex items-center gap-3 mb-2">
                   <div className="h-[2px] w-8 bg-gradient-to-r from-transparent to-yellow-500" />
                   <span className="text-xs font-black text-yellow-400 uppercase tracking-[0.4em] drop-shadow-[0_0_8px_rgba(255,215,0,0.5)]">
                      CONQUISTA ALCANÇADA
                   </span>
                   <div className="h-[2px] w-8 bg-gradient-to-l from-transparent to-yellow-500" />
                </div>
                
                <h2 className="text-white font-black text-2xl font-orbitron uppercase tracking-widest drop-shadow-[0_0_15px_rgba(255,255,255,0.4)] mb-1">
                   {showAchievementAlert.name}
                </h2>
                
                <p className="text-white/70 text-xs font-medium leading-relaxed max-w-[280px]">
                   {showAchievementAlert.description}
                </p>
              </div>

              {/* Magical Particles effect handled via CSS classes if needed, or just light flares */}
              <div className="absolute top-[-50%] left-[-50%] w-[200%] h-[200%] bg-[conic-gradient(from_0deg,transparent,rgba(255,215,0,0.05),transparent)] animate-[spin_10s_linear_infinite]" />
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Gift Notification Modal */}
      <AnimatePresence>
        {gift && (
          <motion.div
            initial={{ opacity: 0, scale: 0.9, y: 50 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 50 }}
            className="fixed inset-0 z-[200] flex items-center justify-center p-6 bg-black/40 backdrop-blur-sm"
          >
            <div className="glass-panel p-8 rounded-[2rem] border-2 border-yellow-500/50 shadow-[0_0_50px_rgba(255,215,0,0.3)] max-w-sm w-full text-center flex flex-col items-center gap-4">
              <div className="w-16 h-16 rounded-full bg-yellow-500/20 flex items-center justify-center mb-2">
                <Coins className="w-8 h-8 text-yellow-500 animate-bounce" />
              </div>
              <h2 className="text-2xl font-black text-white uppercase tracking-tighter">
                Você recebeu recursos!
              </h2>
              {gift.from && (
                <span className="text-[10px] text-yellow-500 font-bold uppercase tracking-widest -mt-2">
                  Enviado por: {gift.from}
                </span>
              )}
              <div className="text-4xl font-black text-[#00ffaa] drop-shadow-[0_0_10px_rgba(0,255,170,0.5)]">
                +{gift.amount}
              </div>
              <p className="text-white/60 text-sm italic py-4 border-y border-white/10 w-full">
                &quot;{gift.message}&quot;
              </p>
              <Button variant="primary" className="w-full mt-4" onClick={() => setLastGift(null)}>
                AGRADECER
              </Button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="absolute top-0 left-0 w-full p-6 z-50 flex justify-between items-start pointer-events-none">
        {/* Weather Alert - v8.1 FIXED */}
        <AnimatePresence>
          {screen === "game" && showClimateAlert && activeEvent && (
            <motion.div
              initial={{ opacity: 0, y: -50, scale: 0.8 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, scale: 1.2, transition: { duration: 0.3 } }}
              className="fixed top-24 left-1/2 -translate-x-1/2 z-[9999] bg-gradient-to-b from-red-600/30 to-red-900/60 backdrop-blur-2xl border-2 border-red-500/80 px-8 py-5 rounded-3xl flex flex-col items-center gap-2 shadow-[0_0_50px_rgba(239,68,68,0.6)] min-w-[300px]"
            >
              <div className="flex items-center gap-3">
                 <div className="w-4 h-4 rounded-full bg-red-500 animate-ping" />
                 <span className="text-white font-black text-lg uppercase tracking-[0.2em] font-orbitron drop-shadow-[0_0_8px_rgba(255,255,255,0.5)]">
                   ALERTA CRÍTICO
                 </span>
              </div>
              <span className="text-red-100 text-xs font-bold uppercase tracking-widest bg-red-500/50 px-3 py-1 rounded-full">
                {activeEvent === "solar_storm" ? "TEMPESTADE SOLAR" : "ANOMALIA GRAVITACIONAL"}
              </span>
              <p className="text-white/60 text-[9px] uppercase tracking-tighter mt-1">Sistemas de navegação instáveis</p>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Left Side: HUD / Partner */}
        <div className="flex flex-col gap-4">
          {screen === "game" && (
            /* NEW COMPACT HUD BLOCK */
            <motion.div
              initial={{ x: -100, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              className="pointer-events-auto bg-black/40 backdrop-blur-md border border-white/20 rounded-2xl p-4 flex flex-col gap-3 min-w-[160px] shadow-[0_8px_32px_0_rgba(0,0,0,0.8)]"
            >
              <div className="flex flex-col">
                <span className="text-[10px] text-[#00d2ff] uppercase tracking-[0.2em] font-orbitron font-bold opacity-80">
                  Piloto
                </span>
                <span className="text-white text-sm font-bold uppercase tracking-wider font-orbitron">
                  {String(profile.name || "Piloto X")}
                </span>
              </div>

              {/* Sector Indicator */}
              <div className="flex flex-col border-y border-white/5 py-2">
                <span className="text-[9px] text-[#c084fc] uppercase tracking-[0.2em] font-orbitron font-bold opacity-80">
                  Setor {currentSector}
                </span>
                <span className="text-white text-[10px] font-bold uppercase tracking-widest font-orbitron truncate">
                  {currentSector === 1 ? 'Cinturão de Asteroides' : 'Nebulosa de Plasma'}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-x-4 gap-y-2">
                <div className="flex flex-col">
                   <div className="flex items-center gap-1.5">
                     <Trophy className="w-3.5 h-3.5 text-[#00ffaa]" />
                     <span className="text-white text-sm font-bold font-mono">{Number(currentScore || 0)}</span>
                   </div>
                   <span className="text-[8px] text-white/40 uppercase tracking-widest font-bold">Pontos</span>
                </div>
                <div className="flex flex-col">
                   <div className="flex items-center gap-1.5">
                     <span className="text-lg leading-none">🪐</span>
                     <span className="text-white text-sm font-bold font-mono">{Number(currentLives || 0)}</span>
                   </div>
                   <span className="text-[8px] text-white/40 uppercase tracking-widest font-bold">Vidas</span>
                </div>
                <div className="flex flex-col">
                   <div className="flex items-center gap-1.5">
                     <Coins className="w-3.5 h-3.5 text-[#facc15]" />
                     <span className="text-white text-sm font-bold font-mono">{Number(profile.coins || 0) + Number(currentCoins || 0)}</span>
                   </div>
                   <span className="text-[8px] text-white/40 uppercase tracking-widest font-bold">Moedas</span>
                </div>
                <div className="flex flex-col">
                   <div className="flex items-center gap-1.5">
                     <Target className="w-3.5 h-3.5 text-[#c084fc]" />
                     <span className="text-white text-sm font-bold font-mono">{Number(currentLevel || 1)}</span>
                   </div>
                   <span className="text-[8px] text-white/40 uppercase tracking-widest font-bold">Nível</span>
                </div>
              </div>

              {/* Shield Bar */}
              <AnimatePresence>
                {isShieldActive && (
                  <motion.div 
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: "auto", opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    className="pt-2 border-t border-white/10 flex flex-col gap-1"
                  >
                    <div className="flex justify-between items-center text-[8px] uppercase tracking-widest font-bold">
                      <span className="text-[#00d2ff]">Escudo Ativo</span>
                      <span className="text-white">{(shieldProgress * 100).toFixed(0)}%</span>
                    </div>
                    <div className="w-full h-1.5 bg-white/10 rounded-full overflow-hidden">
                      <motion.div 
                        className="h-full bg-gradient-to-r from-[#00d2ff] to-[#00ffaa] shadow-[0_0_8px_rgba(0,210,255,0.6)]"
                        style={{ width: `${shieldProgress * 100}%` }}
                      />
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          )}

          {/* Partner HUD (COOP) */}
          <AnimatePresence>
            {screen === "game" && multiplayer.isCoop && multiplayer.partner && (
               <motion.div
                initial={{ x: -100, opacity: 0 }}
                animate={{ x: 0, opacity: 1 }}
                exit={{ x: -100, opacity: 0 }}
                className="pointer-events-auto bg-black/40 backdrop-blur-md border border-purple-500/30 rounded-2xl p-4 flex flex-col gap-3 min-w-[140px]"
              >
                <div className="flex flex-col">
                  <span className="text-[10px] text-purple-400 uppercase tracking-widest font-bold">Aliado</span>
                  <span className="text-white text-xs font-bold truncate max-w-[100px]">{multiplayer.partner.name}</span>
                </div>
                <div className="flex items-center gap-2">
                   <span className="text-sm">🪐</span>
                   <span className={`text-sm font-bold font-mono ${multiplayer.partner.isDead ? 'text-red-500' : 'text-white'}`}>
                     {multiplayer.partner.isDead ? 'ABATIDO' : multiplayer.partner.lives}
                   </span>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Boss HP Bar */}
        <AnimatePresence mode="wait">
          {screen === "game" && isBossActive && bossHp > 0.1 && bossMaxHp > 0 && (
            <motion.div
              key="boss-health-bar"
              initial={{ y: -100, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: -100, opacity: 0, transition: { duration: 0.2 } }}
              className="absolute top-8 left-1/2 -translate-x-1/2 w-full max-w-md px-6 pointer-events-auto"
            >
              <div className="flex flex-col gap-1.5">
                <div className="flex justify-between items-end">
                   <span className="text-red-500 font-black uppercase tracking-[0.2em] text-xs drop-shadow-[0_0_8px_rgba(255,0,0,0.4)]">{gameMode === "classic" ? "CHEFE GALÁCTICO" : "Meteoro Titã"}</span>
                   <span className="text-white/60 font-mono text-[10px]">{Math.max(0, Math.ceil(bossHp))} / {bossMaxHp} HP</span>
                </div>
                <div className="w-full h-3 bg-black/60 rounded-full border border-red-500/30 overflow-hidden shadow-[0_0_15px_rgba(255,0,0,0.2)]">
                  <motion.div 
                    initial={{ width: "100%" }}
                    animate={{ width: `${Math.min(100, Math.max(0, (bossHp / bossMaxHp) * 100))}%` }}
                    className="h-full bg-gradient-to-r from-red-600 to-red-400"
                  />
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Game Mode Timer (Gold Rush / Boss Arrival) */}
        <AnimatePresence>
          {screen === "game" && gameTimer > 0 && (gameMode === "gold_rush" || (gameMode === "boss" && bossHp <= 0)) && (
            <motion.div
               initial={{ scale: 0.5, opacity: 0 }}
               animate={{ scale: 1, opacity: 1 }}
               exit={{ scale: 0.5, opacity: 0 }}
               className="absolute top-24 left-1/2 -translate-x-1/2 pointer-events-none flex flex-col items-center"
            >
               <span className="text-[10px] text-white/40 uppercase tracking-[0.3em] font-black mb-1">
                 {gameMode === "gold_rush" ? "FINALIZANDO EM" : "O TITÃ CHEGA EM"}
               </span>
               <div className={`text-4xl font-black font-mono tracking-tighter ${gameMode === "gold_rush" ? "text-yellow-500" : "text-white"} drop-shadow-[0_0_15px_rgba(255,215,0,0.5)]`}>
                 {gameTimer}s
               </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Action (Right) */}
        <div className="flex flex-col gap-3 pointer-events-auto items-end">
          {screen === "game" ? (
            <div className="flex flex-col gap-3 items-end">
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
              
              {/* Emote Button */}
              <div className="relative">
                <motion.button
                   whileHover={{ scale: 1.05 }}
                   whileTap={{ scale: 0.95 }}
                   onClick={() => setIsEmoteMenuOpen(!isEmoteMenuOpen)}
                   className="w-12 h-12 glass rounded-2xl flex items-center justify-center text-white border border-yellow-500/30 shadow-[0_0_15px_rgba(255,215,0,0.2)]"
                >
                   <span className="text-xl">😃</span>
                </motion.button>

                <AnimatePresence>
                   {isEmoteMenuOpen && (
                     <motion.div
                       initial={{ opacity: 0, scale: 0.5, x: 20 }}
                       animate={{ opacity: 1, scale: 1, x: 0 }}
                       exit={{ opacity: 0, scale: 0.5, x: 20 }}
                       className="absolute right-14 top-0 glass rounded-2xl p-2 flex gap-2 border border-white/20 shadow-2xl z-[100]"
                     >
                       {emotes.map((e, idx) => (
                         <motion.button
                           key={idx}
                           whileHover={{ scale: 1.2, y: -2 }}
                           whileTap={{ scale: 0.9 }}
                           onClick={() => handleSendEmote(e)}
                           className="w-10 h-10 flex items-center justify-center text-2xl hover:bg-white/10 rounded-xl transition-colors"
                         >
                           {e}
                         </motion.button>
                       ))}
                     </motion.div>
                   )}
                </AnimatePresence>
              </div>
            </div>
          ) : (
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={handleSettingsClick}
              className="w-11 h-11 glass rounded-2xl flex items-center justify-center text-white border border-[#00d2ff]/30 shadow-[0_0_15px_rgba(160,233,255,0.3)]"
            >
              <Settings className="w-5 h-5 text-[#00d2ff]" />
            </motion.button>
          )}
          
          {/* Settings button in game too? You have it twice in the previous logic if paused. 
              Let's keep it clean: One gear on right always. */}
          {screen === "game" && (
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={handleSettingsClick}
              className="w-10 h-10 glass rounded-xl flex items-center justify-center text-white/60 border border-white/10"
            >
              <Settings className="w-4 h-4" />
            </motion.button>
          )}
        </div>
      </div>

      {/* Global Chat Interface (Bottom Left) */}
      <div className="fixed bottom-6 left-6 z-[100] flex flex-col gap-3 pointer-events-none">
        <AnimatePresence>
          {isChatOpen && (
            <motion.div
              initial={{ opacity: 0, y: 20, scale: 0.9 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 20, scale: 0.9 }}
              className="w-64 h-80 glass rounded-2xl border border-white/20 shadow-2xl flex flex-col pointer-events-auto overflow-hidden bg-black/60 backdrop-blur-xl"
            >
               <div className="p-3 border-b border-white/10 flex justify-between items-center bg-gradient-to-r from-[#00d2ff]/10 to-transparent">
                  <span className="text-[10px] font-black text-white uppercase tracking-[0.2em] font-orbitron">Chat Global</span>
                  <button onClick={() => setIsChatOpen(false)} className="text-white/40 hover:text-white transition-colors">
                    <X className="w-4 h-4" />
                  </button>
               </div>

               <div className="flex-1 overflow-y-auto p-3 flex flex-col gap-2 scrollbar-hide">
                  {displayChat.length === 0 && (
                    <div className="text-center text-white/20 text-[9px] uppercase tracking-widest mt-10">Inicie a conversa...</div>
                  )}
                  {displayChat.map((msg) => (
                    <div key={msg.id} className="flex flex-col gap-0.5">
                       <div className="flex items-center gap-2">
                          <span className={`text-[8px] font-bold uppercase truncate max-w-[80px] ${msg.userId === 'SYSTEM' ? 'text-yellow-400' : 'text-[#00ffaa]'}`}>{msg.userName}</span>
                          <span className="text-[7px] text-white/20 font-mono">
                            {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </span>
                       </div>
                       <p className={`text-[11px] text-white font-medium leading-tight ${msg.userId === 'SYSTEM' ? 'italic text-white/60' : ''} ${msg.type === 'emote' ? 'text-2xl' : ''}`}>
                         {msg.text}
                       </p>
                    </div>
                  ))}
               </div>

               <div className="p-3 bg-black/40 border-top border-white/10 flex gap-2">
                  <input 
                    type="text"
                    value={chatMessage}
                    onChange={(e) => setChatMessage(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleSendMessage()}
                    placeholder="Mensagem..."
                    className="flex-1 bg-white/5 border border-white/10 rounded-lg px-2 py-1.5 text-xs text-white focus:outline-none focus:border-[#00d2ff]/40 transition-colors"
                  />
                  <button 
                    onClick={handleSendMessage}
                    className="w-8 h-8 rounded-lg bg-[#00d2ff]/20 flex items-center justify-center text-[#00d2ff] hover:bg-[#00d2ff]/40 transition-all border border-[#00d2ff]/20"
                  >
                    🚀
                  </button>
               </div>
            </motion.div>
          )}
        </AnimatePresence>

        <motion.button
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          onClick={() => setIsChatOpen(!isChatOpen)}
          className="w-12 h-12 glass rounded-2xl flex items-center justify-center text-white border border-[#00d2ff]/30 shadow-[0_0_15px_rgba(0,210,255,0.2)] pointer-events-auto relative bg-[#1a1a2e]/60"
        >
          <div className="absolute top-0 right-0 w-3 h-3 bg-[#00ffaa] rounded-full border-2 border-[#1a1a2e] animate-pulse" />
          <Globe className="w-5 h-5 text-[#00d2ff]" />
        </motion.button>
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
              <Button 
                variant="secondary" 
                onClick={() => {
                  setRewardsTab("missions");
                  setIsRewardsModalOpen(true);
                }}
                className="bg-yellow-500/10 border-yellow-500/30 text-yellow-500"
              >
                Missões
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
              className="w-full max-w-sm glass p-6 rounded-[2rem] border-2 border-[#c084fc]/30 shadow-[0_0_30px_rgba(192,132,252,0.2)] relative pointer-events-auto"
            >
              <button
                onClick={() => setIsSettingsOpen(false)}
                className="absolute top-4 right-4 w-10 h-10 bg-black/80 rounded-full flex items-center justify-center text-white border border-white/20 z-[150] hover:bg-black/90 transition-all pointer-events-auto"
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

                <div className="mt-4 pt-4 border-t border-white/10 flex flex-col items-center justify-center relative gap-4">
                  {/* Telegram Button */}
                  <a
                    href="https://t.me/+ldos5lqiAktkMjEx"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full bg-[#229ED9]/20 hover:bg-[#229ED9]/30 border border-[#229ED9]/40 rounded-xl py-3 flex items-center justify-center gap-2 text-[#229ED9] transition-all group pointer-events-auto"
                  >
                    <Globe className="w-5 h-5 group-hover:rotate-12 transition-transform" />
                    <span className="font-bold text-xs uppercase tracking-widest">Comunidade Telegram</span>
                  </a>

                  {/* Gift Code Redemption */}
                  <div className="w-full flex flex-col gap-2">
                    <span className="text-[10px] text-white/40 uppercase tracking-widest font-bold">Código de Presente</span>
                    <div className="flex gap-2">
                      <input
                        value={promoCodeInput}
                        onChange={(e) => setPromoCodeInput(e.target.value.toUpperCase())}
                        placeholder="EX: START2026"
                        className="flex-1 bg-black/50 border border-white/10 rounded-lg px-3 py-2 text-white text-[10px] font-mono focus:outline-none focus:border-[#c084fc]/50 transition-colors"
                      />
                      <Button
                        variant="secondary"
                        className="px-4 py-2 text-[8px] h-auto whitespace-nowrap"
                        disabled={isRedeeming || !promoCodeInput.trim()}
                        onClick={async () => {
                          const code = promoCodeInput.trim();
                          setIsRedeeming(true);
                          setPromoStatus(null);
                          
                          const { redeemGiftCode } = useGameStore.getState();
                          const result = await redeemGiftCode(code);
                          
                          let statusType: 'success' | 'warn' | 'error' = 'error';
                          if (result.success) statusType = 'success';
                          else if (result.message.includes("já foi")) statusType = 'warn';

                          setPromoStatus({ message: result.message, type: statusType });
                          setIsRedeeming(false);
                          
                          if (result.success) setPromoCodeInput('');
                          
                          setTimeout(() => setPromoStatus(null), 3000);
                        }}
                      >
                        {isRedeeming ? "..." : "RESGATAR"}
                      </Button>
                    </div>
                    <AnimatePresence>
                      {promoStatus && (
                        <motion.span
                          initial={{ opacity: 0, y: -5 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0 }}
                          className={`text-[9px] font-bold uppercase tracking-widest text-center mt-1 ${
                            promoStatus.type === 'success' ? 'text-[#00ffaa]' : 
                            promoStatus.type === 'warn' ? 'text-orange-400' : 'text-red-400'
                          }`}
                        >
                          {promoStatus.message}
                        </motion.span>
                      )}
                    </AnimatePresence>
                  </div>

                  <span className="text-xs text-white/40 font-mono tracking-widest flex items-center gap-2">
                    <Globe className="w-3 h-3 text-[#00ffaa]" /> Firebase Integrado
                  </span>
                      {profile.role === 'admin' && (
                        <button
                           onClick={() => {
                             setIsSettingsOpen(false);
                             setShowAdminAuth(true);
                           }}
                           className="text-[10px] text-[#c084fc] font-orbitron uppercase tracking-widest underline opacity-80 hover:opacity-100"
                        >
                           Painel de Controle Admin
                        </button>
                      )}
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
              className="w-full max-w-sm glass p-6 rounded-[2rem] border-2 border-red-500/50 shadow-[0_0_30px_rgba(255,0,0,0.2)] relative pointer-events-auto"
            >
              <button 
                onClick={() => {
                  setShowAdminAuth(false);
                  setAuthError(false);
                }}
                className="absolute top-4 right-4 w-10 h-10 bg-black/80 rounded-full flex items-center justify-center text-white border border-white/20 z-[150] hover:bg-black/90 transition-all pointer-events-auto"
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
            className="absolute inset-0 bg-[#05020a]/95 backdrop-blur-xl z-[120] flex flex-col items-center p-6 pb-20 justify-center"
          >
            <motion.div 
              initial={{ scale: 0.9, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.9, y: 20 }}
              className="w-full max-w-sm glass p-6 rounded-[2rem] border-2 border-red-500/50 shadow-[0_0_30px_rgba(255,0,0,0.2)] relative max-h-[80vh] overflow-y-auto pointer-events-auto"
            >
              {/* BOTÃO X CORRIGIDO - Agora com Z-Index alto */}
              <button 
                onClick={() => setIsAdminOpen(false)}
                className="sticky top-0 float-right w-10 h-10 bg-black/80 rounded-full flex items-center justify-center text-white border border-white/20 z-[150] hover:bg-black/90 transition-all pointer-events-auto"
              >
                <X className="w-5 h-5" />
              </button>

              <h2 className="text-2xl font-bold font-orbitron uppercase tracking-[0.2em] text-red-500 mb-8 text-center drop-shadow-[0_0_10px_rgba(255,0,0,0.5)]">
                COMANDO CENTRAL
              </h2>

              <AdminPanel />

              <div className="flex flex-col gap-8">
                 {/* NOVA SEÇÃO: TRANSFERIR MOEDAS */}
                 <div className="flex flex-col gap-2 bg-red-500/10 p-4 rounded-2xl border border-red-500/20">
                    <h3 className="text-white/70 text-[10px] uppercase font-bold tracking-widest font-orbitron mb-2">Enviar Recursos (Global)</h3>
                    <input 
                      id="targetPlayerId"
                      placeholder="ID do Piloto Destino" 
                      className="bg-black/50 border border-white/10 rounded-lg px-3 py-2 text-white text-xs w-full focus:outline-none"
                    />
                    <input 
                      id="coinAmount"
                      type="number"
                      placeholder="Quantidade de Moedas" 
                      className="bg-black/50 border border-white/10 rounded-lg px-3 py-2 text-white text-xs w-full mt-2 focus:outline-none"
                    />
                    <input 
                      id="transferReason"
                      placeholder="Motivo ou Mensagem" 
                      className="bg-black/50 border border-white/10 rounded-lg px-3 py-2 text-white text-xs w-full mt-2 focus:outline-none"
                    />
                    <Button variant="danger" className="text-[10px] py-2 mt-4" onClick={async () => {
                      const idEl = document.getElementById('targetPlayerId') as HTMLInputElement;
                      const amtEl = document.getElementById('coinAmount') as HTMLInputElement;
                      const msgEl = document.getElementById('transferReason') as HTMLInputElement;
                      const id = idEl.value.trim();
                      const amt = parseInt(amtEl.value);
                      const msg = msgEl.value.trim() || "Presente Estelar";

                      if (id && amt > 0) {
                        try {
                           if (!assertAuth("GlobalHUD admin gift")) return;
                           const targetRef = doc(db, "users", id);
                           const targetSnap = await getDoc(targetRef);
                           if (!targetSnap.exists()) {
                             alert("Piloto não encontrado!");
                             return;
                           }
                           await updateDoc(targetRef, {
                             coins: increment(amt),
                             lastGift: {
                               from: profile.name + " (Admin)",
                               amount: amt,
                               message: msg,
                               timestamp: Date.now()
                             }
                           });
                           alert(`Sucesso! ${amt} moedas enviadas para o piloto ${id}.`);
                           idEl.value = "";
                           amtEl.value = "";
                           msgEl.value = "";
                        } catch (e) {
                           alert("Erro ao transferir moedas.");
                        }
                      }
                    }}>
                      EXECUTAR TRANSFERÊNCIA
                    </Button>
                 </div>
                 
                 <div className="flex flex-col gap-2">
                    <h3 className="text-white/50 text-xs uppercase tracking-widest font-bold font-orbitron mb-2">Controles Pessoais</h3>
                    <Button variant="secondary" onClick={() => gainCoins(1000)}>
                       +1000 Moedas para MIM
                    </Button>
                 </div>

                 <div className="flex flex-col gap-2">
                    <h3 className="text-white/50 text-xs uppercase tracking-widest font-bold font-orbitron mb-2">Manipulação em Partida</h3>
                    <Button variant="secondary" onClick={() => {
                        const GameAPI = (window as any).GameAPI;
                        if(GameAPI) GameAPI.addScore(1000);
                        else alert('Você precisa estar jogando (Start Game)');
                    }}>
                      Aumentar +1000 Pontos
                    </Button>
                    <Button variant="secondary" onClick={() => {
                        const GameAPI = (window as any).GameAPI;
                        if(GameAPI) GameAPI.addScore(3000);
                    }}>
                      Pular +3000 Pontos (Mestria)
                    </Button>
                    <Button variant="danger" onClick={() => {
                        const GameAPI = (window as any).GameAPI;
                        if(GameAPI) GameAPI.resetScore();
                    }}>
                      Resetar Score da Partida
                    </Button>
                 </div>

                 <div className="flex flex-col gap-2">
                    <h3 className="text-white/50 text-xs uppercase tracking-widest font-bold font-orbitron mb-2">Gameplay Avançado</h3>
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
                        unlockedSkins: SKINS_CONFIG.map(s => s.id) 
                    })}>
                      Desbloquear Todas as Skins (Loja + Maestria)
                    </Button>
                    <Button 
                      variant="primary" 
                      className="bg-yellow-500 text-black border-yellow-400 hover:bg-yellow-400 font-black"
                      onClick={async () => {
                        const { adminUnlockAll } = useGameStore.getState();
                        await adminUnlockAll();
                        alert("SISTEMA RESETADO E DESBLOQUEADO!");
                      }}
                    >
                      🚀 DESBLOQUEAR TUDO (ADMIN)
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
      <RewardsModal />

      {/* Quick Access Inventory HUD */}
      <AnimatePresence>
        {screen === "game" && profile.inventory && (
          <div className="fixed bottom-32 sm:bottom-6 right-6 z-[101] flex flex-col items-end gap-3 pointer-events-auto">
            {/* Retractable Menu */}
            <AnimatePresence>
              {isInventoryOpen && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.8, y: 20 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.8, y: 20 }}
                  className="bg-black/90 backdrop-blur-2xl border border-white/20 p-3 rounded-3xl shadow-[0_0_50px_rgba(0,0,0,0.8)] flex flex-col gap-2 mb-2 min-w-[180px]"
                >
                  {(['escudo_manual', 'bomba_limpeza', 'super_tiro'] as const).map((itemId, idx) => {
                    const qty = profile.inventory[itemId] || 0;
                    return (
                      <button
                        key={itemId}
                        onClick={() => requestItemUse(itemId)}
                        disabled={qty <= 0}
                        className={`relative p-3 rounded-2xl transition-all flex items-center gap-3 border ${qty > 0 ? 'bg-white/5 hover:bg-white/10 border-white/10' : 'opacity-40 grayscale border-transparent cursor-not-allowed'}`}
                      >
                         <span className="text-2xl">
                           {itemId === 'escudo_manual' ? '🛡️' : itemId === 'bomba_limpeza' ? '💣' : '⚡'}
                         </span>
                         <div className="flex flex-col items-start pr-4">
                            <span className="text-[10px] font-black text-[#00ffaa]">{qty} Cargas</span>
                            <span className="text-[8px] text-white/50 uppercase font-bold">Atalho [{idx + 1}]</span>
                         </div>
                      </button>
                    );
                  })}
                </motion.div>
              )}
            </AnimatePresence>

            {/* Backpack Button */}
            <motion.button
              whileTap={{ scale: 0.95 }}
              onClick={() => setIsInventoryOpen(!isInventoryOpen)}
              className={`w-14 h-14 rounded-2xl flex items-center justify-center border transition-all shadow-xl relative ${isInventoryOpen ? 'bg-[#00d2ff] border-[#00d2ff] text-black ring-4 ring-[#00d2ff]/20' : 'bg-black/60 border-white/20 text-white hover:border-white/40'}`}
            >
               <Briefcase className={isInventoryOpen ? "w-6 h-6" : "w-6 h-6 opacity-80"} />
               {Object.values(profile.inventory).reduce((a, b) => a + b, 0) > 0 && (
                  <span className="absolute -top-2 -right-2 w-6 h-6 bg-red-500 rounded-full text-[10px] flex items-center justify-center font-black text-white border-2 border-black shadow-lg">
                     {Object.values(profile.inventory).reduce((a, b) => a + b, 0)}
                  </span>
               )}
            </motion.button>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
