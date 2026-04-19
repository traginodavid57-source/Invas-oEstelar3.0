"use client";

import { useEffect, useRef } from "react";
import { useGameStore } from "@/lib/store";

export default function GameCanvas({ active }: { active: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { profile, setCurrentStats, setScreen, gainCoins, isPaused } =
    useGameStore();

  // To keep track of states inside the hook without triggering re-renders
  const gameState = useRef<any>({});

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let animationFrameId: number;
    let audioCtx: AudioContext | null = null;

    // Apply upgrades
    const upg = profile.upgrades;
    const maxLives = 2 + (upg.extraLifeLevel || 1);
    const shieldFramesBase = 600 + ((upg.shieldTimeLevel || 1) - 1) * 120;
    const coinMult = upg.coinMultiplierLevel || 1;
    const damageLvl = upg.damageLevel || 1;
    const fireRateBase = Math.max(6, 18 - (upg.speedLevel || 1) * 2); // Speed upgrade acts as Fire Rate / Agility

    const s = {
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
      meteoros: [] as any[],
      powerups: [] as any[],
      particulas: [] as any[],
      velocidadeInimigoBase: 2.5,
      intervaloTiro: fireRateBase,
      chanceSpawnInimigo: 0.02,
      jogador: {
        x: window.innerWidth / 2 - 22,
        y: window.innerHeight - 100,
        largura: 44,
        altura: 48,
      },
      proximoMarco: 1500,
      lastPointTime: 0,
      pontosAcumuladosTempo: 0,
    };
    gameState.current = s;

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
      s.jogador.y = canvas.height - 120;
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

    const criarExplosao = (x: number, y: number, cor: string) => {
      somBeep(120, 0.2, 0.3); // expl
      for (let i = 0; i < 18; i++) s.particulas.push(new Particula(x, y, cor));
    };

    const desenharNave = (x: number, y: number, w: number, h: number) => {
      if (!ctx) return;
      ctx.shadowColor = "#00d2ff";
      ctx.shadowBlur = 20;

      // Determine color based on equipped skin
      let mainColor = "#00d2ff",
        subColor = "#0088cc";
      if (profile.equippedSkin === "alt") {
        mainColor = "#a855f7";
        subColor = "#6b21a8";
      }
      if (profile.equippedSkin === "neon") {
        mainColor = "#00ffaa";
        subColor = "#00aa77";
      }
      if (profile.equippedSkin === "rare") {
        mainColor = "#facc15";
        subColor = "#ca8a04";
      }
      if (profile.equippedSkin === "legendary") {
        mainColor = "#ef4444";
        subColor = "#b91c1c";
      }

      const g = ctx.createLinearGradient(x, y, x + w, y + h);
      g.addColorStop(0, mainColor);
      g.addColorStop(1, subColor);

      // Skin specific effects!
      if (s.contadorFrames % 3 === 0) {
        if (profile.equippedSkin === "neon") {
          s.particulas.push(new Particula(x + w / 2, y + h, mainColor, 0.05, 3));
        } else if (profile.equippedSkin === "rare") {
          s.particulas.push(new Particula(x + Math.random() * w, y + h, "#facc15", 0.03, 2));
        } else if (profile.equippedSkin === "legendary") {
          s.particulas.push(new Particula(x + Math.random() * w, y + h, "#ff00aa", 0.02, 4));
          s.particulas.push(new Particula(x + Math.random() * w, y + h, "#00ffaa", 0.02, 4));
        } else {
          // default thruster
          s.particulas.push(new Particula(x + w / 2, y + h, "#fff", 0.05, 2));
        }
      }

      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(x + w / 2, y);
      ctx.lineTo(x, y + h);
      ctx.lineTo(x + w, y + h);
      ctx.closePath();
      ctx.fill();
      ctx.shadowBlur = 30;
      ctx.fillStyle = "#ff6600";
      ctx.fillRect(x - 5, y + h - 15, 10, 10);
      ctx.fillRect(x + w - 5, y + h - 15, 10, 10);
      ctx.shadowBlur = 15;
      ctx.fillStyle = "#fff";
      ctx.beginPath();
      ctx.arc(x + w / 2, y + h / 2 + 5, 6, 0, Math.PI * 2);
      ctx.fill();
      if (s.contadorFrames % 4 < 2) {
        ctx.fillStyle = "#ffaa00";
        ctx.beginPath();
        ctx.moveTo(x + w / 2 - 4, y + h + 5);
        ctx.lineTo(x + w / 2, y + h + 20);
        ctx.lineTo(x + w / 2 + 4, y + h + 5);
        ctx.fill();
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
      for (let p of s.powerups) {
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
      s.meteoros.push({
        x: Math.random() * (canvas.width - t),
        y: -t,
        largura: t,
        altura: t,
        velocidadeY: s.velocidadeInimigoBase + s.nivel * 0.5,
        velocidadeX: (Math.random() - 0.5) * 0.8,
        cor: `hsl(${Math.random() * 20 + 340},70%,50%)`,
        rotacao: Math.random() * Math.PI * 2,
        velocidadeRotacao: (Math.random() - 0.5) * 0.05,
        vida: 1 + Math.floor(s.nivel / 3),
      });
    };

    const desenharMeteoros = () => {
      for (let m of s.meteoros) {
        ctx.save();
        ctx.translate(m.x + m.largura / 2, m.y + m.altura / 2);
        ctx.rotate(m.rotacao);
        ctx.shadowColor = "#ff4444";
        ctx.shadowBlur = 15;
        const g = ctx.createRadialGradient(-5, -5, 0, 0, 0, m.largura / 2);
        g.addColorStop(0, "#ff6644");
        g.addColorStop(1, "#992222");
        ctx.fillStyle = g;
        ctx.fillRect(-m.largura / 2, -m.altura / 2, m.largura, m.altura);
        ctx.restore();
      }
      ctx.shadowBlur = 0;
    };

    const atirar = () => {
      somBeep(800, 0.05, 0.2);
      s.tiros.push({
        x: s.jogador.x + s.jogador.largura / 2 - 3,
        y: s.jogador.y,
        largura: 6 + (damageLvl > 2 ? 4 : 0),
        altura: 18,
        velocidade: 12,
        cor: s.escudoAtivo ? "#00d2ff" : "#ffd700",
        dano: damageLvl,
      });
    };
    const detectarColisao = (a: any, b: any) => {
      return (
        a.x < b.x + b.largura &&
        a.x + a.largura > b.x &&
        a.y < b.y + b.altura &&
        a.y + a.altura > b.y
      );
    };

    const adicionarMoedas = (qtd: number) => {
      s.moedasColetadas += qtd * coinMult;
      setCurrentStats({ coins: s.moedasColetadas });
    };

    const adicionarPontos = (qtd: number) => {
      s.pontuacao += qtd;
      setCurrentStats({ score: s.pontuacao, level: s.nivel });
      let novoNivel = Math.floor(s.pontuacao / 100) + 1;
      if (novoNivel > s.nivel) {
        s.nivel = novoNivel;
        s.velocidadeInimigoBase += 0.35;
        s.chanceSpawnInimigo += 0.007;
        somBeep(1200, 0.4, 0.3); // Level up sound
        criarExplosao(canvas.width / 2, canvas.height / 2, "#44ffaa");
      }
      /* Proximo marco logic omitted for simplicity unless requested */
    };

    const finalizarPartida = () => {
      if (!s.rodando) return;
      s.rodando = false;
      somBeep(150, 1.0, 0.4); // Game over long deep sound
      
      setCurrentStats({
        score: s.pontuacao,
        coins: s.moedasColetadas,
        level: s.nivel,
      });

      // Additional tracking update
      useGameStore.getState().updateProfile({
        coins: profile.coins + s.moedasColetadas,
        enemiesDestroyed:
          profile.enemiesDestroyed +
          (s.pontuacao > 0 ? Math.floor(s.pontuacao / 10) : 0),
      });

      setScreen("gameover");
    };

    const resetGameState = () => {
      s.pontuacao = 0;
      s.nivel = 1;
      s.rodando = true;
      s.moedasColetadas = 0;
      s.vidas = maxLives;
      s.tiros = [];
      s.meteoros = [];
      s.powerups = [];
      s.particulas = [];
      s.contadorFrames = 0;
      s.escudoAtivo = false;
      s.framesEscudo = 0;
      s.lastPointTime = 0;
      s.pontosAcumuladosTempo = 0;
      setCurrentStats({ score: 0, coins: 0, level: 1 });
      s.velocidadeInimigoBase = 2.5;
      s.intervaloTiro = fireRateBase;
      s.chanceSpawnInimigo = 0.02;
      s.jogador.x = canvas.width / 2 - 22;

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
        ctx.rotate(s.contadorFrames * 0.02);

        let shieldColor = "#00d2ff";
        let glowColor = "rgba(0,210,255,0.1)";
        if (profile.equippedSkin === "neon") {
          shieldColor = "#00ffaa";
          glowColor = `rgba(0,255,170,${0.1 + Math.sin(s.contadorFrames * 0.1) * 0.05})`;
        } else if (profile.equippedSkin === "rare") {
          shieldColor = "#facc15";
          glowColor = "rgba(250,204,21,0.15)";
          if (Math.random() < 0.2) {
             s.particulas.push(new Particula(
               s.jogador.x + s.jogador.largura/2 + (Math.random()-0.5)*80, 
               s.jogador.y + s.jogador.altura/2 + (Math.random()-0.5)*80, 
               "#facc15", 0.05, 2
             ));
          }
        } else if (profile.equippedSkin === "legendary") {
          shieldColor = "#ef4444";
          glowColor = `rgba(239,68,68,${0.15 + Math.sin(s.contadorFrames * 0.15) * 0.1})`;
          ctx.rotate(s.contadorFrames * 0.05); // faster inner spin for legendary
        }

        ctx.strokeStyle = shieldColor;
        ctx.lineWidth = profile.equippedSkin === "legendary" ? 4 : 3;
        ctx.shadowColor = shieldColor;
        ctx.shadowBlur = profile.equippedSkin === "neon" ? 40 : 30;

        if (profile.equippedSkin === "legendary") {
          // Dynamic energy shield
          ctx.beginPath();
          for (let i = 0; i < 8; i++) {
            let a = i * (Math.PI / 4);
            let r = 45 + Math.sin(s.contadorFrames * 0.2 + i) * 5;
            let x = Math.cos(a) * r, y = Math.sin(a) * r;
            i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
          }
          ctx.closePath();
          ctx.stroke();
        } else {
          // Hexagon shield
          ctx.beginPath();
          for (let i = 0; i < 6; i++) {
            let a = i * 1.0472;
            let x = Math.cos(a) * 40, y = Math.sin(a) * 40;
            i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
          }
          ctx.closePath();
          ctx.stroke();
        }

        ctx.beginPath();
        ctx.arc(0, 0, 35, 0, Math.PI * 2);
        ctx.fillStyle = glowColor;
        ctx.fill();
        ctx.strokeStyle = shieldColor + "80"; // add alpha
        ctx.stroke();
        ctx.restore();
      }

      desenharNave(
        s.jogador.x,
        s.jogador.y,
        s.jogador.largura,
        s.jogador.altura,
      );

      for (let i = s.tiros.length - 1; i >= 0; i--) {
        let t = s.tiros[i];
        t.y -= t.velocidade;
        ctx.shadowColor = t.cor;
        ctx.shadowBlur = 15;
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
        if (t.y < 0) s.tiros.splice(i, 1);
      }
      ctx.shadowBlur = 0;

      for (let i = s.powerups.length - 1; i >= 0; i--) {
        let p = s.powerups[i];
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

      for (let i = s.meteoros.length - 1; i >= 0; i--) {
        let m = s.meteoros[i];
        m.y += m.velocidadeY;
        m.x += m.velocidadeX;
        m.rotacao += m.velocidadeRotacao;
        if (detectarColisao(s.jogador, m)) {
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
          s.meteoros.splice(i, 1);
        }
      }
      desenharMeteoros();

      for (let i = s.particulas.length - 1; i >= 0; i--) {
        s.particulas[i].atualizar();
        s.particulas[i].desenhar();
        if (s.particulas[i].vida <= 0) s.particulas.splice(i, 1);
      }
      for (let i = s.meteoros.length - 1; i >= 0; i--) {
        for (let j = s.tiros.length - 1; j >= 0; j--) {
          if (detectarColisao(s.meteoros[i], s.tiros[j])) {
            s.meteoros[i].vida -= s.tiros[j].dano;
            s.tiros.splice(j, 1);
            if (s.meteoros[i].vida <= 0) {
              criarExplosao(
                s.meteoros[i].x + s.meteoros[i].largura / 2,
                s.meteoros[i].y + s.meteoros[i].altura / 2,
                "#ffaa00",
              );
              s.meteoros.splice(i, 1);
              adicionarPontos(10);
              if (Math.random() < 0.1) {
                somBeep(2000, 0.05, 0.2); // high blip for coin
                adicionarMoedas(1); // Small chance to drop coin on kill
              }
            }
            break;
          }
        }
      }

      // HUD for Hearts inside canvas (bottom left corner for example, instead of global react HUD)
      ctx.fillStyle = "#fff";
      ctx.font = "20px sans-serif";
      ctx.textAlign = "left";
      ctx.fillText(
        "🪐".repeat(s.vidas) + "🌑".repeat(maxLives - s.vidas),
        20,
        canvas.height - 20,
      );

      // Shield bar
      if (s.escudoAtivo) {
        s.framesEscudo--;
        ctx.fillStyle = "rgba(0, 210, 255, 0.2)";
        ctx.fillRect(20, canvas.height - 45, 100, 8);
        ctx.fillStyle = "#00d2ff";
        ctx.fillRect(
          20,
          canvas.height - 45,
          100 * (s.framesEscudo / s.MAX_FRAMES_ESCUDO),
          8,
        );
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
      // Score based on real-time is handled in the loop directly, not strictly frames.
      if (s.contadorFrames % s.intervaloTiro === 0) atirar();
      if (Math.random() < s.chanceSpawnInimigo + s.nivel * 0.003)
        criarMeteoro();
      if (Math.random() < 0.004) criarPowerup();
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
  }, [active]); // Rebind only on active toggle, NOT on isPaused to prevent reset state bug

  return (
    <canvas
      ref={canvasRef}
      className="w-full h-full block cursor-none"
      style={{ touchAction: "none" }}
    />
  );
}
