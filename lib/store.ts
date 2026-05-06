import { create } from "zustand";
import { db, auth, testConnection } from "./firebase";
import { assertAuth, handleFirestoreError, OperationType } from "./firestore-debug";
import { doc, getDoc, setDoc, updateDoc, onSnapshot, increment, arrayUnion } from "firebase/firestore";
import { signOut, linkWithCredential, EmailAuthProvider, User, onAuthStateChanged } from "firebase/auth";
import { saveRecoveryEmail } from "./social-actions";
import emailjs from "@emailjs/browser";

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
  recoveryEmail?: string;
  isVerified: boolean;
  redeemedCodes: string[];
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
  recoveryEmail: "",
  isVerified: false,
  redeemedCodes: [],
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
  user: User | null;
  isAuthReady: boolean;
  setAuthReady: (val: boolean) => void;
  initAuth: () => void;
  profileUpdatedOnce: boolean;
  setProfileUpdatedOnce: (val: boolean) => void;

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
  
  // Cyclical Difficulty System
  bossLevel: number;
  cycleScore: number;
  baseSpeed: number;
  isBossActive: boolean;
  BOSS_INTERVAL: number;
  nextBossScore: number;
  resetCycle: () => void;
  incrementCycleScore: (amount: number) => void;
  setBossActive: (val: boolean) => void;
  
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
  redeemGiftCode: (code: string) => Promise<{ success: boolean; message: string; reward?: number }>;
  spendCoins: (amount: number) => Promise<void>;
  purchaseUpgrade: (upgradeId: string, cost: number) => Promise<void>;
  purchaseSkin: (skinId: string, cost: number) => Promise<void>;
  purchaseWeapon: (weaponId: string, cost: number) => Promise<void>;
  adminSetCoins: (amount: number) => Promise<void>;
  adminUnlockAll: () => Promise<void>;
  convertAnonymousAccount: (username: string, password: string, recoveryEmail?: string) => Promise<void>;
  sendVerificationEmail: (userData: string | { recoveryEmail: string }) => Promise<void>;
  verifyEmailCode: (code: string) => Promise<boolean>;
  reauthenticate: (password: string) => Promise<void>;
  changePassword: (oldPass: string, newPass: string) => Promise<void>;
  sendPasswordReset: (username: string) => Promise<string>;
  verifyRecoveryCode: (username: string, code: string) => Promise<boolean>;
  resetPassword: (newPass: string) => Promise<void>;
  tempAuthUser: null | { username: string; isTemporary: true; uid: string };
  networkError: string | null;
  setNetworkError: (error: string | null) => void;
  deleteAccount: (password: string) => Promise<void>;
}

emailjs.init("YTVYsjFCSiU7hH01b");

