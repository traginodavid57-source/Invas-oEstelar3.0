import { create } from "zustand";
import { db } from "./firebase";
import { doc, getDoc, setDoc, updateDoc } from "firebase/firestore";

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
    speedLevel: number;
    damageLevel: number;
    shieldTimeLevel: number;
    coinMultiplierLevel: number;
    extraLifeLevel: number;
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
    speedLevel: 1,
    damageLevel: 1,
    shieldTimeLevel: 1,
    coinMultiplierLevel: 1,
    extraLifeLevel: 1,
  },
};

interface GameState {
  screen: Screen;
  setScreen: (s: Screen) => void;

  profile: PlayerProfile;
  isProfileLoaded: boolean;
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
}

import { auth } from "./firebase";
import { signOut } from "firebase/auth";

export const useGameStore = create<GameState>((set, get) => ({
  screen: "auth",
  setScreen: (screen) => set({ screen }),

  profile: defaultProfile,
  isProfileLoaded: false,

  loadProfileWithId: async (userId: string, email?: string) => {
    try {
      const docRef = doc(db, "users", userId);
      const docSnap = await getDoc(docRef);

      if (docSnap.exists()) {
        const data = docSnap.data();
        // default missing skin lists to prevent crashes
        const unlockedSkins = data.unlockedSkins || ["basic"];
        const equippedSkin = data.equippedSkin || "basic";
        
        set({
          profile: {
            ...defaultProfile,
            ...data,
            id: userId,
            name: data.name && data.name !== "Piloto X" ? data.name : (email ? email.split('@')[0] : "Piloto X"),
            unlockedSkins,
            equippedSkin
          } as PlayerProfile,
          isProfileLoaded: true,
          screen: "menu" // transition to menu
        });
      } else {
        const newProfile = { 
          ...defaultProfile, 
          id: userId, 
          name: email ? email.split('@')[0] : "Piloto X" 
        };
        await setDoc(docRef, newProfile);
        set({ profile: newProfile, isProfileLoaded: true, screen: "menu" });
      }
    } catch (error) {
      console.error("Error loading profile", error);
    }
  },
  
  logout: async () => {
    try {
      await signOut(auth);
    } catch (error) {
      console.error("Error signing out", error);
    }
    set({
      profile: defaultProfile,
      isProfileLoaded: false,
      screen: "auth"
    });
  },

  updateProfile: async (updates) => {
    const { profile, isProfileLoaded } = get();
    if (!isProfileLoaded || !profile.id) return;

    const newProfile = { ...profile, ...updates };
    set({ profile: newProfile });

    try {
      await updateDoc(doc(db, "users", profile.id), updates);
    } catch (error) {
      console.error("Error updating profile", error);
    }
  },

  gainCoins: async (amount) => {
    const { profile, updateProfile } = get();
    if (profile.role !== 'admin') return; 
    await updateProfile({ coins: profile.coins + amount });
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
}));
