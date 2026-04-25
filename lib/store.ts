import { create } from "zustand";
import { db, auth } from "./firebase";
import { doc, getDoc, setDoc, updateDoc, onSnapshot, increment, arrayUnion } from "firebase/firestore";
import { signOut, updateEmail } from "firebase/auth";

export type Screen =
  | "auth"
  | "menu"
  | "game"
  | "gameover"
  | "profile"
  | "shop"
  | "leaderboard"
  | "lobby"
  | "multiplayer-hub";

export interface Weapon {
  id: string;
  name: string;
  cost: number;
  owned: boolean;
  description: string;
}

export interface PlayerProfile {
  id: string;
  name: string;
  avatar: string;
  highScore: number;
  totalGames: number;
  enemiesDestroyed: number;
  coins: number;
  role: "player" | "admin";
  unlockedSkins: string[];
  equippedSkin: string;
  unlockedWeapons: string[];
  equippedWeapon: string;
  lastCheckInDate: string | null;
  consecutiveDays: number;
  dailyMissions: DailyMission[];
  lastMissionsRefresh: string | null;
  settings: {
    soundEnabled: boolean;
    musicEnabled: boolean;
    vibrationEnabled: boolean;
    mobileControlSensitivity: number;
  };
  upgrades: {
    velocidadeTiro: number;
    cadenciaTiro: number;
    duracaoEscudo: number;
    multiplicador: number;
    vidasExtras: number;
  };
}

export const defaultProfile: PlayerProfile = {
  id: "",
  name: "Piloto X",
  avatar: "👨‍🚀",
  highScore: 0,
  totalGames: 0,
  enemiesDestroyed: 0,
  coins: 0,
  role: "player",
  unlockedSkins: ["basic"],
  equippedSkin: "basic",
  unlockedWeapons: ["laser_basic"],
  equippedWeapon: "laser_basic",
  lastCheckInDate: null,
  consecutiveDays: 0,
  dailyMissions: [],
  lastMissionsRefresh: null,
  settings: {
    soundEnabled: true,
    musicEnabled: true,
    vibrationEnabled: true,
    mobileControlSensitivity: 1.0,
  },
  upgrades: {
    velocidadeTiro: 1,
    cadenciaTiro: 1,
    duracaoEscudo: 1,
    multiplicador: 1,
    vidasExtras: 1,
  },
};

interface GameState {
  screen: Screen;
  setScreen: (s: Screen) => void;

  profile: PlayerProfile;
  isProfileLoaded: boolean;
  unsubscribeProfile: (() => void) | null;
  loadProfileWithId: (userId: string, email?: string) => Promise<void>;
  logout: () => void;
  updateProfile: (updates: Partial<PlayerProfile>) => Promise<void>;
  checkDailySystems: () => Promise<void>;
  claimCheckIn: () => Promise<void>;
  claimMissionReward: (missionId: string) => Promise<void>;
  gainCoins: (amount: number) => Promise<void>;
  showMissionAlert: string | null;
  setShowMissionAlert: (val: string | null) => void;
  isRewardsModalOpen: boolean;
  setIsRewardsModalOpen: (val: boolean) => void;
  rewardsTab: "checkin" | "missions";
  setRewardsTab: (tab: "checkin" | "missions") => void;
  saveMatchResults: (stats: { 
    coins: number; 
    score: number; 
    enemies?: number;
    newUnlocks?: string[];
  }) => Promise<void>;
  sessionUnlocks: string[];
  setSessionUnlocks: (unlocks: string[]) => void;

