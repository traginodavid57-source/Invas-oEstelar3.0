import { create } from "zustand";
import { db } from "./firebase";
import { doc, getDoc, setDoc, updateDoc, onSnapshot, increment } from "firebase/firestore";

export type Screen =
  | "auth"
  | "menu"
  | "game"
  | "gameover"
  | "profile"
  | "shop"
  | "leaderboard";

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
  gainCoins: (amount: number) => Promise<void>;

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
  gameMode: "classic" | "boss" | "gold_rush" | "extreme";
  setGameMode: (mode: "classic" | "boss" | "gold_rush" | "extreme") => void;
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
  // Multiplayer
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
}

import { auth } from "./firebase";
import { signOut, updateEmail } from "firebase/auth";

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

          // [RESTORATION ROUTINE] - Fix for reset incident
          // Target UID prefix: QQqOMSwL
          if ((userId.startsWith("QQqOMSwL") || userId === "QQqOMSwL") && (data.coins < 4110 || data.highScore < 7753)) {
            console.log("Restoring user data after reset...");
            try {
              await updateDoc(docRef, {
                coins: Math.max(data.coins, 4110),
                highScore: Math.max(data.highScore, 7753),
                upgrades: {
                  velocidadeTiro: Math.max(data.upgrades?.velocidadeTiro || 1, 15),
                  cadenciaTiro: Math.max(data.upgrades?.cadenciaTiro || 1, 15),
                  duracaoEscudo: Math.max(data.upgrades?.duracaoEscudo || 1, 15),
                  multiplicador: Math.max(data.upgrades?.multiplicador || 1, 15),
                  vidasExtras: Math.max(data.upgrades?.vidasExtras || 1, 15),
                }
              });
              // The next snapshot will have the correct data
              return; 
            } catch (recoveryError) {
              console.error("Failed to restore data auto-magically", recoveryError);
            }
          }

          const unlockedSkins = data.unlockedSkins || ["basic"];
          const equippedSkin = data.equippedSkin || "basic";
          
          set({
            profile: {
              ...defaultProfile,
              ...data,
              id: userId,
              name: data.name && data.name !== "Piloto X" ? data.name : (email ? email.split('@')[0] : "Piloto X"),
              unlockedSkins,
              equippedSkin,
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
          // New User - SAFETY: Check if we are potentially overwriting
          // Use setDoc with a safety guard or merge
          const newProfile = { 
            ...defaultProfile, 
            id: userId, 
            name: email ? email.split('@')[0] : "Piloto X" 
          };
          
          // Using a cautious approach: Attempt to get doc again before setting
          getDoc(docRef).then(async (finalCheck) => {
            if (!finalCheck.exists()) {
              await setDoc(docRef, newProfile);
            }
          });
        }
      });

      set({ unsubscribeProfile: unsub });

    } catch (error) {
      console.error("Error loading profile", error);
    }
  },
  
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

    const newProfile = { ...profile, ...updates };
    set({ profile: newProfile });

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
}));
