"use client";

import { useEffect, useRef, useState } from "react";
import { useGameStore } from "@/lib/store";
import { SKINS_CONFIG } from "@/lib/skins";
import { db, auth } from "@/lib/firebase";
import { assertAuth } from "@/lib/firestore-debug";
import { doc, onSnapshot, updateDoc, increment, serverTimestamp } from "firebase/firestore";
import { AnimatePresence, motion } from "motion/react";
import { Zap, Shield, Coins } from "lucide-react";
import Button from "./ui/Button";

interface Card {
  id: string;
  nome: string;
  desc: string;
}

interface GameState {
  pontuacao: number;
  moedasColetadas: number;
  nivel: number;
  vidas: number;
  rodando: boolean;
  contadorFrames: number;
  escudoAtivo: boolean;
  framesEscudo: number;
  MAX_FRAMES_ESCUDO: number;
  estrelasFundo: any[];
  tiros: any[];
  partnerBullets: any[];
  meteoros: any[];
  aliens: any[];
  powerups: any[];
  particulas: any[];
  velocidadeInimigoBase: number;
  intervaloTiro: number;
  chanceSpawnInimigo: number;
  jogador: { x: number, y: number, largura: number, altura: number };
  proximoMarco: number;
  lastPointTime: number;
  pontosAcumuladosTempo: number;
  gameMode: string;
  boss: any;
  bossTimer: number;
  bossSpawned: boolean;
  bossTiros: any[];
  canShoot: boolean;
  extremeTimer: number;
  resurrectionItem: any;
  equipedWeapon: string;
  nextRoulette: number;
  baseHp: number;
  baseMaxHp: number;
  floatingTexts: any[];
  lastTimeBonusFrames: number;
  pvpSpawnQueue: number;
  partnerPos: any;
  lastBossSpawnScore: number;
  isBossActiveLocal: boolean;
}

