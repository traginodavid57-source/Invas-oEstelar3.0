"use client";

import { useState } from "react";
import { useGameStore } from "@/lib/store";
import { db } from "@/lib/firebase";
import { doc, setDoc, Timestamp } from "firebase/firestore";
import { Trophy, Zap, Clock, Users, Search, Gift } from "lucide-react";
import { SHIPS_CONFIG } from "@/lib/ships";
import { DRONES_CONFIG } from "@/lib/drones";
import { SKINS_CONFIG } from "@/lib/skins";

const WEAPONS = [
  { id: "laser_basic", name: "Laser Padrão" },
  { id: "triple_shot", name: "Tiro Triplo" },
  { id: "plasma_cannon", name: "Canhão de Plasma" },
];

const UPGRADES = [
  { id: "velocidadeTiro", name: "Velocidade de Tiro" },
  { id: "cadenciaTiro", name: "Cadência de Tiro" },
  { id: "duracaoEscudo", name: "Duração do Escudo" },
  { id: "multiplicador", name: "Multiplicador de Moedas" },
  { id: "vidasExtras", name: "Vidas Iniciais" },
];

const CONSUMABLES = [
  { id: "escudo_manual", name: "Escudo Manual" },
  { id: "bomba_limpeza", name: "Bomba de Limpeza" },
  { id: "super_tiro", name: "Super Tiro" },
];