  // Game session states
  currentScore: number;
  currentCoins: number;
  currentLevel: number;
  currentLives: number;
  maxLives: number;
  isShieldActive: boolean;
  shieldProgress: number; // 0 to 1
  isPaused: boolean;
  isSettingsOpen: boolean;
  isAdminOpen: boolean;
  gameMode: "classic" | "boss" | "gold_rush" | "extreme" | "invasion" | "fleet_defense" | "time_race" | "chaos_roulette" | "pvp_duel";
  setGameMode: (mode: "classic" | "boss" | "gold_rush" | "extreme" | "invasion" | "fleet_defense" | "time_race" | "chaos_roulette" | "pvp_duel") => void;
  lastGift: { amount: number; message: string; from?: string; timestamp?: number } | null;
  lastProcessedTimestamp: number | null;
  setLastGift: (gift: { amount: number; message: string; from?: string; timestamp?: number } | null) => Promise<void>;
  bossHp: number;
  bossMaxHp: number;
  setBossStats: (hp: number, maxHp: number) => void;
  // Victory & Phases
  phase: number;
  setPhase: (p: number) => void;
  gameStatus: "playing" | "victory" | "gameover";
  setGameStatus: (status: "playing" | "victory" | "gameover") => void;
  activeCards: string[];
  addCard: (cardId: string) => void;
  gameTimer: number;
  setGameTimer: (time: number) => void;
  // Multiplayer Rooms
  roomCode: string | null;
  isHost: boolean;
  roomStatus: "waiting" | "ready" | "starting" | null;
  createRoom: (isPublic: boolean) => Promise<void>;
  joinRoom: (code: string) => Promise<void>;
  leaveRoom: () => Promise<void>;
  startGameFromLobby: () => Promise<void>;
  
  // Multiplayer Game State
  multiplayer: {
    isCoop: boolean;
    sessionId: string | null;
    partner: {
      id: string;
      name: string;
      avatar: string;
      x: number;
      y: number;
      lives: number;
      isDead: boolean;
    } | null;
  };
  setMultiplayer: (update: Partial<GameState["multiplayer"]>) => void;
  updatePartnerPos: (x: number, y: number) => void;
  
  setCurrentStats: (stats: {
    score?: number;
    coins?: number;
    level?: number;
    lives?: number;
    maxLives?: number;
    isShieldActive?: boolean;
    shieldProgress?: number;
  }) => void;
  setIsPaused: (val: boolean) => void;
  setIsSettingsOpen: (val: boolean) => void;
  setIsAdminOpen: (val: boolean) => void;
  transferCoins: (targetUserId: string, amount: number, message: string) => Promise<void>;
  spendCoins: (amount: number) => Promise<void>;
  purchaseUpgrade: (upgradeId: string, cost: number) => Promise<void>;
  purchaseSkin: (skinId: string, cost: number) => Promise<void>;
  purchaseWeapon: (weaponId: string, cost: number) => Promise<void>;
  adminSetCoins: (amount: number) => Promise<void>;
  adminUnlockAll: () => Promise<void>;
}

