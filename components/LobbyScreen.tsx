"use client";

import { useGameStore } from "@/lib/store";
import { getRankTitle, isVeteran } from "@/lib/ranks";
import Button from "@/components/ui/Button";
import { motion, AnimatePresence } from "motion/react";
import { Users, X, Loader2, Play, User as UserIcon, Globe, Lock } from "lucide-react";
import { useState, useEffect } from "react";
import { doc, onSnapshot } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { assertAuth } from "@/lib/firestore-debug";

export default function LobbyScreen() {
  const { 
    roomCode, isHost, roomStatus, leaveRoom, startGameFromLobby, profile, user, isAuthReady 
  } = useGameStore();

  const [guestInfo, setGuestInfo] = useState<{name: string, avatar: string, score: number, matches: number} | null>(null);
  const [hostInfo, setHostInfo] = useState<{name: string, avatar: string, score: number, matches: number} | null>(null);
  const [isPublic, setIsPublic] = useState(false);

  useEffect(() => {
    if (!roomCode || !user || !isAuthReady) return;
    
    if (!assertAuth("LobbyScreen Room Listener")) return;

    const unsub = onSnapshot(doc(db, "rooms", roomCode), (snap) => {
      // Re-verify auth from store
      if (!useGameStore.getState().user) {
        unsub();
        return;
      }
      if (snap.exists()) {
        const data = snap.data();
        if (data.guestId) {
          setGuestInfo({ 
             name: data.guestName, 
             avatar: data.guestAvatar, 
             score: data.guestHighScore || 0, 
             matches: data.guestMatches || 0 
          });
        } else {
          setGuestInfo(null);
        }
        setHostInfo({ 
           name: data.hostName, 
           avatar: data.hostAvatar, 
           score: data.hostHighScore || 0, 
           matches: data.hostMatches || 0 
        });
        setIsPublic(!!data.isPublic);
      }
    }, (err) => {
      console.error("Lobby snapshot error:", err);
      leaveRoom();
    });

    return () => unsub();
  }, [roomCode]);

  const isEmoji = (str?: string) => {
    return !str?.startsWith('data:image') && !str?.startsWith('http');
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#05020a] flex flex-col items-center justify-center p-6 overflow-hidden">
      {/* Background Decor */}
      <div className="absolute top-0 left-0 w-full h-full overflow-hidden pointer-events-none opacity-20">
        <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-purple-600/30 blur-[120px] rounded-full animate-pulse" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-[#00ffaa]/20 blur-[120px] rounded-full animate-pulse delay-1000" />
      </div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-md glass rounded-[3rem] border-2 border-white/10 p-8 relative flex flex-col items-center gap-8 shadow-2xl"
      >
        <div className="flex flex-col items-center gap-2">
            <div className="bg-[#00ffaa]/10 p-3 rounded-2xl border border-[#00ffaa]/20 mb-2">
                <Globe className="w-8 h-8 text-[#00ffaa]" />
            </div>
            <h2 className="text-2xl font-black text-white uppercase tracking-widest font-orbitron">Multiplayer Lobby</h2>
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-2 px-4 py-1 bg-white/5 rounded-full border border-white/10">
                  <span className="w-2 h-2 bg-[#00ffaa] rounded-full animate-pulse" />
                  <span className="text-[10px] font-bold text-white/60 tracking-tighter uppercase">Região: Brasil SUL</span>
              </div>
              <div className={`flex items-center gap-2 px-4 py-1 rounded-full border ${isPublic ? 'bg-[#00ffaa]/10 border-[#00ffaa]/20' : 'bg-purple-500/10 border-purple-500/20'}`}>
                  {isPublic ? <Globe className="w-3 h-3 text-[#00ffaa]" /> : <Lock className="w-3 h-3 text-purple-400" />}
                  <span className={`text-[10px] font-bold tracking-tighter uppercase ${isPublic ? 'text-[#00ffaa]' : 'text-purple-400'}`}>
                    {isPublic ? 'PÚBLICA' : 'PRIVADA'}
                  </span>
              </div>
            </div>
        </div>

        {/* Room Code Card */}
        <div className="w-full bg-white/5 rounded-3xl p-6 border border-white/10 flex flex-col items-center gap-2 relative overflow-hidden group">
            <div className="absolute inset-0 bg-gradient-to-br from-purple-500/5 to-[#00ffaa]/5 opacity-0 group-hover:opacity-100 transition-opacity" />
            <span className="text-[10px] font-black text-white/40 uppercase tracking-[0.3em] font-orbitron">CÓDIGO DA SALA</span>
            <span className="text-5xl font-black text-[#00ffaa] tracking-[0.2em] font-orbitron drop-shadow-[0_0_15px_rgba(0,255,170,0.4)]">
                {roomCode}
            </span>
        </div>

        {/* Players Grid */}
        <div className="w-full grid grid-cols-2 gap-4">
            {/* Host */}
            <div className="flex flex-col items-center gap-3 p-4 bg-white/5 rounded-2xl border border-white/10 relative overflow-hidden">
                <div className="absolute top-2 left-2 px-2 py-0.5 bg-purple-500/20 rounded-full border border-purple-500/30">
                    <span className="text-[8px] font-black text-purple-400 uppercase">Host</span>
                </div>
                <div className="w-16 h-16 rounded-full bg-white/5 border border-white/10 flex items-center justify-center text-3xl shadow-inner overflow-hidden relative">
                    {/* Veteran Star */}
                    {isVeteran(hostInfo?.matches || profile.totalGames || 0) && (
                        <div className="absolute top-0 right-0 z-20 bg-yellow-500 rounded-full w-4 h-4 flex items-center justify-center border border-black shadow-lg">
                           <span className="text-[8px]">⭐</span>
                        </div>
                    )}
                    {isEmoji(hostInfo?.avatar || profile.avatar) ? (
                        <span className="relative z-10">{hostInfo?.avatar || profile.avatar || "👨‍🚀"}</span>
                    ) : (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img 
                          src={hostInfo?.avatar || profile.avatar} 
                          alt="Host" 
                          className="w-full h-full object-cover z-10" 
                          onError={(e) => {
                            (e.target as any).style.display = 'none';
                            (e.target as any).parentElement.innerHTML += '<svg class="w-8 h-8 text-white/20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"></path><circle cx="12" cy="7" r="4"></circle></svg>';
                          }}
                        />
                    )}
                </div>
                <span className="text-xs font-bold text-white truncate w-full text-center">
                    {hostInfo?.name || profile.name}
                </span>
                <span className="text-[8px] font-bold text-white/40 uppercase tracking-widest -mt-2">
                    {getRankTitle(hostInfo?.score || profile.highScore || 0)}
                </span>
                <div className="flex items-center gap-1">
                    <span className="w-1.5 h-1.5 bg-[#00ffaa] rounded-full" />
                    <span className="text-[8px] font-bold text-[#00ffaa] uppercase">Online</span>
                </div>
            </div>

            {/* Guest */}
            <div className={`flex flex-col items-center gap-3 p-4 rounded-2xl border transition-all relative overflow-hidden ${
                guestInfo ? 'bg-white/5 border-white/10' : 'bg-white/5 border-white/5 border-dashed opacity-50'
            }`}>
               {guestInfo ? (
                   <>
                        <div className="absolute top-2 left-2 px-2 py-0.5 bg-[#00ffaa]/20 rounded-full border border-[#00ffaa]/30">
                            <span className="text-[8px] font-black text-[#00ffaa] uppercase">Guest</span>
                        </div>
                        <div className="w-16 h-16 rounded-full bg-white/5 border border-white/10 flex items-center justify-center text-3xl shadow-inner overflow-hidden relative">
                            {isVeteran(guestInfo.matches) && (
                                <div className="absolute top-0 right-0 z-20 bg-yellow-500 rounded-full w-4 h-4 flex items-center justify-center border border-black shadow-lg">
                                   <span className="text-[8px]">⭐</span>
                                </div>
                            )}
                            {isEmoji(guestInfo.avatar) ? (
                                <span className="relative z-10">{guestInfo.avatar}</span>
                            ) : (
                                // eslint-disable-next-line @next/next/no-img-element
                                <img 
                                  src={guestInfo.avatar} 
                                  alt="Guest" 
                                  className="w-full h-full object-cover z-10" 
                                  onError={(e) => {
                                    (e.target as any).style.display = 'none';
                                    (e.target as any).parentElement.innerHTML += '<svg class="w-8 h-8 text-white/20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"></path><circle cx="12" cy="7" r="4"></circle></svg>';
                                  }}
                                />
                            )}
                        </div>
                        <span className="text-xs font-bold text-white truncate w-full text-center">
                            {guestInfo.name}
                        </span>
                        <span className="text-[8px] font-bold text-white/40 uppercase tracking-widest -mt-2">
                            {getRankTitle(guestInfo.score)}
                        </span>
                        <div className="flex items-center gap-1">
                            <span className="w-1.5 h-1.5 bg-[#00ffaa] rounded-full" />
                            <span className="text-[8px] font-bold text-[#00ffaa] uppercase">Ready</span>
                        </div>
                   </>
               ) : (
                   <>
                        <div className="w-16 h-16 rounded-full bg-white/5 border border-white/10 flex items-center justify-center">
                            <Loader2 className="w-8 h-8 text-white/20 animate-spin" />
                        </div>
                        <span className="text-xs font-bold text-white/30 italic">Aguardando...</span>
                   </>
               )}
            </div>
        </div>

        {/* Status Messaging */}
        <div className="text-center">
            {roomStatus === 'waiting' && <p className="text-white/40 text-[10px] italic">Compartilhe o código para convidar um parceiro de voo!</p>}
            {roomStatus === 'ready' && isHost && <p className="text-[#00ffaa] text-[10px] font-bold uppercase tracking-widest animate-pulse">Tripulação Completa! Pronto para o salto?</p>}
            {roomStatus === 'ready' && !isHost && <p className="text-white/60 text-[10px] italic italic">Equipado e pronto! Aguardando o Host saltar...</p>}
        </div>

        {/* Action Buttons */}
        <div className="w-full flex flex-col gap-3">
            {isHost && (
                <Button 
                    variant="primary" 
                    className="w-full py-4 text-sm font-black flex items-center justify-center gap-2 group disabled:opacity-30 disabled:grayscale"
                    disabled={roomStatus !== 'ready'}
                    onClick={() => startGameFromLobby()}
                >
                    <Play className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                    SALTAR PARA PARTIDA
                </Button>
            )}
            
            <Button 
                variant="secondary" 
                className="w-full py-4 text-sm font-black flex items-center justify-center gap-2"
                onClick={() => leaveRoom()}
            >
                <X className="w-4 h-4" />
                ABANDONAR SALA
            </Button>
        </div>
      </motion.div>
    </div>
  );
}
