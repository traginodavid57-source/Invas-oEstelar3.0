import { useGameStore } from "./store";

class AudioController {
  private static instance: AudioController;
  private sounds: Map<string, HTMLAudioElement> = new Map();
  private bgm: HTMLAudioElement | null = null;
  private currentBgmKey: string | null = null;

  private constructor() {
    if (typeof window === "undefined") return;
    
    // SFX
    this.loadSound("shoot", "https://assets.mixkit.co/active_storage/sfx/1487/1487-preview.mp3");
    this.loadSound("explosion", "https://assets.mixkit.co/active_storage/sfx/1700/1700-preview.mp3");
    this.loadSound("coin", "https://assets.mixkit.co/active_storage/sfx/2019/2019-preview.mp3");
    this.loadSound("item", "https://assets.mixkit.co/active_storage/sfx/612/612-preview.mp3");
    this.loadSound("achievement", "https://assets.mixkit.co/active_storage/sfx/1435/1435-preview.mp3");
    this.loadSound("boss_spawn", "https://assets.mixkit.co/active_storage/sfx/1715/1715-preview.mp3");
    
    // BGM
    this.loadBGM("menu", "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-8.mp3");
    this.loadBGM("sector1", "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3"); // Space
    this.loadBGM("sector2", "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3"); // Synthwave
  }

  public static getInstance(): AudioController {
    if (!AudioController.instance) {
      AudioController.instance = new AudioController();
    }
    return AudioController.instance;
  }

  private loadSound(name: string, url: string) {
    const audio = new Audio(url);
    audio.preload = "auto";
    this.sounds.set(name, audio);
  }

  private loadBGM(name: string, url: string) {
    // We don't load BGMs in advance as they are large
  }

  public playSFX(name: string) {
    const { profile } = useGameStore.getState();
    if (!profile?.settings?.soundEnabled) return;

    const audioObj = this.sounds.get(name);
    if (audioObj) {
      const clone = audioObj.cloneNode() as HTMLAudioElement;
      const masterVolume = Number.isFinite(profile?.settings?.masterVolume) ? profile.settings.masterVolume : 80;
      const finalVolume = (masterVolume / 100) * 0.6;
      
      if (isFinite(finalVolume)) {
        clone.volume = Math.max(0.001, Math.min(1, finalVolume));
      }
      
      clone.play().catch(e => console.warn("Audio play failed:", e));
    }
  }

  private isPlayingBgm = false;

  public async playBGM(key: "menu" | "sector1" | "sector2") {
    const { profile } = useGameStore.getState();
    const musicEnabled = profile?.settings?.musicEnabled ?? true;
    
    if (!musicEnabled) {
      if (this.bgm) {
        this.bgm.pause();
        this.bgm = null;
      }
      this.currentBgmKey = null;
      return;
    }

    // If already playing this key, don't restart
    if (this.currentBgmKey === key && this.bgm && !this.bgm.paused) return;
    
    // If we're already trying to play this exact key, don't interrupt
    if (this.currentBgmKey === key && this.isPlayingBgm) return;

    if (this.bgm) {
      this.bgm.pause();
      this.bgm = null;
    }

    const urls = {
      menu: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-8.mp3",
      sector1: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3",
      sector2: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3"
    };

    try {
      this.isPlayingBgm = true;
      this.currentBgmKey = key;
      
      const newBgm = new Audio(urls[key]);
      newBgm.loop = true;
      
      const masterVolumeSetting = profile?.settings?.masterVolume;
      const masterVolume = Number.isFinite(masterVolumeSetting) ? (masterVolumeSetting as number) : 80;
      const finalVolume = (masterVolume / 100) * 0.6;
      
      if (isFinite(finalVolume)) {
        newBgm.volume = Math.max(0.01, Math.min(1, finalVolume));
      }
      
      this.bgm = newBgm;
      await this.bgm.play();
    } catch (e) {
      console.log(`BGM [${key}] playback delayed. Awaiting interaction.`);
    } finally {
      this.isPlayingBgm = false;
    }
  }

  public stopBGM() {
    if (this.bgm) {
      this.bgm.pause();
      this.currentBgmKey = null;
    }
  }

  public updateVolume() {
    const { profile } = useGameStore.getState();
    if (this.bgm && profile?.settings) {
      const masterVolume = Number.isFinite(profile?.settings?.masterVolume) ? profile.settings.masterVolume : 80;
      const finalVolume = (masterVolume / 100) * 0.6;
      
      if (isFinite(finalVolume)) {
        this.bgm.volume = Math.max(0.001, Math.min(1, finalVolume));
      }
      
      if (!profile.settings.musicEnabled) this.bgm.pause();
      else if (this.bgm.paused) this.bgm.play().catch(() => {});
    }
  }
}

export const audio = AudioController.getInstance();
