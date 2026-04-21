"use client";

import { useGameStore } from "@/lib/store";
import Button from "@/components/ui/Button";
import ShipPreview from "@/components/ui/ShipPreview";
import { SKINS_CONFIG } from "@/lib/skins";
import { motion, AnimatePresence } from "motion/react";
import {
  X,
  User,
  Trophy,
  Gamepad2,
  Crosshair,
  PenSquare,
  Copy,
  Check,
  AlertCircle,
  Image as ImageIcon,
} from "lucide-react";
import { useState, useRef } from "react";

export default function ProfileScreen() {
  const { setScreen, profile, updateProfile } = useGameStore();
  const [isEditingMode, setIsEditingMode] = useState(false);
  const [editedName, setEditedName] = useState(profile.name);
  const [copied, setCopied] = useState(false);
  const [showAvatarSelector, setShowAvatarSelector] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const avatars = ["👽", "🚀", "👨‍🚀", "🛸", "👾", "🌌", "🤖", "☄️", "🛰️", "🌟", "🌘", "🪐"];

  // Fallback to basic skin if not found
  const currentSkin = SKINS_CONFIG.find(s => s.id === profile.equippedSkin) || SKINS_CONFIG[0];

  const handleSaveName = async () => {
    if (editedName.trim() && editedName.trim() !== profile.name) {
      await updateProfile({ name: editedName.trim() });
    }
    setIsEditingMode(false);
  };

  const copyToClipboard = () => {
    navigator.clipboard.writeText(profile.id);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 800000) { // ~800KB limit for base64 storage
        alert("A imagem é muito grande! Escolha uma menor de 800KB.");
        return;
      }
      const reader = new FileReader();
      reader.onload = (event) => {
        const base64 = event.target?.result as string;
        updateProfile({ avatar: base64 });
        setShowAvatarSelector(false);
      };
      reader.readAsDataURL(file);
    }
  };

  const isEmoji = (str: string) => {
    return !str.startsWith('data:image');
  };

  return (
    <div className="w-full h-full flex flex-col p-6 pt-24 overflow-y-auto pb-10">
      <div className="flex items-center justify-between mb-6">
        <button
          onClick={() => setScreen("menu")}
          className="w-12 h-12 glass rounded-full flex items-center justify-center text-white relative z-[150] pointer-events-auto"
        >
          <X className="w-6 h-6" />
        </button>
        <h2 className="text-3xl font-black uppercase tracking-[0.2em] text-transparent bg-clip-text bg-gradient-to-r from-[#00d2ff] to-[#c084fc] flex items-center gap-2">
          <User className="w-7 h-7 text-[#00d2ff]" />
          Perfil
        </h2>
      </div>

      <div className="glass-panel p-8 rounded-[2rem] flex flex-col gap-8 shadow-2xl border border-white/5">
        {/* Name / Avatar Section */}
        <div className="flex flex-col sm:flex-row items-center gap-6 border-b border-white/10 pb-8 relative">
          <div className="flex flex-col items-center gap-3 shrink-0">
            <button 
              onClick={() => setShowAvatarSelector(!showAvatarSelector)}
              className="w-24 h-24 sm:w-28 sm:h-28 rounded-3xl bg-black/60 flex items-center justify-center shadow-[0_0_30px_rgba(0,210,255,0.15)] border-2 border-white/10 relative overflow-hidden hover:border-[#c084fc]/50 transition-all group"
            >
               <div className="absolute inset-0 w-full h-full rounded-2xl blur-[20px] opacity-20 pointer-events-none" style={{ backgroundColor: currentSkin.colors.main }} />
               {isEmoji(profile.avatar) ? (
                 <div className="text-5xl z-10 group-hover:scale-110 transition-transform">{profile.avatar}</div>
               ) : (
                 // eslint-disable-next-line @next/next/no-img-element
                 <img src={profile.avatar} alt="Avatar" className="w-full h-full object-cover z-10 rounded-2xl" />
               )}
               <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity z-20 flex items-end justify-center pb-2">
                 <span className="text-[10px] text-white font-black uppercase tracking-widest">Trocar</span>
               </div>
            </button>
            
            <AnimatePresence>
              {showAvatarSelector && (
                <motion.div 
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 10 }}
                  className="absolute top-24 left-0 glass p-3 rounded-xl border border-white/20 flex flex-col gap-3 z-[200] shadow-2xl min-w-[180px]"
                >
                  <div className="grid grid-cols-4 gap-2">
                    {avatars.map(av => (
                      <button 
                        key={av} 
                        onClick={() => {
                          updateProfile({ avatar: av });
                          setShowAvatarSelector(false);
                        }}
                        className={`w-10 h-10 flex items-center justify-center rounded-lg hover:bg-white/10 transition-colors text-xl ${profile.avatar === av ? 'bg-[#c084fc]/20 border border-[#c084fc]/40' : ''}`}
                      >
                        {av}
                      </button>
                    ))}
                  </div>
                  
                  <div className="border-t border-white/10 pt-2">
                    <input 
                      type="file" 
                      ref={fileInputRef}
                      onChange={handleFileUpload}
                      accept="image/*"
                      className="hidden"
                    />
                    <button 
                      onClick={() => fileInputRef.current?.click()}
                      className="w-full flex items-center justify-center gap-2 py-2 glass rounded-lg text-[10px] uppercase font-bold tracking-widest text-[#00d2ff] hover:bg-white/5 transition-all"
                    >
                      <ImageIcon className="w-3 h-3" />
                      Escolher da Galeria
                    </button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <div className="flex-1">
            {isEditingMode ? (
              <div className="flex flex-col gap-2">
                <input
                  type="text"
                  value={editedName}
                  onChange={(e) => setEditedName(e.target.value)}
                  className="bg-black/40 border border-[#00d2ff] rounded-xl px-4 py-2 text-white outline-none focus:shadow-[0_0_10px_rgba(0,210,255,0.3)] w-full"
                  maxLength={15}
                  autoFocus
                />
                <div className="flex items-center gap-2 text-[9px] text-yellow-400/80 font-bold uppercase tracking-widest bg-yellow-400/5 p-2 rounded-lg border border-yellow-400/10">
                  <AlertCircle className="w-3 h-3" />
                  Trocar nome altera seu login.
                </div>
                <div className="flex gap-2">
                  <Button
                    variant="primary"
                    className="py-2 text-xs flex-1"
                    onClick={handleSaveName}
                  >
                    OK
                  </Button>
                  <Button
                    variant="secondary"
                    className="py-2 text-xs flex-1"
                    onClick={() => {
                        setEditedName(profile.name);
                        setIsEditingMode(false);
                    }}
                  >
                    X
                  </Button>
                </div>
              </div>
            ) : (
              <div className="flex flex-col">
                <div className="flex items-center gap-3">
                  <h3 className="text-xl sm:text-2xl font-bold text-white uppercase tracking-wider pl-1">
                    {profile.name}
                  </h3>
                  <button
                    onClick={() => setIsEditingMode(true)}
                    className="text-[#9aaec2] hover:text-[#00d2ff] transition-colors"
                  >
                    <PenSquare className="w-4 h-4" />
                  </button>
                </div>
                {/* UID Section */}
                <div className="flex items-center gap-2 mt-3 pl-1">
                  <span className="text-[10px] font-mono text-[#00d2ff] opacity-40 truncate max-w-[150px]">
                    ID: {profile.id}
                  </span>
                  <button 
                    onClick={copyToClipboard}
                    className="text-white/20 hover:text-[#00ffaa] transition-colors"
                    title="Copiar ID"
                  >
                    {copied ? <Check className="w-3 h-3 text-[#00ffaa]" /> : <Copy className="w-3 h-3" />}
                  </button>
                </div>
              </div>
            )}
            <p className="text-[#00d2ff] text-[10px] sm:text-xs mt-3 uppercase tracking-[0.2em] pl-1 font-black opacity-60">
              Piloto Registrado
            </p>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 gap-4">
          <div className="bg-white/5 rounded-2xl p-4 flex flex-col items-center justify-center border border-white/5">
            <Trophy className="w-6 h-6 text-yellow-500 mb-2" />
            <span className="text-[#9aaec2] text-[10px] uppercase tracking-wider">
              Recorde
            </span>
            <span className="text-xl font-bold text-white drop-shadow-[0_0_8px_rgba(255,255,255,0.5)]">
              {profile.highScore}
            </span>
          </div>
          <div className="bg-white/5 rounded-2xl p-4 flex flex-col items-center justify-center border border-white/5">
            <Gamepad2 className="w-6 h-6 text-[#00d2ff] mb-2" />
            <span className="text-[#9aaec2] text-[10px] uppercase tracking-wider">
              Partidas
            </span>
            <span className="text-xl font-bold text-white drop-shadow-[0_0_8px_rgba(0,210,255,0.5)]">
              {profile.totalGames}
            </span>
          </div>
          <div className="bg-white/5 rounded-2xl p-4 flex flex-col items-center justify-center border border-white/5 col-span-2">
            <Crosshair className="w-6 h-6 text-[#ff4444] mb-2" />
            <span className="text-[#9aaec2] text-[10px] uppercase tracking-wider">
              Inimigos Destruídos
            </span>
            <span className="text-xl font-bold text-white drop-shadow-[0_0_8px_rgba(255,68,68,0.5)]">
              {profile.enemiesDestroyed}
            </span>
          </div>
        </div>

        <Button onClick={() => useGameStore.getState().logout()} variant="danger" className="mt-4">
          Sair da Conta
        </Button>
      </div>
    </div>
  );
}
