'use client';

// Triggering build refresh to resolve SegmentViewNode and call related bundler errors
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
import { useEffect, useState } from 'react';

export default function Home() {
  const { screen, isAuthReady, initAuth } = useGameStore();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    initAuth();
  }, [initAuth]);

  if (!mounted || !isAuthReady) {
    return (
      <div className="w-full h-screen bg-[#05020a] flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <div className="w-12 h-12 border-4 border-[#c084fc]/20 border-t-[#c084fc] rounded-full animate-spin" />
          <p className="text-[#c084fc] font-mono text-xs animate-pulse uppercase tracking-widest">
            Iniciando Protocolos...
          </p>
        </div>
      </div>
    );
  }

  return (
    <main className="w-full h-[100dvh] relative overflow-hidden flex flex-col">
      <NetworkNotice />
      {screen !== 'auth' && <GlobalHUD />}
      
      {/* Main Screen Router */}
      <div className={`flex-1 w-full relative z-10 ${screen === 'game' ? 'pointer-events-none' : 'overflow-y-auto'}`}>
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

      {/* Game Canvas is always mounted, but pushed behind when not in 'game' or 'gameover' so it can keep its state or run in background, OR we conditionally render it to reset. Given it needs to restart, mounting/unmounting might be cleaner. Let's conditionally render to clean up easily, OR keep it mounted with a pause. */}
      {(screen === 'game' || screen === 'gameover' || screen === 'menu') && (
        <div className={`absolute inset-0 z-0 ${screen !== 'game' ? 'opacity-30 pointer-events-none' : ''}`}>
          <GameCanvas active={screen === 'game'} />
        </div>
      )}
    </main>
  );
}
