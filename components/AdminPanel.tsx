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
  { id: "pulsor_v8", name: "Pulsor (Lvl 10)" },
  { id: "fusao_v8", name: "Laser de Fusão (Lvl 20)" },
  { id: "quantico_v8", name: "Canhão Quântico (Lvl 30)" },
  { id: "vacuo_v8", name: "Raio do Vácuo (Lvl 40)" },
  { id: "vortice_v8", name: "Vórtice Homing (Lvl 50)" },
  { id: "estelar_v8", name: "Raio Estelar (Lvl 60)" },
  { id: "antimateria_v8", name: "Antimatéria (Lvl 70)" },
  { id: "neutrons_v8", name: "Mega Nêutrons (Lvl 80)" },
  { id: "singularidade_v8", name: "Singularidade (Lvl 90)" },
  { id: "omega_v8", name: "Aniquiladora Omega (Lvl 100)" },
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
  const { profile, searchUserByEmail, adminGrantItem } = useGameStore();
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
  const [targetLevel, setTargetLevel] = useState<number>(1);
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
    } catch {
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
    } catch {
      setStatus({ message: "ERRO AO ENVIAR RECOMPENSA.", type: "error" });
    } finally {
      setIsGranting(false);
    }
  };

  const handleSetLevel = async (overrideLvl?: number) => {
    const levelToSet = overrideLvl ?? targetLevel;
    if (!targetUser || levelToSet < 1 || levelToSet > 100) return;
    setIsGranting(true);
    setStatus(null);
    try {
      const { adminSetLevel } = useGameStore.getState();
      await adminSetLevel(targetUser.id, levelToSet);
      setStatus({ message: `NÍVEL DE ${targetUser.name} DEFINIDO PARA ${levelToSet}!`, type: "success" });
    } catch {
      setStatus({ message: "ERRO AO DEFINIR NÍVEL.", type: "error" });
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
          DEBUG DE CLIMA E EVENTOS
        </h3>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          <button 
            onClick={() => useGameStore.getState().adminSetWeather('solar_storm')} 
            className="bg-orange-600/80 hover:bg-orange-600 text-black text-[8px] font-black py-2 rounded-lg transition-all uppercase flex items-center justify-center gap-1"
          >
            <Zap className="w-2 h-2" />
            Tempestade Solar
          </button>
          <button 
            onClick={() => useGameStore.getState().adminSetWeather('nebula_storm')} 
            className="bg-indigo-600/80 hover:bg-indigo-600 text-white text-[8px] font-black py-2 rounded-lg transition-all uppercase flex items-center justify-center gap-1"
          >
            <Zap className="w-2 h-2" />
            Nebulosa
          </button>
          <button 
            onClick={() => useGameStore.getState().adminSetWeather('meteor_rain')} 
            className="bg-yellow-600/80 hover:bg-yellow-600 text-black text-[8px] font-black py-2 rounded-lg transition-all uppercase flex items-center justify-center gap-1"
          >
            <Zap className="w-2 h-2" />
            Chuva de Meteoros
          </button>
          <button 
            onClick={() => useGameStore.getState().adminSetWeather(null)} 
            className="bg-gray-600/80 hover:bg-gray-600 text-white text-[8px] font-black py-2 rounded-lg transition-all uppercase"
          >
            Limpar Clima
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
                <div className="flex flex-col gap-2 mt-2 pt-2 border-t border-white/5">
                    <div className="text-[9px] text-[#00ffaa] font-black uppercase tracking-tighter flex items-center gap-2">
                        <Users className="w-3 h-3" />
                        PILOTO: {targetUser.name} ({targetUser.id.substring(0, 8)}...)
                    </div>
                    
                    <div className="flex flex-col gap-2 bg-black/40 p-3 rounded-xl border border-white/5 w-full">
                        <div className="flex justify-between items-center">
                            <label className="text-[8px] text-white/40 uppercase font-bold tracking-widest text-[#00d2ff]">Sincronização de Nível (1-100)</label>
                            <div className="flex items-center gap-2">
                                <input 
                                    type="number"
                                    min="1"
                                    max="100"
                                    value={targetLevel}
                                    onChange={(e) => setTargetLevel(Math.min(100, Math.max(1, Number(e.target.value))))}
                                    className="bg-black/60 border border-white/10 rounded-lg px-2 py-1 text-[10px] text-white outline-none w-14 text-center font-bold"
                                />
                                <span className="text-[12px] text-white font-black font-mono bg-[#00d2ff]/20 px-3 py-0.5 rounded-full border border-[#00d2ff]/30 shadow-[0_0_10px_rgba(0,210,255,0.2)]">Lvl {targetLevel}</span>
                            </div>
                        </div>
                        <input 
                            type="range"
                            min="1"
                            max="100"
                            value={targetLevel}
                            onChange={(e) => setTargetLevel(Number(e.target.value))}
                            className="w-full accent-[#00d2ff] cursor-pointer h-1.5 rounded-full bg-white/10 my-1"
                        />
                        <div className="flex gap-2">
                            <button 
                                onClick={() => handleSetLevel()}
                                disabled={isGranting}
                                className="flex-1 bg-cyan-600 hover:bg-cyan-500 disabled:opacity-50 text-white text-[9px] font-black py-3 rounded-full border border-white/10 transition-all active:scale-95 uppercase tracking-widest shadow-[0_0_20px_rgba(0,210,255,0.2)]"
                            >
                                {isGranting ? "PROCESSANDO..." : "DEFINIR NÍVEL"}
                            </button>
                            <button 
                                onClick={() => {
                                    const newLvl = Math.min(100, targetLevel + 5);
                                    setTargetLevel(newLvl);
                                    handleSetLevel(newLvl);
                                }}
                                disabled={isGranting}
                                className="bg-[#1e293b] hover:bg-[#334155] disabled:opacity-50 text-white text-[9px] font-black px-4 py-3 rounded-full border border-white/10 transition-all active:scale-95 uppercase tracking-tighter"
                            >
                                DOAR +5 NÍVEIS
                            </button>
                        </div>
                        <p className="text-[7px] text-white/30 uppercase text-center tracking-tighter mt-1">
                          * Atualiza XP, Nível e Desbloqueia Recompensas Anteriores automaticamente
                        </p>
                    </div>
                </div>
            )}
        </div>

        {/* Item Selection */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-2">
            <div className="flex flex-col gap-2">
                <label className="text-[8px] text-white/40 uppercase tracking-widest font-bold">2. Tipo de Recompensa</label>
                <div className="relative">
                    <select 
                        value={rewardType}
                        onChange={(e) => {
                            setRewardType(e.target.value);
                            setRewardId("");
                        }}
                        className="w-full bg-black/60 border border-white/10 rounded-lg px-2 py-2 text-[10px] text-white outline-none focus:border-purple-500/40 appearance-none font-bold"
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
            <div className="flex flex-col gap-1 mt-2">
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

        {(rewardType === "consumable" || rewardType === "balance") && (
            <div className="flex flex-col gap-1 mt-2">
                 <label className="text-[8px] text-white/40 uppercase tracking-widest font-bold">Quantidade / Valor</label>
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
           className="w-full bg-purple-600/80 hover:bg-purple-600 disabled:opacity-50 text-white text-[10px] font-black py-4 rounded-xl transition-all shadow-[0_0_20px_rgba(168,85,247,0.2)] mt-4"
        >
           {isGranting ? "ENVIANDO..." : "ENVIAR RECOMPENSA AGORA"}
        </button>
      </div>

      {/* EDITOR DE PROGRESSÃO */}
      {targetUser && (
        <div className="flex flex-col gap-4 bg-cyan-600/10 p-4 rounded-2xl border border-cyan-500/20 font-orbitron">
            <h3 className="text-cyan-400 text-[10px] uppercase font-bold tracking-widest mb-2 flex items-center gap-2">
                <Trophy className="w-3 h-3" />
                🏆 EDITOR DE PROGRESSÃO
            </h3>
            
            <div className="bg-black/40 p-4 rounded-xl border border-white/5 space-y-4">
                <div className="flex justify-between items-center">
                    <div className="flex flex-col">
                        <label className="text-[8px] text-white/40 uppercase font-black tracking-widest">Nível Alvo (1-100)</label>
                        <span className="text-[7px] text-white/20 uppercase">XP e Recompensas serão ajustados</span>
                    </div>
                    <div className="flex items-center gap-3">
                        <input 
                            type="number"
                            min="1"
                            max="100"
                            value={targetLevel}
                            onChange={(e) => setTargetLevel(Math.min(100, Math.max(1, Number(e.target.value))))}
                            className="bg-black/60 border border-cyan-500/30 rounded-lg px-3 py-2 text-[14px] text-cyan-400 outline-none w-20 text-center font-black font-mono shadow-[0_0_10px_rgba(0,210,255,0.1)]"
                        />
                    </div>
                </div>

                <div className="flex flex-col sm:flex-row gap-2 pt-2">
                    <button 
                        onClick={() => handleSetLevel()}
                        disabled={isGranting}
                        className="flex-1 bg-gradient-to-r from-purple-600 to-indigo-700 hover:from-purple-500 hover:to-indigo-600 disabled:opacity-50 text-white text-[9px] font-black py-4 rounded-xl transition-all shadow-[0_0_20px_rgba(168,85,247,0.2)] active:scale-95 uppercase tracking-widest"
                    >
                        {isGranting ? "SINCRONIZANDO..." : "DEFINIR NÍVEL AGORA"}
                    </button>
                    
                    <button 
                        onClick={() => {
                            const newLvl = Math.min(100, targetLevel + 10);
                            setTargetLevel(newLvl);
                            handleSetLevel(newLvl);
                        }}
                        disabled={isGranting}
                        className="bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-[9px] font-black px-6 py-4 rounded-xl transition-all shadow-[0_0_20px_rgba(16,185,129,0.2)] active:scale-95 uppercase tracking-tighter"
                    >
                        DOAR +10 NÍVEIS
                    </button>
                </div>

                <p className="text-[7px] text-white/30 uppercase text-center tracking-[0.1em]">
                   * Atualiza XP, Nível e Desbloqueia Recompensas Anteriores automaticamente.
                </p>
            </div>
        </div>
      )}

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
