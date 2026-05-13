"use client";

import { motion, AnimatePresence } from "motion/react";
import { X, Trophy, Crosshair, Gamepad2, Award, Target } from "lucide-react";
import { getRankTitle, isVeteran } from "@/lib/ranks";
import { calculateXP, calculateLevel } from "@/lib/milestones";
import { useEffect, useState } from "react";
import { doc, getDoc } from "firebase/firestore";
import { db } from "@/lib/firebase";

interface SocialProfileModalProps {
  friendUid: string;
  onClose: () => void;
}

export default function SocialProfileModal({ friendUid, onClose }: SocialProfileModalProps) {
  const [profileData, setProfileData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchProfile = async () => {
      setLoading(true);
      try {
        const docRef = doc(db, "users", friendUid);
        const snap = await getDoc(docRef);
        if (snap.exists()) {
          setProfileData(snap.data());
        }
      } catch (e) {
        console.error("Error fetching social profile:", e);
      } finally {
        setLoading(false);
      }
    };
    fetchProfile();
  }, [friendUid]);

  if (loading) return (
    <div className="fixed inset-0 z-[600] flex items-center justify-center bg-black/60 backdrop-blur-sm">
      <div className="w-10 h-10 border-4 border-[#00d2ff]/20 border-t-[#00d2ff] rounded-full animate-spin"></div>
    </div>
  );

  if (!profileData) return null;

  const rankTitle = getRankTitle(profileData.highScore || 0);
  const veteran = isVeteran(profileData.totalGames || profileData.playedMatches || 0);

  const totalXP = calculateXP(profileData.enemiesKilled || 0, profileData.playedMatches || profileData.totalGames || 0);
  const currentLevel = calculateLevel(totalXP);
  const nextLevelXP = currentLevel * 1000;
  const currentLevelXP = (currentLevel - 1) * 1000;
  const progressPercent = Math.min(100, ((totalXP - currentLevelXP) / 1000) * 100);

  return (
    <div className="fixed inset-0 z-[600] flex items-center justify-center p-6 bg-black/85 backdrop-blur-md">
      <motion.div 
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        className="w-full max-w-sm glass rounded-[3rem] border-2 border-[#00d2ff]/30 p-8 flex flex-col gap-6 relative shadow-2xl overflow-hidden"
      >
        {/* Background glow */}
        <div className="absolute top-0 right-0 w-32 h-32 bg-[#c084fc]/20 blur-[60px] rounded-full pointer-events-none" />
        <div className="absolute bottom-0 left-0 w-32 h-32 bg-[#00d2ff]/20 blur-[60px] rounded-full pointer-events-none" />

        <button onClick={onClose} className="absolute top-6 right-6 text-white/20 hover:text-white transition-colors z-10">
          <X className="w-6 h-6" />
        </button>

        <div className="flex flex-col items-center gap-4 relative z-10">
           <div className="w-24 h-24 rounded-3xl bg-black/40 border-2 border-white/10 flex items-center justify-center text-5xl relative shadow-xl overflow-hidden">
             {profileData.avatar?.startsWith('data:image') || profileData.avatar?.startsWith('http') ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={profileData.avatar} alt="P" className="w-full h-full object-cover" />
             ) : (
                profileData.avatar || "👾"
             )}
             {veteran && (
                <div className="absolute -top-1 -left-1 bg-yellow-500 rounded-full w-6 h-6 flex items-center justify-center border border-black shadow-lg">
                    <span className="text-xs">⭐</span>
                </div>
             )}
           </div>

           <div className="flex flex-col items-center">
              <h3 className="text-xl font-black text-white uppercase tracking-widest">{profileData.name}</h3>
              <span className="text-[10px] font-bold text-[#00d2ff] uppercase tracking-[0.2em] opacity-60">{rankTitle}</span>
           </div>
        </div>

        <div className="grid grid-cols-2 gap-3 relative z-10">
           <div className="bg-gradient-to-br from-[#00d2ff]/10 to-[#c084fc]/10 p-4 rounded-2xl border border-[#00d2ff]/20 flex flex-col items-center col-span-2">
              <div className="flex justify-between w-full items-center mb-2">
                <div className="flex items-center gap-1.5">
                   <Target className="w-4 h-4 text-[#00d2ff]" />
                   <span className="text-[10px] font-black text-white uppercase tracking-widest">Nível {currentLevel}</span>
                </div>
                <span className="text-[9px] font-mono text-[#00ffaa] font-bold">{progressPercent.toFixed(0)}%</span>
              </div>
              <div className="w-full h-1.5 bg-black/40 rounded-full overflow-hidden border border-white/5">
                <div 
                  className="h-full bg-gradient-to-r from-[#00d2ff] to-[#00ffaa]"
                  style={{ width: `${progressPercent}%` }}
                />
              </div>
           </div>

           <div className="bg-white/5 p-4 rounded-2xl border border-white/5 flex flex-col items-center">
              <Trophy className="w-5 h-5 text-yellow-500 mb-1" />
              <span className="text-[8px] text-white/40 uppercase font-bold tracking-widest">Recorde</span>
              <span className="text-lg font-black text-white">{profileData.highScore || 0}</span>
           </div>
           <div className="bg-white/5 p-4 rounded-2xl border border-white/5 flex flex-col items-center">
              <Gamepad2 className="w-5 h-5 text-[#00d2ff] mb-1" />
              <span className="text-[8px] text-white/40 uppercase font-bold tracking-widest">Partidas</span>
              <span className="text-lg font-black text-white">{profileData.totalGames || profileData.playedMatches || 0}</span>
           </div>
           <div className="bg-white/5 p-4 rounded-2xl border border-white/5 flex flex-col items-center col-span-2">
              <Crosshair className="w-5 h-5 text-[#ff4444] mb-1" />
              <span className="text-[8px] text-white/40 uppercase font-bold tracking-widest">Inimigos Abatidos</span>
              <span className="text-lg font-black text-white uppercase">{profileData.enemiesKilled || 0}</span>
           </div>
        </div>

        {/* Medals / Achievements */}
        <div className="flex flex-col gap-2 relative z-10">
            <div className="flex items-center gap-2 mb-1">
                <Award className="w-4 h-4 text-purple-400" />
                <span className="text-[10px] font-black text-white/60 uppercase tracking-widest">Conquistas</span>
            </div>
            <div className="flex flex-wrap gap-2">
                {profileData.achievements && profileData.achievements.length > 0 ? (
                  profileData.achievements.slice(0, 4).map((ach: string, idx: number) => (
                    <div key={idx} className="w-10 h-10 bg-white/5 rounded-lg border border-white/10 flex items-center justify-center text-lg" title={ach}>
                        🎖️
                    </div>
                  ))
                ) : (
                  <span className="text-[10px] text-white/20 italic">Ainda não conquistou medalhas.</span>
                )}
                {profileData.achievements?.length > 4 && (
                  <div className="w-10 h-10 bg-white/5 rounded-lg border border-white/10 flex items-center justify-center text-[10px] font-bold text-white/40">
                    +{profileData.achievements.length - 4}
                  </div>
                )}
            </div>
        </div>

        <button 
           onClick={onClose}
           className="w-full py-4 bg-white/5 border border-white/10 rounded-2xl text-[10px] font-black text-white/60 hover:bg-white/10 hover:text-white transition-all uppercase tracking-widest"
        >
            Fechar Dossiê
        </button>
      </motion.div>
    </div>
  );
}
