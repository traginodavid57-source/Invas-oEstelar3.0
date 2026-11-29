'use client';

import { useGameStore } from '@/lib/store';
import MenuScreen from '@/components/MenuScreen';
import GameCanvas from '@/components/GameCanvas';
import ProfileScreen from '@/components/ProfileScreen';
import ShopScreen from '@/components/ShopScreen';
import LeaderboardScreen from '@/components/LeaderboardScreen';
import GameOverScreen from '@/components/GameOverScreen';
import LobbyScreen from '@/components/LobbyScreen';
import MultiplayerHub from '@/components/MultiplayerHub';
import AuthScreen from '@/components/AuthScreen';
import GlobalHUD from '@/components/GlobalHUD';
import NetworkNotice from '@/components/NetworkNotice';
import LevelUpModal from '@/components/LevelUpModal';
import ErrorBoundary from '@/components/ErrorBoundary';
import { useEffect, useState } from 'react';
import { audio } from '@/lib/audio';

export default function Home() {
  const { screen, isAuthReady, initAuth, isProfileLoaded, user } = useGameStore();
  const [mounted, setMounted] = useState(false);

  const [loadingTimeout, setLoadingTimeout] = useState(false);

  useEffect(() => {
    setMounted(true);
    initAuth();
    
    // Emergency Timeout: 15s to load auth/profile
    const timer = setTimeout(() => {
      setLoadingTimeout(true);
    }, 15000);

    return () => clearTimeout(timer);
  }, [initAuth]);

  useEffect(() => {
    const handleFirstInteraction = () => {
      // Direct call to playBGM which is now more robust
      audio.playBGM("menu");
      
      // Cleanup
      window.removeEventListener("click", handleFirstInteraction);
      window.removeEventListener("touchstart", handleFirstInteraction);
      window.removeEventListener("keydown", handleFirstInteraction);
    };
    
    window.addEventListener("click", handleFirstInteraction);
    window.addEventListener("touchstart", handleFirstInteraction);
    window.addEventListener("keydown", handleFirstInteraction);
    
    return () => {
      window.removeEventListener("click", handleFirstInteraction);
      window.removeEventListener("touchstart", handleFirstInteraction);
      window.removeEventListener("keydown", handleFirstInteraction);
    };
  }, []);

  if (!mounted) return null;

  if ((!isAuthReady || (user && !isProfileLoaded)) && !loadingTimeout) {
    return (
      <div className="w-full h-screen bg-[#05020a] flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <div className="w-12 h-12 border-4 border-[#c084fc]/20 border-t-[#c084fc] rounded-full animate-spin" />
          <p className="text-[#c084fc] font-mono text-xs animate-pulse uppercase tracking-widest">
            Conectando com o Comando Central...
          </p>
        </div>
      </div>
    );
  }

  // If loading took too long or auth is ready but in a weird state
  if (loadingTimeout && !isAuthReady) {
    return (
      <div className="fixed inset-0 bg-[#05020a] flex flex-col items-center justify-center p-6 text-center z-[9999]">
        <div className="w-20 h-20 border-4 border-[#c084fc]/20 border-t-[#c084fc] rounded-full animate-spin mb-8 shadow-[0_0_20px_rgba(192,132,252,0.4)]" />
        <h2 className="text-2xl font-black text-[#c084fc] mb-4 uppercase tracking-widest font-orbitron">Falha na Sincronização</h2>
        <p className="text-white/60 mb-8 max-w-sm">Os radares não estão respondendo. Verifique sua conexão com o hiperespaço.</p>
        <button 
          onClick={() => window.location.reload()} 
          className="px-8 py-3 bg-[#c084fc] text-black font-black rounded-xl hover:bg-[#d8b4fe] transition-all"
        >
          REINICIAR SISTEMAS
        </button>
      </div>
    );
  }

  return (
    <ErrorBoundary>
      <main className="w-full h-[100dvh] relative overflow-hidden flex flex-col">
        <NetworkNotice />
        <LevelUpModal />
        {screen !== 'auth' && <GlobalHUD />}
        
        {/* Main Screen Router */}
        <div className={`flex-1 w-full relative ${screen === 'leaderboard' ? 'z-[10001]' : 'z-10'} ${screen === 'game' ? 'pointer-events-none' : 'overflow-y-auto'}`}>
          <div className={`w-full min-h-full flex flex-col ${screen === 'game' ? 'pointer-events-none' : 'pointer-events-auto'}`}>
            {screen === 'auth' && <AuthScreen />}
            {screen === 'menu' && <MenuScreen />}
            {screen === 'profile' && <ProfileScreen />}
            {screen === 'shop' && <ShopScreen />}
            {screen === 'leaderboard' && <LeaderboardScreen />}
            {screen === 'multiplayer-hub' && <MultiplayerHub />}
            {screen === 'lobby' && <LobbyScreen />}
            {screen === 'gameover' && <GameOverScreen />}
          </div>
        </div>

        {/* Game Canvas is always mounted, but pushed behind when not in 'game' so it can keep its state or background stars */}
        {(screen !== 'auth') && (
          <div className="absolute inset-0 z-0 flex justify-center bg-[#020105] pointer-events-none">
            <div className={`w-full max-w-[640px] h-full relative border-x border-white/5 bg-[#05020a] overflow-hidden ${screen !== 'game' ? 'opacity-30' : 'pointer-events-auto'}`}>
              <GameCanvas active={screen === 'game'} />
            </div>
          </div>
        )}
      </main>
    </ErrorBoundary>
  );
}
