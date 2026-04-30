"use client";

import { useGameStore } from "@/lib/store";
import Button from "@/components/ui/Button";
import { motion, AnimatePresence } from "motion/react";
import { Users, Globe, Lock, Plus, ArrowLeft, Loader2, Play, Search, Shield } from "lucide-react";
import { useState, useEffect } from "react";
import { collection, query, where, onSnapshot, orderBy, limit } from "firebase/firestore";
import { db, auth } from "@/lib/firebase";
import { assertAuth } from "@/lib/firestore-debug";

export default function MultiplayerHub() {
  const { 
    setScreen, createRoom, joinRoom, user, isAuthReady
  } = useGameStore();

  const [isJoinModalOpen, setIsJoinModalOpen] = useState(false);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [joinCode, setJoinCode] = useState("");
  const [isJoining, setIsJoining] = useState(false);
  const [publicRooms, setPublicRooms] = useState<any[]>([]);
  const [isLoadingRooms, setIsLoadingRooms] = useState(true);

  useEffect(() => {
    if (!user || !isAuthReady) return;

    if (!assertAuth("MultiplayerHub Rooms Listener")) return;

    // Query for public rooms that are waiting for players
    const roomsQuery = query(
      collection(db, "rooms"),
      where("isPublic", "==", true),
      where("status", "==", "waiting"),
      orderBy("createdAt", "desc"),
      limit(10)
    );

    const unsub = onSnapshot(roomsQuery, (snap) => {
      if (!useGameStore.getState().user) {
        unsub();
        return;
      }
      const rooms = snap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setPublicRooms(rooms);
      setIsLoadingRooms(false);
    }, (error) => {
      console.error("Error fetching public rooms:", error);
      setIsLoadingRooms(false);
    });

    return () => unsub();
  }, [isAuthReady, user?.uid]);

  const handleJoin = async (code: string) => {
    setIsJoining(true);
    try {
      await joinRoom(code.toUpperCase());
    } catch (e: any) {
      alert(e.message || "Erro ao entrar na sala");
    } finally {
      setIsJoining(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#05020a] flex flex-col items-center justify-start p-6 overflow-hidden custom-scrollbar">
      {/* Background Decor */}
      <div className="absolute top-0 left-0 w-full h-full overflow-hidden pointer-events-none opacity-20">
        <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-purple-600/30 blur-[120px] rounded-full animate-pulse" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-[#00ffaa]/20 blur-[120px] rounded-full animate-pulse delay-1000" />
      </div>

      <header className="w-full max-w-4xl flex items-center justify-between mb-8 relative z-10">
        <button 
          onClick={() => setScreen("menu")}
          className="p-3 bg-white/5 rounded-2xl border border-white/10 hover:bg-white/10 transition-all group"
        >
          <ArrowLeft className="w-5 h-5 text-white/60 group-hover:text-white group-hover:-translate-x-1 transition-all" />
        </button>
        
        <div className="flex flex-col items-center">
            <h1 className="text-2xl font-black text-white uppercase tracking-[0.3em] font-orbitron drop-shadow-[0_0_15px_rgba(255,255,255,0.2)]">
                HUB MULTIPLAYER
            </h1>
            <span className="text-[10px] font-bold text-[#00ffaa] uppercase tracking-[0.2em] font-orbitron opacity-50">Sincronização de órbita ativa</span>
        </div>

        <div className="w-11" /> {/* Spacer */}
      </header>

      <main className="w-full max-w-4xl grid grid-cols-1 md:grid-cols-12 gap-8 relative z-10 flex-1 overflow-hidden">
        
        {/* Left Panel: Actions */}
        <div className="md:col-span-4 flex flex-col gap-4 h-fit">
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            className="glass rounded-[2rem] border border-white/10 p-6 flex flex-col gap-4 shadow-xl"
          >
            <h3 className="text-xs font-black text-white/40 uppercase tracking-widest font-orbitron mb-2">Comandos da Frota</h3>
            
            <Button 
                variant="primary" 
                className="w-full py-5 bg-[#00ffaa] text-black hover:bg-[#00ffcc] shadow-[0_0_20px_rgba(0,255,170,0.2)] flex items-center justify-center gap-3 font-orbitron font-black text-sm"
                onClick={() => setIsCreateModalOpen(true)}
            >
                <Plus className="w-5 h-5" />
                CRIAR SALA
            </Button>

            <Button 
                variant="secondary" 
                className="w-full py-5 border-white/10 bg-white/5 hover:bg-white/10 flex items-center justify-center gap-3 font-orbitron font-black text-sm"
                onClick={() => setIsJoinModalOpen(true)}
            >
                <Search className="w-5 h-5" />
                ENTRAR COM CÓDIGO
            </Button>
          </motion.div>

          <div className="bg-purple-500/10 rounded-[2rem] border border-purple-500/20 p-6 flex items-center gap-4">
             <Shield className="w-8 h-8 text-purple-400" />
             <div className="flex flex-col">
                <span className="text-[10px] font-black text-purple-400 uppercase tracking-widest">Dica Tática</span>
                <p className="text-white/60 text-[10px] leading-relaxed">Em modo Co-op, as recompensas são divididas para ambos os pilotos!</p>
             </div>
          </div>
        </div>

        {/* Right Panel: Server Browser */}
        <div className="md:col-span-8 flex flex-col h-full overflow-hidden">
           <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            className="flex-1 glass rounded-[2.5rem] border border-white/10 flex flex-col overflow-hidden shadow-2xl"
          >
            <div className="p-6 border-b border-white/10 flex items-center justify-between bg-white/[0.02]">
                <div className="flex items-center gap-3">
                    <Globe className="w-5 h-5 text-[#00ffaa]" />
                    <h3 className="text-sm font-black text-white uppercase tracking-widest font-orbitron">Salas Públicas</h3>
                </div>
                <div className="flex items-center gap-2 px-3 py-1 bg-white/5 rounded-full border border-white/10">
                    <span className="w-1.5 h-1.5 bg-[#00ffaa] rounded-full animate-pulse" />
                    <span className="text-[8px] font-bold text-white/40 uppercase tracking-widest">{publicRooms.length} ATIVAS</span>
                </div>
            </div>

            <div className="flex-1 overflow-y-auto p-6 custom-scrollbar flex flex-col gap-3">
               {isLoadingRooms ? (
                   <div className="flex-1 flex flex-col items-center justify-center gap-4 opacity-30">
                       <Loader2 className="w-10 h-10 animate-spin" />
                       <span className="text-xs font-bold uppercase tracking-widest">Escaneando Setor...</span>
                   </div>
               ) : publicRooms.length === 0 ? (
                   <div className="flex-1 flex flex-col items-center justify-center gap-4 opacity-20 py-20 text-center">
                       <Search className="w-12 h-12 mb-2" />
                       <p className="text-sm font-bold uppercase tracking-widest">Nenhuma órbita pública detectada</p>
                       <p className="text-[10px] lowercase italic">Crie uma sala e convide outros pilotos!</p>
                   </div>
               ) : (
                   publicRooms.map((room) => (
                       <motion.div 
                        key={room.id}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="bg-white/5 border border-white/10 p-5 rounded-[1.5rem] flex items-center justify-between hover:bg-white/[0.08] transition-all group"
                       >
                           <div className="flex items-center gap-4">
                                <div className="w-12 h-12 rounded-full bg-white/5 border border-white/10 flex items-center justify-center text-2xl shadow-inner overflow-hidden">
                                    {room.hostAvatar || "👨‍🚀"}
                                </div>
                                <div className="flex flex-col">
                                    <span className="text-xs font-black text-white uppercase tracking-wide group-hover:text-[#00ffaa] transition-colors">{room.hostName}&apos;s Room</span>
                                    <div className="flex items-center gap-2 mt-1">
                                        <span className="text-[8px] font-black text-white/40 uppercase bg-white/5 px-2 py-0.5 rounded-full">Código: {room.id}</span>
                                        <span className="text-[8px] font-bold text-[#00ffaa] uppercase flex items-center gap-1">
                                            <span className="w-1 h-1 bg-[#00ffaa] rounded-full" />
                                            Aguardando
                                        </span>
                                    </div>
                                </div>
                           </div>

                           <Button 
                            variant="primary" 
                            className="px-6 py-3 bg-[#00ffaa]/10 border-[#00ffaa]/30 text-[#00ffaa] hover:bg-[#00ffaa] hover:text-black font-orbitron font-black text-[10px] uppercase tracking-widest transition-all"
                            onClick={() => handleJoin(room.id)}
                            disabled={isJoining}
                           >
                            {isJoining ? "JUNTANDO..." : "JUNTAR-SE"}
                           </Button>
                       </motion.div>
                   ))
               )}
            </div>
          </motion.div>
        </div>
      </main>

      {/* MODALS */}
      <AnimatePresence>
        {/* Create Room Modal */}
        {isCreateModalOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] bg-black/85 backdrop-blur-xl flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ scale: 0.9, y: 30 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.9, y: 30 }}
              className="w-full max-w-sm glass rounded-[3rem] border-2 border-[#00ffaa]/30 p-10 flex flex-col gap-8 shadow-2xl relative"
            >
              <button 
                onClick={() => setIsCreateModalOpen(false)}
                className="absolute top-6 right-6 text-white/20 hover:text-white transition-colors"
                >
                <X className="w-6 h-6" />
              </button>

              <div className="flex flex-col items-center gap-3">
                <Plus className="w-12 h-12 text-[#00ffaa]" />
                <h3 className="text-2xl font-black text-white uppercase tracking-widest font-orbitron">Configurar Nave</h3>
                <p className="text-white/40 text-[10px] text-center uppercase tracking-widest font-bold">Escolha a visibilidade da sua órbita</p>
              </div>

              <div className="flex flex-col gap-4">
                 <button 
                  onClick={() => {
                      createRoom(true);
                      setIsCreateModalOpen(false);
                  }}
                  className="group flex items-center gap-5 p-5 bg-white/5 border border-white/10 rounded-2xl hover:bg-[#00ffaa]/10 hover:border-[#00ffaa]/30 transition-all text-left"
                 >
                    <div className="w-12 h-12 bg-[#00ffaa]/10 rounded-xl flex items-center justify-center group-hover:scale-110 transition-transform">
                        <Globe className="w-6 h-6 text-[#00ffaa]" />
                    </div>
                    <div className="flex flex-col">
                        <span className="text-sm font-black text-white uppercase tracking-wide group-hover:text-[#00ffaa] transition-colors">Sala Pública</span>
                        <span className="text-[10px] text-white/40 font-bold uppercase tracking-tighter">Aparecerá na lista do hub</span>
                    </div>
                 </button>

                 <button 
                  onClick={() => {
                      createRoom(false);
                      setIsCreateModalOpen(false);
                  }}
                  className="group flex items-center gap-5 p-5 bg-white/5 border border-white/10 rounded-2xl hover:bg-purple-600/10 hover:border-purple-600/30 transition-all text-left"
                 >
                    <div className="w-12 h-12 bg-purple-600/10 rounded-xl flex items-center justify-center group-hover:scale-110 transition-transform">
                        <Lock className="w-6 h-6 text-purple-400" />
                    </div>
                    <div className="flex flex-col">
                        <span className="text-sm font-black text-white uppercase tracking-wide group-hover:text-purple-400 transition-colors">Sala Privada</span>
                        <span className="text-[10px] text-white/40 font-bold uppercase tracking-tighter">Apenas via código direto</span>
                    </div>
                 </button>
              </div>
            </motion.div>
          </motion.div>
        )}

        {/* Join Direct Modal */}
        {isJoinModalOpen && (
           <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] bg-black/85 backdrop-blur-xl flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ scale: 0.9, y: 30 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.9, y: 30 }}
              className="w-full max-w-sm glass rounded-[3rem] border-2 border-white/20 p-10 flex flex-col gap-8 shadow-2xl relative"
            >
              <button 
                onClick={() => setIsJoinModalOpen(false)}
                className="absolute top-6 right-6 text-white/20 hover:text-white transition-colors"
                >
                <X className="w-6 h-6" />
              </button>

              <div className="flex flex-col items-center gap-3">
                <Search className="w-12 h-12 text-white/60" />
                <h3 className="text-2xl font-black text-white uppercase tracking-widest font-orbitron">Inserir Código</h3>
                <p className="text-white/40 text-[10px] text-center uppercase tracking-widest font-bold">Conexão direta encriptada</p>
              </div>

              <div className="flex flex-col gap-6">
                <input 
                    type="text" 
                    maxLength={4}
                    placeholder="XXXX"
                    value={joinCode}
                    onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                    className="bg-white/5 border-2 border-white/10 rounded-2xl py-6 px-6 text-center text-4xl font-black text-[#00ffaa] tracking-[0.5em] focus:border-[#00ffaa]/50 outline-none transition-all placeholder:text-white/5 font-orbitron"
                />

                <Button 
                    variant="primary" 
                    className="w-full py-5 bg-[#00ffaa] text-black hover:bg-[#00ffcc] shadow-[0_0_20px_rgba(0,255,170,0.2)] font-orbitron font-black text-sm uppercase tracking-widest disabled:opacity-20 translate-y-1"
                    disabled={joinCode.length < 4 || isJoining}
                    onClick={() => handleJoin(joinCode)}
                >
                    {isJoining ? "CONECTANDO..." : "VINCULAR ÓRBITA"}
                </Button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function X(props: any) {
    return (
      <svg
        {...props}
        xmlns="http://www.w3.org/2000/svg"
        width="24"
        height="24"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M18 6 6 18" />
        <path d="m6 6 12 12" />
      </svg>
    )
}
