import { create } from "zustand";
import { db, auth, testConnection } from "./firebase";
import { assertAuth, handleFirestoreError, OperationType } from "./firestore-debug";
import { doc, getDoc, setDoc, updateDoc, onSnapshot, increment, arrayUnion, deleteField, serverTimestamp, collection, addDoc, query, orderBy, limit } from "firebase/firestore";
import { signOut, linkWithCredential, EmailAuthProvider, User, onAuthStateChanged } from "firebase/auth";
import { saveRecoveryEmail } from "./social-actions";
import { calculateXP, calculateLevel, MILESTONES_REWARDS } from "./milestones";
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

export interface DailyMission {
  id: string;
  type: 'meteor' | 'coin' | 'match';
  target: number;
  progress: number;
  reward: number;
  claimed: boolean;
  description: string;
}

export interface Achievement {
  id: string;
  name: string;
  description: string;
  unlockedAt: number;
}

export interface PlayerProfile {
  id: string;
  name: string;
  avatar: string;
  highScore: number;
  enemiesKilled: number;
  balance: number;
  playedMatches: number;
  totalGames: number;
  lastLevelClaimed: number;
  lastLevelSeen: number;
  unlockedTrailColors: string[];
  unlockedBulletColors: string[];
  equippedTrailColor: string | null;
  equippedBulletColor: string | null;
  role: "player" | "admin";
  isAdmin: boolean;
  unlockedSkins: string[];
  equippedSkin: string;
  unlockedShips: string[];
  equippedShip: string;
  unlockedWeapons: string[];
  equippedWeapon: string;
  unlockedDrones: string[];
  equippedDrone: string | null;
  recoveryEmail?: string;
  isVerified: boolean;
  usedCodes: string[];
  inventory: {
    escudo_manual: number;
    bomba_limpeza: number;
    super_tiro: number;
  };
  unlockedSectors: string[];
  lastSector: string;
  lastCheckInDate: string | null;
  consecutiveDays: number;
  dailyMissions: DailyMission[];
  achievements: Achievement[];
  lastMissionsRefresh: string | null;
  lastGift?: {
    type: string;
    itemId: string;
    value: number;
    from: string;
    timestamp: number;
  };
  settings: {
    soundEnabled: boolean;
    musicEnabled: boolean;
    vibrationEnabled: boolean;
    mobileControlSensitivity: number;
    masterVolume: number;
  };
  firstTime: boolean;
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
  playedMatches: 0,
  enemiesKilled: 0,
  balance: 0,
  lastLevelClaimed: 0,
  lastLevelSeen: 1,
  unlockedTrailColors: [],
  unlockedBulletColors: [],
  equippedTrailColor: null,
  equippedBulletColor: null,
  role: "player",
  isAdmin: false,
  unlockedSkins: ["basic"],
  equippedSkin: "basic",
  unlockedShips: ["interceptor"],
  equippedShip: "interceptor",
  unlockedWeapons: ["laser_basic"],
  equippedWeapon: "laser_basic",
  unlockedDrones: [],
  equippedDrone: null,
  recoveryEmail: "",
  isVerified: false,
  usedCodes: [],
  inventory: {
    escudo_manual: 0,
    bomba_limpeza: 0,
    super_tiro: 0,
  },
  unlockedSectors: ["Asteroides"],
  lastSector: "Asteroides",
  lastCheckInDate: null,
  consecutiveDays: 0,
  dailyMissions: [],
  lastMissionsRefresh: null,
  achievements: [],
  settings: {
    soundEnabled: true,
    musicEnabled: true,
    vibrationEnabled: true,
    mobileControlSensitivity: 1.0,
    masterVolume: 80,
  },
  firstTime: true,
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
  unsubscribeChat: (() => void) | null;
  unsubscribeClimate: (() => void) | null;
  loadProfileWithId: (userId: string, email?: string) => Promise<void>;
  logout: () => void;
  updateProfile: (updates: Partial<PlayerProfile>) => Promise<void>;
  checkDailySystems: () => Promise<void>;
  claimCheckIn: () => Promise<void>;
  claimMissionReward: (missionId: string) => Promise<void>;
  gainCoins: (amount: number) => Promise<void>;
  checkRealTimeLevelUp: (enemies: number) => Promise<void>;
  showMissionAlert: string | null;
  setShowMissionAlert: (val: string | null) => void;
  showAchievementAlert: Achievement | null;
  setShowAchievementAlert: (val: Achievement | null) => void;
  unlockAchievement: (achievementId: string, silent?: boolean) => Promise<void>;
  checkRetroactiveAchievements: () => Promise<void>;
  isRewardsModalOpen: boolean;
  setIsRewardsModalOpen: (val: boolean) => void;
  isGloryTrailOpen: boolean;
  setIsGloryTrailOpen: (val: boolean) => void;
  isLevelUpModalOpen: boolean;
  setIsLevelUpModalOpen: (val: boolean) => void;
  hasLevelUpPending: boolean;
  setHasLevelUpPending: (val: boolean) => void;
  lastLevelUpRewards: { level: number; coins: number; item: string; exclusive?: string } | null;
  rewardsTab: "checkin" | "missions";
  setRewardsTab: (tab: "checkin" | "missions") => void;
  saveMatchResults: (stats: { 
    balance: number; 
    score: number; 
    enemies?: number;
    newUnlocks?: string[];
  }) => Promise<void>;
  sessionUnlocks: string[];
  setSessionUnlocks: (unlocks: string[]) => void;

  // Game session states
  currentScore: number;
  currentBalance: number;
  currentLevel: number;
  currentEnemies: number;
  currentLives: number;
  maxLives: number;
  isShieldActive: boolean;
  shieldProgress: number; // 0 to 1
  requestItemUse: (tipo: "escudo_manual" | "bomba_limpeza" | "super_tiro") => Promise<void>;
  lastItemEffect: { tipo: string; timestamp: number } | null;
  setLastItemEffect: (effect: { tipo: string; timestamp: number } | null) => void;
  isInventoryOpen: boolean;
  setIsInventoryOpen: (val: boolean) => void;
  isPaused: boolean;
  isSettingsOpen: boolean;
  isAdminOpen: boolean;
  gameMode: "classic" | "boss" | "gold_rush" | "extreme" | "invasion" | "fleet_defense" | "time_race" | "chaos_roulette" | "pvp_duel";
  setGameMode: (mode: "classic" | "boss" | "gold_rush" | "extreme" | "invasion" | "fleet_defense" | "time_race" | "chaos_roulette" | "pvp_duel") => void;
  
  // Cyclical Difficulty System
  currentSector: number;
  setSector: (sector: number) => void;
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
  
  // v8.0 Social & Chat
  globalChat: {
    id: string;
    userId: string;
    userName: string;
    text: string;
    type: "text" | "emote";
    timestamp: number;
  }[];
  sendChatMessage: (text: string) => Promise<void>;
  sendEmote: (emote: string) => Promise<void>;

