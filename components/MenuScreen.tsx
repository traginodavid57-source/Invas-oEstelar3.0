"use client";

import { useGameStore } from "@/lib/store";
import { getRankTitle, isVeteran } from "@/lib/ranks";
import Button from "@/components/ui/Button";
import { motion } from "motion/react";
import { calculateXP, calculateLevel } from "@/lib/milestones";
import { Play, Trophy, ShoppingCart, User, Shield, Zap, X, Users, Coins, Skull, Send, Copy, Check, UserPlus, Gift, Trash2, Target } from "lucide-react";
import { AnimatePresence } from "motion/react";
import { useEffect, useState } from "react";
import { collection, query, orderBy, limit, getDocs, onSnapshot, doc, getDoc, setDoc, addDoc, where } from "firebase/firestore";
import { db, auth } from "@/lib/firebase";
import { sendFriendRequest, sendGameInvite, removeFriend } from "@/lib/social-actions";
import { assertAuth } from "@/lib/firestore-debug";
import { audio } from "@/lib/audio";

import SocialProfileModal from "./SocialProfileModal";

export default function MenuScreen() {
  const { 
    setScreen, profile, setGameMode, setPhase, setGameStatus, setMultiplayer, 
    setIsRewardsModalOpen, setRewardsTab, transferCoins, user, isAuthReady,
    setIsGloryTrailOpen
  } = useGameStore();

  useEffect(() => {
    // We let app/page.tsx handle the initial BGM play on interaction
    // But we ensure the settings are respected if they change
    if (isAuthReady && profile?.settings?.musicEnabled) {
      audio.playBGM("menu");
    } else {
      audio.stopBGM();
    }
  }, [isAuthReady, profile?.settings?.musicEnabled]);

  const handleUserInteraction = () => {
    // This is called by the root div click
    // It ensures that even if app/page.tsx listener was removed, we still try to play
    audio.playBGM("menu");
  };

  const [isModuleModalOpen, setIsModuleModalOpen] = useState(false);
  const [isSocialModalOpen, setIsSocialModalOpen] = useState(false);
  const [isModeChoiceOpen, setIsModeChoiceOpen] = useState<string | null>(null);
  const [isInviteModalOpen, setIsInviteModalOpen] = useState(false);
  const [onlineFriends, setOnlineFriends] = useState<any[]>([]);
  const [topPlayers, setTopPlayers] = useState<
    { name: string; score: number; avatar?: string }[]
  >([]);

  // Social Logic for Modal
  const [friendUid, setFriendUid] = useState("");
  const [isAddingFriend, setIsAddingFriend] = useState(false);
  const [copied, setCopied] = useState(false);
  const [showGiftModal, setShowGiftModal] = useState<{ id: string, name: string } | null>(null);
  const [giftAmount, setGiftAmount] = useState(100);
  const [giftMessage, setGiftMessage] = useState("");
  const [selectedFriendProfile, setSelectedFriendProfile] = useState<string | null>(null);

  const handleAddFriend = async () => {
    if (!friendUid.trim() || !user || friendUid === user.uid) return;
    setIsAddingFriend(true);
    try {
      const targetRef = doc(db, "users", friendUid.trim());
      const targetSnap = await getDoc(targetRef);
      if (!targetSnap.exists()) {
        alert("Piloto não encontrado!");
      } else {
        const targetName = targetSnap.data()?.name || "Piloto";
        await sendFriendRequest(friendUid.trim(), targetName);
        setFriendUid("");
        alert("Pedido de aliança enviado!");
      }
    } catch (e) {
      console.error(e);
    } finally {
      setIsAddingFriend(false);
    }
  };

  const handleSendGift = async () => {
    if (!showGiftModal) return;
    try {
      const finalMessage = giftMessage.trim() || "Presente enviado!";
      await transferCoins(showGiftModal.id, giftAmount, finalMessage);
      alert("Transferência realizada com sucesso!");
      setShowGiftModal(null);
      setGiftMessage(""); 
    } catch (e: any) {
      alert(e.message || "Erro na transferência");
    }
  };

  const copyToClipboard = () => {
    if (!user) return;
    navigator.clipboard.writeText(user.uid);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  useEffect(() => {
    if (!user || !user.uid || !isAuthReady) return;
    
    if (!assertAuth("MenuScreen Friend Listener")) return;

    // Updated friend listener to use the global 'friends' collection
    const q = query(collection(db, "friends"), where("users", "array-contains", user.uid));
    
    const unsub = onSnapshot(q, async (snapshot) => {
       const currentUser = useGameStore.getState().user;
       if (!currentUser || currentUser.uid !== user.uid) return;
       
       const friendsData = await Promise.all(snapshot.docs.map(async (fDoc) => {
         const data = fDoc.data();
         const friendId = data.users.find((id: string) => id !== user.uid);
         if (!friendId) return null;
         
         const friendSnap = await getDoc(doc(db, "users", friendId));
         if (friendSnap.exists()) {
           return { id: friendId, ...friendSnap.data() } as any;
         }
         return null;
       }));

       // Deduplicate by ID and ensure ID exists
       const filtered = friendsData.filter((f): f is any => f !== null && f.id);
       const unique = Array.from(new Map(filtered.map(f => [f.id, f])).values());
       
       setOnlineFriends(unique);
    }, (err) => {
      console.error("Friends listener error (MenuScreen):", err);
    });
    return () => unsub();
  }, [user?.uid, isAuthReady]);

  useEffect(() => {
    const fetchTop = async () => {
      if (!user || !isAuthReady) return;
      if (!assertAuth("MenuScreen fetchTop")) return;
      try {
        const q = query(
          collection(db, "placar"),
          orderBy("pontos", "desc"),
          limit(5),
        );
        const snap = await getDocs(q);
        const players = snap.docs.map((doc) => ({
          name: doc.data().nome || "Piloto X",
          score: doc.data().pontos || 0,
          avatar: doc.data().avatar || "👽"
        }));
        setTopPlayers(players);
      } catch (err) {
        console.error("Failed to fetch leaderboard", err);
      }
    };
    fetchTop();
  }, [isAuthReady, user]);

  const isEmoji = (str?: string) => {
    return !str?.startsWith('data:image') && !str?.startsWith('http');
  };

  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) return null;

  const rankTitle = getRankTitle(profile.highScore || 0);
  const veteran = isVeteran(profile.totalGames || 0);

  return (
    <div 
      className="w-full min-h-full flex flex-col items-center justify-center p-6 relative z-10 pt-24 pb-12"
      onClick={handleUserInteraction}
    >
      {/* Top Profile Header */}
      <motion.div
        initial={{ y: -50, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        className="fixed top-6 left-6 z-50 flex items-center gap-4 pointer-events-auto cursor-pointer p-3 rounded-3xl glass-panel border border-[#00d2ff]/30 shadow-[0_0_20px_rgba(0,210,255,0.2)] group"
        onClick={() => setScreen("profile")}
      >
        {/* Veteran Star Badge */}
        {veteran && (
          <div className="absolute -top-1 -left-1 z-[60] bg-yellow-500 rounded-full w-5 h-5 flex items-center justify-center border border-black shadow-[0_0_10px_rgba(255,215,0,0.8)]">
             <span className="text-[10px]">⭐</span>
          </div>
        )}

        <div className="w-12 h-12 rounded-full bg-gradient-to-br from-[#00d2ff] to-[#c084fc] flex items-center justify-center text-xl shadow-[0_0_15px_rgba(0,210,255,0.5)] border-2 border-white/20 relative overflow-hidden shrink-0">
          {isEmoji(profile.avatar) ? (
            <span className="relative z-10">{profile.avatar || '👽'}</span>
          ) : (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={profile.avatar || '👽'} alt="Avatar" className="w-full h-full object-cover z-10" />
          )}
          <div className="absolute inset-0 bg-black/10" />
        </div>
        <div className="flex flex-col pr-2">
          <span className="text-[10px] text-[#00d2ff] uppercase tracking-[0.2em] font-orbitron font-bold">
            {String(profile.name || "Piloto X")}
          </span>
          <div className="flex items-center gap-2 mt-0.5">
            <span className="text-white text-xs font-bold flex items-center gap-1 drop-shadow-[0_0_8px_rgba(255,215,0,0.8)]">
              <Coins className="w-3 h-3 text-yellow-500" />
              {Number(profile?.balance || 0)}
            </span>
            <div 
              className="flex items-center gap-1 bg-white/5 px-2 py-0.5 rounded-full hover:bg-[#00d2ff]/20 transition-all cursor-pointer"
              onClick={(e) => {
                e.stopPropagation();
                setIsGloryTrailOpen(true);
              }}
            >
              <Target className="w-2.5 h-2.5 text-[#00d2ff]" />
              <span className="text-white font-mono font-bold text-[9px]">Lvl {calculateLevel(calculateXP(profile.enemiesKilled || 0, profile.playedMatches || 0))}</span>
            </div>
          </div>
        </div>
      </motion.div>

      <motion.div
        initial={{ scale: 0.8, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ duration: 0.5, type: "spring" }}
        className="flex flex-col items-center mt-8 mb-10"
      >
        <h1 className="text-5xl sm:text-6xl font-black text-center uppercase tracking-[0.3em] neon-text-primary mb-2">
          Invasão
        </h1>
        <h2 className="text-3xl sm:text-4xl font-black text-center uppercase tracking-[0.4em] text-transparent bg-clip-text bg-gradient-to-r from-purple-400 to-pink-500 drop-shadow-[0_0_15px_rgba(192,132,252,0.8)]">
          Estelar
        </h2>
      </motion.div>

      <div className="w-full max-w-sm flex flex-col gap-4">
        <Button
          variant="primary"
          onClick={() => setIsModuleModalOpen(true)}
          className="py-5 text-xl mb-2"
        >
          <Play fill="currentColor" className="w-6 h-6" />
          Módulos de Combate
        </Button>

        <Button 
          variant="secondary" 
          onClick={() => {
            setRewardsTab("checkin");
            setIsRewardsModalOpen(true);
          }}
          className="py-4 border-yellow-500/50 text-yellow-500 shadow-[0_0_15px_rgba(255,215,0,0.1)] mb-2"
        >
          <Gift className="w-5 h-5" />
          RECOMPENSAS DIÁRIAS
        </Button>

        <Button 
          variant="secondary" 
          onClick={() => setScreen("multiplayer-hub")}
          className="py-4 border-[#00ffaa]/50 text-[#00ffaa] shadow-[0_0_15px_rgba(0,255,170,0.1)] mb-4"
        >
          <Users className="w-5 h-5" />
          MULTIPLAYER
        </Button>

        {/* Module Selection Modal */}
        <AnimatePresence>
          {isModuleModalOpen && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-[200] bg-black/80 backdrop-blur-md flex items-center justify-center p-6 overflow-y-auto"
            >
              <motion.div
                initial={{ scale: 0.9, y: 20 }}
                animate={{ scale: 1, y: 0 }}
                exit={{ scale: 0.9, y: 20 }}
                className="w-full max-w-md glass p-8 rounded-[2.5rem] border-2 border-[#00d2ff]/30 shadow-[0_0_50px_rgba(0,210,255,0.2)] relative"
              >
                <button
                  onClick={() => setIsModuleModalOpen(false)}
                  className="absolute top-6 right-6 w-10 h-10 bg-white/10 rounded-full flex items-center justify-center text-white border border-white/10 hover:bg-white/20 transition-all"
                >
                  <X className="w-5 h-5" />
                </button>

                <h2 className="text-xl font-black text-center uppercase tracking-[0.2em] text-[#00d2ff] mb-6 drop-shadow-[0_0_10px_rgba(0,210,255,0.5)]">
                  MÓDULOS DE COMBATE
                </h2>

                <div className="grid grid-cols-2 gap-3">
                  <motion.div
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={() => {
                        setIsModeChoiceOpen("classic");
                        setIsModuleModalOpen(false);
                    }}
                    className="flex flex-col items-center gap-2 glass p-3 rounded-2xl border border-white/10 hover:border-[#00d2ff]/50 cursor-pointer transition-all bg-gradient-to-br from-white/5 to-transparent text-center"
                  >
                    <Shield className="w-6 h-6 text-[#00d2ff]" />
                    <div className="flex flex-col">
                      <span className="text-white font-bold uppercase tracking-tighter text-[10px]">Clássico</span>
                      <span className="text-white/40 text-[7px] italic mt-[-2px]">Desafio de resistência</span>
                    </div>
                  </motion.div>

                  <motion.div
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={() => {
                        setIsModeChoiceOpen("boss");
                        setIsModuleModalOpen(false);
                    }}
                    className="flex flex-col items-center gap-2 glass p-3 rounded-2xl border border-white/10 hover:border-red-500/50 cursor-pointer transition-all bg-gradient-to-br from-red-500/10 to-transparent text-center"
                  >
                    <Zap className="w-6 h-6 text-red-500" />
                    <div className="flex flex-col">
                      <span className="text-white font-bold uppercase tracking-tighter text-[10px]">Chefe</span>
                      <span className="text-white/40 text-[7px] italic mt-[-2px]">Duelo contra Titãs</span>
                    </div>
                  </motion.div>

                  <motion.div
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={() => {
                        setIsModeChoiceOpen("gold_rush");
                        setIsModuleModalOpen(false);
                    }}
                    className="flex flex-col items-center gap-2 glass p-3 rounded-2xl border border-white/10 hover:border-yellow-500/50 cursor-pointer transition-all bg-gradient-to-br from-yellow-500/10 to-transparent text-center"
                  >
                    <Coins className="w-6 h-6 text-yellow-500" />
                    <div className="flex flex-col">
                      <span className="text-white font-bold uppercase tracking-tighter text-[10px]">Ouro</span>
                      <span className="text-white/40 text-[7px] italic mt-[-2px]">Moedas bônus (Sem tiros)</span>
                    </div>
                  </motion.div>

                  <motion.div
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={() => {
                        setIsModeChoiceOpen("extreme");
                        setIsModuleModalOpen(false);
                    }}
                    className="flex flex-col items-center gap-2 glass p-3 rounded-2xl border border-white/10 hover:border-red-600/50 cursor-pointer transition-all bg-gradient-to-br from-red-600/10 to-transparent text-center"
                  >
                    <Skull className="w-6 h-6 text-red-600" />
                    <div className="flex flex-col">
                      <span className="text-white font-bold uppercase tracking-tighter text-[10px]">Extremo</span>
                      <span className="text-white/40 text-[7px] italic mt-[-2px]">Sobreviva sem armas</span>
                    </div>
                  </motion.div>

                  <motion.div
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={() => {
                        setIsModeChoiceOpen("invasion");
                        setIsModuleModalOpen(false);
                    }}
                    className="flex flex-col items-center gap-2 glass p-3 rounded-2xl border border-white/10 hover:border-purple-500/50 cursor-pointer transition-all bg-gradient-to-br from-purple-500/10 to-transparent text-center"
                  >
                    <Users className="w-6 h-6 text-purple-500" />
                    <div className="flex flex-col">
                      <span className="text-white font-bold uppercase tracking-tighter text-[10px]">Invasão</span>
                      <span className="text-white/40 text-[7px] italic mt-[-2px]">Naves que atiram de volta</span>
                    </div>
                  </motion.div>

                  <motion.div
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={() => {
                        setIsModeChoiceOpen("fleet_defense");
                        setIsModuleModalOpen(false);
                    }}
                    className="flex flex-col items-center gap-2 glass p-3 rounded-2xl border border-white/10 hover:border-blue-500/50 cursor-pointer transition-all bg-gradient-to-br from-blue-500/10 to-transparent text-center"
                  >
                    <Shield className="w-6 h-6 text-blue-500" />
                    <div className="flex flex-col">
                      <span className="text-white font-bold uppercase tracking-tighter text-[10px]">Frota</span>
                      <span className="text-white/40 text-[7px] italic mt-[-2px]">Não deixe passar nenhum!</span>
                    </div>
                  </motion.div>

                  <motion.div
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={() => {
                        setIsModeChoiceOpen("time_race");
                        setIsModuleModalOpen(false);
                    }}
                    className="flex flex-col items-center gap-2 glass p-3 rounded-2xl border border-white/10 hover:border-cyan-500/50 cursor-pointer transition-all bg-gradient-to-br from-cyan-500/10 to-transparent text-center"
                  >
                    <Play className="w-6 h-6 text-cyan-500" />
                    <div className="flex flex-col">
                      <span className="text-white font-bold uppercase tracking-tighter text-[10px]">Tempo</span>
                      <span className="text-white/40 text-[7px] italic mt-[-2px]">Destrua cristais p/ ganhar tempo</span>
                    </div>
                  </motion.div>

                  <motion.div
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={() => {
                        setIsModeChoiceOpen("chaos_roulette");
                        setIsModuleModalOpen(false);
                    }}
                    className="flex flex-col items-center gap-2 glass p-3 rounded-2xl border border-white/10 hover:border-orange-500/50 cursor-pointer transition-all bg-gradient-to-br from-orange-500/10 to-transparent text-center"
                  >
                    <Zap className="w-6 h-6 text-orange-500" />
                    <div className="flex flex-col">
                      <span className="text-white font-bold uppercase tracking-tighter text-[10px]">Caos</span>
                      <span className="text-white/40 text-[7px] italic mt-[-2px]">Armas mudam a cada 10s</span>
                    </div>
                  </motion.div>

                  <motion.div
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={() => {
                        setIsModeChoiceOpen("pvp_duel");
                        setIsModuleModalOpen(false);
                    }}
                    className="flex flex-col items-center gap-2 glass p-3 rounded-2xl border-2 border-[#00ffaa]/50 hover:border-[#00ffaa] cursor-pointer transition-all bg-[#00ffaa]/10 text-center col-span-2"
                  >
                    <Users className="w-6 h-6 text-[#00ffaa]" />
                    <div className="flex flex-col">
                      <span className="text-[#00ffaa] font-black uppercase tracking-widest text-[11px]">Duelo Estelar (PvP)</span>
                      <span className="text-[#00ffaa]/60 text-[8px] italic mt-[-2px]">Envie meteoros para o rival</span>
                    </div>
                  </motion.div>
                </div>

                <div className="mt-6">
                  <Button variant="secondary" onClick={() => setIsModuleModalOpen(false)} className="w-full">
                    FECHAR
                  </Button>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Play Mode Choice Modal */}
        <AnimatePresence>
          {isModeChoiceOpen && (
             <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-[400] bg-black/90 backdrop-blur-xl flex items-center justify-center p-6"
            >
               <motion.div
                initial={{ scale: 0.9, y: 20 }}
                animate={{ scale: 1, y: 0 }}
                exit={{ scale: 0.9, y: 20 }}
                className="w-full max-w-sm glass p-8 rounded-[2.5rem] border-2 border-[#c084fc]/30 shadow-[0_0_50px_rgba(192,132,252,0.2)] relative"
              >
                 <button onClick={() => setIsModeChoiceOpen(null)} className="absolute top-6 right-6 text-white/40 hover:text-white">
                    <X className="w-6 h-6" />
                 </button>
                 <h2 className="text-xl font-black text-center uppercase tracking-[0.2em] text-white mb-8">Como deseja jogar?</h2>
                 <div className="flex flex-col gap-4">
                    <Button variant="primary" onClick={() => {
                       const mode = isModeChoiceOpen!;
                       setGameMode(mode as any);
                       setPhase(1);
                       setGameStatus("playing");
                       setScreen("game");
                       setIsModeChoiceOpen(null);
                    }} className="py-6">
                       JOGAR SOZINHO
                    </Button>
                    <Button variant="secondary" onClick={() => {
                       setScreen("multiplayer-hub");
                       setIsModeChoiceOpen(null);
                    }} className="py-6 border-[#c084fc]/50 text-[#c084fc]">
                       JOGAR COM AMIGO (CO-OP)
                    </Button>
                 </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>


        {/* Invite Friend Modal */}
        <AnimatePresence>
          {isInviteModalOpen && (
             <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-[500] bg-black/95 backdrop-blur-3xl flex items-center justify-center p-6"
            >
               <motion.div
                initial={{ scale: 0.9, y: 20 }}
                animate={{ scale: 1, y: 0 }}
                exit={{ scale: 0.9, y: 20 }}
                className="w-full max-w-sm glass p-8 rounded-[2.5rem] border-2 border-[#00d2ff]/30"
              >
                 <button onClick={() => setIsInviteModalOpen(false)} className="absolute top-6 right-6 text-white/40 hover:text-white">
                    <X className="w-6 h-6" />
                 </button>
                 <h2 className="text-xl font-black text-center uppercase tracking-widest text-[#00d2ff] mb-6">Convidar Aliança</h2>
                 <div className="flex flex-col gap-3 max-h-[300px] overflow-y-auto mb-6">
                    {onlineFriends.map((friend, idx) => (
                       <div key={`inv-${friend.id}-${idx}`} className="flex justify-between items-center bg-white/5 p-4 rounded-2xl border border-white/10">
                          <div className="flex items-center gap-3">
                             <div className="w-10 h-10 rounded-full bg-white/10 flex items-center justify-center text-lg shrink-0">
                                {isEmoji(friend.avatar) ? friend.avatar : '👽'}
                             </div>
                             <span className="text-white font-bold text-sm truncate max-w-[120px]">{friend.name}</span>
                          </div>
                          <button 
                             onClick={async () => {
                                // Logic: create session, save in DB as pending invite, or just start co-op
                                const sessionId = `coop_${user.uid}_${Date.now()}`;
                                const sessionRef = doc(db, "sessions", sessionId);
                                await setDoc(sessionRef, {
                                   id: sessionId,
                                   p1: { id: user.uid, name: profile.name, avatar: profile.avatar, x: 0, y: 0, lives: 3, isDead: false },
                                   p2: { id: friend.id, name: friend.name, avatar: friend.avatar, x: 0, y: 0, lives: 3, isDead: false },
                                   mode: isModeChoiceOpen,
                                   status: 'waiting',
                                   createdAt: Date.now()
                                });
                                
                                 // Send invitation notification via unified social collection
                                 await sendGameInvite(friend.id, friend.name, sessionId, isModeChoiceOpen || "classic");

                                setMultiplayer({
                                   isCoop: true,
                                   sessionId: sessionId,
                                   partner: { 
                                      id: friend.id, 
                                      name: friend.name, 
                                      avatar: friend.avatar,
                                      x: 0, y: 0, lives: 3, isDead: false
                                   }
                                });

                                setGameMode(isModeChoiceOpen as any);
                                setPhase(1);
                                setGameStatus("playing");
                                setScreen("game");
                                setIsInviteModalOpen(false);
                                setIsModeChoiceOpen(null);
                                alert(`Convite enviado para ${friend.name}! Aguardando entrada...`);
                             }}
                             className="p-3 bg-[#00d2ff]/20 text-[#00d2ff] rounded-xl hover:bg-[#00d2ff]/30 transition-all"
                          >
                             <Send className="w-4 h-4" />
                          </button>
                       </div>
                    ))}
                    {onlineFriends.length === 0 && (
                       <p className="text-center text-white/30 text-xs italic py-10">Nenhum piloto online encontrado.</p>
                    )}
                 </div>
                 <Button variant="secondary" onClick={() => setIsInviteModalOpen(false)} className="w-full">VOLTAR</Button>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Central Social Modal */}
        <AnimatePresence>
          {isSocialModalOpen && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-[450] bg-black/80 backdrop-blur-md flex items-center justify-center p-6"
            >
              <div className="w-full max-w-sm">
                  <motion.div 
                    initial={{ scale: 0.9, y: 20 }}
                    animate={{ scale: 1, y: 0 }}
                    className="glass p-8 rounded-[2.5rem] border-2 border-[#00d2ff]/30 shadow-[0_0_50px_rgba(0,210,255,0.2)] relative"
                  >
                    <button onClick={() => setIsSocialModalOpen(false)} className="absolute top-6 right-6 text-white/40 hover:text-white">
                      <X className="w-6 h-6" />
                    </button>
                    <h2 className="text-2xl font-black text-[#00d2ff] mb-6 uppercase tracking-widest text-center">Central Social</h2>
                    
                    {/* My UID Section */}
                    <div className="mb-6 p-4 glass rounded-2xl border border-white/5 bg-white/5">
                        <span className="text-[10px] text-white/40 font-bold uppercase block mb-3">Seu Código de Aliança</span>
                        <div className="flex items-center justify-between">
                            <code className="text-[#00d2ff] font-mono text-xs truncate max-w-[150px]">{user?.uid}</code>
                            <button 
                                onClick={copyToClipboard} 
                                className="flex items-center gap-1 text-[10px] font-bold text-white/40 hover:text-[#00ffaa] transition-all uppercase"
                            >
                                {copied ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                                {copied ? "Copiado" : "Copiar"}
                            </button>
                        </div>
                    </div>

                    {/* Add Friend Section */}
                    <div className="flex flex-col gap-3 mb-8">
                       <span className="text-[10px] text-white/40 uppercase font-bold tracking-widest">Adicionar Amigo</span>
                       <div className="flex gap-2">
                          <input
                            value={friendUid}
                            onChange={(e) => setFriendUid(e.target.value)}
                            placeholder="ID do Piloto..."
                            className="flex-1 bg-black/40 border border-white/10 rounded-xl px-4 py-3 text-white text-xs focus:outline-none focus:border-[#00d2ff]/50"
                          />
                          <Button
                            variant="primary"
                            className="aspect-square p-3 h-auto"
                            onClick={handleAddFriend}
                            disabled={isAddingFriend}
                          >
                            <UserPlus className="w-5 h-5" />
                          </Button>
                       </div>
                    </div>

                    {/* Friend List Selection for Invite */}
                    <div className="flex flex-col gap-3 max-h-[250px] overflow-y-auto mb-4 custom-scrollbar">
                       <span className="text-[10px] text-white/40 uppercase font-bold tracking-widest block mb-1">Lista de Aliança</span>
                       {onlineFriends.map((friend, idx) => (
                          <div key={`soc-${friend.id}-${idx}`} className="flex justify-between items-center bg-white/5 p-4 rounded-2xl border border-white/10">
                             <button 
                                onClick={() => setSelectedFriendProfile(friend.id)}
                                className="flex items-center gap-3 flex-1 hover:opacity-70 transition-all text-left"
                             >
                                <div className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center text-sm shrink-0 overflow-hidden">
                                   {isEmoji(friend.avatar) ? friend.avatar : (
                                       // eslint-disable-next-line @next/next/no-img-element
                                       <img src={friend.avatar} alt={friend.name} className="w-full h-full object-cover" />
                                   )}
                                </div>
                                <span className="text-white font-bold text-sm truncate max-w-[100px]">{friend.name}</span>
                             </button>
                             <div className="flex gap-2">
                                <button 
                                    onClick={() => setShowGiftModal({ id: friend.id, name: friend.name })}
                                    className="p-2 glass rounded-lg text-yellow-500 hover:bg-yellow-500/10 transition-colors"
                                    title="Enviar Presente"
                                >
                                    <Gift className="w-4 h-4" />
                                </button>
                                <button 
                                    onClick={() => {
                                        setIsModeChoiceOpen("boss"); // Default to boss if not chosen yet? 
                                        // Or better, just open invite logic
                                        setIsInviteModalOpen(true);
                                        setIsSocialModalOpen(false);
                                    }}
                                    className="p-2 bg-[#00ffaa]/10 text-[#00ffaa] rounded-lg hover:bg-[#00ffaa]/20 transition-colors"
                                    title="Convidar"
                                >
                                    <Send className="w-4 h-4" />
                                </button>
                                <button 
                                    onClick={async (e) => {
                                        e.stopPropagation();
                                        console.log("🗑️ Tentando remover amigo. Meu ID:", user.uid, "| ID do Amigo:", friend.id);
                                        try {
                                            await removeFriend(user.uid, friend.id);
                                            console.log("✅ Remoção concluída no banco de dados.");
                                        } catch (error) {
                                            console.error("❌ Erro ao clicar na lixeira:", error);
                                        }
                                    }}
                                    className="p-2 text-red-500 hover:text-red-400 transition-colors"
                                    title="Desfazer amizade"
                                >
                                    <Trash2 size={20} />
                                </button>
                             </div>
                          </div>
                       ))}
                       {onlineFriends.length === 0 && (
                          <p className="text-center text-white/10 text-xs italic py-6">Nenhum piloto na lista.</p>
                       )}
                    </div>
                 </motion.div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Gift Modal (Social context) */}
        <AnimatePresence>
            {showGiftModal && (
            <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="fixed inset-0 z-[600] bg-black/80 backdrop-blur-md flex items-center justify-center p-6"
            >
                <motion.div
                initial={{ scale: 0.9, y: 20 }}
                animate={{ scale: 1, y: 0 }}
                className="w-full max-w-sm glass p-8 rounded-[2.5rem] border-2 border-yellow-500/30 shadow-[0_0_50px_rgba(255,215,0,0.2)]"
                >
                <h3 className="text-xl font-black text-center uppercase tracking-widest text-yellow-500 mb-6">Enviar Recursos</h3>
                <p className="text-center text-white/60 text-xs mb-8">Transferindo para <span className="text-white font-bold">{showGiftModal.name}</span></p>

                <div className="flex flex-col gap-6">
                    <div className="flex flex-col gap-2">
                        <span className="text-[10px] text-white/40 uppercase font-bold tracking-widest">Quantidade</span>
                        <input
                        type="number"
                        value={giftAmount}
                        onChange={(e) => setGiftAmount(parseInt(e.target.value) || 0)}
                        className="bg-black/60 border border-white/10 rounded-xl px-4 py-3 text-white text-center font-black text-2xl focus:outline-none focus:border-yellow-500/50"
                        />
                        <div className="flex justify-between text-[8px] text-white/30 uppercase mt-1">
                        <span>Saldo: {profile?.balance || 0} Moedas</span>
                        <span className={giftAmount > (profile?.balance || 0) ? "text-red-500" : ""}>Restante: {(profile?.balance || 0) - giftAmount}</span>
                        </div>
                    </div>

                    <div className="flex flex-col gap-2">
                        <span className="text-[10px] text-white/40 uppercase font-bold tracking-widest">Motivo ou Mensagem</span>
                        <textarea
                        value={giftMessage}
                        onChange={(e) => setGiftMessage(e.target.value)}
                        placeholder="Escreva o motivo aqui..."
                        maxLength={100}
                        rows={3}
                        className="bg-black/60 border border-white/10 rounded-xl px-4 py-3 text-white text-xs resize-none focus:outline-none focus:border-yellow-500/50"
                        />
                    </div>

                    <div className="flex gap-4 mt-4">
                        <Button variant="secondary" className="flex-1" onClick={() => setShowGiftModal(null)}>CANCELAR</Button>
                        <Button 
                            variant="primary" 
                            className="flex-1 bg-yellow-500 text-black hover:bg-yellow-400"
                            onClick={handleSendGift}
                            disabled={giftAmount <= 0 || giftAmount > (profile?.balance || 0)}
                        >
                        ENVIAR
                        </Button>
                    </div>
                </div>
                </motion.div>
            </motion.div>
            )}
        </AnimatePresence>

        <div className="grid grid-cols-2 gap-4">
          <Button variant="secondary" onClick={() => setScreen("shop")}>
            <ShoppingCart className="w-5 h-5 text-[#00ffaa]" />
            Loja
          </Button>
          <Button variant="secondary" onClick={() => setScreen("profile")}>
            <User className="w-5 h-5 text-[#00d2ff]" />
            Perfil
          </Button>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <Button 
            variant="secondary" 
            onClick={() => {
              console.log("🏆 Clique no botão Ranking detectado!");
              setScreen("leaderboard");
            }}
          >
            <Trophy className="w-5 h-5 text-[#ffd966]" />
            Ranking
          </Button>
          <Button variant="secondary" onClick={() => setIsSocialModalOpen(true)}>
            <Users className="w-5 h-5 text-[#c084fc]" />
            Social
          </Button>
        </div>
      </div>

      {topPlayers.length > 0 && (
        <motion.div
          initial={{ y: 50, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.3 }}
          className="mt-10 w-full max-w-sm glass rounded-[2rem] p-5 border-t border-[#00d2ff]/30 shadow-[0_-5px_30px_rgba(0,210,255,0.1)]"
        >
          <h3 className="text-[#a0e9ff] text-sm uppercase tracking-[0.2em] font-bold mb-4 text-center flex items-center justify-center gap-2">
            <Trophy className="w-4 h-4 text-yellow-500" />
            Top 5 Global
          </h3>
          <div className="flex flex-col gap-2">
            {topPlayers.map((p, i) => (
              <div
                key={i}
                className="flex justify-between items-center py-2 border-b border-white/5 last:border-0 font-mono text-sm"
              >
                <span className="text-white flex items-center gap-2">
                  <div className="w-6 h-6 rounded-md bg-white/5 flex items-center justify-center text-[10px] border border-white/10 relative overflow-hidden shrink-0">
                    {isEmoji(p.avatar) ? (
                      <span className="relative z-10">{p.avatar || '👽'}</span>
                    ) : (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={p.avatar || ''} alt={String(p.name || 'Piloto')} className="w-full h-full object-cover z-10" />
                    )}
                  </div>
                  {String(p.name || "Piloto X")}
                </span>
                <span className="text-[#00ffaa] font-bold">{Number(p.score || 0)}</span>
              </div>
            ))}
          </div>
        </motion.div>
      )}

      {/* Social Profile Modal v8.2 */}
      <AnimatePresence>
        {selectedFriendProfile && (
          <SocialProfileModal 
            friendUid={selectedFriendProfile} 
            onClose={() => setSelectedFriendProfile(null)} 
          />
        )}
      </AnimatePresence>
    </div>
  );
}
