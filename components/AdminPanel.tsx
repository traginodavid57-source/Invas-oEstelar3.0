"use client";

import { useState } from "react";
import { useGameStore } from "@/lib/store";
import { db } from "@/lib/firebase";
import { doc, setDoc, Timestamp } from "firebase/firestore";
import { Trophy, Zap, Clock } from "lucide-react";

export default function AdminPanel() {
  const { profile, triggerGlobalEvent } = useGameStore();
  const [promoName, setPromoName] = useState("");
  const [promoCoins, setPromoCoins] = useState<number>(1000);
  const [isCreating, setIsCreating] = useState(false);
  const [status, setStatus] = useState<{ message: string; type: "success" | "error" } | null>(null);

  if (profile.role !== "admin") return null;

  const handleGenerateCode = async () => {
    if (!promoName.trim()) return;
    setIsCreating(true);
    setStatus(null);

    const code = promoName.trim().toUpperCase();
    
    try {
      const expirationDate = new Date();
      expirationDate.setDate(expirationDate.getDate() + 30);

      await setDoc(doc(db, "promoCodes", code), {
        rewardCoins: promoCoins,
        rewardItems: [],
        expirationDate: Timestamp.fromDate(expirationDate),
        createdAt: Timestamp.now(),
        createdBy: profile.id
      });

      setStatus({ message: `CÓDIGO ${code} GERADO COM SUCESSO!`, type: "success" });
      setPromoName("");
    } catch (e) {
      console.error("Error generating promo code", e);
      setStatus({ message: "ERRO AO GERAR CÓDIGO.", type: "error" });
    } finally {
      setIsCreating(false);
    }
  };

  return (
    <div className="flex flex-col gap-4 mb-6">
      <div className="flex flex-col gap-2 bg-orange-500/10 p-4 rounded-2xl border border-orange-500/20 font-orbitron">
        <h3 className="text-white/70 text-[10px] uppercase font-bold tracking-widest mb-2 flex items-center gap-2">
          <Zap className="w-3 h-3 text-orange-500" />
          CONTROLE CLIMÁTICO GLOBAL
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          <button 
            onClick={() => triggerGlobalEvent('solar_storm')} 
            className="bg-orange-600/80 hover:bg-orange-600 text-black text-[9px] font-black py-2 rounded-lg transition-all"
          >
            TEMPESTADE SOLAR
          </button>
          <button 
            onClick={() => triggerGlobalEvent('gravity_anomaly')} 
            className="bg-purple-600/80 hover:bg-purple-600 text-white text-[9px] font-black py-2 rounded-lg transition-all"
          >
            ANOMALIA GRAVIT.
          </button>
          <button 
            onClick={() => triggerGlobalEvent(null)} 
            className="bg-red-600/80 hover:bg-red-600 text-white text-[9px] font-black py-2 rounded-lg transition-all"
          >
            LIMPAR CLIMA
          </button>
        </div>
      </div>

      <div className="flex flex-col gap-3 bg-yellow-500/10 p-4 rounded-2xl border border-yellow-500/20 font-orbitron">
        <h3 className="text-white/70 text-[10px] uppercase font-bold tracking-widest mb-2 flex items-center gap-2">
          <Trophy className="w-3 h-3 text-yellow-500" />
          GERADOR DE CÓDIGOS (ADMIN)
        </h3>
        
        <div className="flex flex-col sm:flex-row gap-2">
          <input 
            type="text"
            value={promoName}
            onChange={(e) => setPromoName(e.target.value.toUpperCase())}
            placeholder="NOME DO CÓDIGO"
            className="flex-1 bg-black/40 border border-white/10 rounded-lg px-3 py-2 text-[10px] text-white outline-none focus:border-yellow-500/40 transition-all font-mono"
          />
          <input 
            type="number"
            value={promoCoins}
            onChange={(e) => setPromoCoins(Number(e.target.value))}
            placeholder="MOEDAS"
            className="w-full sm:w-24 bg-black/40 border border-white/10 rounded-lg px-3 py-2 text-[10px] text-white outline-none focus:border-yellow-500/40 transition-all font-mono"
          />
          <button 
            onClick={handleGenerateCode}
            disabled={isCreating || !promoName.trim()}
            className="bg-yellow-500/80 hover:bg-yellow-500 disabled:opacity-50 text-black text-[9px] font-black px-4 py-2 rounded-lg transition-all whitespace-nowrap"
          >
            {isCreating ? "GERANDO..." : "GERAR CÓDIGO"}
          </button>
        </div>

        <div className="flex items-center gap-1 text-[8px] text-white/40 uppercase tracking-tighter">
          <Clock className="w-2 h-2" />
          <span>EXPIRA AUTOMATICAMENTE EM 30 DIAS</span>
        </div>

        {status && (
          <p className={`text-[9px] font-bold uppercase tracking-widest mt-1 ${status.type === 'success' ? 'text-[#00ffaa]' : 'text-red-400'}`}>
            {status.message}
          </p>
        )}
      </div>
    </div>
  );
}