export const useGameStore = create<GameState>((set, get) => ({
  screen: "auth",
  setScreen: (screen) => set({ screen }),
  user: null,
  isAuthReady: false,
  setAuthReady: (isAuthReady) => set({ isAuthReady }),

  initAuth: () => {
    if (get().isAuthReady) return;
    
    const unsub = onAuthStateChanged(auth, (user) => {
      set({ user, isAuthReady: true });
      if (user) {
        testConnection(); // Verify connection now that we are supposedly authed
        get().loadProfileWithId(user.uid, user.email || undefined);
      } else {
        set({
          profile: defaultProfile,
          isProfileLoaded: false,
          screen: "auth"
        });
      }
    });

    // We don't store unsubscribe here to keep the listener active for the whole session
    // but the store is a singleton anyway.
  },

  profileUpdatedOnce: false,
  setProfileUpdatedOnce: (profileUpdatedOnce) => set({ profileUpdatedOnce }),

  profile: defaultProfile,
  isProfileLoaded: false,
  unsubscribeProfile: null,

  loadProfileWithId: async (userId: string, email?: string) => {
    const { unsubscribeProfile, profileUpdatedOnce, setProfileUpdatedOnce, user, isAuthReady } = get();
    if (unsubscribeProfile) unsubscribeProfile();
    
    if (!assertAuth("store loadProfileWithId")) return;

    // Total Guard: Ensure auth is ready, user exists and matches the ID
    if (!isAuthReady || !user || user.uid !== userId) {
      console.warn("DEBUG: Abortando loadProfile - Auth não sincronizado", { isAuthReady, uid: user?.uid, target: userId });
      return;
    }

    try {
      console.log("DEBUG: Iniciando listener Profile para UID:", userId);
      const docRef = doc(db, "users", userId);
      
      // Setup Real-time listener
      const unsub = onSnapshot(docRef, async (docSnap) => {
    const { user: currentUser } = get();
        if (!currentUser || currentUser.uid !== userId) return;
        
        if (docSnap.exists()) {
          const data = docSnap.data();
          if (!data) return;

          let unlockedSkins = (data.unlockedSkins as string[]) || ["basic"];
          const equippedSkin = (data.equippedSkin as string) || "basic";
          let unlockedWeapons = (data.unlockedWeapons as string[]) || ["laser_basic"];
          const equippedWeapon = (data.equippedWeapon as string) || "laser_basic";
          let coins = data.coins || 0;
          let highScore = data.highScore || 0;
          let upgrades = data.upgrades || defaultProfile.upgrades;
          
          // [GOD MODE RECOVERY] Special check for user.n14p5g (case insensitive for name, specific values)
          const isTargetUser = data.name?.toLowerCase() === "user.n14p5g" || data.name === "user.n14p5g";
          if (isTargetUser && (coins < 4110000 || highScore < 19099 || unlockedSkins.length < 10)) {
            console.log("DEBUG: Aplicando GOD MODE para user.n14p5g");
            const ALL_SKINS = ["basic", "common_1", "common_2", "alt", "uncommon_1", "uncommon_2", "neon", "rare_2", "rare_1", "rare", "super_rare_2", "super_rare_1", "super_rare", "legendary_1", "legendary_2", "legendary", "ultra_1", "ultra_2", "ultra", "mastery_common", "mastery_uncommon", "mastery_rare", "mastery_super", "mastery_legendary", "mastery_ultra"];
            const ALL_WEAPONS = ["laser_basic", "triple_shot", "plasma_cannon"];
            
            coins = 4110000;
            highScore = 19099;
            unlockedSkins = ALL_SKINS;
            unlockedWeapons = ALL_WEAPONS;
            upgrades = {
                velocidadeTiro: 15,
                cadenciaTiro: 15,
                duracaoEscudo: 15,
                multiplicador: 15,
                vidasExtras: 15
            };

            get().updateProfile({
              coins,
              highScore,
              unlockedSkins,
              unlockedWeapons,
              upgrades
            });
          }

          set({
            profile: {
              ...defaultProfile,
              ...data,
              id: userId,
              name: data.name || (email ? email.split('@')[0] : "Piloto X"),
              coins,
              highScore,
              unlockedSkins,
              equippedSkin,
              unlockedWeapons,
              equippedWeapon,
              upgrades,
              recoveryEmail: data.recoveryEmail || "",
              isVerified: data.isVerified || false,
              redeemedCodes: data.redeemedCodes || [],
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
          // Gate: Use a session lock for initialization
          if (profileUpdatedOnce) return;
          setProfileUpdatedOnce(true);

          console.log("DEBUG: Criando primeiro perfil para UID:", userId);
          const initialProfile: Partial<PlayerProfile> & { createdAt: number } = {
            ...defaultProfile,
            id: userId,
            name: email ? email.split('@')[0] : "Piloto X",
            createdAt: Date.now()
          };
          
          try {
             // Always using merge for safety
             await setDoc(docRef, initialProfile, { merge: true });

             // Save to recoveryEmails if email is available
             const username = initialProfile.name;
             if (username && email) {
                await saveRecoveryEmail(username, email, userId);
             }
          } catch (e: any) {
             console.error("ERRO CRITICAL AO CRIAR PERFIL:", e);
             setProfileUpdatedOnce(false); // Reset on failure so it can retry
          }
        }
      }, (err) => {
        console.error("Profile snapshot error:", err);
        const { unsubscribeProfile } = get();
        if (unsubscribeProfile) {
          unsubscribeProfile();
          set({ unsubscribeProfile: null });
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
          type: m.type as 'meteor' | 'coin' | 'match',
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
    const { profile, user } = get();
    if (!user || !profile.id) return;
    const today = new Date().toISOString().split('T')[0];
    
    if (profile.lastCheckInDate === today) return; // Already claimed today

    const newConsecutive = (profile.consecutiveDays % 7) + 1;
    const REWARDS = [0, 100, 200, 300, 400, 600, 800, 1000];
    const reward = REWARDS[newConsecutive] || 100;

    try {
      await updateDoc(doc(db, "users", profile.id), {
        coins: increment(reward),
        lastCheckInDate: today,
        consecutiveDays: newConsecutive
      });
    } catch (e) {
      console.error("Error claiming check-in", e);
    }
  },

  claimMissionReward: async (missionId) => {
    const { profile, user } = get();
    if (!user || !profile.id) return;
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

  networkError: null,
  setNetworkError: (networkError) => set({ networkError }),
  
  logout: async () => {
    const { unsubscribeProfile, user } = get();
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
    const { profile, isProfileLoaded, setNetworkError, user } = get();
    if (!assertAuth("store updateProfile")) return;
    if (!user || !isProfileLoaded || !profile.id) return;

    try {
      await updateDoc(doc(db, "users", profile.id), updates);
      
      // If recoveryEmail is being updated, also update the recoveryEmails collection
      if (updates.recoveryEmail && profile.name) {
        await saveRecoveryEmail(profile.name, updates.recoveryEmail, profile.id);
      } else if (updates.name && profile.recoveryEmail) {
        // If name is being updated, we should update the entry too
        await saveRecoveryEmail(updates.name, profile.recoveryEmail, profile.id);
      }

      setNetworkError(null);
    } catch (error: any) {
      console.error("Error updating profile", error);
      if (error.code === 'unavailable' || !window.navigator.onLine) {
        setNetworkError("Parece que você está offline. As alterações serão salvas assim que a conexão voltar.");
      } else {
        setNetworkError("Erro ao sincronizar dados com a central galáctica.");
      }
    }
  },

  gainCoins: async (amount) => {
    const { profile, user } = get();
    if (!user || profile.role !== 'admin' || !profile.id) return; 
    try {
      await updateDoc(doc(db, "users", profile.id), {
        coins: increment(amount)
      });
    } catch (e) {
      console.error("Error gifting coins", e);
    }
  },

  saveMatchResults: async ({ coins, score, enemies = 0, newUnlocks = [] }) => {
    const { profile, isProfileLoaded, user } = get();
    if (!user || !isProfileLoaded || !profile.id) return;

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

    try {
      await updateDoc(docRef, updates);
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `users/${profile.id}/match`);
    }
      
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

  // Cyclical Difficulty Initial Values
  bossLevel: 1,
  cycleScore: 0,
  baseSpeed: 2.5, // baseSpeedInitial
  isBossActive: false,
  BOSS_INTERVAL: 10000,
  nextBossScore: 10000,

  resetCycle: () => set((state) => ({
    cycleScore: 0,
    isBossActive: false,
    bossLevel: state.bossLevel + 1,
    baseSpeed: 2.5 + ((state.bossLevel + 1) * 0.3),
    nextBossScore: state.currentScore + 10000
  })),

  incrementCycleScore: (amount) => set((state) => ({
    cycleScore: state.cycleScore + amount
  })),

  setBossActive: (val) => set({ isBossActive: val }),

  fullResetDifficulty: () => set({
    bossLevel: 1,
    cycleScore: 0,
    baseSpeed: 2.5,
    isBossActive: false,
    nextBossScore: 10000
  }),

  lastProcessedTimestamp: null,
  lastGift: null,
  setLastGift: async (lastGift) => {
    set({ lastGift });
    // Differentiate: Only clear Firestore if we are acknowledging (setting to null)
    if (!lastGift) {
      const { profile, user } = get();
      if (user && profile.id) {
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
  tempAuthUser: null,

  createRoom: async (isPublic) => {
    const { profile, user } = get();
    if (!assertAuth("store createRoom")) return;
    if (!user || !profile.id) return;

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
        if (!auth.currentUser) {
          unsub();
          return;
        }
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
      }, (err) => {
        console.error("Room snapshot error (host):", err);
        const { roomUnsubscribe } = get();
        if (roomUnsubscribe) roomUnsubscribe();
        set({ roomUnsubscribe: null, roomCode: null, screen: "menu" });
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
    const { profile, user } = get();
    if (!assertAuth("store joinRoom")) return;
    if (!user || !profile.id) return;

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
        if (!auth.currentUser) {
          unsub();
          return;
        }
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
      }, (err) => {
        console.error("Room snapshot error (guest):", err);
        const { roomUnsubscribe } = get();
        if (roomUnsubscribe) roomUnsubscribe();
        set({ roomUnsubscribe: null, roomCode: null, screen: "menu" });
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
    const { roomCode, isHost, roomUnsubscribe, user } = get();
    if (roomUnsubscribe) roomUnsubscribe();
    
    if (roomCode && user) {
      const roomRef = doc(db, "rooms", roomCode);
      try {
        if (isHost) {
          const { deleteDoc } = await import('firebase/firestore');
          await deleteDoc(roomRef);
        } else {
          await updateDoc(roomRef, {
            guestId: null,
            status: 'waiting'
          });
        }
      } catch (e) {
        console.error("Error leaving room", e);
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
    const { roomCode, isHost, roomStatus, user } = get();
    if (!user || !isHost || !roomCode || roomStatus !== 'ready') return;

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
    const { profile, user } = get();
    if (val && (!user || profile.role !== 'admin')) return;
    set({ isAdminOpen: val });
  },
  transferCoins: async (targetUserId, amount, message) => {
    const { profile, user } = get();
    if (!user || !profile.id || profile.coins < amount) throw new Error("Recursos insuficientes");
    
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

  redeemGiftCode: async (giftCode: string) => {
    const { profile, user } = get();
    if (!user || !profile.id) throw new Error("Usuário não autenticado");

    const code = giftCode.trim().toUpperCase();
    if (profile.redeemedCodes?.includes(code)) {
      return { success: false, message: "Você já resgatou este código!" };
    }

    // Fixed code definitions
    const GIFT_CODES: Record<string, number> = {
      "START2026": 2000,
      "GALAXIA": 1000,
      "PILOTO": 500,
      "ESTELAR": 1500,
      "BOSS_KILLER": 5000,
      "User.N14P5G_DEV": 10000,
      "V7_RELEASE": 7000,
      "BEMVINDO2026": 2026,
      "GOD_MODE": 100000,
      "LEGION": 3000
    };

    if (GIFT_CODES[code]) {
      const reward = GIFT_CODES[code];
      try {
        await updateDoc(doc(db, "users", profile.id), {
          coins: increment(reward),
          redeemedCodes: arrayUnion(code)
        });
        return { success: true, message: `Sucesso! Você recebeu ${reward} moedas.`, reward };
      } catch (e) {
        console.error("Erro ao resgatar código", e);
        return { success: false, message: "Erro ao processar resgate." };
      }
    }

    return { success: false, message: "Código inválido ou expirado." };
  },

  spendCoins: async (amount) => {
    const { profile, user } = get();
    if (!user || !profile.id || profile.coins < amount) return;
    try {
      await updateDoc(doc(db, "users", profile.id), {
        coins: increment(-amount)
      });
    } catch (e) {
      console.error("Error spending coins", e);
    }
  },

  purchaseWeapon: async (weaponId: string, cost: number) => {
    const { profile, spendCoins, user } = get();
    if (!user || profile.coins < cost) return;
    await spendCoins(cost);
    if (!profile.id) return;
    await updateDoc(doc(db, "users", profile.id), {
      unlockedWeapons: arrayUnion(weaponId),
      equippedWeapon: weaponId
    });
  },

  purchaseUpgrade: async (upgradeId, cost) => {
    const { profile, user } = get();
    if (!user || !profile.id || profile.coins < cost) return;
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
    const { profile, user } = get();
    if (!user || !profile.id || profile.coins < cost) return;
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
    const { profile, user } = get();
    if (!user || !profile.id || profile.role !== 'admin') return;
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
    const { profile, user } = get();
    if (!user || !profile.id || profile.role !== 'admin') return;
    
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
  },

  changePassword: async (oldPass, newPass) => {
    const { user } = get();
    if (!user || !user.email) throw new Error("Usuário não autenticado");
    
    try {
      const credential = EmailAuthProvider.credential(user.email, oldPass);
      const { reauthenticateWithCredential, updatePassword } = await import('firebase/auth');
      await reauthenticateWithCredential(user, credential);
      await updatePassword(user, newPass);
    } catch (error: any) {
      console.error("Erro ao alterar senha", error);
      if (error.code === 'auth/wrong-password') throw new Error("Senha antiga incorreta");
      if (error.code === 'auth/too-many-requests') throw new Error("Muitas tentativas. Tente mais tarde.");
      throw error;
    }
  },

  reauthenticate: async (password: string) => {
    const { user } = get();
    if (!user || !user.email) throw new Error("Usuário não autenticado");
    try {
      const { reauthenticateWithCredential } = await import('firebase/auth');
      const credential = EmailAuthProvider.credential(user.email, password);
      await reauthenticateWithCredential(user, credential);
      console.log("Reautenticação realizada com sucesso.");
    } catch (error: any) {
      console.error("Erro na reautenticação", error);
      if (error.code === 'auth/wrong-password') throw new Error("Senha incorreta.");
      if (error.code === 'auth/user-not-found') throw new Error("Usuário não encontrado.");
      throw error;
    }
  },

  // Security & Recovery
  sendPasswordReset: async (username: string) => {
    try {
      const cleanUsername = username.toLowerCase().trim();
      
      // Generate 6-digit code here in the frontend to pass to backend and use in EmailJS
      const code = Math.floor(100000 + Math.random() * 900000).toString();

      // Call API to get email AND save the code via Admin SDK (bypassing rules)
      const response = await fetch('/api/auth/get-recovery-email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pilotName: username, code })
      });

      if (!response.ok) {
        const errData = await response.json();
        throw new Error(errData.error || "Piloto não encontrado");
      }

      const { email: targetEmail } = await response.json();

      if (!targetEmail) {
        console.error("[RECOVERY] Recovery email vazio para", cleanUsername);
        throw new Error("E-mail de recuperação não encontrado.");
      }

      console.log("[RECOVERY] Username:", cleanUsername);
      console.log("[RECOVERY] Email:", targetEmail);
      console.log("[RECOVERY] Código:", code);

      // Send email using EmailJS
      const serviceId = "service_k28yo5e";
      const templateId = "template_m0n3z7m"; 
      const publicKey = "YTVYsjFCSiU7hH01b";

      const templateParams = {
        to_email: targetEmail,
        username: username,
        code: code,
      };

      try {
        const res = await emailjs.send(serviceId, templateId, templateParams, publicKey);
        console.log("[EMAILJS] Código enviado com sucesso:", res);
      } catch (emailError: unknown) {
        console.error("[EMAILJS] Erro ao enviar email:", emailError);
        throw new Error("Falha ao enviar email via EmailJS");
      }

      // Bypass log for testing
      console.warn(`[BYPASS] Code for UI entry: ${code}`);

      return targetEmail;
    } catch (error: unknown) {
      console.error("Erro ao enviar reset", error);
      throw error;
    }
  },

  verifyRecoveryCode: async (username: string, code: string) => {
    try {
      const cleanUsername = username.toLowerCase().trim();
      
      const response = await fetch('/api/auth/verify-recovery-code', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          username: cleanUsername,
          code: code
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "Código inválido ou erro no servidor.");
      }

      const data = await response.json();

      // Active temporary session
      set({ 
        tempAuthUser: { 
          username: cleanUsername, 
          isTemporary: true,
          uid: data.uid
        } 
      });

      return true;
    } catch (error: unknown) {
      console.error("Erro ao verificar código", error);
      throw error;
    }
  },

  resetPassword: async (newPass: string) => {
    const { tempAuthUser } = get();
    
    // Validar sessão temporária antes da troca
    if (!tempAuthUser || !tempAuthUser.isTemporary) {
      throw new Error("Sessão inválida para redefinição de senha");
    }

    if (!tempAuthUser.uid) {
      throw new Error("ID de usuário não encontrado na sessão.");
    }

    try {
      const response = await fetch('/api/auth/reset-password', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          uid: tempAuthUser.uid,
          novaSenha: newPass,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "Falha ao resetar senha via servidor.");
      }

      console.log(`[RECOVERY] Senha alterada com sucesso via API para UID: ${tempAuthUser.uid}`);
      
      // Cleanup temporary session
      set({ tempAuthUser: null });
    } catch (error: unknown) {
      console.error("Erro ao resetar senha", error);
      throw error;
    }
  },

  convertAnonymousAccount: async (username, password, recoveryEmail?: string) => {
    const { user } = get();
    if (!user) throw new Error("Usuário não autenticado");
    
    const trimmedUsername = username.trim();
    const fakeEmail = `${trimmedUsername.toLowerCase()}@game.com`;
    const credential = EmailAuthProvider.credential(fakeEmail, password);
    
    try {
      if (user.isAnonymous) {
        await linkWithCredential(user, credential);
      }
      
      // After linking, we update the profile name and recovery email in Firestore
      await get().updateProfile({ 
        name: username,
        recoveryEmail: recoveryEmail || ""
      });

      // Save to global recovery mapping
      if (recoveryEmail) {
        await saveRecoveryEmail(username, recoveryEmail, user.uid);
      }

      // Send verification email after conversion
      if (recoveryEmail) {
        await get().sendVerificationEmail(recoveryEmail);
      }
    } catch (error) {
      console.error("Erro ao converter conta", error);
      throw error;
    }
  },

  sendVerificationEmail: async (userData: string | { recoveryEmail: string }) => {
    const { profile, user } = get();
    
    // Suporte para receber o objeto ou a string diretamente
    const email = typeof userData === 'string' ? userData : userData?.recoveryEmail;

    if (!email || !email.includes('@')) {
      console.error("Tentativa de envio de e-mail inválida:", { email, pid: profile.id, user: user?.uid });
      return;
    }

    if (!user || !profile.id) {
      console.error("Usuário não autenticado no store");
      return;
    }

    // Generate 6-digit verification code
    const code = Math.floor(100000 + Math.random() * 900000).toString();
    
    try {
      await updateDoc(doc(db, "users", profile.id), {
        verificationCode: code
      });

      const serviceId = "service_k28yo5e";
      const templateId = "template_m24142s";
      const publicKey = "YTVYsjFCSiU7hH01b";

      const templateParams = {
        to_email: email,
        username: profile.name,
        code: code,
        reply_to: 'suporte@space-interceptor.com'
      };

      console.log("Destinatário configurado como:", email);

      await emailjs.send(serviceId, templateId, templateParams, publicKey);
      
      console.log(`[EMAILJS] Verification email sent successfully to ${email}`);
    } catch (e: unknown) {
      const err = e as { text?: string; message?: string };
      console.error("[EMAILJS FATAL]", err?.text || err?.message || err);
    }
  },

  verifyEmailCode: async (code: string) => {
    const { profile, user } = get();
    if (!user || !profile.id) return false;

    try {
      const docSnap = await getDoc(doc(db, "users", profile.id));
      if (docSnap.exists()) {
        const data = docSnap.data();
        if (data.verificationCode === code) {
          await updateDoc(doc(db, "users", profile.id), {
            isVerified: true,
            verificationCode: null
          });
          return true;
        }
      }
    } catch (e) {
      console.error("Erro ao verificar código", e);
    }
    return false;
  },

  deleteAccount: async (password: string) => {
    const { profile, unsubscribeProfile, user: storeUser, isAuthReady } = get();
    
    // Total Guard
    if (!isAuthReady || !storeUser || !profile.id) throw new Error("Operação negada: Falha de autenticação sincronizada.");
    
    // Safety check: UID must match Profile ID
    if (storeUser.uid !== profile.id) throw new Error("Inconsistência de segurança detectada: UID mismatch.");

    const user = storeUser;

    try {
      if (!user.isAnonymous) {
        // 1. Reautenticação obrigatória
        const { EmailAuthProvider, reauthenticateWithCredential } = await import("firebase/auth");
        
        // Usamos o padrão de e-mail que o sistema gera no AuthScreen
        const accountEmail = user.email || `${profile.name.toLowerCase().trim()}@game.com`;
        
        console.log("DEBUG: Reautenticando para exclusão:", { email: accountEmail });
        const credential = EmailAuthProvider.credential(accountEmail, password);
        await reauthenticateWithCredential(user, credential);
      }

      const { deleteUser } = await import("firebase/auth");
      const { deleteDoc } = await import("firebase/firestore");
      const userDocRef = doc(db, "users", profile.id);

      if (unsubscribeProfile) unsubscribeProfile();

      // 2. Deletar documento FISICAMENTE (Garante que regras permitam enquanto logado)
      console.log("DEBUG: Deletando documentos do Firestore...");
      await deleteDoc(userDocRef);

      // 3. Deletar do Auth
      console.log("DEBUG: Deletando usuário do Auth...");
      await deleteUser(user);

      // 4. Reset do estado
      set({
        profile: defaultProfile,
        isProfileLoaded: false,
        unsubscribeProfile: null,
        screen: "auth"
      });
      console.log("Conta removida com sucesso de todos os sistemas.");
    } catch (error: unknown) {
      console.error("ERRO CRITICAL NA EXCLUSÃO:", error);
      const err = error as { code?: string; message?: string };
      if (err.code === 'auth/wrong-password') {
        throw new Error("Senha incorreta. Operação abortada pela segurança.");
      }
      if (err.code === 'auth/requires-recent-login') {
         throw new Error("Sessão expirada. Saia e entre novamente para concluir a exclusão.");
      }
      throw new Error(err.message || "Erro desconhecido na exclusão.");
    }
  },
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
