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
  Users,
  UserPlus,
  Send,
  Check,
  Heart,
  Gamepad2,
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { useState, useEffect } from "react";
import Button from "./ui/Button";
import { 
  doc, 
  updateDoc, 
  increment, 
  getDoc, 
  collection, 
  query, 
  where, 
  onSnapshot, 
  setDoc, 
  deleteDoc 
} from "firebase/firestore";
import { db } from "@/lib/firebase";
import { SKINS_CONFIG } from "@/lib/skins";

export default function GlobalHUD() {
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
    updateProfile,
    gainCoins,
    gameMode,
    bossHp,
    bossMaxHp,
    multiplayer,
    setMultiplayer
  } = useGameStore();

  const gift = useGameStore(s => s.lastGift);
  const setLastGift = useGameStore(s => s.setLastGift);

  const [showAdminAuth, setShowAdminAuth] = useState(false);
  const [adminPassword, setAdminPassword] = useState("");
  const [authError, setAuthError] = useState(false);
  const [mounted, setMounted] = useState(false);
  
  // Real-time Social States
  const [incomingFriendReq, setIncomingFriendReq] = useState<any>(null);
  const [incomingGameInv, setIncomingGameInv] = useState<any>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (gift && gift.timestamp) {
      const msg = `${gift.from || 'Um piloto'} te enviou ${gift.amount} moedas!\n\nMotivo: ${gift.message || "Presente Estelar"}`;
      window.alert(msg);
    }
  }, [gift]);

  // Real-time Social Listeners
  useEffect(() => {
  if (!profile.id || !mounted) return;

  const uid = profile.id.trim();

  console.log("🚀 Listener social ativo:", uid);

  // 🎮 CONVITES DE JOGO
  const qGame = query(
    collection(db, "social_notifications"),
    where("targetUid", "==", uid),
    where("status", "==", "pending")
  );

  const unsubGame = onSnapshot(qGame, (snapshot) => {
    snapshot.forEach((docSnap) => {
  const data = docSnap.data();

  if (data.type === "challenge" || data.type === "game_invite") {
    setIncomingGameInv({ id: docSnap.id, ...data });
  }
});
        const data = change.doc.data();

        if (data.type === "challenge" || data.type === "game_invite") {
          setIncomingGameInv({ id: change.doc.id, ...data });
        }
      }
    });
  });

  // 👤 PEDIDOS DE AMIZADE
  const qFriend = query(
    collection(db, "friend_requests"),
    where("receiverId", "==", uid),
    where("status", "==", "pending")
  );

  const unsubFriend = onSnapshot(qFriend, (snapshot) => {
    snapshot.docChanges().forEach((change) => {
      if (change.type === "added") {
        const data = change.doc.data();
        setIncomingFriendReq({ id: change.doc.id, ...data });
      }
    });
  });

  return () => {
    unsubGame();
    unsubFriend();
  };

}, [profile.id, mounted]);

  const acceptFriend = async () => {
    if (!incomingFriendReq) return;
    try {
      const { fromId, fromName } = incomingFriendReq;
      // Add mutual friendship
      await setDoc(doc(db, "users", profile.id, "friends", fromId), { addedAt: Date.now() });
      await setDoc(doc(db, "users", fromId, "friends", profile.id), { addedAt: Date.now() });
      // Clear notification
      await deleteDoc(doc(db, "friend_requests", incomingFriendReq.id));
      setIncomingFriendReq(null);
      alert(`${fromName} agora é seu aliado!`);
    } catch (e) { console.error(e); }
  };

  const acceptInvite = async () => {
    if (!incomingGameInv) return;
    try {
      const { sessionId, mode } = incomingGameInv;
      const sessSnap = await getDoc(doc(db, "sessions", sessionId));
      if (sessSnap.exists()) {
        const sessData = sessSnap.data();
        setMultiplayer({
          isCoop: true,
          sessionId: sessionId,
          partner: sessData.p1.id === profile.id ? sessData.p2 : sessData.p1
        });
        setGameMode(mode || "classic");
        setPhase(1);
        setGameStatus("playing");
        setScreen("game");
      }
      // Clear notification
      await deleteDoc(doc(db, "social_notifications", incomingGameInv.id));
      setIncomingGameInv(null);
    } catch (e) { console.error(e); }
  };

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

  if (!mounted) return null;

  return (
    <>
      {/* Friend Request Modal */}
      <AnimatePresence>
        {incomingFriendReq && (
          <motion.div
            initial={{ opacity: 0, y: 100 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 100 }}
            className="fixed bottom-10 right-10 z-[300] w-full max-w-xs"
          >
            <div className="glass p-6 rounded-3xl border border-[#00ffaa]/30 shadow-[0_0_30px_rgba(0,255,170,0.2)]">
               <div className="flex items-center gap-3 mb-4">
                  <div className="w-10 h-10 rounded-full bg-[#00ffaa]/10 flex items-center justify-center">
                    <UserPlus className="w-5 h-5 text-[#00ffaa]" />
                  </div>
                  <div>
                    <h4 className="text-white text-sm font-bold uppercase">Novo Aliado</h4>
                    <span className="text-[10px] text-white/50">{incomingFriendReq.fromName} quer se juntar a você</span>
                  </div>
               </div>
               <div className="flex gap-2">
                  <Button variant="primary" className="flex-1 text-xs py-2 bg-[#00ffaa] text-black" onClick={acceptFriend}>ACEITAR</Button>
                  <Button variant="secondary" className="flex-1 text-xs py-2" onClick={async () => {
  await deleteDoc(doc(db, "friend_requests", incomingFriendReq.id));
  setIncomingFriendReq(null);
}}>IGNORAR</Button>
               </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Game Invite Modal */}
      <AnimatePresence>
        {incomingGameInv && (
          <motion.div
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.8 }}
            className="fixed inset-0 z-[400] flex items-center justify-center p-6 bg-black/80 backdrop-blur-md"
          >
            <div className="glass p-8 rounded-[2.5rem] border-2 border-[#c084fc]/40 shadow-[0_0_50px_rgba(192,132,252,0.3)] max-w-sm w-full text-center">
               <div className="w-20 h-20 rounded-full bg-[#c084fc]/20 flex items-center justify-center mx-auto mb-6">
                 <Gamepad2 className="w-10 h-10 text-[#c084fc] animate-pulse" />
               </div>
               <h2 className="text-2xl font-black text-white uppercase tracking-tighter mb-2">Chamado de Combate!</h2>
               <p className="text-white/60 text-sm mb-8 px-4">
                 O piloto <span className="text-[#c084fc] font-bold">{incomingGameInv.fromName}</span> está te convocando para uma missão no modo {incomingGameInv.mode}!
               </p>
               <div className="flex flex-col gap-3">
                  <Button variant="primary" className="w-full py-4 bg-[#c084fc] text-white text-lg font-black" onClick={acceptInvite}>ACEITAR O CHAMADO</Button>
                  <Button variant="secondary" className="w-full" onClick={async () => {
                    await deleteDoc(doc(db, "social_notifications", incomingGameInv.id));
                    setIncomingGameInv(null);
                  }}>FUGIR DA BATALHA</Button>
               </div>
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
                  {profile.name}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-x-4 gap-y-2">
                <div className="flex flex-col">
                   <div className="flex items-center gap-1.5">
                     <Trophy className="w-3.5 h-3.5 text-[#00ffaa]" />
                     <span className="text-white text-sm font-bold font-mono">{currentScore}</span>
                   </div>
                   <span className="text-[8px] text-white/40 uppercase tracking-widest font-bold">Pontos</span>
                </div>
                <div className="flex flex-col">
                   <div className="flex items-center gap-1.5">
                     <span className="text-lg leading-none">🪐</span>
                     <span className="text-white text-sm font-bold font-mono">{currentLives}</span>
                   </div>
                   <span className="text-[8px] text-white/40 uppercase tracking-widest font-bold">Vidas</span>
                </div>
                <div className="flex flex-col">
                   <div className="flex items-center gap-1.5">
                     <Coins className="w-3.5 h-3.5 text-[#facc15]" />
                     <span className="text-white text-sm font-bold font-mono">{profile.coins + currentCoins}</span>
                   </div>
                   <span className="text-[8px] text-white/40 uppercase tracking-widest font-bold">Moedas</span>
                </div>
                <div className="flex flex-col">
                   <div className="flex items-center gap-1.5">
                     <Target className="w-3.5 h-3.5 text-[#c084fc]" />
                     <span className="text-white text-sm font-bold font-mono">{currentLevel}</span>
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
        <AnimatePresence>
          {screen === "game" && gameMode === "boss" && bossMaxHp > 0 && (
            <motion.div
              initial={{ y: -100, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: -100, opacity: 0 }}
              className="absolute top-8 left-1/2 -translate-x-1/2 w-full max-w-md px-6 pointer-events-auto"
            >
              <div className="flex flex-col gap-1.5">
                <div className="flex justify-between items-end">
                   <span className="text-red-500 font-black uppercase tracking-[0.2em] text-xs drop-shadow-[0_0_8px_rgba(255,0,0,0.4)]">Meteoro Titã</span>
                   <span className="text-white/60 font-mono text-[10px]">{Math.ceil(bossHp)} / {bossMaxHp} HP</span>
                </div>
                <div className="w-full h-3 bg-black/60 rounded-full border border-red-500/30 overflow-hidden shadow-[0_0_15px_rgba(255,0,0,0.2)]">
                  <motion.div 
                    initial={{ width: "100%" }}
                    animate={{ width: `${(bossHp / bossMaxHp) * 100}%` }}
                    className="h-full bg-gradient-to-r from-red-600 to-red-400"
                  />
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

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

                <div className="mt-4 pt-4 border-t border-white/10 flex flex-col items-center justify-center relative">
                     <span className="text-xs text-white/40 font-mono tracking-widest flex items-center gap-2 mb-2">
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
