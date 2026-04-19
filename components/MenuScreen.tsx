"use client";

import { useGameStore } from "@/lib/store";
import Button from "@/components/ui/Button";
import { motion } from "motion/react";
import { Play, Trophy, ShoppingCart, User, Settings } from "lucide-react";
import { useEffect, useState } from "react";
import { collection, query, orderBy, limit, getDocs } from "firebase/firestore";
import { db } from "@/lib/firebase";

export default function MenuScreen() {
  const { setScreen } = useGameStore();
  const [topPlayers, setTopPlayers] = useState<
    { name: string; score: number }[]
  >([]);

  useEffect(() => {
    const fetchTop = async () => {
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
        }));
        setTopPlayers(players);
      } catch (err) {
        console.error("Failed to fetch leaderboard", err);
      }
    };
    fetchTop();
  }, []);

  return (
    <div className="w-full min-h-full flex flex-col items-center justify-center p-6 relative z-10 pt-24 pb-12">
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
          onClick={() => setScreen("game")}
          className="py-5 text-xl mb-2"
        >
          <Play fill="currentColor" className="w-6 h-6" />
          Módulos de Combate
        </Button>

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
          <Button variant="secondary" onClick={() => setScreen("leaderboard")}>
            <Trophy className="w-5 h-5 text-[#ffd966]" />
            Ranking
          </Button>
          {/* Settings button could open a modal or just be handled via HUD, prompt asked for it in menu too */}
          <Button
            variant="secondary"
            onClick={() => useGameStore.getState().setIsSettingsOpen(true)}
          >
            <Settings className="w-5 h-5 text-[#a0e9ff]" />
            Ajustes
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
                  <span
                    className={`w-5 text-center ${i === 0 ? "text-yellow-400" : i === 1 ? "text-gray-300" : i === 2 ? "text-[#cd7f32]" : "text-[#5f9ccf]"}`}
                  >
                    #{i + 1}
                  </span>
                  {p.name}
                </span>
                <span className="text-[#00ffaa] font-bold">{p.score}</span>
              </div>
            ))}
          </div>
        </motion.div>
      )}
    </div>
  );
}