export default function AdminPanel() {
  const { profile, triggerGlobalEvent, searchUserByEmail, adminGrantItem } = useGameStore();
  const [promoName, setPromoName] = useState("");
  const [promoCoins, setPromoCoins] = useState<number>(1000);
  const [isCreating, setIsCreating] = useState(false);
  const [status, setStatus] = useState<{ message: string; type: "success" | "error" } | null>(null);

  // Reward Manager States
  const [targetSearch, setTargetSearch] = useState("");
  const [targetUser, setTargetUser] = useState<{ id: string, name: string } | null>(null);
  const [isSearching, setIsSearching] = useState(false);
  const [rewardType, setRewardType] = useState<string>("ship");
  const [rewardId, setRewardId] = useState<string>("");
  const [rewardValue, setRewardValue] = useState<number>(1);
  const [upgradeLevel, setUpgradeLevel] = useState<number>(1);
  const [isGranting, setIsGranting] = useState(false);

  if (!profile?.isAdmin) return null;

  const handleSearchUser = async () => {
    if (!targetSearch.trim()) return;
    setIsSearching(true);
    setStatus(null);
    try {
      // Check if it's an ID (usually long string) or email
      let result = null;
      if (targetSearch.includes("@")) {
        result = await searchUserByEmail(targetSearch);
      } else {
        // Assume it's a direct ID entry
        result = { id: targetSearch, name: "Usuário ID" };
      }

      if (result) {
        setTargetUser(result);
        setStatus({ message: `USUÁRIO ENCONTRADO: ${result.name}`, type: "success" });
      } else {
        setStatus({ message: "USUÁRIO NÃO ENCONTRADO.", type: "error" });
      }
    } catch (e) {
      setStatus({ message: "ERRO NA BUSCA.", type: "error" });
    } finally {
      setIsSearching(false);
    }
  };

  const handleGrantReward = async () => {
    if (!targetUser || !rewardId) return;
    setIsGranting(true);
    setStatus(null);
    try {
      const finalValue = rewardType === "upgrade" ? upgradeLevel : rewardValue;
      await adminGrantItem(targetUser.id, rewardType, rewardId, finalValue);
      
      const label = rewardType === 'balance' ? `${finalValue} MOEDAS` : 
                   rewardType === 'upgrade' ? `UPGRADE ${rewardId} LÍVEL ${finalValue}` :
                   `ITEM ${rewardId}`;
                   
      setStatus({ message: `SUCESSO! ${label} ENVIADO PARA ${targetUser.name}!`, type: "success" });
    } catch (e) {
      setStatus({ message: "ERRO AO ENVIAR RECOMPENSA.", type: "error" });
    } finally {
      setIsGranting(false);
    }
  };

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
        createdBy: profile?.id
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

      {/* GERENCIADOR DE RECOMPENSAS */}
      <div className="flex flex-col gap-4 bg-purple-500/10 p-4 rounded-2xl border border-purple-500/20 font-orbitron">
        <h3 className="text-white/70 text-[10px] uppercase font-bold tracking-widest mb-2 flex items-center gap-2">
            <Gift className="w-3 h-3 text-purple-500" />
            GERENCIADOR DE RECOMPENSAS
        </h3>

        {/* User Selection */}
        <div className="flex flex-col gap-2 bg-black/20 p-3 rounded-xl border border-white/5">
            <label className="text-[8px] text-white/40 uppercase tracking-widest font-bold">1. Selecionar Alvo</label>
            <div className="flex gap-2">
                <input 
                    type="text"
                    value={targetSearch}
                    onChange={(e) => setTargetSearch(e.target.value)}
                    placeholder="E-mail ou ID do Piloto"
                    className="flex-1 bg-black/40 border border-white/10 rounded-lg px-3 py-2 text-[10px] text-white outline-none focus:border-purple-500/40 transition-all font-mono"
                />
                <button 
                    onClick={handleSearchUser}
                    disabled={isSearching || !targetSearch.trim()}
                    className="bg-purple-600/80 hover:bg-purple-600 disabled:opacity-50 text-white p-2 rounded-lg transition-all flex items-center justify-center min-w-[40px]"
                >
                    <Search className="w-4 h-4" />
                </button>
            </div>
            {targetUser && (
                <div className="text-[9px] text-[#00ffaa] font-black uppercase tracking-tighter mt-1 flex items-center gap-2">
                    <Users className="w-3 h-3" />
                    PILOTO: {targetUser.name} ({targetUser.id.substring(0, 8)}...)
                </div>
            )}
        </div>

        {/* Item Selection */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="flex flex-col gap-2">
                <label className="text-[8px] text-white/40 uppercase tracking-widest font-bold">2. Tipo de Recompensa</label>
                <select 
                    value={rewardType}
                    onChange={(e) => {
                        setRewardType(e.target.value);
                        setRewardId("");
                    }}
                    className="bg-black/60 border border-white/10 rounded-lg px-2 py-2 text-[10px] text-white outline-none focus:border-purple-500/40 appearance-none font-bold"
                >
                    <option value="ship">NAVES</option>
                    <option value="weapon">ARMAS</option>
                    <option value="drone">DRONES</option>
                    <option value="skin">SKINS</option>
                    <option value="upgrade">UPGRADES</option>
                    <option value="consumable">CONSUMÍVEIS</option>
                    <option value="balance">MOEDAS</option>
                </select>
            </div>

            <div className="flex flex-col gap-2">
                <label className="text-[8px] text-white/40 uppercase tracking-widest font-bold">3. Item Específico</label>
                {rewardType === "balance" ? (
                    <div className="flex flex-col w-full">
                        <input 
                            type="number"
                            value={rewardValue}
                            onChange={(e) => {
                                setRewardValue(Number(e.target.value));
                                setRewardId("balance"); 
                            }}
                            placeholder="Qtd de Moedas"
                            className="bg-black/60 border border-purple-500/20 rounded-lg px-3 py-2 text-[10px] text-white outline-none focus:border-purple-500/40 transition-all font-mono"
                        />
                    </div>
                ) : (
                    <select 
                        value={rewardId}
                        onChange={(e) => setRewardId(e.target.value)}
                        className="bg-black/60 border border-white/10 rounded-lg px-2 py-2 text-[10px] text-white outline-none focus:border-purple-500/40 appearance-none font-bold"
                    >
                        <option value="">SELECIONE UM ITEM</option>
                        {rewardType === "ship" && SHIPS_CONFIG.map(s => <option key={s.id} value={s.id}>{s.name.toUpperCase()}</option>)}
                        {rewardType === "weapon" && WEAPONS.map(w => <option key={w.id} value={w.id}>{w.name.toUpperCase()}</option>)}
                        {rewardType === "drone" && DRONES_CONFIG.map(d => <option key={d.id} value={d.id}>{d.name.toUpperCase()}</option>)}
                        {rewardType === "skin" && SKINS_CONFIG.map(sk => <option key={sk.id} value={sk.id}>{sk.name.toUpperCase()}</option>)}
                        {rewardType === "upgrade" && UPGRADES.map(u => <option key={u.id} value={u.id}>{u.name.toUpperCase()}</option>)}
                        {rewardType === "consumable" && CONSUMABLES.map(c => <option key={c.id} value={c.id}>{c.name.toUpperCase()}</option>)}
                    </select>
                )}
            </div>
        </div>

        {rewardType === "upgrade" && rewardId && (
            <div className="flex flex-col gap-1">
                 <label className="text-[8px] text-white/40 uppercase tracking-widest font-bold">Nível do Upgrade (1-15)</label>
                 <input 
                    type="number"
                    min="1"
                    max="15"
                    value={upgradeLevel}
                    onChange={(e) => setUpgradeLevel(Math.min(15, Math.max(1, Number(e.target.value))))}
                    className="bg-black/40 border border-white/10 rounded-lg px-3 py-1.5 text-[10px] text-white outline-none font-mono w-24"
                 />
            </div>
        )}

        {rewardType === "consumable" && (
            <div className="flex flex-col gap-1">
                 <label className="text-[8px] text-white/40 uppercase tracking-widest font-bold">Quantidade</label>
                 <input 
                    type="number"
                    value={rewardValue}
                    onChange={(e) => setRewardValue(Number(e.target.value))}
                    className="bg-black/40 border border-white/10 rounded-lg px-3 py-1.5 text-[10px] text-white outline-none font-mono w-24"
                 />
            </div>
        )}

        <button 
           onClick={handleGrantReward}
           disabled={isGranting || !targetUser || (!rewardId && rewardType !== "balance")}
           className="w-full bg-purple-600/80 hover:bg-purple-600 disabled:opacity-50 text-white text-[10px] font-black py-4 rounded-xl transition-all shadow-[0_0_20px_rgba(168,85,247,0.2)]"
        >
           {isGranting ? "ENVIANDO..." : rewardType === 'balance' ? "ADICIONAR MOEDAS" : "LIBERAR RECOMPENSA"}
        </button>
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