  spendCoins: (amount: number) => Promise<void>;
  purchaseUpgrade: (upgradeId: string, cost: number) => Promise<void>;
  activeEvent: string | null;
  setActiveEvent: (event: string | null) => void;
  triggerGlobalEvent: (event: string | null) => Promise<void>;
  purchaseSkin: (skinId: string, cost: number) => Promise<void>;
  purchaseWeapon: (weaponId: string, cost: number) => Promise<void>;
  purchaseDrone: (droneId: string, cost: number) => Promise<void>;
  purchaseInventoryItem: (itemId: keyof PlayerProfile['inventory'], cost: number) => Promise<void>;
  purchaseShip: (shipId: string, cost: number) => Promise<void>;
  equipShip: (shipId: string) => Promise<void>;
  consumeInventoryItem: (itemId: keyof PlayerProfile["inventory"]) => Promise<boolean>;
  compraItem: (itemId: string, type: "weapon" | "skin" | "drone" | "upgrade" | "consumable", cost: number) => Promise<void>;
  equipDrone: (droneId: string | null) => Promise<void>;
  adminSetCoins: (amount: number) => Promise<void>;
  adminUnlockAll: () => Promise<void>;
  adminGrantItem: (targetId: string, type: string, itemId: string, value?: any) => Promise<void>;
  adminSetLevel: (targetId: string, level: number) => Promise<void>;
  adminSetWeather: (event: string | null) => Promise<void>;
  searchUserByEmail: (email: string) => Promise<{ id: string, name: string } | null>;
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

const sessionNotifiedAchievements = new Set<string>();

export const useGameStore = create<GameState>((set, get) => ({
  screen: "auth",
  setScreen: (screen) => {
    console.log("🚀 NAVEGAÇÃO: Mudando para tela ->", screen);
    // Auto-close any modals when changing primary screens
    set({ 
      isSettingsOpen: false, 
      isInventoryOpen: false, 
      isAdminOpen: false, 
      isRewardsModalOpen: false,
      isPaused: false,
      screen 
    });
  },
  user: null,
  isAuthReady: false,
  setAuthReady: (isAuthReady) => set({ isAuthReady }),

  globalChat: [],
  sendChatMessage: async (text) => {
    const { user, profile } = get();
    if (!user || !profile.id) return;
    
    // Simple anti-spam: check last message if needed, but for now just send
    try {
      const chatRef = collection(db, "globalChat");
      await addDoc(chatRef, {
        userId: user.uid,
        userName: profile.name || "Piloto",
        text,
        type: "text",
        timestamp: Date.now()
      });
    } catch (e) {
      console.error("Error sending chat message", e);
    }
  },

  sendEmote: async (emote) => {
    const { user, profile } = get();
    if (!user || !profile.id) return;
    
    try {
      const chatRef = collection(db, "globalChat");
      await addDoc(chatRef, {
        userId: user.uid,
        userName: profile.name || "Piloto",
        text: emote,
        type: "emote",
        timestamp: Date.now()
      });
    } catch (e) {
      console.error("Error sending emote", e);
    }
  },

  activeEvent: null,
  setActiveEvent: (event) => set({ activeEvent: event }),
  
  triggerGlobalEvent: async (event: string | null) => {
    try {
      await setDoc(doc(db, "globalConfigs", "climate"), {
        currentEvent: event,
        updatedAt: serverTimestamp(),
        triggeredBy: get().user?.uid || "admin"
      });
    } catch (e) {
      console.error("Error triggering global event", e);
    }
  },

  initAuth: () => {
    if (get().isAuthReady) return;
    
    onAuthStateChanged(auth, (user) => {
      const { unsubscribeChat, unsubscribeClimate } = get();
      if (unsubscribeChat) unsubscribeChat();
      if (unsubscribeClimate) unsubscribeClimate();

      set({ 
        user, 
        isAuthReady: true,
        unsubscribeChat: null,
        unsubscribeClimate: null
      });

      // Listen to Global Chat
      const chatQuery = query(collection(db, "globalChat"), orderBy("timestamp", "desc"), limit(20));
      const unsubChat = onSnapshot(chatQuery, (snap) => {
        // v8.1 Guard: Stop if user logged out
        if (!get().user) return;

        const messages: any[] = [];
        snap.forEach(doc => {
          messages.push({ id: doc.id, ...doc.data() });
        });
        
        set({ globalChat: messages.reverse() });
      }, (err) => {
        const error = err as { code?: string; message?: string };
        console.error("DEBUG: Chat snapshot error:", error);
        if (error.code === 'permission-denied') {
          console.warn("DEBUG: Chat permission denied.");
           const { unsubscribeChat } = get();
           if (unsubscribeChat) {
             unsubscribeChat();
             set({ unsubscribeChat: null });
           }
        }
      });

      // Listen to global climate
      const unsubClimate = onSnapshot(doc(db, "globalConfigs", "climate"), (snapshot) => {
        // v8.1 Guard: Stop if user logged out
        if (!get().user) return;

        if (snapshot.exists()) {
          const event = snapshot.data().currentEvent;
          if (get().activeEvent !== event) {
            set({ activeEvent: event });
          }
        }
      }, (err) => {
        const error = err as { code?: string; message?: string };
        console.error("DEBUG: Climate snapshot error:", error);
        if (error.code === 'permission-denied') {
           const { unsubscribeClimate } = get();
           if (unsubscribeClimate) {
             unsubscribeClimate();
             set({ unsubscribeClimate: null });
           }
        }
      });

      set({ unsubscribeChat: unsubChat, unsubscribeClimate: unsubClimate });

      if (user) {
        testConnection(); // Verify connection now that we are supposedly authed
        get().loadProfileWithId(user.uid, user.email || undefined);
      } else {
        // Clear session on logout
        sessionNotifiedAchievements.clear();
        
        // v8.1 Precision Logout: Cleanup all listeners
        const { unsubscribeProfile } = get();
        if (unsubscribeProfile) unsubscribeProfile();
        if (unsubChat) unsubChat();
        if (unsubClimate) unsubClimate();

        set({
          profile: defaultProfile,
          isProfileLoaded: false,
          unsubscribeProfile: null,
          unsubscribeChat: null,
          unsubscribeClimate: null,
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
  unsubscribeChat: null,
  unsubscribeClimate: null,

  loadProfileWithId: async (userId: string, email?: string) => {
    const { unsubscribeProfile, profileUpdatedOnce, setProfileUpdatedOnce, user, isAuthReady } = get();
    if (unsubscribeProfile) unsubscribeProfile();
    
    if (!assertAuth("store loadProfileWithId")) return;

    if (!isAuthReady || !user || user.uid !== userId) {
      console.warn("DEBUG: Abortando loadProfile - Auth não sincronizado", { isAuthReady, uid: user?.uid, target: userId });
      return;
    }

    try {
      console.log("DEBUG: Iniciando listener Profile para UID:", userId);
      const docRef = doc(db, "users", userId);
      
      const unsub = onSnapshot(docRef, async (docSnap) => {
        const { user: currentUser } = get();
        if (!currentUser || currentUser.uid !== userId) return;
        
        if (docSnap.exists()) {
          try {
            const data = docSnap.data();
            if (!data) return;

            const unlockedSkins = Array.isArray(data.unlockedSkins) ? data.unlockedSkins : ["basic"];
            const equippedSkin = typeof data.equippedSkin === "string" ? data.equippedSkin : "basic";
            const unlockedShips = Array.isArray(data.unlockedShips) ? data.unlockedShips : ["interceptor"];
            const equippedShip = typeof data.equippedShip === "string" ? data.equippedShip : "interceptor";
            const unlockedWeapons = Array.isArray(data.unlockedWeapons) ? data.unlockedWeapons : ["laser_basic"];
            const equippedWeapon = typeof data.equippedWeapon === "string" ? data.equippedWeapon : "laser_basic";
            const unlockedDrones = Array.isArray(data.unlockedDrones) ? data.unlockedDrones : [];
            const equippedDrone = typeof data.equippedDrone === "string" ? data.equippedDrone : null;
            const achievements = Array.isArray(data.achievements) ? data.achievements : [];
          const balance = typeof data.balance === "number" ? data.balance : (typeof data.coins === "number" ? data.coins : 0);
          const highScore = typeof data.highScore === "number" ? data.highScore : 0;
          const playedMatches = typeof data.playedMatches === "number" ? data.playedMatches : (data.totalGames || 0);
          const enemiesKilled = typeof data.enemiesKilled === "number" ? data.enemiesKilled : (data.enemiesDestroyed || 0);
          const lastLevelSeen = typeof data.lastLevelSeen === "number" ? data.lastLevelSeen : 1;

            const upgrades = data.upgrades && typeof data.upgrades === "object" ? {
               ...defaultProfile.upgrades,
               ...data.upgrades
            } : defaultProfile.upgrades;

            const isAdmin = data.isAdmin === true || data.role === "admin";
            const recoveryEmail = data.recoveryEmail || "";
            
            set({
              profile: {
                ...defaultProfile,
                ...data,
                id: userId,
                name: data.name || (email ? email.split('@')[0] : "Piloto X"),
                balance,
                highScore,
                isAdmin,
                playedMatches,
                enemiesKilled,
                unlockedSkins,
                equippedSkin,
                unlockedShips,
                equippedShip,
                unlockedWeapons,
                equippedWeapon,
                unlockedDrones,
                equippedDrone,
                upgrades,
                recoveryEmail,
                isVerified: data.isVerified || false,
                usedCodes: data.usedCodes || [],
                inventory: data.inventory || { escudo_manual: 0, bomba_limpeza: 0, super_tiro: 0 },
                unlockedSectors: data.unlockedSectors || ["Asteroides"],
                lastSector: data.lastSector || "Asteroides",
                lastLevelSeen,
                achievements,
              } as PlayerProfile,
              currentSector: (data.lastSector === "Nebulosa") ? 2 : 1,
              isProfileLoaded: true,
              screen: get().screen === "auth" ? "menu" : get().screen
            });

            // Check for Daily Systems (Missions/Check-in)
            get().checkDailySystems();

            // v8.1 Retroactive Achievements check
            get().checkRetroactiveAchievements();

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
          } catch (internalErr) {
            console.error("ERRO CRITICAL AO PROCESSAR SNAPSHOT DE PERFIL:", internalErr);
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
          } catch (e: unknown) {
             console.error("ERRO CRITICAL AO CRIAR PERFIL:", e);
             setProfileUpdatedOnce(false); // Reset on failure so it can retry
          }
        }
      }, (err) => {
        const error = err as { code?: string; message?: string };
        console.error("Profile snapshot error:", error);
        const { unsubscribeProfile, logout } = get();
        if (unsubscribeProfile) {
          unsubscribeProfile();
          set({ unsubscribeProfile: null });
        }

        // v8.1 PRECISION: Force cleanup and logout on permission-denied (account might be deleted)
        if (error.code === 'permission-denied') {
           console.warn("CRITICAL: Permissão negada detectada. Removendo listeners e deslogando...");
           logout();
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
    if (!user || !profile?.id) return;
    const today = new Date().toISOString().split('T')[0];
    
    if (profile.lastCheckInDate === today) return; // Already claimed today

    const newConsecutive = (profile.consecutiveDays % 7) + 1;
    const REWARDS = [0, 100, 200, 300, 400, 600, 800, 1000];
    const reward = REWARDS[newConsecutive] || 100;

    try {
      await updateDoc(doc(db, "users", profile.id), {
        balance: increment(reward),
        lastCheckInDate: today,
        consecutiveDays: newConsecutive
      });
    } catch (e) {
      console.error("Error claiming check-in", e);
    }
  },

  claimMissionReward: async (missionId) => {
    const { profile, user } = get();
    if (!user || !profile?.id) return;
    const mission = profile.dailyMissions.find(m => m.id === missionId);
    
    if (!mission || mission.claimed || mission.progress < mission.target) return;

    // Use a clean update with increment only for balance
    const newMissions = profile.dailyMissions.map(m => 
      m.id === missionId ? { ...m, claimed: true } : m
    );

    try {
      await updateDoc(doc(db, "users", profile.id), {
        balance: increment(mission.reward),
        dailyMissions: newMissions
      });
    } catch (error) {
      console.error("Error claiming mission reward", error);
    }
  },

  showMissionAlert: null,
  setShowMissionAlert: (val) => set({ showMissionAlert: val }),
  showAchievementAlert: null,
  setShowAchievementAlert: (val) => set({ showAchievementAlert: val }),

  unlockAchievement: async (achievementId, silent = false) => {
    const { profile, user } = get();
    if (!user || !profile?.id) return;

    // Check if ALREADY unlocked in Firestore
    const alreadyUnlocked = profile.achievements?.some(a => a.id === achievementId);
    
    // If it's already in DB and we either want silence OR we already notified this session, skip.
    if (alreadyUnlocked && (silent || sessionNotifiedAchievements.has(achievementId))) return;

    const ACHIEVEMENTS_DATA: Record<string, { name: string; description: string }> = {
      'ASTEROIDE_HUNTER': { name: 'Caçador de Asteroides', description: 'Destruiu 500 meteoros no total.' },
      'SOLAR_SURVIVOR': { name: 'Sobrevivente Solar', description: 'Sobreviveu a uma Tempestade Solar sem danos.' },
      'BOSS_SLAYER': { name: 'Exterminador de Chefes', description: 'Derrotou um Boss de elite.' },
      'SPACE_RICH': { name: 'Magnata Espacial', description: 'Acumulou mais de 1.000.000 de moedas.' },
      'VETERANO_NEBULOSA': { name: 'Veterano da Nebulosa', description: 'Derrotou o Destruidor de Nebulosas (Boss II).' },
    };

    const achievement = ACHIEVEMENTS_DATA[achievementId];
    if (!achievement) return;

    const newAchievement: Achievement = {
       id: achievementId,
       ...achievement,
       unlockedAt: alreadyUnlocked ? (profile.achievements?.find(a => a.id === achievementId)?.unlockedAt || Date.now()) : Date.now()
    };

    try {
      if (!alreadyUnlocked) {
        await updateDoc(doc(db, "users", profile.id), {
          achievements: arrayUnion(newAchievement)
        });
        
        set({ 
          profile: { 
            ...get().profile, 
            achievements: [...(get().profile?.achievements || []), newAchievement]
          }
        });
      }

      // Display logic
      if (!silent) {
        sessionNotifiedAchievements.add(achievementId);
        set({ showAchievementAlert: newAchievement });
        setTimeout(() => set({ showAchievementAlert: null }), 4000);
      }
    } catch (e) {
      console.error("Error unlocking achievement", e);
    }
  },

  checkRetroactiveAchievements: async () => {
    const { profile, isProfileLoaded } = get();
    if (!isProfileLoaded || !profile?.id) return;

    const currentIds = profile.achievements?.map(a => a.id) || [];
    
    // Check requirements - we pass silent=true because HUD will monitor the achievements list and trigger celebration automatically
    if (profile.balance >= 1000000 && !currentIds.includes('SPACE_RICH')) {
      await get().unlockAchievement('SPACE_RICH', true);
    }

    if (profile.highScore >= 10000 && !currentIds.includes('BOSS_SLAYER')) {
      await get().unlockAchievement('BOSS_SLAYER', true);
    }

    if (profile.highScore >= 20000 && !currentIds.includes('VETERANO_NEBULOSA')) {
      await get().unlockAchievement('VETERANO_NEBULOSA', true);
    }

    if ((profile.enemiesKilled || 0) >= 500 && !currentIds.includes('ASTEROIDE_HUNTER')) {
      await get().unlockAchievement('ASTEROIDE_HUNTER', true);
    }
  },

  isRewardsModalOpen: false,
  setIsRewardsModalOpen: (val) => set({ isRewardsModalOpen: val }),
  rewardsTab: "checkin",
  setRewardsTab: (tab) => set({ rewardsTab: tab }),

  isGloryTrailOpen: false,
  setIsGloryTrailOpen: (val) => set({ isGloryTrailOpen: val }),

  isLevelUpModalOpen: false,
  setIsLevelUpModalOpen: (val) => set({ isLevelUpModalOpen: val }),
  hasLevelUpPending: false,
  setHasLevelUpPending: (val) => set({ hasLevelUpPending: val }),
  lastLevelUpRewards: null,
  networkError: null,
  setNetworkError: (networkError) => set({ networkError }),
  
  logout: async () => {
    const { unsubscribeProfile, unsubscribeChat, unsubscribeClimate } = get();
    
    // v8.2 Precision Cleanup: Clear all listeners before auth change
    if (unsubscribeProfile) unsubscribeProfile();
    if (unsubscribeChat) unsubscribeChat();
    if (unsubscribeClimate) unsubscribeClimate();

    try {
      await signOut(auth);
      set({
        profile: defaultProfile,
        user: null,
        isProfileLoaded: false,
        unsubscribeProfile: null,
        unsubscribeChat: null,
        unsubscribeClimate: null,
        screen: "auth"
      });
      sessionNotifiedAchievements.clear();
    } catch (error) {
      console.error("Error signing out", error);
    }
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
    if (!user || !profile?.isAdmin || !profile?.id) return; 
    try {
      await updateDoc(doc(db, "users", profile.id), {
        balance: increment(amount)
      });
    } catch (e) {
      console.error("Error gifting balance", e);
    }
  },

  checkRealTimeLevelUp: async (enemiesSession: number) => {
    const { profile, user, isLevelUpModalOpen, hasLevelUpPending } = get();
    if (!user || !profile?.id || isLevelUpModalOpen || hasLevelUpPending) return;

    // Use current matches + 1 for the ongoing match
    const currentMatches = (profile.playedMatches || profile.totalGames || 0) + 1;
    const currentXP = calculateXP((profile.enemiesKilled || 0) + enemiesSession, currentMatches);
    const currentLevel = calculateLevel(currentXP);
    const lastLevelSeen = profile.lastLevelSeen || 1;

    if (currentLevel > lastLevelSeen) {
      // SET LOCK IMMEDIATELY to prevent loop
      set({ hasLevelUpPending: true });
      console.log(`⭐ REAL-TIME LEVEL UP DETECTED: ${lastLevelSeen} -> ${currentLevel}`);
      
      let totalCoinsReward = 0;
      const totalItems: { [key: string]: number } = {};
      const itemsList: string[] = [];
      const exclusiveList: string[] = [];
      const firestoreUpdates: any = {
        lastLevelSeen: currentLevel
      };

      for (let l = lastLevelSeen + 1; l <= currentLevel; l++) {
        const coins = l * 500;
        totalCoinsReward += coins;
        
        const randomItem = Math.random() > 0.5 ? 'escudo_manual' : 'bomba_limpeza';
        totalItems[randomItem] = (totalItems[randomItem] || 0) + 1;
        itemsList.push(randomItem === 'escudo_manual' ? 'Escudo Manual' : 'Bomba de Limpeza');

        if (l % 5 === 0) {
          const milestone = MILESTONES_REWARDS.find(m => m.level === l);
          if (milestone) {
            exclusiveList.push(milestone.name);
            const path = milestone.type === "ship" ? "unlockedShips" :
                         milestone.type === "weapon" ? "unlockedWeapons" :
                         milestone.type === "skin" ? "unlockedSkins" :
                         milestone.type === "trail_color" ? "unlockedTrailColors" : "unlockedBulletColors";
            firestoreUpdates[path] = arrayUnion(milestone.itemId);
          }
        }
      }

      // Add balance and items to Firestore updates
      firestoreUpdates.balance = increment(totalCoinsReward);
      Object.entries(totalItems).forEach(([item, qty]) => {
        firestoreUpdates[`inventory.${item}`] = increment(qty);
      });

      try {
        // Atomic Remote Update - IMMEDIATELY update lastLevelSeen to break the loop
        await updateDoc(doc(db, "users", profile.id), firestoreUpdates);
        
        // Trigger Modal and Pause
        set({
          isPaused: true,
          isLevelUpModalOpen: true,
          lastLevelUpRewards: {
            level: currentLevel,
            coins: totalCoinsReward,
            item: Array.from(new Set(itemsList)).join(", "),
            exclusive: exclusiveList.join(", ") || undefined
          }
        });

        // Update local state to show progress immediately
        const localInv = { ...profile.inventory };
        Object.entries(totalItems).forEach(([item, qty]) => {
          localInv[item] = (localInv[item] || 0) + qty;
        });

        set({
          profile: {
            ...profile,
            lastLevelSeen: currentLevel,
            balance: (profile.balance || 0) + totalCoinsReward,
            inventory: localInv,
          }
        });
      } catch (e) {
        console.error("Error processing real-time level up", e);
      }
    }
  },

  saveMatchResults: async ({ balance, score, enemies = 0, newUnlocks = [] }) => {
    const { profile, isProfileLoaded, user } = get();
    if (!user || !isProfileLoaded || !profile?.id) return;

    try {
      const docRef = doc(db, "users", profile.id);
      
      // Update Missions Progress
      let justCompletedMission = null;
      const updatedMissions = (profile.dailyMissions || []).map(m => {
        if (m.claimed) return m;
        let p = m.progress;
        const oldP = p;
        if (m.type === 'meteor') p += enemies;
        if (m.type === 'coin') p += balance;
        if (m.type === 'match') p += 1;
        
        const newProgress = Math.min(p, m.target);
        if (oldP < m.target && newProgress >= m.target) {
          justCompletedMission = m.description;
        }
        return { ...m, progress: newProgress };
      });

      if (justCompletedMission) {
        set({ showMissionAlert: justCompletedMission });
        setTimeout(() => {
          if (get().showMissionAlert === justCompletedMission) {
            set({ showMissionAlert: null });
          }
        }, 5000);
      }

      // v8.2 XP & LEVEL UP SYSTEM (Final Check)
      const oldKills = profile.enemiesKilled || 0;
      const oldMatches = profile.playedMatches || profile.totalGames || 0;
      const newKills = oldKills + enemies;
      const newMatches = oldMatches + 1;
      
      const oldXP = calculateXP(oldKills, oldMatches);
      const newXP = calculateXP(newKills, newMatches);
      
      const oldLevel = calculateLevel(oldXP);
      const newLevel = calculateLevel(newXP);
      
      const firestoreUpdates: any = {
        balance: increment(balance),
        enemiesKilled: increment(enemies),
        totalGames: increment(1),
        playedMatches: increment(1),
        dailyMissions: updatedMissions,
        lastLevelSeen: newLevel,
      };

      let totalCoinsGained = 0;
      const totalLevelItems: { [key: string]: number } = {};

      if (newLevel > oldLevel) {
        for (let l = oldLevel + 1; l <= newLevel; l++) {
          totalCoinsGained += (l * 500);
          const randomItem = Math.random() > 0.5 ? 'escudo_manual' : 'bomba_limpeza';
          totalLevelItems[randomItem] = (totalLevelItems[randomItem] || 0) + 1;
          
          if (l % 5 === 0) {
            const milestone = MILESTONES_REWARDS.find(m => m.level === l);
            if (milestone) {
              const path = milestone.type === "ship" ? "unlockedShips" :
                           milestone.type === "weapon" ? "unlockedWeapons" :
                           milestone.type === "skin" ? "unlockedSkins" :
                           milestone.type === "trail_color" ? "unlockedTrailColors" : "unlockedBulletColors";
              firestoreUpdates[path] = arrayUnion(milestone.itemId);
            }
          }
        }
        // Add extra coins and items to remote update
        firestoreUpdates.balance = increment(balance + totalCoinsGained);
        Object.entries(totalLevelItems).forEach(([item, qty]) => {
          firestoreUpdates[`inventory.${item}`] = increment(qty);
        });
      }
      
      if (score > (profile.highScore || 0)) {
        firestoreUpdates.highScore = score;
      }

      if (newUnlocks.length > 0) {
        const currentSkins = profile.unlockedSkins || ["basic"];
        const combined = Array.from(new Set([...currentSkins, ...newUnlocks]));
        firestoreUpdates.unlockedSkins = combined;
      }

      // v8.2 Fix: Single Atomic remote update
      await updateDoc(docRef, firestoreUpdates);

      if (newLevel > oldLevel) {
        const localInv = { ...profile.inventory };
        Object.entries(totalLevelItems).forEach(([item, qty]) => {
          localInv[item] = (localInv[item] || 0) + qty;
        });

        set({ 
          profile: {
            ...profile,
            balance: (profile.balance || 0) + balance + totalCoinsGained,
            enemiesKilled: (profile.enemiesKilled || 0) + enemies,
            playedMatches: (profile.playedMatches || 0) + 1,
            totalGames: (profile.totalGames || 0) + 1,
            highScore: Math.max(profile.highScore || 0, score),
            dailyMissions: updatedMissions,
            lastLevelSeen: newLevel,
            inventory: localInv
          },
          currentBalance: 0,
          currentScore: 0,
          currentEnemies: 0
        });
      } else {
        // Normal local update
        set({ 
          currentBalance: 0,
          currentScore: 0,
          currentEnemies: 0,
          profile: {
            ...profile,
            balance: (profile.balance || 0) + balance,
            enemiesKilled: (profile.enemiesKilled || 0) + enemies,
            playedMatches: (profile.playedMatches || 0) + 1,
            totalGames: (profile.totalGames || 0) + 1,
            highScore: Math.max(profile.highScore || 0, score),
            dailyMissions: updatedMissions,
            lastLevelSeen: newLevel
          }
        });
      }

      // v8.1 ACHIEVEMENT CHECKS
      const finalProfile = get().profile;
      if (finalProfile.balance >= 1000000 && !finalProfile.achievements?.some(a => a.id === 'SPACE_RICH')) {
        get().unlockAchievement('SPACE_RICH');
      }
      if (finalProfile.enemiesKilled >= 500 && !finalProfile.achievements?.some(a => a.id === 'ASTEROIDE_HUNTER')) {
        get().unlockAchievement('ASTEROIDE_HUNTER');
      }

      console.log(`Match results saved atomically: +${balance} balance, ${score} score`);
    } catch (error) {
      console.error("Error saving match results", error);
    }
  },

  sessionUnlocks: [],
  setSessionUnlocks: (sessionUnlocks) => set({ sessionUnlocks }),

  currentScore: 0,
  currentBalance: 0,
  currentLevel: 1,
  currentEnemies: 0,
  currentLives: 3,
  maxLives: 3,
  isShieldActive: false,
  shieldProgress: 0,
  lastItemEffect: null,
  setLastItemEffect: (eff) => set({ lastItemEffect: eff }),
  isInventoryOpen: false,
  setIsInventoryOpen: (val) => set({ isInventoryOpen: val }),
  requestItemUse: async (tipo) => {
    const { consumeInventoryItem, setIsInventoryOpen } = get();
    const success = await consumeInventoryItem(tipo);
    if (success) {
      set({ lastItemEffect: { tipo, timestamp: Date.now() } });
      setIsInventoryOpen(false);
    }
  },
  isPaused: false,
  isSettingsOpen: false,
  isAdminOpen: false,
  gameMode: "classic",
  setGameMode: (gameMode) => set({ gameMode }),

  // Cyclical Difficulty Initial Values
  currentSector: 1,
  setSector: async (currentSector) => {
    set({ currentSector });
    const { profile, user } = get();
    if (user && profile.id) {
       try {
         await updateDoc(doc(db, "users", profile.id), {
           lastSector: currentSector === 1 ? "Asteroides" : "Nebulosa",
           unlockedSectors: arrayUnion(currentSector === 1 ? "Asteroides" : "Nebulosa")
         });
       } catch (e) {
         console.error("Erro ao persistir setor:", e);
       }
    }
  },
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

  fullResetDifficulty: () => {
    const { profile } = get();
    const isNebula = profile.lastSector === "Nebulosa";
    const startSector = isNebula ? 2 : 1;
    const initialScore = isNebula ? 10000 : 0;

    set({
      currentSector: startSector,
      currentScore: initialScore,
      bossLevel: 1,
      cycleScore: 0,
      baseSpeed: 2.5,
      isBossActive: false,
      nextBossScore: initialScore + 10000
    });
  },

  lastProcessedTimestamp: null,
  lastGift: null,
  setLastGift: async (lastGift) => {
    set({ lastGift });
    // Differentiate: Only clear Firestore if we are acknowledging (setting to null)
    if (!lastGift) {
      const { profile, user } = get();
      if (user && profile.id) {
        try {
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
        hostHighScore: profile.highScore || 0,
        hostMatches: profile.totalGames || 0,
        hostPos: { x: 0, y: 0, lives: 3, isDead: false, bullets: [] },
        guestId: null,
        guestName: null,
        guestAvatar: null,
        guestHighScore: 0,
        guestMatches: 0,
        guestPos: { x: 0, y: 0, lives: 3, isDead: false, bullets: [] },
        status: 'waiting',
        isPublic,
        createdAt: Date.now(),
        enemies: [],
        boss: { active: false }
      });
      console.log("v8.2: Sala criada com sucesso:", code);

      const unsub = onSnapshot(roomRef, (snap) => {
        const { user: localUser } = get();
        if (!localUser || !auth.currentUser) {
          unsub();
          return;
        }
        if (!snap.exists()) {
          get().leaveRoom();
          return;
        }
        const data = snap.data();

        // v8.2 Auto-delete Empty Rooms
        if (!data.hostId && !data.guestId) {
           console.log("v8.2: Sala vazia detectada no Host. Auto-excluindo...");
           import('firebase/firestore').then(({ deleteDoc }) => deleteDoc(roomRef));
           get().leaveRoom();
           return;
        }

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
        guestHighScore: profile.highScore || 0,
        guestMatches: profile.totalGames || 0,
        "guestPos.lives": 3,
        "guestPos.isDead": false,
        status: 'ready'
      });
      console.log("v8.2: Juntou-se à sala com sucesso:", code);

      const unsub = onSnapshot(roomRef, (snap) => {
        const { user: localUser } = get();
        if (!localUser || !auth.currentUser) {
          unsub();
          return;
        }
        if (!snap.exists()) {
          get().leaveRoom();
          return;
        }
        const data = snap.data();

        // v8.2 Auto-delete Empty Rooms
        if (!data.hostId && !data.guestId) {
           console.log("v8.2: Sala vazia detectada no Convidado. Saindo...");
           import('firebase/firestore').then(({ deleteDoc }) => deleteDoc(roomRef));
           get().leaveRoom();
           return;
        }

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
      ...(stats.balance !== undefined && { currentBalance: stats.balance }),
      ...(stats.level !== undefined && { currentLevel: stats.level }),
      ...(stats.enemies !== undefined && { currentEnemies: stats.enemies }),
      ...(stats.lives !== undefined && { currentLives: stats.lives }),
      ...(stats.maxLives !== undefined && { maxLives: stats.maxLives }),
      ...(stats.isShieldActive !== undefined && { isShieldActive: stats.isShieldActive }),
      ...(stats.shieldProgress !== undefined && { shieldProgress: stats.shieldProgress })
  })),
  setIsPaused: (val) => set({ isPaused: val }),
  setIsSettingsOpen: (val) => set({ isSettingsOpen: val }),
  setIsAdminOpen: (val) => {
    const { profile, user } = get();
    if (val && (!user || !profile?.isAdmin)) return;
    set({ isAdminOpen: val });
  },
  transferCoins: async (targetUserId, amount, message) => {
    const { profile, user } = get();
    if (!user || !profile?.id || (profile?.balance || 0) < amount) throw new Error("Recursos insuficientes");
    
    try {
      const targetRef = doc(db, "users", targetUserId);
      const targetSnap = await getDoc(targetRef);
      if (!targetSnap.exists()) throw new Error("Piloto não encontrado");

      // Update current user (sender)
      await updateDoc(doc(db, "users", profile.id), {
        balance: increment(-amount)
      });

      // Update target user (receiver)
      await updateDoc(targetRef, {
        balance: increment(amount),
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
    if (!user || !profile?.id) throw new Error("Usuário não autenticado");

    const code = giftCode.trim().toUpperCase();
    if (!code) return { success: false, message: "Digite um código válido." };

    try {
      // 1. Check if user already redeemed this code
      const redemptionRef = doc(db, "users", profile.id, "redeemedCodes", code);
      const redemptionSnap = await getDoc(redemptionRef);
      
      if (redemptionSnap.exists() || profile.usedCodes?.includes(code)) {
        return { success: false, message: "Este código já foi resgatado por você." };
      }

      // 2. Fetch promo code info from global collection
      const promoRef = doc(db, "promoCodes", code);
      const promoSnap = await getDoc(promoRef);

      if (!promoSnap.exists()) {
        return { success: false, message: "Código inválido ou expirado." };
      }

      const promoData = promoSnap.data();
      
      // 3. Check expiration
      if (promoData.expirationDate) {
        const expiration = promoData.expirationDate.toMillis ? promoData.expirationDate.toMillis() : promoData.expirationDate;
        if (Date.now() > expiration) {
          return { success: false, message: "Código inválido ou expirado." };
        }
      }

      // 4. Check if single use global (not requested but good to have if needed)

      // 5. Apply Rewards
      const rewardBalance = promoData.rewardBalance || promoData.rewardCoins || 0;
      const rewardSkins = promoData.rewardSkins || [];
      const rewardInventory = promoData.rewardInventory || {}; // { escudo_manual: 1, ... }
      
      const userRef = doc(db, "users", profile.id);
      const updates: any = {
        balance: increment(rewardBalance),
        usedCodes: arrayUnion(code)
      };

      if (rewardSkins.length > 0) {
        updates.unlockedSkins = arrayUnion(...rewardSkins);
      }

      // Handle Inventory Items (Shields, Bombs, etc)
      if (rewardInventory) {
        Object.entries(rewardInventory).forEach(([item, amount]) => {
          if (typeof amount === 'number') {
            updates[`inventory.${item}`] = increment(amount);
          }
        });
      }

      // Execute redemption record and reward update
      await setDoc(redemptionRef, {
        redeemedAt: serverTimestamp(),
        rewardBalance,
        rewardSkins,
        rewardInventory
      });

      await updateDoc(userRef, updates);

      let successMsg = "✅ Sucesso!";
      if (rewardBalance > 0) successMsg += ` +${rewardBalance} Recursos`;
      if (rewardSkins.length > 0) successMsg += ` +${rewardSkins.length} Skins`;
      if (rewardInventory && Object.keys(rewardInventory).length > 0) successMsg += " +Itens de Inventário";

      return { 
        success: true, 
        message: successMsg,
        reward: rewardBalance 
      };

    } catch (e) {
      console.error("Erro ao validar código promocional:", e);
      return { success: false, message: "⚠️ Falha na comunicação com o sistema de recompensas." };
    }
  },

  spendCoins: async (amount) => {
    const { profile, user } = get();
    if (!user || !profile?.id || (profile?.balance || 0) < amount) return;
    try {
      await updateDoc(doc(db, "users", profile.id), {
        balance: increment(-amount)
      });
    } catch (e) {
      console.error("Error spending resources", e);
    }
  },

  purchaseWeapon: async (weaponId: string, cost: number) => {
    const { profile, user } = get();
    if (!user || !profile?.id || (profile?.balance || 0) < cost) return;
    
    try {
      // Optimistic update
      set({
        profile: {
          ...profile,
          balance: profile.balance - cost,
          unlockedWeapons: Array.from(new Set([...profile.unlockedWeapons, weaponId])),
          equippedWeapon: weaponId
        }
      });

      await updateDoc(doc(db, "users", profile.id), {
        balance: increment(-cost),
        unlockedWeapons: arrayUnion(weaponId),
        equippedWeapon: weaponId
      });
    } catch (e) {
      console.error("Error purchasing weapon", e);
    }
  },

  purchaseUpgrade: async (upgradeId, cost) => {
    const { profile, user } = get();
    if (!user || !profile?.id || (profile?.balance || 0) < cost) return;
    const currentLevel = (profile.upgrades as any)[upgradeId] || 1;
    if (currentLevel >= 15) return;

    try {
      // Optimistic update
      set({
        profile: {
          ...profile,
          balance: profile.balance - cost,
          upgrades: {
            ...profile.upgrades,
            [upgradeId]: currentLevel + 1
          }
        }
      });

      await updateDoc(doc(db, "users", profile.id), {
        balance: increment(-cost),
        [`upgrades.${upgradeId}`]: increment(1)
      });
    } catch (e) {
      console.error("Error purchasing upgrade", e);
    }
  },

  purchaseSkin: async (skinId, cost) => {
    const { profile, user } = get();
    if (!user || !profile?.id || (profile?.balance || 0) < cost) return;
    if (profile.unlockedSkins.includes(skinId)) return;

    try {
      // Optimistic update
      set({
        profile: {
          ...profile,
          balance: profile.balance - cost,
          unlockedSkins: Array.from(new Set([...profile.unlockedSkins, skinId]))
        }
      });

      await updateDoc(doc(db, "users", profile.id), {
        balance: increment(-cost),
        unlockedSkins: arrayUnion(skinId)
      });
    } catch (e) {
      console.error("Error purchasing skin", e);
    }
  },

  purchaseDrone: async (droneId: string, cost: number) => {
    const { profile, user } = get();
    if (!user || !profile?.id || (profile?.balance || 0) < cost) return;
    if ((profile.unlockedDrones || []).includes(droneId)) return;

    try {
      // Optimistic update
      set({
        profile: {
          ...profile,
          balance: profile.balance - cost,
          unlockedDrones: Array.from(new Set([...(profile.unlockedDrones || []), droneId])),
          equippedDrone: droneId
        }
      });

      await updateDoc(doc(db, "users", profile.id), {
        balance: increment(-cost),
        unlockedDrones: arrayUnion(droneId),
        equippedDrone: droneId
      });
    } catch (e) {
      console.error("Error purchasing drone", e);
    }
  },

  purchaseInventoryItem: async (itemId, cost) => {
    const { profile, user } = get();
    if (!user || !profile?.id || (profile?.balance || 0) < cost) return;

    try {
      const currentQty = profile.inventory?.[itemId] || 0;
      
      // Optimistic update
      set({
        profile: {
          ...profile,
          balance: profile.balance - cost,
          inventory: {
            ...profile.inventory,
            [itemId]: currentQty + 1
          }
        }
      });

      await updateDoc(doc(db, "users", profile.id), {
        balance: increment(-cost),
        [`inventory.${itemId}`]: increment(1)
      });
    } catch (e) {
      console.error("Error purchasing inventory item", e);
    }
  },

  purchaseShip: async (shipId, cost) => {
    const { profile, user } = get();
    if (!user || !profile?.id || (profile?.balance || 0) < cost) return;
    if (profile.unlockedShips.includes(shipId)) return;

    try {
      // Optimistic update
      set({
        profile: {
          ...profile,
          balance: profile.balance - cost,
          unlockedShips: Array.from(new Set([...profile.unlockedShips, shipId])),
          equippedShip: shipId
        }
      });

      await updateDoc(doc(db, "users", profile.id), {
        balance: increment(-cost),
        unlockedShips: arrayUnion(shipId),
        equippedShip: shipId
      });
    } catch (e) {
      console.error("Error purchasing ship", e);
    }
  },

  equipShip: async (shipId) => {
    const { profile, user } = get();
    if (!user || !profile.id) return;
    if (!profile.unlockedShips.includes(shipId)) return;

    try {
      set({
        profile: {
          ...profile,
          equippedShip: shipId
        }
      });
      await updateDoc(doc(db, "users", profile.id), {
        equippedShip: shipId
      });
    } catch (e) {
      console.error("Error equipping ship", e);
    }
  },

  consumeInventoryItem: async (itemId) => {
    const { profile, user } = get();
    if (!user || !profile.id || !profile.inventory) return false;
    
    const currentQty = profile.inventory[itemId] || 0;
    if (currentQty <= 0) return false;

    try {
      // Local update for immediate response
      const nextInventory = { ...profile.inventory, [itemId]: currentQty - 1 };
      set({
        profile: {
          ...profile,
          inventory: nextInventory
        }
      });

      // Firebase update
      await updateDoc(doc(db, "users", profile.id), {
        [`inventory.${itemId}`]: increment(-1)
      });
      return true;
    } catch (e) {
      console.error("Error consuming inventory item", e);
      return false;
    }
  },

  // Alias requested as 'compraItem' to resolve generic call errors in v8.0
  compraItem: async (itemId: string, type: "weapon" | "skin" | "drone" | "upgrade" | "consumable", cost: number) => {
    const { purchaseWeapon, purchaseSkin, purchaseDrone, purchaseUpgrade, purchaseInventoryItem } = get();
    try {
      if (type === "weapon") await purchaseWeapon(itemId, cost);
      else if (type === "skin") await purchaseSkin(itemId, cost);
      else if (type === "drone") await purchaseDrone(itemId, cost);
      else if (type === "upgrade") await purchaseUpgrade(itemId, cost);
      else if (type === "consumable") await purchaseInventoryItem(itemId as any, cost);
    } catch (error) {
      console.error("Erro na compra genérica:", error);
      throw error;
    }
  },

  equipDrone: async (droneId: string | null) => {
    const { profile, user } = get();
    if (!user || !profile.id) return;
    if (droneId && !profile.unlockedDrones?.includes(droneId)) return;

    try {
      await updateDoc(doc(db, "users", profile.id), {
        equippedDrone: droneId
      });
    } catch (e) {
      console.error("Error equipping drone", e);
    }
  },

  adminSetCoins: async (amount) => {
    const { profile, user } = get();
    if (!user || !profile?.id || !profile?.isAdmin) return;
    try {
      // Admin is the only one who can set absolute values
      await updateDoc(doc(db, "users", profile.id), {
        balance: amount
      });
    } catch (e) {
      console.error("Admin Set Balance Error", e);
    }
  },

  adminUnlockAll: async () => {
    const { profile, user } = get();
    if (!user || !profile?.id || !profile?.isAdmin) return;
    
    const ALL_SKINS = ["basic", "interceptor", "phantom", "vanguard", "titan", "nebula", "phoenix", "obsidian", "galaxy"];
    const ALL_WEAPONS = ["laser_basic", "triple_shot", "plasma_cannon"];

    try {
      await updateDoc(doc(db, "users", profile.id), {
        unlockedSkins: ALL_SKINS,
        unlockedWeapons: ALL_WEAPONS,
        balance: increment(1000000)
      });
    } catch (e) {
      console.error("Admin Unlock All Error", e);
    }
  },

  adminGrantItem: async (targetId: string, type: string, itemId: string, value?: any) => {
    const { profile } = get();
    if (!profile?.isAdmin) return;

    try {
      const targetRef = doc(db, "users", targetId);
      const updates: any = {};

      if (type === "ship") updates.unlockedShips = arrayUnion(itemId);
      else if (type === "weapon") updates.unlockedWeapons = arrayUnion(itemId);
      else if (type === "drone") updates.unlockedDrones = arrayUnion(itemId);
      else if (type === "skin") updates.unlockedSkins = arrayUnion(itemId);
      else if (type === "upgrade") updates[`upgrades.${itemId}`] = value || 15;
      else if (type === "consumable") updates[`inventory.${itemId}`] = increment(value || 1);
      else if (type === "balance") updates.balance = increment(value || 0);

      // Add lastGift for real-time notification
      updates.lastGift = {
        type,
        itemId: itemId === "balance" ? "MOEDAS" : itemId,
        value: value || 1,
        from: profile.name || "Admin",
        timestamp: Date.now()
      };

      await updateDoc(targetRef, updates);
      console.log(`ADMIN: Item ${itemId} (${type}) concedido para ${targetId}`);
    } catch (e) {
      console.error("Admin Grant Item Error", e);
      throw e;
    }
  },

  adminSetLevel: async (targetId: string, level: number) => {
    const { profile } = get();
    if (!profile?.isAdmin) return;

    try {
      const targetRef = doc(db, "users", targetId);
      
      // Calculate XP as requested: (Level * 1000)
      const targetXP = level * 1000;
      
      const updates: any = {
        xp: targetXP,
        level: level,
        lastLevelSeen: level,
        updatedAt: serverTimestamp()
      };

      // v8.2 Retroactive Unlock Logic
      const unlockedShips: string[] = ["interceptor"];
      const unlockedWeapons: string[] = ["laser_basic"];
      const unlockedSkins: string[] = ["basic"];
      const unlockedTrailColors: string[] = [];
      const unlockedBulletColors: string[] = [];

      MILESTONES_REWARDS.forEach(m => {
        if (m.level <= level) {
          if (m.type === "ship") unlockedShips.push(m.itemId);
          else if (m.type === "weapon") unlockedWeapons.push(m.itemId);
          else if (m.type === "skin") unlockedSkins.push(m.itemId);
          else if (m.type === "trail_color") unlockedTrailColors.push(m.itemId);
          else if (m.type === "bullet_color") unlockedBulletColors.push(m.itemId);
        }
      });

      updates.unlockedShips = Array.from(new Set(unlockedShips));
      updates.unlockedWeapons = Array.from(new Set(unlockedWeapons));
      updates.unlockedSkins = Array.from(new Set(unlockedSkins));
      if (unlockedTrailColors.length > 0) updates.unlockedTrailColors = Array.from(new Set(unlockedTrailColors));
      if (unlockedBulletColors.length > 0) updates.unlockedBulletColors = Array.from(new Set(unlockedBulletColors));

      await updateDoc(targetRef, updates);
      console.log(`ADMIN: Nível de ${targetId} definido para ${level}. Recompensas retroativas desbloqueadas.`);
    } catch (e) {
      console.error("Admin Set Level Error", e);
      throw e;
    }
  },

  adminSetWeather: async (event: string | null) => {
    const { profile } = get();
    if (!profile?.isAdmin) return;
    
    try {
      await setDoc(doc(db, "globalConfigs", "climate"), {
        currentEvent: event,
        updatedAt: serverTimestamp(),
        triggeredBy: "admin_manual"
      });
      console.log("ADMIN: Clima forçado para:", event);
    } catch (e) {
      console.error("Admin Set Weather Error", e);
    }
  },

  searchUserByEmail: async (email: string) => {
    const { profile } = get();
    if (!profile?.isAdmin) return null;

    try {
      // Direct email search might be blocked by rules if not searching your own
      // But for Admins, we should have a collection for this or server-side.
      // For now, let's try a direct query on recoveryEmails if that exists or user collection
      // Since we have recoveryEmails from social-actions, let's use that
      const { collection, query, where, getDocs } = await import("firebase/firestore");
      const q = query(collection(db, "recoveryEmails"), where("email", "==", email.toLowerCase().trim()), limit(1));
      const snap = await getDocs(q);
      
      if (!snap.empty) {
        const data = snap.docs[0].data();
        return { id: data.userId, name: data.username };
      }
      return null;
    } catch (e) {
      console.error("Search User Error", e);
      return null;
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
