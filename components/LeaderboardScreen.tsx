"use client";

import { useGameStore } from "@/lib/store";
import Button from "@/components/ui/Button";
import { motion } from "motion/react";
import { X, Trophy } from "lucide-react";
import { useEffect, useState } from "react";
import { collection, query, orderBy, limit, getDocs } from "firebase/firestore";
import { db, auth } from "@/lib/firebase";
import { assertAuth } from "@/lib/firestore-debug";

export default function LeaderboardScreen({ onClose }: { onClose?: () => void }) {
  console.log("🏆 LeaderboardScreen MONTADO");
  const { setScreen, user, isAuthReady } = useGameStore();
  const [leaders, setLeaders] = useState<{ name: string; score: number; avatar?: string }[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchLeaders = async () => {
      if (!user || !isAuthReady) return;
      if (!assertAuth("LeaderboardScreen fetchLeaders")) return;
      try {
        const q = query(
          collection(db, "placar"),
          orderBy("pontos", "desc"),
          limit(15),
        );
        const snap = await getDocs(q);
        const players = snap.docs.map((doc) => ({
          name: doc.data().nome || "Piloto X",
          score: doc.data().pontos || 0,
          avatar: doc.data().avatar || "👽"
        }));
        setLeaders(players);
      } catch (err) {
        console.error("Failed to fetch leaderboard", err);
      } finally {
        setLoading(false);
      }
    };
    fetchLeaders();
  }, [isAuthReady, user]);

  const isEmoji = (str?: string) => {
    return !str?.startsWith('data:image') && !str?.startsWith('http');
  };

  const handleClose = () => {
    if (onClose) onClose();
    else setScreen("menu");
  };

  return (
    <div className="fixed inset-0 z-[10050] bg-black/95 backdrop-blur-3xl flex items-center justify-center p-6 sm:p-10 pointer-events-auto">
      <div className="w-full max-w-2xl h-full flex flex-col pt-10">
        <div className="flex items-center justify-between mb-8">
          <button
            onClick={handleClose}
            className="w-14 h-14 glass rounded-3xl flex items-center justify-center text-white relative z-[10010] border border-white/20 hover:bg-white/10 transition-all"
          >
            <X className="w-7 h-7" />
          </button>
          <h2 className="text-4xl font-black uppercase tracking-[0.3em] text-transparent bg-clip-text bg-gradient-to-r from-[#ffd966] via-[#ffaa33] to-[#ffd966] flex items-center gap-4 drop-shadow-[0_0_20px_rgba(255,170,51,0.3)] font-orbitron">
            <Trophy className="w-10 h-10 text-[#ffd966]" />
            Ranking
          </h2>
        </div>

        <div className="flex-1 glass-panel p-8 rounded-[2.5rem] flex flex-col min-h-[50vh] overflow-y-auto custom-scrollbar border border-white/10 shadow-[0_0_100px_rgba(0,0,0,0.5)]">
        {loading ? (
          <div className="flex-1 flex items-center justify-center">
            <div className="w-8 h-8 border-4 border-t-[#ffd966] border-[#0e1a26] rounded-full animate-spin" />
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            {leaders.map((p, idx) => (
              <motion.div
                key={idx}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: idx * 0.05 }}
                className={`flex justify-between items-center p-4 rounded-[1rem] border ${idx === 0 ? "bg-yellow-500/10 border-yellow-500/50 shadow-[0_0_15px_rgba(255,215,0,0.2)]" : idx === 1 ? "bg-gray-300/10 border-gray-300/50" : idx === 2 ? "bg-[#cd7f32]/10 border-[#cd7f32]/50" : "bg-white/5 border-white/10"}`}
              >
                <div className="flex items-center gap-4">
                  <span
                    className={`text-xl font-black w-6 text-center ${idx === 0 ? "text-yellow-400" : idx === 1 ? "text-gray-300" : idx === 2 ? "text-[#cd7f32]" : "text-[#5f9ccf]"}`}
                  >
                    #{idx + 1}
                  </span>
                  <div className="w-10 h-10 rounded-xl bg-black/40 flex items-center justify-center text-lg border border-white/10 relative overflow-hidden shrink-0">
                    {isEmoji(p.avatar) ? (
                      <span className="relative z-10">{p.avatar || '👽'}</span>
                    ) : (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={p.avatar || ''} alt={p.name} className="w-full h-full object-cover z-10" />
                    )}
                  </div>
                  <span className="text-white font-bold tracking-wider">
                    {p.name}
                  </span>
                </div>
                <span className="text-[#00ffaa] font-black drop-shadow-[0_0_8px_rgba(0,255,170,0.5)]">
                  {p.score}
                </span>
              </motion.div>
            ))}

            {leaders.length === 0 && (
              <div className="text-center text-[#9aaec2] py-10 uppercase tracking-widest text-sm">
                Nenhum placar registrado ainda.
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  </div>
  );
}
