"use client";

import { useGameStore } from "@/lib/store";
import Button from "@/components/ui/Button";
import ShipPreview from "@/components/ui/ShipPreview";
import { SKINS_CONFIG } from "@/lib/skins";
import { motion } from "motion/react";
import {
  X,
  User,
  Trophy,
  Gamepad2,
  Crosshair,
  PenSquare,
} from "lucide-react";
import { useState } from "react";

export default function ProfileScreen() {
  const { setScreen, profile, updateProfile } = useGameStore();
  const [isEditingMode, setIsEditingMode] = useState(false);
  const [editedName, setEditedName] = useState(profile.name);

  // Fallback to basic skin if not found
  const currentSkin = SKINS_CONFIG.find(s => s.id === profile.equippedSkin) || SKINS_CONFIG[0];

  const handleSaveName = async () => {
    if (editedName.trim() && editedName.trim() !== profile.name) {
      await updateProfile({ name: editedName.trim() });
    }
    setIsEditingMode(false);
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

      <div className="glass-panel p-6 rounded-[2rem] flex flex-col gap-6">
        {/* Name / Avatar Section */}
        <div className="flex items-center gap-4 border-b border-white/10 pb-6">
          <div className="w-20 h-20 shrink-0 rounded-2xl bg-black/60 flex items-center justify-center shadow-[0_0_20px_rgba(0,210,255,0.2)] border-2 border-white/10 relative overflow-hidden">
             <div className="absolute inset-0 w-full h-full rounded-2xl blur-[20px] opacity-20 pointer-events-none" style={{ backgroundColor: currentSkin.colors.main }} />
             <ShipPreview skin={currentSkin} className="w-14 h-14" />
          </div>
          <div className="flex-1">
            {isEditingMode ? (
              <div className="flex flex-col gap-2">
                <input
                  type="text"
                  value={editedName}
                  onChange={(e) => setEditedName(e.target.value)}
                  className="bg-black/40 border border-[#00d2ff] rounded-xl px-4 py-2 text-white outline-none focus:shadow-[0_0_10px_rgba(0,210,255,0.3)]"
                  maxLength={15}
                  autoFocus
                />
                <Button
                  variant="primary"
                  className="py-2 text-xs"
                  onClick={handleSaveName}
                >
                  Salvar
                </Button>
              </div>
            ) : (
              <div className="flex items-center gap-3">
                <h3 className="text-xl sm:text-2xl font-bold text-white uppercase tracking-wider pl-1">
                  {profile.name}
                </h3>
                <button
                  onClick={() => setIsEditingMode(true)}
                  className="text-[#9aaec2] hover:text-[#00d2ff] transition-colors"
                >
                  <PenSquare className="w-5 h-5" />
                </button>
              </div>
            )}
            <p className="text-[#9aaec2] text-sm mt-1 uppercase tracking-widest text-[10px] pl-1">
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