export default function GameCanvas({ active }: { active: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { 
    profile, setCurrentStats, setScreen, gameMode, setBossStats, 
    phase, setPhase, setGameStatus, activeCards, addCard, multiplayer, setMultiplayer, 
    setGameTimer, isHost, user, isAuthReady,
    bossLevel, cycleScore, baseSpeed, isBossActive, BOSS_INTERVAL, nextBossScore, resetCycle, incrementCycleScore, setBossActive, fullResetDifficulty
  } = useGameStore();

  const [showVictoryModal, setShowVictoryModal] = useState(false);
  const [rewardCards, setRewardCards] = useState<Card[]>([]);
  const [selectedCardId, setSelectedCardId] = useState<string | null>(null);

    // Multiplayer Sync
    useEffect(() => {
      if (!multiplayer.sessionId || !profile.id || !user || !isAuthReady) return;

      if (!assertAuth("GameCanvas Room Listener")) return;

      const roomRef = doc(db, "rooms", multiplayer.sessionId);
      const unsub = onSnapshot(roomRef, (snap) => {
         const currentUser = useGameStore.getState().user;
         if (!currentUser) return;

         if (snap.exists()) {
            const data = snap.data();
            const isMeHost = data.hostId === profile.id;
            const partnerKey = isMeHost ? "guestPos" : "hostPos";
            
            const pData = data[partnerKey];
            const s = gameState.current;

            if (pData) {
               if (s) {
                 s.partnerPos.targetX = pData.x || 0;
                 s.partnerPos.targetY = pData.y || 0;
                 s.partnerPos.weapon = pData.equippedWeapon || data[isMeHost ? 'guestWeapon' : 'hostWeapon'] || "laser_basic";
               }
               
               // Throttled store update for state-heavy info to prevent unnecessary re-renders
               const currentPartner = useGameStore.getState().multiplayer.partner;
               const needsStoreUpdate = !currentPartner || 
                                        currentPartner.lives !== (pData.lives ?? 3) || 
                                        currentPartner.isDead !== (pData.isDead || false) ||
                                        currentPartner.equippedWeapon !== (pData.equippedWeapon || "laser_basic");

               if (needsStoreUpdate) {
                  setMultiplayer({
                    partner: {
                       id: isMeHost ? data.guestId : data.hostId,
                       name: isMeHost ? (data.guestName || "Guest") : (data.hostName || "Host"),
                       avatar: isMeHost ? (data.guestAvatar || "👽") : (data.hostAvatar || "👨‍🚀"),
                       x: pData.x || 0,
                       y: pData.y || 0,
                       lives: pData.lives ?? 3,
                       isDead: pData.isDead || false,
                       equippedWeapon: pData.equippedWeapon || "laser_basic"
                    }
                  });
               }

               // Sync bullets from partner
               if (pData.bullets && s) {
                  s.partnerBullets = pData.bullets;
               }

               // PvP Queue processing
               if (s && pData.pvpQueue && pData.pvpQueue > s.pvpSpawnQueue) {
                  const diff = pData.pvpQueue - s.pvpSpawnQueue;
                  for (let i = 0; i < diff; i++) {
                     setTimeout(() => { if(s.rodando) criarMeteoro(); }, i * 300);
                  }
                  s.pvpSpawnQueue = pData.pvpQueue;
               }
            }

            // Sync Timer from host (Time Race / Gold Rush / Boss)
            if (!isHost && s && data.bossTimer !== undefined) {
               s.bossTimer = data.bossTimer;
            }

            // If not host, sync enemies and boss from host
            if (!isHost && s && data.enemies) {
               s.meteoros = data.enemies.map((e: any) => ({
                  ...e,
                  cor: e.cor || "#ff4444",
                  rotacao: e.rotacao || 0,
                  largura: e.largura || 30,
                  altura: e.altura || 30,
                  isCrystal: e.isCrystal || false,
                  vida: e.vida || 1
               }));
            }

            if (s && data.boss) {
               if (data.boss.active) {
                  if (!s.boss) {
                     s.boss = { ...data.boss };
                     s.bossSpawned = true;
                  } else {
                     s.boss.x = data.boss.x;
                     s.boss.y = data.boss.y;
                     // Only sync HP if it actually changed and we are not the one who just updated it 
                     // or just always sync to keep truth in Firestore
                     s.boss.hp = data.boss.hp;
                     s.boss.maxHp = data.boss.maxHp;
                  }
                  setBossStats(s.boss.hp, s.boss.maxHp);
               } else {
                  s.boss = null;
                  s.bossSpawned = false;
               }
            }

            if (!isHost && (data.status === "gameOver" || data.status === "victory") && s && s.rodando) {
               finalizarPartida(data.status === "victory");
            }
         }
      }, (err) => {
         console.error("Game Room Sync Error:", err);
         setGameStatus("finished");
         setScreen("menu");
      });
      return () => unsub();
    }, [multiplayer.sessionId, profile.id, isHost]);

  // Update local pos to remote (Throttled)
  useEffect(() => {
    if (!multiplayer.sessionId || !profile.id || !active) return;
    
    let lastUpdate = 0;
    const interval = setInterval(async () => {
       const s = gameState.current;
       if (!s || !s.rodando) return;

       const now = Date.now();
       if (now - lastUpdate < 66) return; // Throttle to ~15fps for Firestore
       lastUpdate = now;

       const roomRef = doc(db, "rooms", multiplayer.sessionId!);
       const pKey = isHost ? "hostPos" : "guestPos";
       
       try {
          const updates: any = {
             [`${pKey}.x`]: s.jogador.x,
             [`${pKey}.y`]: s.jogador.y,
             [`${pKey}.lives`]: s.vidas,
             [`${pKey}.isDead`]: s.vidas <= 0,
             [`${pKey}.equippedWeapon`]: s.equipedWeapon,
             [`${pKey}.bullets`]: (s.tiros || []).slice(-10).map((t: any) => ({ x: t.x, y: t.y, cor: t.cor })),
             updatedAt: serverTimestamp(),
             [isHost ? 'hostWeapon' : 'guestWeapon']: s.equipedWeapon
          };

          if (isHost) {
             updates.enemies = (s.meteoros || []).map((m: any) => ({
                id: m.id || Math.random().toString(36).substr(2, 9),
                x: m.x,
                y: m.y,
                largura: m.largura,
                altura: m.altura,
                cor: m.cor,
                rotacao: m.rotacao,
                velocidadeY: m.velocidadeY,
                velocidadeX: m.velocidadeX,
                velocidadeRotacao: m.velocidadeRotacao,
                isCrystal: m.isCrystal || false,
                vida: m.vida || 1
             }));
             updates.bossTimer = s.bossTimer;
             if (s.boss) {
                updates.boss = {
                   active: true,
                   x: s.boss.x,
                   y: s.boss.y,
                   // hp: s.boss.hp, // Host pushes position but not HP to allow Guest hits to accumulate
                   maxHp: s.boss.maxHp,
                   largura: s.boss.largura,
                   altura: s.boss.altura
                };
             } else {
                updates.boss = { active: false };
             }
          }

          await updateDoc(roomRef, updates);
       } catch (e) {
          console.error("Multiplayer Sync Error", e);
       }
    }, 50);
    return () => clearInterval(interval);
  }, [multiplayer.sessionId, profile.id, active, isHost]);

  // To keep track of states inside the hook without triggering re-renders
  const gameState = useRef<GameState | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let animationFrameId: number;
    let audioCtx: AudioContext | null = null;

    // Apply upgrades v3.0
    const upg = profile.upgrades;
    const maxLives = 2 + (upg.vidasExtras || 1);
    const shieldFramesBase = 600 + ((upg.duracaoEscudo || 1) - 1) * 140;
    const coinMult = upg.multiplicador || 1;
    const shotSpeed = 11 + ((upg.velocidadeTiro || 1) - 1) * 1.2;
    const fireRateBase = Math.max(4, 18 - (upg.cadenciaTiro || 1) * 1.1); 

    /* eslint-disable @typescript-eslint/no-explicit-any */
    const s: GameState = {
      pontuacao: 0,
      moedasColetadas: 0,
      nivel: 1,
      vidas: maxLives,
      rodando: false,
      contadorFrames: 0,
      escudoAtivo: false,
      framesEscudo: 0,
      MAX_FRAMES_ESCUDO: shieldFramesBase,
      estrelasFundo: [] as any[],
      tiros: [] as any[],
      partnerBullets: [] as any[],
      meteoros: [] as any[],
      aliens: [] as any[],
      powerups: [] as any[],
      particulas: [] as any[],
      velocidadeInimigoBase: 2.5,
      intervaloTiro: fireRateBase,
      chanceSpawnInimigo: 0.02,
      jogador: {
        x: window.innerWidth / 2 - 32,
        y: window.innerHeight - 150,
        largura: 64,
        altura: 74,
      },
      proximoMarco: 2000,
      lastPointTime: 0,
      pontosAcumuladosTempo: 0,
      gameMode: gameMode,
      boss: null as any,
      bossTimer: gameMode === "gold_rush" ? 45 : gameMode === "time_race" ? 15 : 30, // seconds
      bossSpawned: false,
      bossTiros: [] as any[],
      canShoot: gameMode !== "extreme" && gameMode !== "gold_rush",
      extremeTimer: 0,
      resurrectionItem: null as any,
      equipedWeapon: profile.equippedWeapon || "laser_basic",
      nextRoulette: 10,
      baseHp: 100,
      baseMaxHp: 100,
      floatingTexts: [] as any[],
      lastTimeBonusFrames: 0,
      pvpSpawnQueue: 0,
      partnerPos: { x: window.innerWidth / 2, y: -100, targetX: window.innerWidth / 2, targetY: -100, weapon: "laser_basic" },
      lastBossSpawnScore: 0,
      isBossActiveLocal: false
    };
    gameState.current = s;

    // Apply active cards (buffs)
    const cardAttackBoost = activeCards.filter(c => c === 'ataque').length;
    // Cadencia: 15% reduction per attack card
    const finalFireRate = fireRateBase * Math.pow(0.85, cardAttackBoost);
    s.intervaloTiro = Math.round(finalFireRate);
    if (activeCards.includes('defesa')) {
       // user gets 1 shield at start
       // handled in resetGameState
    }

    // AUDIO
    const initAudio = () => {
      if (!audioCtx) {
        try {
          const AudioContext =
            window.AudioContext || (window as any).webkitAudioContext;
          audioCtx = new AudioContext();
        } catch (e) {
          console.warn("Áudio não suportado");
        }
      }
    };
    const somBeep = (freq = 440, duracao = 0.1, volume = 0.2) => {
      const isSoundEnabled = useGameStore.getState().profile.settings?.soundEnabled ?? true;
      if (!isSoundEnabled) return;
      if (!audioCtx) return;
      if (audioCtx.state === "suspended") audioCtx.resume();
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.frequency.value = freq;
      osc.type = "square";
      gain.gain.value = volume * 0.5; // low volume
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start();
      osc.stop(audioCtx.currentTime + duracao);
    };

    const resizeCanvas = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
      s.jogador.y = canvas.height - 150;
      manterNaveNaTela();
    };
    window.addEventListener("resize", resizeCanvas);

    class Particula {
      x: number;
      y: number;
      vx: number;
      vy: number;
      tamanho: number;
      cor: string;
      vida: number;
      decay: number;
      constructor(x: number, y: number, cor: string, decay = 0.015 + Math.random() * 0.02, tamanhoBase = 3) {
        this.x = x;
        this.y = y;
        this.vx = (Math.random() - 0.5) * 8;
        this.vy = (Math.random() - 0.5) * 8;
        this.tamanho = Math.random() * 6 + tamanhoBase;
        this.cor = cor;
        this.vida = 1;
        this.decay = decay;
      }
      atualizar() {
        this.x += this.vx;
        this.y += this.vy;
        this.vy += 0.15;
        this.vida -= this.decay;
        this.tamanho *= 0.97;
      }
      desenhar() {
        if (!ctx) return;
        ctx.globalAlpha = this.vida * 0.9;
        ctx.fillStyle = this.cor;
        ctx.shadowColor = this.cor;
        ctx.shadowBlur = 12;
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.tamanho, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;
        ctx.globalAlpha = 1;
      }
    }

    const criarExplosao = (x: number, y: number, cor: string, quant = 18) => {
      somBeep(120, 0.2, 0.3); // expl
      for (let i = 0; i < quant; i++) s.particulas.push(new Particula(x, y, cor));
    };

    const desenharPartnerBullets = () => {
      if (!ctx || !s.partnerBullets) return;
      for (const t of s.partnerBullets) {
        ctx.shadowColor = t.cor || "#00ffaa";
        ctx.shadowBlur = 15;
        ctx.fillStyle = t.cor || "#00ffaa";
        ctx.fillRect(t.x, t.y, 8, 22);
      }
      ctx.shadowBlur = 0;
    };

    const desenharPartnerShip = (x: number, y: number, w: number, h: number, weapon: string = "laser_basic") => {
        if (!ctx) return;
        // Partner ship starts with a different base glow
        ctx.shadowColor = "#00ffaa";
        ctx.shadowBlur = 15;

        // Weapon Visuals for Partner
        if (weapon === "triple_shot") {
           ctx.fillStyle = "#00ffaa";
           ctx.fillRect(x + w * 0.15, y + h * 0.4, 6, 12);
           ctx.fillRect(x + w * 0.85 - 6, y + h * 0.4, 6, 12);
        } else if (weapon === "plasma_cannon") {
           ctx.fillStyle = "#c084fc";
           ctx.beginPath();
           ctx.arc(x + w * 0.5, y + h * 0.2, 12, 0, Math.PI * 2);
           ctx.fill();
        }

        // Simplified ship drawing or just use the same but with different color override?
        // To keep it distinctive, we'll draw it with a green/cyan theme
        const mainColor = "#00ffaa";
        const subColor = "#004422";

        const g = ctx.createLinearGradient(x, y, x, y + h);
        g.addColorStop(0, mainColor);
        g.addColorStop(1, subColor);

        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.moveTo(x + w * 0.5, y + h * 0.1);
        ctx.lineTo(x + w * 0.8, y + h * 0.7);
        ctx.lineTo(x + w * 0.5, y + h * 0.6);
        ctx.lineTo(x + w * 0.2, y + h * 0.7);
        ctx.closePath();
        ctx.fill();

        // Cockpit
        ctx.fillStyle = "rgba(255,255,255,0.9)";
        ctx.beginPath();
        ctx.moveTo(x + w * 0.5, y + h * 0.25);
        ctx.lineTo(x + w * 0.6, y + h * 0.5);
        ctx.lineTo(x + w * 0.5, y + h * 0.55);
        ctx.lineTo(x + w * 0.4, y + h * 0.5);
        ctx.closePath();
        ctx.fill();

        ctx.shadowBlur = 0;
    };

    const desenharNave = (x: number, y: number, w: number, h: number) => {
      if (!ctx) return;
      const skinConf = SKINS_CONFIG.find(sk => sk.id === profile.equippedSkin) || SKINS_CONFIG[0];
      const hasGlow = skinConf.effects.includes("glow");
      const hasNeon = skinConf.effects.includes("neonPulse");
      const hasCore = skinConf.effects.includes("energyCore");
      const hasParticles = skinConf.effects.includes("particles");
      const hasTrail = skinConf.effects.includes("trail");

      ctx.shadowColor = hasGlow ? skinConf.colors.main : "transparent";
      ctx.shadowBlur = hasGlow ? 15 : 0;

      const mainColor = skinConf.colors.main;
      const subColor = skinConf.colors.sub;

      const g = ctx.createLinearGradient(x, y, x, y + h);
      g.addColorStop(0, mainColor);
      g.addColorStop(1, subColor);

      // Ship Trail
      if (s.contadorFrames % 3 === 0) {
        if (hasTrail || hasParticles) {
          const particleColor = skinConf.colors.neon || mainColor;
          const pAmount = hasParticles ? 4 : 2;
          for (let i = 0; i < pAmount; i++) {
             s.particulas.push(new Particula(x + Math.random() * w, y + h, particleColor, 0.04, hasParticles ? 3 : 2));
          }
        } else {
          // default thruster
          s.particulas.push(new Particula(x + w / 2, y + h, "#fff", 0.05, 2));
        }
      }

      ctx.fillStyle = g;
      
      // Main Body
      ctx.beginPath();
      ctx.moveTo(x + w * 0.5, y + h * 0.1);
      ctx.lineTo(x + w * 0.8, y + h * 0.7);
      ctx.lineTo(x + w * 0.5, y + h * 0.6);
      ctx.lineTo(x + w * 0.2, y + h * 0.7);
      ctx.closePath();
      ctx.fill();

      // Neon Strokes
      if (hasNeon) {
         ctx.strokeStyle = skinConf.colors.neon || mainColor;
         ctx.lineWidth = 1.5;
         ctx.stroke();
      }

      // Cockpit
      ctx.fillStyle = "rgba(255,255,255,0.8)";
      ctx.beginPath();
      ctx.moveTo(x + w * 0.5, y + h * 0.25);
      ctx.lineTo(x + w * 0.6, y + h * 0.5);
      ctx.lineTo(x + w * 0.5, y + h * 0.55);
      ctx.lineTo(x + w * 0.4, y + h * 0.5);
      ctx.closePath();
      ctx.fill();

      // Left Wing
      ctx.fillStyle = subColor;
      ctx.beginPath();
      ctx.moveTo(x + w * 0.2, y + h * 0.5);
      ctx.lineTo(x + w * 0.05, y + h * 0.8);
      ctx.lineTo(x + w * 0.2, y + h * 0.7);
      ctx.closePath();
      ctx.fill();
      if (hasNeon) ctx.stroke();

      // Right Wing
      ctx.beginPath();
      ctx.moveTo(x + w * 0.8, y + h * 0.5);
      ctx.lineTo(x + w * 0.95, y + h * 0.8);
      ctx.lineTo(x + w * 0.8, y + h * 0.7);
      ctx.closePath();
      ctx.fill();
      if (hasNeon) ctx.stroke();

      // Energy Core
      if (hasCore) {
         ctx.shadowBlur = 10;
         ctx.shadowColor = skinConf.colors.neon || "#fff";
         ctx.fillStyle = skinConf.colors.neon || "#fff";
         ctx.beginPath();
         ctx.arc(x + w * 0.5, y + h * 0.45, w * 0.08, 0, Math.PI * 2);
         ctx.fill();
      }

      // Thrusters
      ctx.shadowBlur = 10;
      ctx.shadowColor = skinConf.colors.engine || "#ff6600";
      ctx.fillStyle = skinConf.colors.engine || "#ff6600";
      if (s.contadorFrames % 4 < 2) {
         ctx.fillRect(x + w * 0.35, y + h * 0.65, w * 0.1, h * 0.15);
         ctx.fillRect(x + w * 0.55, y + h * 0.65, w * 0.1, h * 0.15);
      }

      ctx.shadowBlur = 0;
      ctx.shadowColor = "transparent";
    };

    const manterNaveNaTela = () => {
      s.jogador.x = Math.max(
        5,
        Math.min(s.jogador.x, canvas.width - s.jogador.largura - 5),
      );
    };

    let isDragging = false;
    let startX = 0;
    let shipStartX = 0;

    const getCanvasX = (clientX: number) => {
      const rect = canvas.getBoundingClientRect();
      if(rect.width === 0) return clientX;
      const scaleX = canvas.width / rect.width;
      return (clientX - rect.left) * scaleX;
    }

    const handleTouchStart = (e: TouchEvent) => {
      initAudio();
      const state = useGameStore.getState();
      if (!s.rodando || state.isPaused) return;
      isDragging = true;
      startX = getCanvasX(e.touches[0].clientX);
      shipStartX = s.jogador.x;
    };

    const handleTouchMove = (e: TouchEvent) => {
      const state = useGameStore.getState();
      if (!s.rodando || state.isPaused || !isDragging) return;
      const currentX = getCanvasX(e.touches[0].clientX);
      const dx = currentX - startX;
      const sensitivity = state.profile.settings?.mobileControlSensitivity || 1.0;
      s.jogador.x = shipStartX + (dx * sensitivity);
      manterNaveNaTela();
    };

    const handleTouchEnd = () => {
      isDragging = false;
    };

    const handleMouseDown = (e: MouseEvent) => {
      initAudio();
      const state = useGameStore.getState();
      if (!s.rodando || state.isPaused) return;
      isDragging = true;
      startX = getCanvasX(e.clientX);
      shipStartX = s.jogador.x;
    };

    const handleMouseMove = (e: MouseEvent) => {
      const state = useGameStore.getState();
      if (!s.rodando || state.isPaused || !isDragging) return;
      const currentX = getCanvasX(e.clientX);
      const dx = currentX - startX;
      const sensitivity = state.profile.settings?.mobileControlSensitivity || 1.0;
      s.jogador.x = shipStartX + (dx * sensitivity);
      manterNaveNaTela();
    };

    const handleMouseUp = () => {
      isDragging = false;
    };

    canvas.addEventListener("touchstart", handleTouchStart, { passive: true });
    canvas.addEventListener("touchmove", handleTouchMove, { passive: true });
    canvas.addEventListener("touchend", handleTouchEnd, { passive: true });
    canvas.addEventListener("touchcancel", handleTouchEnd, { passive: true });

    canvas.addEventListener("mousedown", handleMouseDown);
    canvas.addEventListener("mousemove", handleMouseMove);
    canvas.addEventListener("mouseup", handleMouseUp);
    canvas.addEventListener("mouseleave", handleMouseUp);

    const criarPowerup = () => {
      const tipos = [
        { id: "vida", simbolo: "🌱", cor: "#c084fc", nome: "VIDA" },
        { id: "escudo", simbolo: "🛡️", cor: "#3ad1ff", nome: "ESCUDO" },
        { id: "moeda", simbolo: "🟡", cor: "#FFD700", nome: "MOEDAS" },
      ];
      const t = tipos[Math.floor(Math.random() * tipos.length)];
      s.powerups.push({
        x: Math.random() * (canvas.width - 40),
        y: -40,
        largura: 35,
        altura: 35,
        velocidadeY: 2.5 + s.nivel * 0.2,
        tipo: t.id,
        simbolo: t.simbolo,
        cor: t.cor,
        nome: t.nome,
        angulo: 0,
        pulso: 0,
      });
    };

    const desenharPowerups = () => {
      for (const p of s.powerups) {
        p.angulo += 0.05;
        p.pulso = Math.sin(s.contadorFrames * 0.1) * 5;
        ctx.shadowColor = p.cor;
        ctx.shadowBlur = 20 + p.pulso;
        ctx.beginPath();
        ctx.arc(
          p.x + p.largura / 2,
          p.y + p.altura / 2,
          p.largura / 2 + p.pulso,
          0,
          Math.PI * 2,
        );
        ctx.fillStyle = p.cor + "20";
        ctx.fill();
        ctx.save();
        ctx.translate(p.x + p.largura / 2, p.y + p.altura / 2);
        ctx.rotate(p.angulo);
        ctx.font = `${25 + p.pulso}px sans-serif`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(p.simbolo, 0, 0);
        ctx.restore();
        ctx.shadowBlur = 0;
        ctx.shadowColor = "transparent";
      }
    };

    const criarMeteoro = () => {
      let t = Math.random() * 35 + 20;
      let isTimeCrystal = s.gameMode === "time_race" && Math.random() < 0.2;

      s.meteoros.push({
        x: Math.random() * (canvas.width - t),
        y: -t,
        largura: t,
        altura: t,
        velocidadeY: s.velocidadeInimigoBase + s.nivel * 0.5,
        velocidadeX: (Math.random() - 0.5) * 0.8,
        cor: isTimeCrystal ? "#00ffff" : `hsl(${Math.random() * 20 + 340},70%,50%)`,
        rotacao: Math.random() * Math.PI * 2,
        velocidadeRotacao: (Math.random() - 0.5) * 0.05,
        vida: 1 + Math.floor(s.nivel / 3),
        isCrystal: isTimeCrystal
      });
    };

    const criarAlien = () => {
       s.aliens.push({
          x: Math.random() * (canvas.width - 50),
          y: -60,
          largura: 50,
          altura: 40,
          vx: (Math.random() - 0.5) * 4,
          vy: 1.5,
          hp: 2,
          lastShot: 0
       });
    };

    const desenharMeteoros = () => {
      for (const m of s.meteoros) {
        ctx.save();
        ctx.translate(m.x + m.largura / 2, m.y + m.altura / 2);
        ctx.rotate(m.rotacao);
        
        if (m.isCrystal) {
           ctx.shadowColor = "#00ffff";
           ctx.shadowBlur = 15;
           ctx.fillStyle = "#00ffff";
           ctx.beginPath();
           ctx.moveTo(0, -m.altura/2);
           ctx.lineTo(m.largura/2, 0);
           ctx.lineTo(0, m.altura/2);
           ctx.lineTo(-m.largura/2, 0);
           ctx.closePath();
           ctx.fill();
        } else {
          ctx.shadowColor = "#ff4444";
          ctx.shadowBlur = 15;
          const g = ctx.createRadialGradient(-5, -5, 0, 0, 0, m.largura / 2);
          g.addColorStop(0, "#ff6644");
          g.addColorStop(1, "#992222");
          ctx.fillStyle = g;
          ctx.fillRect(-m.largura / 2, -m.altura / 2, m.largura, m.altura);
        }
        ctx.restore();
      }
      ctx.shadowBlur = 0;
    };

    const atirar = () => {
      const weapon = s.equipedWeapon;
      somBeep(800, 0.05, 0.2);

      // Use a slightly higher base damage for boss mode if needed, but let's stick to config-like values
      if (weapon === "laser_basic") {
        s.tiros.push({
          x: s.jogador.x + s.jogador.largura * 0.5 - 3,
          y: s.jogador.y,
          largura: 8,
          altura: 22,
          velocidade: shotSpeed,
          vx: 0,
          cor: "#ffd700",
          dano: 2, // Increased from 1
        });
      } else if (weapon === "triple_shot") {
        for (let i = -1; i <= 1; i++) {
           s.tiros.push({
             x: s.jogador.x + s.jogador.largura * 0.5 - 3,
             y: s.jogador.y,
             largura: 6,
             altura: 18,
             velocidade: shotSpeed * 0.9,
             vx: i * 2,
             cor: "#00ffaa",
             dano: 1.5, // Increased from 0.8
           });
        }
      } else if (weapon === "plasma_cannon") {
        s.tiros.push({
          x: s.jogador.x + s.jogador.largura * 0.5 - 45,
          y: s.jogador.y - 10,
          largura: 90,
          altura: 90,
          velocidade: shotSpeed * 0.55,
          vx: 0,
          cor: "#c084fc",
          dano: 6, // Increased from 4
          isPlasma: true
        });
      }
    };

    const criarTiroBoss = (x: number, y: number) => {
      somBeep(400, 0.1, 0.2);
      s.bossTiros.push({
        x,
        y,
        largura: 15,
        altura: 15,
        velocidade: 6,
        cor: "#ff0000"
      });
    };

    const detectarColisao = (a: any, b: any) => {
      // Forgiving hitbox for the player ship
      let pA = a === s.jogador ? 8 : 0;
      let pB = b === s.jogador ? 8 : 0;

      return (
        a.x + pA < b.x + b.largura - pB &&
        a.x + a.largura - pA > b.x + pB &&
        a.y + pA < b.y + b.altura - pB &&
        a.y + a.altura - pA > b.y + pB
      );
    };

    const adicionarMoedas = (qtd: number) => {
      s.moedasColetadas += qtd * coinMult;
      setCurrentStats({ coins: s.moedasColetadas });
    };

    const adicionarPontos = (qtd: number) => {
      s.pontuacao += qtd;
      incrementCycleScore(qtd);
      setCurrentStats({ score: s.pontuacao, level: s.nivel });
      
      // Traditional Level Up logic (optional, keeping it for non- BOSS modes or as extra flavor)
      // but the main speed now comes from cycleScore
      let novoNivel = Math.floor(s.pontuacao / 200) + 1;
      if (novoNivel > s.nivel) {
        s.nivel = novoNivel;
        somBeep(1200, 0.4, 0.3); // Level up sound
        criarExplosao(canvas.width / 2, canvas.height / 2, "#44ffaa");
      }
    };

    const finalizarPartida = (vitoria = false) => {
      const state = gameState.current;
      if (!state.rodando) return;
      
      // Update Firestore if multiplayer to sync end
      if (multiplayer.sessionId && isHost) {
         updateDoc(doc(db, "rooms", multiplayer.sessionId), {
            status: vitoria ? 'victory' : 'gameOver'
         });
      }

      if (vitoria) {
         setGameStatus("victory");
         state.rodando = false;
         // Prepare cards
         const options = [
           { id: 'ataque', nome: 'Carta de Ataque', desc: 'Aumenta a cadência de tiro em 15%' },
           { id: 'defesa', nome: 'Carta de Defesa', desc: 'Inicia com 1 escudo garantido' },
           { id: 'sorte', nome: 'Carta de Sorte', desc: 'Dobra as moedas coletadas na fase' }
         ];
         setRewardCards(options.sort(() => 0.5 - Math.random()));
         setShowVictoryModal(true);
         somBeep(1000, 1.0, 0.5);
      } else {
         state.rodando = false;
         setGameStatus("gameover");
         somBeep(150, 1.0, 0.4); // Game over
      }
      
      let finalCoins = state.moedasColetadas;
      if (activeCards.includes('sorte')) finalCoins *= 2;

      console.log("💰 TENTANDO SALVAR MOEDAS. Valor capturado:", finalCoins);
      
      setCurrentStats({
        score: state.pontuacao,
        coins: finalCoins,
        level: state.nivel,
      });

      // Calculate mastery unlocks
      const newUnlocks: string[] = [];
      SKINS_CONFIG.forEach((skin) => {
        if (
          skin.isMastery &&
          skin.masteryPoints &&
          state.pontuacao >= skin.masteryPoints &&
          !profile.unlockedSkins.includes(skin.id)
        ) {
          newUnlocks.push(skin.id);
        }
      });

      // Saving match results using increment (v4.0 fix)
      useGameStore.getState().setSessionUnlocks(newUnlocks);
      useGameStore.getState().saveMatchResults({
        coins: finalCoins,
        score: state.pontuacao,
        enemies: state.pontuacao > 0 ? Math.floor(state.pontuacao / 10) : 0,
        newUnlocks: newUnlocks
      });

      setBossStats(0, 0); // Clear boss stats on end
      if (!vitoria) setScreen("gameover");
    };

    const resetGameState = () => {
      fullResetDifficulty();
      s.pontuacao = 0;
      s.nivel = 1;
      s.rodando = true;
      s.moedasColetadas = 0;
      s.vidas = maxLives;
      s.tiros = [];
      s.partnerBullets = [];
      s.meteoros = [];
      s.aliens = [];
      s.powerups = [];
      s.particulas = [];
      s.floatingTexts = [];
      s.contadorFrames = 0;
      s.escudoAtivo = activeCards.includes('defesa');
      s.framesEscudo = s.escudoAtivo ? s.MAX_FRAMES_ESCUDO : 0;
      s.extremeTimer = 0;
      s.resurrectionItem = null;
      s.lastPointTime = 0;
      s.pontosAcumuladosTempo = 0;
      s.equipedWeapon = profile.equippedWeapon || "laser_basic";
      s.baseHp = 100;
      s.nextRoulette = 10;
      s.pvpSpawnQueue = 0;
      setCurrentStats({ score: 0, coins: 0, level: 1 });
      setGameStatus("playing");
      s.velocidadeInimigoBase = 2.5 + (phase - 1) * 0.5;
      s.intervaloTiro = Math.round(fireRateBase * Math.pow(0.85, activeCards.filter(c => c === 'ataque').length));
      s.chanceSpawnInimigo = 0.02 + (phase - 1) * 0.01;
      s.jogador.x = canvas.width / 2 - 32;
      s.boss = null;
      s.isBossActiveLocal = false;
      s.lastBossSpawnScore = 0;
      s.bossTimer = gameMode === "gold_rush" ? 45 : gameMode === "time_race" ? 15 : 30; // seconds
      s.bossSpawned = false;
      s.bossTiros = [];
      setBossStats(0, 0);

      s.estrelasFundo = [];
      for (let i = 0; i < 100; i++)
        s.estrelasFundo.push({
          x: Math.random() * canvas.width,
          y: Math.random() * canvas.height,
          tamanho: Math.random() * 2.8 + 0.8,
          velocidade: Math.random() * 2.5 + 1.2,
          brilho: Math.random() * 0.6 + 0.4,
        });
    };

    const desenharCena = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      if (s.gameMode === "fleet_defense") {
         // Mother Ship Rendering
         ctx.save();
         const baseY = canvas.height - 40;

         // Drawing a more "ship-like" base
         const gBase = ctx.createLinearGradient(0, baseY, 0, canvas.height);
         gBase.addColorStop(0, "#2d2d44");
         gBase.addColorStop(0.5, "#1a1a2e");
         gBase.addColorStop(1, "#0f0f1a");
         
         ctx.fillStyle = gBase;
         ctx.beginPath();
         ctx.moveTo(0, canvas.height);
         ctx.lineTo(0, baseY + 20);
         ctx.quadraticCurveTo(canvas.width / 2, baseY - 10, canvas.width, baseY + 20);
         ctx.lineTo(canvas.width, canvas.height);
         ctx.fill();

         // Metallic details
         ctx.strokeStyle = "#444466";
         ctx.lineWidth = 1;
         for (let x = 0; x < canvas.width; x += 40) {
            ctx.beginPath();
            ctx.moveTo(x, baseY + 15);
            ctx.lineTo(x, canvas.height);
            ctx.stroke();
         }

         // Base HP Bar (Enhanced)
         const barW = canvas.width * 0.8;
         const barH = 10;
         const barX = (canvas.width - barW) / 2;
         const barY = canvas.height - 15;

         ctx.fillStyle = "rgba(0,0,0,0.5)";
         ctx.fillRect(barX, barY, barW, barH);
         
         const hpPercent = s.baseHp / s.baseMaxHp;
         const hpColor = hpPercent > 0.5 ? "#00d2ff" : hpPercent > 0.25 ? "#facc15" : "#ff4444";
         
         ctx.fillStyle = hpColor;
         ctx.shadowBlur = 10;
         ctx.shadowColor = hpColor;
         ctx.fillRect(barX, barY, barW * hpPercent, barH);
         ctx.shadowBlur = 0;

         ctx.strokeStyle = "#fff";
         ctx.lineWidth = 1;
         ctx.strokeRect(barX, barY, barW, barH);

         // Base Shield Bubble
         if (s.escudoAtivo) {
            ctx.save();
            ctx.beginPath();
            ctx.ellipse(canvas.width / 2, canvas.height, canvas.width * 0.7, 100, 0, 0, Math.PI * 2);
            ctx.strokeStyle = "#00d2ff";
            ctx.lineWidth = 3;
            ctx.shadowBlur = 20;
            ctx.shadowColor = "#00d2ff";
            ctx.globalAlpha = 0.3 + Math.sin(s.contadorFrames * 0.05) * 0.1;
            ctx.stroke();
            
            ctx.fillStyle = "rgba(0, 210, 255, 0.1)";
            ctx.fill();
            ctx.restore();
         }

         ctx.restore();
      }
      for (let e of s.estrelasFundo) {
        ctx.fillStyle = `rgba(255,255,255,${e.brilho})`;
        ctx.shadowColor = "#fff";
        ctx.shadowBlur = e.tamanho * 3;
        ctx.beginPath();
        ctx.arc(e.x, e.y, e.tamanho, 0, Math.PI * 2);
        ctx.fill();
        e.y += e.velocidade + s.nivel * 0.15;
        e.brilho = 0.5 + Math.sin(s.contadorFrames * 0.05 + e.x) * 0.3;
        if (e.y > canvas.height) {
          e.y = 0;
          e.x = Math.random() * canvas.width;
        }
      }
      ctx.shadowBlur = 0;

      if (s.escudoAtivo) {
        ctx.save();
        ctx.translate(
          s.jogador.x + s.jogador.largura / 2,
          s.jogador.y + s.jogador.altura / 2,
        );
        
        const skinConf = SKINS_CONFIG.find(sk => sk.id === profile.equippedSkin) || SKINS_CONFIG[0];
        const rarity = skinConf.rarity;

        let shieldColor = "#00d2ff"; // Default Blue (Common)
        if (rarity === "Incomum") {
          shieldColor = "#00ffaa"; // Green (Uncommon)
        } else if (rarity === "Rara" || rarity === "Super Rara") {
          shieldColor = "#facc15"; // Gold (Rare)
        } else if (rarity === "Lendária" || rarity === "Ultra Lendária") {
          shieldColor = "#ef4444"; // Red (Legendary)
        }

        // Add particles for high rarity
        if (rarity === "Rara" || rarity === "Super Rara" || rarity === "Lendária" || rarity === "Ultra Lendária") {
          if (Math.random() < 0.15) {
            s.particulas.push(new Particula(
              s.jogador.x + s.jogador.largura/2 + (Math.random()-0.5)*90, 
              s.jogador.y + s.jogador.altura/2 + (Math.random()-0.5)*90, 
              shieldColor, 0.04, 2
            ));
          }
        }

        // Pulsating effect
        const pulse = Math.sin(s.contadorFrames * 0.1) * 4;
        const radius = 45 + pulse;

        ctx.strokeStyle = shieldColor;
        ctx.lineWidth = rarity === "Lendária" || rarity === "Ultra Lendária" ? 4 : 2.5;
        ctx.shadowColor = shieldColor;
        ctx.shadowBlur = 15 + pulse * 2;

        // Hexagon Shape
        ctx.beginPath();
        for (let i = 0; i < 6; i++) {
          let a = i * 1.0472; // 2 * PI / 6
          let x = Math.cos(a) * radius;
          let y = Math.sin(a) * radius;
          i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
        }
        ctx.closePath();
        ctx.stroke();

        // Inner Glow Layer
        ctx.beginPath();
        for (let i = 0; i < 6; i++) {
          let a = i * 1.0472;
          let x = Math.cos(a) * (radius - 4);
          let y = Math.sin(a) * (radius - 4);
          i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
        }
        ctx.closePath();
        ctx.fillStyle = shieldColor + "10";
        ctx.fill();

        ctx.restore();
      }

      if (s.vidas <= 0) ctx.globalAlpha = 0.3;
      desenharNave(
        s.jogador.x,
        s.jogador.y,
        s.jogador.largura,
        s.jogador.altura,
      );
      ctx.globalAlpha = 1.0;

      for (let i = s.tiros.length - 1; i >= 0; i--) {
        const t = s.tiros[i];
        t.y -= t.velocidade;
        t.x += (t.vx || 0);

        ctx.shadowColor = t.cor;
        ctx.shadowBlur = t.isPlasma ? 30 : 15;
        
        if (t.isPlasma) {
           ctx.fillStyle = t.cor;
           ctx.beginPath();
           ctx.arc(t.x + t.largura/2, t.y + t.altura/2, t.largura/2, 0, Math.PI * 2);
           ctx.fill();
           // draw plasma core
           ctx.fillStyle = "#fff";
           ctx.beginPath();
           ctx.arc(t.x + t.largura/2, t.y + t.altura/2, t.largura/4, 0, Math.PI * 2);
           ctx.fill();
        } else {
           const g = ctx.createLinearGradient(
            t.x,
            t.y,
            t.x + t.largura,
            t.y + t.altura,
           );
           g.addColorStop(0, t.cor);
           g.addColorStop(1, "#fff");
           ctx.fillStyle = g;
           ctx.fillRect(t.x, t.y, t.largura, t.altura);
        }
        
        if (t.y < -100) s.tiros.splice(i, 1);
      }
      ctx.shadowBlur = 0;

      for (let i = s.powerups.length - 1; i >= 0; i--) {
        const p = s.powerups[i];
        p.y += p.velocidadeY;
        if (detectarColisao(s.jogador, p)) {
          if (p.tipo === "vida") {
            somBeep(1000, 0.1, 0.3); // pwr
            s.vidas = Math.min(s.vidas + 1, maxLives);
            criarExplosao(p.x + p.largura / 2, p.y + p.altura / 2, "#c084fc");
          } else if (p.tipo === "escudo") {
            somBeep(1000, 0.1, 0.3); // pwr
            s.escudoAtivo = true;
            s.framesEscudo = s.MAX_FRAMES_ESCUDO;
            criarExplosao(p.x + p.largura / 2, p.y + p.altura / 2, "#3ad1ff");
          } else if (p.tipo === "moeda") {
            somBeep(2000, 0.05, 0.2); // high blip for coin
            adicionarMoedas(15);
            criarExplosao(p.x + p.largura / 2, p.y + p.altura / 2, "#FFD700");
          }
          s.powerups.splice(i, 1);
          continue;
        }
        if (p.y > canvas.height) {
          s.powerups.splice(i, 1);
        }
      }
      desenharPowerups();

      // Process enemies movement only if Host or Solo
      if (!multiplayer.isCoop || isHost) {
        // Speed Formula: currentSpeed = baseSpeed + (cycleScore * speedFactor)
        const speedFactor = 0.0005;
        let currentSpeed = baseSpeed + (cycleScore * speedFactor);
        
        // During Boss difficulty reduces
        if (isBossActive) currentSpeed *= 0.7;

        for (let i = s.meteoros.length - 1; i >= 0; i--) {
          const m = s.meteoros[i];
          m.y += currentSpeed + (m.velocidadeY - s.velocidadeInimigoBase); // Adjusting relative to initial spawn speed
          m.x += m.velocidadeX;
          m.rotacao += m.velocidadeRotacao;
        }
      }

      for (let i = s.meteoros.length - 1; i >= 0; i--) {
        const m = s.meteoros[i];
        if (detectarColisao(s.jogador, m)) {
          if (m.isCrystal) {
             s.bossTimer += 3;
             s.lastTimeBonusFrames = 20;
             somBeep(1500, 0.1, 0.3);
             s.floatingTexts.push({
               x: m.x + m.largura / 2,
               y: m.y,
               texto: "+3s",
               cor: "#00ffff",
               vida: 1.0
             });
             s.meteoros.splice(i, 1);
             continue;
          }

          somBeep(200, 0.15, 0.25); // dano
          criarExplosao(m.x + m.largura / 2, m.y + m.altura / 2, "#ff4444");
          s.meteoros.splice(i, 1);
          if (!s.escudoAtivo) {
            s.vidas--;
            if (s.vidas <= 0) {
              finalizarPartida();
              return;
            }
          }
          continue;
        }
        if (m.y > canvas.height) {
          if (s.gameMode === "fleet_defense") {
             if (!s.escudoAtivo) {
                s.baseHp -= 5;
                if (s.baseHp <= 0) finalizarPartida();
             } else {
                somBeep(800, 0.05, 0.1);
                criarExplosao(m.x, canvas.height - 30, "#00d2ff", 10);
             }
          }
          s.meteoros.splice(i, 1);
        }
      }
      desenharMeteoros();

      // Aliens Logic (Invasion)
      if (s.gameMode === "invasion") {
         if (Math.random() < 0.01 + s.nivel * 0.002) criarAlien();
         
         for (let i = s.aliens.length - 1; i >= 0; i--) {
            const a = s.aliens[i];
            a.x += a.vx;
            a.y += a.vy;
            if (a.x <= 0 || a.x + a.largura >= canvas.width) a.vx *= -1;

            // Draw Alien
            ctx.fillStyle = "#ff00ff";
            ctx.shadowBlur = 10;
            ctx.shadowColor = "#ff00ff";
            ctx.fillRect(a.x, a.y, a.largura, a.altura);
            ctx.fillStyle = "#fff";
            ctx.fillRect(a.x + 10, a.y + 10, 5, 5);
            ctx.fillRect(a.x + 35, a.y + 10, 5, 5);

            if (detectarColisao(s.jogador, a)) {
               s.aliens.splice(i, 1);
               if (!s.escudoAtivo) s.vidas--;
               if (s.vidas <= 0) finalizarPartida();
               continue;
            }

            if (s.contadorFrames % 90 === 0) {
               criarTiroBoss(a.x + a.largura/2, a.y + a.altura);
            }

            if (a.y > canvas.height) {
               if (s.gameMode === "fleet_defense") {
                  if (!s.escudoAtivo) {
                     s.baseHp -= 10;
                  } else {
                     somBeep(800, 0.05, 0.1);
                     criarExplosao(a.x, canvas.height - 30, "#00d2ff", 10);
                  }
               }
               s.aliens.splice(i, 1);
            }
         }
      }

      for (let i = s.particulas.length - 1; i >= 0; i--) {
        s.particulas[i].atualizar();
        s.particulas[i].desenhar();
        if (s.particulas[i].vida <= 0) s.particulas.splice(i, 1);
      }

      // Drawing Floating Texts
      for (let i = s.floatingTexts.length - 1; i >= 0; i--) {
         const ft = s.floatingTexts[i];
         ft.y -= 1.5;
         ft.vida -= 0.02;
         ctx.save();
         ctx.globalAlpha = ft.vida;
         ctx.font = "bold 20px 'JetBrains Mono', monospace";
         ctx.fillStyle = ft.cor || "#fff";
         ctx.shadowColor = "#000";
         ctx.shadowBlur = 4;
         ctx.textAlign = "center";
         ctx.fillText(ft.texto, ft.x, ft.y);
         ctx.restore();
         if (ft.vida <= 0) s.floatingTexts.splice(i, 1);
      }
      for (let i = s.meteoros.length - 1; i >= 0; i--) {
        for (let j = s.tiros.length - 1; j >= 0; j--) {
          if (detectarColisao(s.meteoros[i], s.tiros[j])) {
            s.meteoros[i].vida -= s.tiros[j].dano;
            if (!s.tiros[j].isPlasma) s.tiros.splice(j, 1);
            if (s.meteoros[i].vida <= 0) {
              if (s.meteoros[i].isCrystal) {
                 s.bossTimer += 3;
                 s.lastTimeBonusFrames = 20; 
                 somBeep(1500, 0.1, 0.3);
                 s.floatingTexts.push({
                   x: s.meteoros[i].x + s.meteoros[i].largura / 2,
                   y: s.meteoros[i].y,
                   texto: "+3s",
                   cor: "#00ffff",
                   vida: 1.0
                 });
                 // Make timer flash green effect (handled in HUD usually, but we can do a local flash if we want)
              }
              criarExplosao(
                s.meteoros[i].x + s.meteoros[i].largura / 2,
                s.meteoros[i].y + s.meteoros[i].altura / 2,
                s.meteoros[i].isCrystal ? "#00ffff" : "#ffaa00",
              );
              s.meteoros.splice(i, 1);
              adicionarPontos(10);

              if (s.gameMode === "pvp_duel" && multiplayer.sessionId) {
                  // Incrementar fila de spawn do oponente
                  updateDoc(doc(db, "rooms", multiplayer.sessionId), {
                     [`${isHost ? 'guestPos' : 'hostPos'}.pvpQueue`]: increment(1)
                  });
              }
              if (Math.random() < 0.1) {
                somBeep(2000, 0.05, 0.2); // high blip for coin
                adicionarMoedas(1); // Small chance to drop coin on kill
              }
            }
            break;
          }
        }
      }

      // Shield bar
      if (s.escudoAtivo) {
        s.framesEscudo--;
        if (s.framesEscudo <= 0) {
          s.escudoAtivo = false;
          criarExplosao(
            s.jogador.x + s.jogador.largura / 2,
            s.jogador.y + s.jogador.altura / 2,
            "#00d2ff",
          );
        }
      }

      s.contadorFrames++;

      // Extreme Mode Dificulty increase
      if (s.gameMode === "extreme" && s.contadorFrames % 300 === 0) { // every 5s
         s.chanceSpawnInimigo += 0.01;
         s.velocidadeInimigoBase += 0.2;
      }

      // Boss Logic (Processed by both for drawing, host/solo for movement)
      if (s.boss && s.isBossActiveLocal) {
          // Boss Movement (Only Host or Solo)
          if (!multiplayer.isCoop || isHost) {
            if (s.boss.y < 100) s.boss.y += 2;
            s.boss.x += s.boss.velocidade * s.boss.direcao;
            if (s.boss.x <= 0 || s.boss.x + s.boss.largura >= canvas.width) {
              s.boss.direcao *= -1;
            }

            // Boss Shooting
            if (s.contadorFrames % 120 === 0) { // Approx every 2s
              criarTiroBoss(s.boss.x + s.boss.largura * 0.5, s.boss.y + s.boss.altura * 0.8);
            }
          }

          // Draw Boss (All renders)
          ctx.save();
          ctx.shadowBlur = 40;
          ctx.shadowColor = "#ff0000";
          
          // Outer glow for the "Galactic Boss" feel
          const gradient = ctx.createRadialGradient(
            s.boss.x + s.boss.largura * 0.5, s.boss.y + s.boss.altura * 0.5, 0,
            s.boss.x + s.boss.largura * 0.5, s.boss.y + s.boss.altura * 0.5, s.boss.largura * 0.6
          );
          gradient.addColorStop(0, "#ff0000");
          gradient.addColorStop(0.5, "#990000");
          gradient.addColorStop(1, "transparent");
          ctx.fillStyle = gradient;
          ctx.beginPath();
          ctx.arc(s.boss.x + s.boss.largura * 0.5, s.boss.y + s.boss.altura * 0.5, s.boss.largura * 0.5, 0, Math.PI * 2);
          ctx.fill();

          // Core details
          ctx.fillStyle = "#330000";
          ctx.beginPath();
          ctx.arc(s.boss.x + s.boss.largura * 0.4, s.boss.y + s.boss.altura * 0.4, s.boss.largura * 0.15, 0, Math.PI * 2);
          ctx.fill();
          ctx.beginPath();
          ctx.arc(s.boss.x + s.boss.largura * 0.7, s.boss.y + s.boss.altura * 0.6, s.boss.largura * 0.1, 0, Math.PI * 2);
          ctx.fill();
          
          // Eyes/Lights
          ctx.fillStyle = "#ff6666";
          ctx.shadowBlur = 20;
          ctx.shadowColor = "#ffcccc";
          ctx.beginPath();
          ctx.arc(s.boss.x + s.boss.largura * 0.45, s.boss.y + s.boss.altura * 0.45, 8, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();

          // Sync Boss Stats to UI
          setBossStats(Math.max(0, s.boss.hp), s.boss.maxHp);
      }

      // Timers logic (Moved out of Boss Logic)
      if (s.gameMode === "boss" && !s.bossSpawned) {
          setGameTimer(Math.max(0, Math.ceil(s.bossTimer)));
          if (s.bossTimer <= 0) {
             // Logic handled in Trigger below but we can force it here for mode consistency
          }
      }

      // Gold Rush Timer
      if (s.gameMode === "gold_rush") {
         setGameTimer(Math.max(0, Math.ceil(s.bossTimer)));
         if (s.bossTimer <= 0) {
            finalizarPartida(true);
            return;
         }
      }

      // Multiplayer Partner Rendering & Smoothing
      if (multiplayer.isCoop && multiplayer.partner) {
         ctx.save();
         if (multiplayer.partner.isDead) ctx.globalAlpha = 0.3;
         
         // Smooth Interpolation
         s.partnerPos.x += (s.partnerPos.targetX - s.partnerPos.x) * 0.15;
         s.partnerPos.y += (s.partnerPos.targetY - s.partnerPos.y) * 0.15;

         desenharPartnerShip(s.partnerPos.x, s.partnerPos.y, 64, 74, s.partnerPos.weapon);
         ctx.restore();
         desenharPartnerBullets();

         // Resurrection Item logic (Host priority)
         if (isHost && multiplayer.partner.isDead && !s.resurrectionItem && s.contadorFrames % 200 === 0) {
            s.resurrectionItem = {
               x: Math.random() * (canvas.width - 40),
               y: -50,
               largura: 40,
               altura: 40,
            };
         }
      }

      if (s.resurrectionItem) {
         s.resurrectionItem.y += 2;
         ctx.font = "30px sans-serif";
         ctx.fillText("❤️", s.resurrectionItem.x, s.resurrectionItem.y);
         if (detectarColisao(s.jogador, s.resurrectionItem)) {
            // Revive mechanism (Sync via rooms)
            if (multiplayer.sessionId) {
              updateDoc(doc(db, "rooms", multiplayer.sessionId), {
                 "guestPos.isDead": false,
                 "guestPos.lives": 1,
                 "hostPos.isDead": false,
                 "hostPos.lives": 1,
              });
            }
            s.resurrectionItem = null;
         }
      }

      // Boss Tiros (Processed by Host, rendered by both)
      if (!multiplayer.isCoop || isHost) {
        for (let i = s.bossTiros.length - 1; i >= 0; i--) {
          const t = s.bossTiros[i];
          t.y += t.velocidade;
        }
      }

      for (let i = s.bossTiros.length - 1; i >= 0; i--) {
        const t = s.bossTiros[i];
        t.y += t.velocidade;
        ctx.fillStyle = t.cor;
        ctx.shadowBlur = 15;
        ctx.shadowColor = t.cor;
        ctx.beginPath();
        ctx.arc(t.x, t.y, t.largura / 2, 0, Math.PI * 2);
        ctx.fill();
        if (detectarColisao(s.jogador, t)) {
          s.bossTiros.splice(i, 1);
          if (!s.escudoAtivo) {
            s.vidas--;
            somBeep(200, 0.15, 0.25);
            if (s.vidas <= 0) finalizarPartida();
          }
          continue;
        }
        if (t.y > canvas.height) s.bossTiros.splice(i, 1);
      }

      // Aliens Logic (Invasion)
      if (s.gameMode === "invasion") {
         for (let i = s.aliens.length - 1; i >= 0; i--) {
            for (let j = s.tiros.length - 1; j >= 0; j--) {
               if (detectarColisao(s.aliens[i], s.tiros[j])) {
                  s.aliens[i].hp -= s.tiros[j].dano;
                  if (!s.tiros[j].isPlasma) s.tiros.splice(j, 1);
                  if (s.aliens[i].hp <= 0) {
                     criarExplosao(s.aliens[i].x + s.aliens[i].largura/2, s.aliens[i].y + s.aliens[i].altura/2, "#ff00ff", 20);
                     s.aliens.splice(i, 1);
                     adicionarPontos(25);
                  }
                  break;
               }
            }
         }
      }

      // Collisions Tiros vs Boss
      if (s.boss) {
        for (let i = s.tiros.length - 1; i >= 0; i--) {
           if (!s.boss) break;
           const tiro = s.tiros[i];
           if (detectarColisao(s.boss, tiro)) {
              // Damage is scaled: Bullet Damage * 100
              const damage = tiro.dano * 100;
              s.boss.hp -= damage;
              
              const currentRoomId = multiplayer.sessionId;
              if (currentRoomId) {
                 updateDoc(doc(db, "rooms", currentRoomId), {
                    "boss.hp": increment(-damage)
                 });
              }

              if (!tiro.isPlasma) s.tiros.splice(i, 1);
              
              if (s.boss.hp <= 0 && !s.boss.isDead) {
                 // LOCK THE STATE IMMEDIATELY TO PREVENT DOUBLE REWARDS
                 s.boss.isDead = true; 
                 s.isBossActiveLocal = false; // Internal lock
                 const currentBoss = s.boss;
                 s.boss = null;
                 s.bossSpawned = false;
                 setBossActive(false);
                 setBossStats(0, 0); // Clear UI stats immediately

                 // Boss Defeated Logic
                 if (gameMode === "boss") {
                    criarExplosao(currentBoss.x + currentBoss.largura * 0.5, currentBoss.y + currentBoss.altura * 0.5, "#ffD700", 100);
                    // Victory Reward for Boss Mode
                    const rewardCoins = 10000;
                    adicionarMoedas(rewardCoins);
                    
                    // Sync permanent reward to Firestore
                    if (user?.uid) {
                       const userRef = doc(db, "users", user.uid);
                       // saveMatchResults will handle the sync
                    }
                    
                    finalizarPartida(true);
                    return;
                 }
                 
                 const isClassic = gameMode === "classic";
                 if (isBossActive || isClassic) {
                    const rewardCoins = isClassic ? 10000 : (100 * bossLevel);
                    const rewardScore = isClassic ? 0 : (500 * bossLevel);
                    
                    // Add coins to current session count
                    s.moedasColetadas += rewardCoins;
                    // Also update points if any
                    if (rewardScore > 0) {
                       s.pontuacao += rewardScore;
                       incrementCycleScore(rewardScore);
                    }
                    
                    // Force a store/UI sync
                    setCurrentStats({ 
                       coins: s.moedasColetadas, 
                       score: s.pontuacao 
                    });

                    // Update Firestore securely if user exists (Permanent Reward)
                    if (user?.uid) {
                       const userRef = doc(db, "users", user.uid);
                       updateDoc(userRef, {
                          coins: increment(rewardCoins)
                       }).catch(e => console.error("Error updating boss coins:", e));
                    }

                    if (isClassic) {
                       s.floatingTexts.push({
                          x: currentBoss.x + currentBoss.largura/2,
                          y: currentBoss.y + currentBoss.altura/2,
                          texto: "+10.000 MOEDAS!",
                          cor: "#FFD700",
                          vida: 3.0
                       });
                    }

                    resetCycle(); // bossLevel++, cycleScore = 0, isBossActive = false, increase baseSpeed, nextBossScore = score + 10k
                 } else {
                    if (!multiplayer.sessionId || isHost) {
                       criarExplosao(currentBoss.x + currentBoss.largura * 0.5, currentBoss.y + currentBoss.altura * 0.5, "#ff0000", 80);
                       finalizarPartida(true);
                       return;
                    }
                 }
                 break; 
              }
           }
        }
      }

      const isClassic = gameMode === "classic";
      const isBossMode = gameMode === "boss";
      
      const shouldTriggerBossInClassic = isClassic && s.pontuacao >= nextBossScore && (s.lastBossSpawnScore < nextBossScore);
      const shouldTriggerBossInBossMode = (gameMode === "boss") && !s.bossSpawned && s.bossTimer <= 0;

      if (!s.boss && !s.isBossActiveLocal && (shouldTriggerBossInClassic || shouldTriggerBossInBossMode)) {
         setBossActive(true);
         s.isBossActiveLocal = true;
         s.bossSpawned = true;
         if (isClassic) s.lastBossSpawnScore = nextBossScore;
         if (isBossMode) s.meteoros = []; // Clear arena for the boss

         const bossLife = isClassic ? 5000 : (10000 + (bossLevel - 1) * 5000);
         s.boss = {
           x: canvas.width / 2 - 125,
           y: -250,
           largura: 250,
           altura: 250,
           hp: bossLife,
           maxHp: bossLife,
           direcao: 1,
           velocidade: 3 + (bossLevel - 1) * 1,
           lastShot: 0,
           isDead: false // Local flag for single-shot reward
         };
         setBossStats(s.boss.hp, s.boss.maxHp);
         somBeep(300, 0.5, 0.5); // Boss entrance sound
         s.floatingTexts.push({
           x: canvas.width / 2,
           y: canvas.height / 2,
           texto: isClassic ? "CHEFÃO APARECEU!" : "BOSS LEVEL " + bossLevel,
           cor: "#ff0000",
           vida: 2.0
         });
      }

      // Sync stats to store
      setCurrentStats({
        score: s.pontuacao,
        coins: s.moedasColetadas,
        level: s.nivel,
        lives: s.vidas,
        maxLives: maxLives,
        isShieldActive: s.escudoAtivo,
        shieldProgress: s.escudoAtivo ? s.framesEscudo / s.MAX_FRAMES_ESCUDO : 0,
      });

      // Score based on real-time is handled in the loop directly, not strictly frames.
      if (s.contadorFrames % s.intervaloTiro === 0 && s.canShoot) atirar();
      
      // Stop meteor spawns if boss is active or Gold Rush
      if (!s.bossSpawned && !isBossActive && s.gameMode !== "gold_rush") {
          // Authority Spawning
          if (!multiplayer.isCoop || isHost) {
            if (Math.random() < s.chanceSpawnInimigo + s.nivel * 0.003)
              criarMeteoro();
          }
      }
      
      if (Math.random() < 0.004 || s.gameMode === "gold_rush") {
         if (s.gameMode === "gold_rush" && Math.random() < 0.05) criarPowerup();
         else if (s.gameMode !== "gold_rush") criarPowerup();
      }

      // HUD Canvas Timers (Time Race & Chaos Roulette)
      if (s.gameMode === "time_race" || s.gameMode === "chaos_roulette") {
         ctx.save();
         ctx.font = "bold 14px 'JetBrains Mono', monospace";
         ctx.textAlign = "center";
         ctx.shadowColor = "#000";
         ctx.shadowBlur = 4;
         ctx.lineWidth = 3;
         ctx.strokeStyle = "#000";

          if (s.gameMode === "time_race") {
            const timeText = `🚀 RESGATE EM: ${Math.max(0, Math.ceil(s.bossTimer))}s`;
            if (s.lastTimeBonusFrames > 0) {
               ctx.fillStyle = "#00ffaa";
               ctx.shadowColor = "#00ffaa";
               ctx.shadowBlur = 15;
               s.lastTimeBonusFrames--;
            } else {
               ctx.fillStyle = s.bossTimer < 5 ? "#ff4444" : "#00ffff";
            }
            ctx.strokeText(timeText, canvas.width / 2, 30);
            ctx.fillText(timeText, canvas.width / 2, 30);
            ctx.shadowBlur = 0;
         }

         if (s.gameMode === "chaos_roulette") {
            const chaosText = `⚡ TROCA EM: ${Math.max(0, Math.ceil(s.nextRoulette))}s`;
            ctx.fillStyle = "#facc15";
            ctx.strokeText(chaosText, canvas.width / 2, canvas.height - 100);
            ctx.fillText(chaosText, canvas.width / 2, canvas.height - 100);
         }
         ctx.restore();
      }
    };

    // API ADMIN GLOBAL
    (window as any).GameAPI = {
      addScore: (pts: number) => adicionarPontos(pts),
      spawnMeteor: () => criarMeteoro(),
      godMode: (enable: boolean) => {
        if (enable) {
          s.escudoAtivo = true;
          s.framesEscudo = 999999;
        } else {
          s.escudoAtivo = false;
          s.framesEscudo = 0;
        }
      },
      teleport: () => {
        s.jogador.x = Math.random() * (canvas.width - s.jogador.largura);
      },
      resetScore: () => {
        s.pontuacao = 0;
        setCurrentStats({ score: 0 });
      },
      killPlayer: () => {
        s.vidas = 0;
        finalizarPartida();
      },
      resetMatch: () => {
        resetGameState();
      },
      toggleDifficulty: () => {
        s.velocidadeInimigoBase = s.velocidadeInimigoBase > 2.5 ? 2.5 : 8.0;
        s.chanceSpawnInimigo = s.chanceSpawnInimigo > 0.02 ? 0.02 : 0.1;
      }
    };

    const loop = () => {
      const isCurrentlyPaused = useGameStore.getState().isPaused;

      if (active && s.rodando && !isCurrentlyPaused) {
        const now = Date.now();
        if (s.lastPointTime === 0) s.lastPointTime = now;
        const dt = now - s.lastPointTime;
        s.lastPointTime = now;

        s.pontosAcumuladosTempo += dt;
        while (s.pontosAcumuladosTempo >= 1000) {
          adicionarPontos(1);
          s.pontosAcumuladosTempo -= 1000;
        }

        // Update Timers using dt (seconds)
        if ((s.gameMode === "boss" && !s.bossSpawned) || s.gameMode === "gold_rush" || s.gameMode === "time_race") {
           s.bossTimer -= dt / 1000;
           if (s.gameMode === "time_race" && s.bossTimer <= 0) {
              finalizarPartida(false);
              return;
           }
        }
        
        // Chaos Roulette Logic
        if (s.gameMode === "chaos_roulette") {
           s.nextRoulette -= dt / 1000;
           if (s.nextRoulette <= 0) {
              const ws = ["laser_basic", "triple_shot", "plasma_cannon"];
              s.equipedWeapon = ws[Math.floor(Math.random() * ws.length)];
              s.nextRoulette = 10;
              somBeep(600, 0.2, 0.3);
           }
        }

        desenharCena();
      } else {
        // Sync time so we don't jump when unpaused
        s.lastPointTime = Date.now();
      }
      animationFrameId = requestAnimationFrame(loop);
    };

    if (active) {
      resizeCanvas();
      resetGameState();
      s.lastPointTime = Date.now();
      animationFrameId = requestAnimationFrame(loop);
    } else {
      // Just start paused on menu
      // Actually simply drawing a static or slow starfield could be nice, but to keep it simple we don't.
    }

    return () => {
      cancelAnimationFrame(animationFrameId);
      window.removeEventListener("resize", resizeCanvas);
      canvas.removeEventListener("touchstart", handleTouchStart);
      canvas.removeEventListener("touchmove", handleTouchMove);
      canvas.removeEventListener("touchend", handleTouchEnd);
      canvas.removeEventListener("touchcancel", handleTouchEnd);
      canvas.removeEventListener("mousedown", handleMouseDown);
      canvas.removeEventListener("mousemove", handleMouseMove);
      canvas.removeEventListener("mouseup", handleMouseUp);
      canvas.removeEventListener("mouseleave", handleMouseUp);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profile.id, gameMode, phase, activeCards, multiplayer.sessionId, active]);

  return (
    <div className="relative w-full h-full pointer-events-auto overflow-hidden">
      <canvas
        ref={canvasRef}
        className={`w-full h-full block ${
          active ? "cursor-none touch-none" : "opacity-30 pointer-events-none"
        }`}
      />

      {/* Victory Phase Modal */}
      <AnimatePresence>
        {showVictoryModal && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 bg-black/90 backdrop-blur-3xl z-[500] flex flex-col items-center justify-center p-6"
          >
            <motion.div 
              initial={{ scale: 0.9, y: 50 }}
              animate={{ scale: 1, y: 0 }}
              className="w-full max-w-xl text-center bg-black/40 p-8 rounded-[3rem] border border-white/10 backdrop-blur-md"
            >
               <h2 className="text-4xl font-black text-white uppercase tracking-[0.3em] mb-1 drop-shadow-[0_0_20px_rgba(0,210,255,0.6)] font-orbitron">
                 {gameMode === "boss" ? "MISSÃO CUMPRIDA!" : "VITÓRIA!"}
               </h2>
               <p className="text-[#00d2ff] tracking-widest text-sm mb-8 font-black uppercase">
                 {gameMode === "boss" ? "CHEFE ELIMINADO" : `FASE ${phase} CONCLUÍDA`}
               </p>
               
               <h3 className="text-white/40 text-[10px] uppercase tracking-[0.4em] font-bold mb-6">ESCOLHA SEU BÔNUS</h3>
               
               <div className="grid grid-cols-3 gap-4 mb-10">
                  {rewardCards.map((card) => (
                    <motion.button
                      key={card.id}
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                      onClick={() => setSelectedCardId(card.id)}
                      className={`glass p-4 rounded-2xl border-2 transition-all flex flex-col items-center gap-3 ${
                        selectedCardId === card.id 
                        ? "border-[#00ffaa] bg-[#00ffaa]/10 shadow-[0_0_20px_rgba(0,255,170,0.3)]" 
                        : "border-white/10 hover:border-[#00d2ff]/50 bg-white/5"
                      }`}
                    >
                       <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${selectedCardId === card.id ? "text-[#00ffaa]" : "text-[#00d2ff]"}`}>
                          {card.id === 'ataque' && <Zap className="w-6 h-6" />}
                          {card.id === 'defesa' && <Shield className="w-6 h-6" />}
                          {card.id === 'sorte' && <Coins className="w-6 h-6" />}
                       </div>
                       <div className="flex flex-col">
                          <span className="text-white font-black uppercase text-[10px] mb-1">{card.nome}</span>
                          <span className="text-white/40 text-[8px] italic leading-tight">{card.desc}</span>
                       </div>
                    </motion.button>
                  ))}
               </div>

               <div className="flex flex-col items-center gap-4 border-t border-white/10 pt-8">
                  <h4 className="text-white text-sm font-bold uppercase tracking-widest">Deseja continuar para a próxima fase?</h4>
                  <div className="flex gap-4 w-full max-w-xs">
                     <Button 
                        variant="primary" 
                        className="flex-1 py-4"
                        disabled={!selectedCardId}
                        onClick={() => {
                           if (selectedCardId) {
                             addCard(selectedCardId);
                             setPhase(phase + 1);
                             setSelectedCardId(null);
                             setShowVictoryModal(false);
                           }
                        }}
                     >
                        SIM
                     </Button>
                     <Button 
                        variant="danger" 
                        className="flex-1 py-4"
                        onClick={() => {
                           setScreen("menu");
                           setShowVictoryModal(false);
                           setSelectedCardId(null);
                        }}
                     >
                        NÃO
                     </Button>
                  </div>
               </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