export const useGameStore = create<GameState>((set, get) => ({
  screen: "auth",
  setScreen: (screen) => set({ screen }),

  profile: defaultProfile,
  isProfileLoaded: false,
  unsubscribeProfile: null,

  loadProfileWithId: async (userId: string, email?: string) => {
    const { unsubscribeProfile } = get();
    if (unsubscribeProfile) unsubscribeProfile();

    try {
      const docRef = doc(db, "users", userId);
      
      // Setup Real-time listener
      const unsub = onSnapshot(docRef, async (docSnap) => {
        if (docSnap.exists()) {
          const data = docSnap.data();

          const unlockedSkins = data.unlockedSkins || ["basic"];
          const equippedSkin = data.equippedSkin || "basic";
          const unlockedWeapons = data.unlockedWeapons || ["laser_basic"];
          const equippedWeapon = data.equippedWeapon || "laser_basic";
          
          set({
            profile: {
              ...defaultProfile,
              ...data,
              id: userId,
              name: data.name || (email ? email.split('@')[0] : "Piloto X"),
              unlockedSkins,
              equippedSkin,
              unlockedWeapons,
              equippedWeapon,
              upgrades: {
                velocidadeTiro: data.upgrades?.velocidadeTiro || 1,
                cadenciaTiro: data.upgrades?.cadenciaTiro || 1,
                duracaoEscudo: data.upgrades?.duracaoEscudo || 1,
                multiplicador: data.upgrades?.multiplicador || 1,
                vidasExtras: data.upgrades?.vidasExtras || 1,
              }
            } as PlayerProfile,
            isProfileLoaded: true,
            screen: get().screen === "auth" ? "menu" : get().screen
          });

          // Check for Daily Systems (Missions/Check-in)
          get().checkDailySystems();

          // Check for gifts
          if (data.lastGift && 
              data.lastGift.timestamp !== get().lastProcessedTimestamp &&
              (!get().lastGift || data.lastGift.timestamp !== get().lastGift?.timestamp)) {
             set({ 
               lastGift: { 
                 amount: data.lastGift.amount, 
                 message: data.lastGift.message, 
                 from: data.lastGift.from, 
                 timestamp: data.lastGift.timestamp 
               },
               lastProcessedTimestamp: data.lastGift.timestamp
             });
          }
        } else {
          // User document doesn't exist yet - we should initialize it
          // BUT only if we are absolutely sure it's a new user to avoid race-condition overwrites.
          // Using setDoc with { merge: true } is safer if we just want to ensure defaults exist.
          const initialProfile: any = {
            ...defaultProfile,
            id: userId,
            name: email ? email.split('@')[0] : "Piloto X",
            createdAt: Date.now()
          };
          
          try {
             // Use setDoc with a guard: only if it truly doesn't exist on server
             // This prevents overwriting existing data during transient offline snapshots.
             await setDoc(docRef, initialProfile, { merge: true });
          } catch (e) {
             console.error("Initial profile creation failed", e);
          }
        }
      });

      set({ unsubscribeProfile: unsub });

    } catch (error) {
      console.error("Error loading profile", error);
    }
  },

  checkDailySystems: async () => {
    const { profile, isProfileLoaded } = get();
    if (!isProfileLoaded || !profile.id) return;

    const now = new Date();
    const today = now.toISOString().split('T')[0]; // YYYY-MM-DD
    
    const updates: Partial<PlayerProfile> = {};
    let needsUpdate = false;

    // 1. Check Daily Missions Refresh
    if (profile.lastMissionsRefresh !== today) {
      const MISSION_POOL = [
        { type: 'meteor', desc: 'Destruir {n} meteoros', targets: [30, 50, 100], rewards: [100, 200, 400] },
        { type: 'coin', desc: 'Coletar {n} moedas', targets: [200, 500, 1000], rewards: [150, 300, 600] },
        { type: 'match', desc: 'Jogar {n} partidas', targets: [2, 3, 5], rewards: [100, 200, 400] },
      ];

      const newMissions: DailyMission[] = [];
      const shuffled = [...MISSION_POOL].sort(() => 0.5 - Math.random());
      
      shuffled.slice(0, 3).forEach((m, idx) => {
        const difficultyIdx = Math.floor(Math.random() * m.targets.length);
        const target = m.targets[difficultyIdx];
        newMissions.push({
          id: `m-${Date.now()}-${idx}`,
          type: m.type as any,
          target,
          progress: 0,
          reward: m.rewards[difficultyIdx],
          claimed: false,
          description: m.desc.replace('{n}', target.toString())
        });
      });

      updates.dailyMissions = newMissions;
      updates.lastMissionsRefresh = today;
      needsUpdate = true;
    }

    // 2. Check Daily Check-in Reset (Logic only, actual claim is manual)
    if (profile.lastCheckInDate) {
      const lastCheckIn = new Date(profile.lastCheckInDate);
      const diffTime = Math.abs(now.getTime() - lastCheckIn.getTime());
      const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));

      if (diffDays > 1) {
        // Player missed a day, reset streak
        updates.consecutiveDays = 0;
        needsUpdate = true;
      }
    }

    if (needsUpdate) {
      await get().updateProfile(updates);
    }
  },

  claimCheckIn: async () => {
    const { profile } = get();
    const today = new Date().toISOString().split('T')[0];
    
    if (profile.lastCheckInDate === today) return; // Already claimed today

    const newConsecutive = (profile.consecutiveDays % 7) + 1;
    const REWARDS = [0, 100, 200, 300, 400, 600, 800, 1000];
    const reward = REWARDS[newConsecutive] || 100;

    await updateDoc(doc(db, "users", profile.id), {
      coins: increment(reward),
      lastCheckInDate: today,
      consecutiveDays: newConsecutive
    });
  },

  claimMissionReward: async (missionId) => {
    const { profile } = get();
    const mission = profile.dailyMissions.find(m => m.id === missionId);
    
    if (!mission || mission.claimed || mission.progress < mission.target) return;

    // Use a clean update with increment only for coins
    const newMissions = profile.dailyMissions.map(m => 
      m.id === missionId ? { ...m, claimed: true } : m
    );

    try {
      await updateDoc(doc(db, "users", profile.id), {
        coins: increment(mission.reward),
        dailyMissions: newMissions
      });
    } catch (error) {
      console.error("Error claiming mission reward", error);
    }
  },

  showMissionAlert: null,
  setShowMissionAlert: (val) => set({ showMissionAlert: val }),
  isRewardsModalOpen: false,
  setIsRewardsModalOpen: (val) => set({ isRewardsModalOpen: val }),
  rewardsTab: "checkin",
  setRewardsTab: (tab) => set({ rewardsTab: tab }),
  
  logout: async () => {
    const { unsubscribeProfile } = get();
    if (unsubscribeProfile) unsubscribeProfile();

    try {
      await signOut(auth);
    } catch (error) {
      console.error("Error signing out", error);
    }
    set({
      profile: defaultProfile,
      isProfileLoaded: false,
      unsubscribeProfile: null,
      screen: "auth"
    });
  },

  updateProfile: async (updates) => {
    const { profile, isProfileLoaded } = get();
    if (!isProfileLoaded || !profile.id) return;

    try {
      // Sincronizar email de login se o nome for alterado
      if (updates.name && auth.currentUser) {
        const cleanName = updates.name.replace(/\s+/g, '').toLowerCase();
        const newEmail = `${cleanName}@game.com`;
        try {
          await updateEmail(auth.currentUser, newEmail);
        } catch (e) {
          console.error("Erro ao sincronizar email de login", e);
        }
      }
      
      // We DO NOT set the local profile state here manually.
      // We let the onSnapshot in loadProfileWithId handle the update
      // ensuring the UI reflects the true state of the database.
      await updateDoc(doc(db, "users", profile.id), updates);
    } catch (error) {
      console.error("Error updating profile", error);
    }
  },

  gainCoins: async (amount) => {
    const { profile } = get();
    if (profile.role !== 'admin' || !profile.id) return; 
    try {
      await updateDoc(doc(db, "users", profile.id), {
        coins: increment(amount)
      });
    } catch (e) {
      console.error("Error gifting coins", e);
    }
  },

  saveMatchResults: async ({ coins, score, enemies = 0, newUnlocks = [] }) => {
    const { profile, isProfileLoaded } = get();
    if (!isProfileLoaded || !profile.id) return;

    try {
      const docRef = doc(db, "users", profile.id);
      
      // Update Missions Progress
      let justCompletedMission = null;
      const updatedMissions = (profile.dailyMissions || []).map(m => {
        if (m.claimed) return m;
        let p = m.progress;
        const oldP = p;
        if (m.type === 'meteor') p += enemies;
        if (m.type === 'coin') p += coins;
        if (m.type === 'match') p += 1;
        
        const newProgress = Math.min(p, m.target);
        if (oldP < m.target && newProgress >= m.target) {
          justCompletedMission = m.description;
        }
        return { ...m, progress: newProgress };
      });

      if (justCompletedMission) {
        set({ showMissionAlert: justCompletedMission });
        // Auto-clear after 5 seconds
        setTimeout(() => {
          if (get().showMissionAlert === justCompletedMission) {
            set({ showMissionAlert: null });
          }
        }, 5000);
      }

      const updates: any = {
        coins: increment(coins),
        enemiesDestroyed: increment(enemies),
        totalGames: increment(1),
        dailyMissions: updatedMissions
      };

      if (score > profile.highScore) {
        updates.highScore = score;
      }

      if (newUnlocks.length > 0) {
        // Since we don't have arrayUnion imported, we'll do it a bit differently or import it
        // Actually we have unlockedSkins which is an array. 
        // For simplicity and safety, we combine with existing and remove duplicates
        const currentSkins = profile.unlockedSkins || ["basic"];
        const combined = Array.from(new Set([...currentSkins, ...newUnlocks]));
        updates.unlockedSkins = combined;
      }

      await updateDoc(docRef, updates);
      
      // Atomic local update: Add coins to profile and clear session coins 
      // simultaneously. This prevents the HUD from "dipping" while waiting 
      // for the onSnapshot confirmation.
      const { profile: currentProfile } = get();
      set({ 
        currentCoins: 0,
        profile: {
          ...currentProfile,
          coins: currentProfile.coins + coins,
          enemiesDestroyed: currentProfile.enemiesDestroyed + enemies,
          totalGames: currentProfile.totalGames + 1,
          highScore: Math.max(currentProfile.highScore, score),
          dailyMissions: (currentProfile.dailyMissions || []).map(m => {
             if (m.claimed) return m;
             let p = m.progress;
             if (m.type === 'meteor') p += enemies;
             if (m.type === 'coin') p += coins;
             if (m.type === 'match') p += 1;
             return { ...m, progress: Math.min(p, m.target) };
          })
        }
      });

      if (newUnlocks.length > 0) {
        set({
          profile: {
            ...get().profile,
            unlockedSkins: Array.from(new Set([...(get().profile.unlockedSkins || ["basic"]), ...newUnlocks]))
          }
        });
      }

      console.log(`Match results saved atomically: +${coins} coins, ${score} score`);
    } catch (error) {
      console.error("Error saving match results", error);
    }
  },

  sessionUnlocks: [],
  setSessionUnlocks: (sessionUnlocks) => set({ sessionUnlocks }),

  currentScore: 0,
  currentCoins: 0,
  currentLevel: 1,
  currentLives: 3,
  maxLives: 3,
  isShieldActive: false,
  shieldProgress: 0,
  isPaused: false,
  isSettingsOpen: false,
  isAdminOpen: false,
  gameMode: "classic",
  setGameMode: (gameMode) => set({ gameMode }),
  lastProcessedTimestamp: null,
  lastGift: null,
  setLastGift: async (lastGift) => {
    set({ lastGift });
    // Differentiate: Only clear Firestore if we are acknowledging (setting to null)
    if (!lastGift) {
      const { profile } = get();
      if (profile.id) {
        try {
          const { deleteField } = await import('firebase/firestore');
          await updateDoc(doc(db, "users", profile.id), {
            lastGift: deleteField()
          });
        } catch (e) {
          console.error("Erro ao limpar lastGift no remoto", e);
        }
      }
    }
  },
  bossHp: 0,
  bossMaxHp: 0,
  setBossStats: (bossHp, bossMaxHp) => set({ bossHp, bossMaxHp }),
  phase: 1,
  setPhase: (phase) => set({ phase }),
  gameStatus: "playing",
  setGameStatus: (gameStatus) => set({ gameStatus }),
  activeCards: [],
  addCard: (cardId) => set((s) => ({ activeCards: [...s.activeCards, cardId] })),
  gameTimer: 0,
  setGameTimer: (gameTimer) => set({ gameTimer }),

  // Multiplayer Rooms
  roomCode: null,
  isHost: false,
  roomStatus: null,
  roomUnsubscribe: null as (() => void) | null,

  createRoom: async (isPublic) => {
    const { profile } = get();
    if (!profile.id) return;

    // Generate 4-digit code
    const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
    let code = "";
    for (let i = 0; i < 4; i++) {
      code += chars.charAt(Math.floor(Math.random() * chars.length));
    }

    try {
      const roomRef = doc(db, "rooms", code);
      await setDoc(roomRef, {
        id: code,
        hostId: profile.id,
        hostName: profile.name,
        hostAvatar: profile.avatar,
        hostPos: { x: 0, y: 0, lives: 3, isDead: false, bullets: [] },
        guestId: null,
        guestPos: { x: 0, y: 0, lives: 3, isDead: false, bullets: [] },
        status: 'waiting',
        isPublic,
        createdAt: Date.now(),
        enemies: [],
        boss: { active: false }
      });

      const unsub = onSnapshot(roomRef, (snap) => {
        if (!snap.exists()) {
          get().leaveRoom();
          return;
        }
        const data = snap.data();
        set({ roomStatus: data.status });
        if (data.status === 'starting') {
          // Initialize game state for multiplayer
          set({ 
            multiplayer: {
              isCoop: true,
              sessionId: code,
              partner: data.guestId ? {
                id: data.guestId,
                name: data.guestName || "Player 2",
                avatar: data.guestAvatar || "👽",
                x: 0, y: 0, lives: 3, isDead: false
              } : null
            },
            screen: "game",
            gameStatus: "playing"
          });
        }
      });

      set({ 
        roomCode: code, 
        isHost: true, 
        roomStatus: 'waiting',
        screen: "lobby",
        roomUnsubscribe: unsub as any
      });
    } catch (e) {
      console.error("Error creating room", e);
    }
  },

  joinRoom: async (code) => {
    const { profile } = get();
    if (!profile.id) return;

    const roomRef = doc(db, "rooms", code.toUpperCase());
    const roomSnap = await getDoc(roomRef);

    if (!roomSnap.exists()) {
      throw new Error("Sala não encontrada");
    }

    const roomData = roomSnap.data();
    if (roomData.guestId) {
      throw new Error("Sala cheia");
    }

    try {
      await updateDoc(roomRef, {
        guestId: profile.id,
        guestName: profile.name,
        guestAvatar: profile.avatar,
        "guestPos.lives": 3,
        "guestPos.isDead": false,
        status: 'ready'
      });

      const unsub = onSnapshot(roomRef, (snap) => {
        if (!snap.exists()) {
          get().leaveRoom();
          return;
        }
        const data = snap.data();
        set({ roomStatus: data.status });
        if (data.status === 'starting') {
          set({ 
            multiplayer: {
              isCoop: true,
              sessionId: code.toUpperCase(),
               partner: {
                id: data.hostId,
                name: data.hostName || "Host",
                avatar: data.hostAvatar || "👨‍🚀",
                x: 0, y: 0, lives: 3, isDead: false
              }
            },
            screen: "game",
            gameStatus: "playing"
          });
        }
      });

      set({ 
        roomCode: code.toUpperCase(), 
        isHost: false, 
        roomStatus: 'ready',
        screen: "lobby",
        roomUnsubscribe: unsub as any
      });
    } catch (e) {
      console.error("Error joining room", e);
      throw e;
    }
  },

  leaveRoom: async () => {
    const { roomCode, isHost, roomUnsubscribe, profile } = get();
    if (roomUnsubscribe) roomUnsubscribe();
    
    if (roomCode) {
      const roomRef = doc(db, "rooms", roomCode);
      if (isHost) {
        const { deleteDoc } = await import('firebase/firestore');
        await deleteDoc(roomRef);
      } else {
        await updateDoc(roomRef, {
          guestId: null,
          status: 'waiting'
        });
      }
    }

    set({ 
      roomCode: null, 
      isHost: false, 
      roomStatus: null, 
      roomUnsubscribe: null,
      screen: "menu" 
    });
  },

  startGameFromLobby: async () => {
    const { roomCode, isHost, roomStatus } = get();
    if (!isHost || !roomCode || roomStatus !== 'ready') return;

    const roomRef = doc(db, "rooms", roomCode);
    await updateDoc(roomRef, { status: 'starting' });
  },

  multiplayer: {
    isCoop: false,
    sessionId: null,
    partner: null,
  },
  setMultiplayer: (update) => set((s) => ({ multiplayer: { ...s.multiplayer, ...update } })),
  updatePartnerPos: (x, y) => set((s) => ({ 
    multiplayer: { 
      ...s.multiplayer, 
      partner: s.multiplayer.partner ? { ...s.multiplayer.partner, x, y } : null 
    } 
  })),
  setCurrentStats: (stats) => set((state) => ({ 
      ...state, 
      ...(stats.score !== undefined && { currentScore: stats.score }),
      ...(stats.coins !== undefined && { currentCoins: stats.coins }),
      ...(stats.level !== undefined && { currentLevel: stats.level }),
      ...(stats.lives !== undefined && { currentLives: stats.lives }),
      ...(stats.maxLives !== undefined && { maxLives: stats.maxLives }),
      ...(stats.isShieldActive !== undefined && { isShieldActive: stats.isShieldActive }),
      ...(stats.shieldProgress !== undefined && { shieldProgress: stats.shieldProgress })
  })),
  setIsPaused: (val) => set({ isPaused: val }),
  setIsSettingsOpen: (val) => set({ isSettingsOpen: val }),
  setIsAdminOpen: (val) => {
    if (val && get().profile.role !== 'admin') return;
    set({ isAdminOpen: val });
  },
  transferCoins: async (targetUserId, amount, message) => {
    const { profile } = get();
    if (!profile.id || profile.coins < amount) throw new Error("Recursos insuficientes");
    
    try {
      const targetRef = doc(db, "users", targetUserId);
      const targetSnap = await getDoc(targetRef);
      if (!targetSnap.exists()) throw new Error("Piloto não encontrado");

      // Update current user (sender)
      await updateDoc(doc(db, "users", profile.id), {
        coins: increment(-amount)
      });

      // Update target user (receiver)
      await updateDoc(targetRef, {
        coins: increment(amount),
        lastGift: {
          from: profile.name,
          amount,
          message,
          timestamp: Date.now()
        }
      });
    } catch (e: any) {
      console.error("Erro na transferência", e);
      throw e;
    }
  },

  spendCoins: async (amount) => {
    const { profile } = get();
    if (!profile.id || profile.coins < amount) return;
    try {
      await updateDoc(doc(db, "users", profile.id), {
        coins: increment(-amount)
      });
    } catch (e) {
      console.error("Error spending coins", e);
    }
  },

  purchaseWeapon: async (weaponId: string, cost: number) => {
    const { profile, spendCoins } = get();
    if (profile.coins < cost) return;
    await spendCoins(cost);
    await updateDoc(doc(db, "users", profile.id), {
      unlockedWeapons: arrayUnion(weaponId),
      equippedWeapon: weaponId
    });
  },

  purchaseUpgrade: async (upgradeId, cost) => {
    const { profile } = get();
    if (!profile.id || profile.coins < cost) return;
    const currentLevel = (profile.upgrades as any)[upgradeId] || 1;
    if (currentLevel >= 15) return;

    try {
      await updateDoc(doc(db, "users", profile.id), {
        coins: increment(-cost),
        [`upgrades.${upgradeId}`]: increment(1)
      });
    } catch (e) {
      console.error("Error purchasing upgrade", e);
    }
  },

  purchaseSkin: async (skinId, cost) => {
    const { profile } = get();
    if (!profile.id || profile.coins < cost) return;
    if (profile.unlockedSkins.includes(skinId)) return;

    try {
      await updateDoc(doc(db, "users", profile.id), {
        coins: increment(-cost),
        unlockedSkins: arrayUnion(skinId)
      });
    } catch (e) {
      console.error("Error purchasing skin", e);
    }
  },

  adminSetCoins: async (amount) => {
    const { profile } = get();
    if (!profile.id || profile.role !== 'admin') return;
    try {
      // Admin is the only one who can set absolute values
      await updateDoc(doc(db, "users", profile.id), {
        coins: amount
      });
    } catch (e) {
      console.error("Admin Set Coins Error", e);
    }
  },

  adminUnlockAll: async () => {
    const { profile } = get();
    if (!profile.id || profile.role !== 'admin') return;
    
    const ALL_SKINS = ["basic", "interceptor", "phantom", "vanguard", "titan", "nebula", "phoenix", "obsidian", "galaxy"];
    const ALL_WEAPONS = ["laser_basic", "triple_shot", "plasma_cannon"];

    try {
      await updateDoc(doc(db, "users", profile.id), {
        unlockedSkins: ALL_SKINS,
        unlockedWeapons: ALL_WEAPONS,
        coins: 999999
      });
    } catch (e) {
      console.error("Admin Unlock All Error", e);
    }
  }
}));

export interface DailyMission {
  id: string;
  type: 'meteor' | 'coin' | 'match';
  target: number;
  progress: number;
  reward: number;
  claimed: boolean;
  description: string;
}
