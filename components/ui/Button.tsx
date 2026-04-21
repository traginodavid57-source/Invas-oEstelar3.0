'use client';

import { motion } from 'motion/react';
import { ReactNode } from 'react';
import { useGameStore } from '@/lib/store';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'warning' | 'danger';
  children: ReactNode;
}

export default function Button({ variant = 'primary', children, className = '', onClick, ...props }: ButtonProps) {
  const baseClasses = "px-6 py-3.5 rounded-[2rem] font-bold text-[15px] uppercase tracking-[2px] transition-all duration-200 border w-full flex items-center justify-center gap-2";
  
  const variants = {
    primary: "bg-gradient-to-br from-[#00c8ff] to-[#0077be] text-white border-[#a0e0ff] shadow-[0_6px_0_#003355,0_0_20px_rgba(0,210,255,0.4)] hover:shadow-[0_4px_0_#003355,0_0_30px_rgba(0,210,255,0.6)] active:shadow-[0_0_0_#003355] active:translate-y-[6px]",
    secondary: "bg-white/5 text-[#eee] border-[#3a5670] shadow-[0_6px_0_rgba(0,0,0,0.3)] hover:bg-[#1a3349] hover:border-[#5f9ccf] active:shadow-[0_0_0_rgba(0,0,0,0)] active:translate-y-[6px]",
    warning: "bg-gradient-to-br from-[#ffd966] to-[#ffaa33] text-[#0a141f] border-[#ffe09c] shadow-[0_6px_0_#996600,0_0_20px_rgba(255,170,51,0.4)] hover:shadow-[0_4px_0_#996600,0_0_30px_rgba(255,170,51,0.6)] active:shadow-[0_0_0_#996600] active:translate-y-[6px]",
    danger: "bg-gradient-to-br from-[#ff4d4d] to-[#cc0000] text-white border-[#ff9999] shadow-[0_6px_0_#660000,0_0_20px_rgba(255,0,0,0.4)] hover:shadow-[0_4px_0_#660000,0_0_30px_rgba(255,0,0,0.6)] active:shadow-[0_0_0_#660000] active:translate-y-[6px]"
  };

  const handleClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    const isSoundEnabled = useGameStore.getState().profile.settings?.soundEnabled ?? true;
    if (isSoundEnabled) {
      try {
        const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
        if (audioCtx.state === "suspended") audioCtx.resume();
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.frequency.setValueAtTime(600, audioCtx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(800, audioCtx.currentTime + 0.05);
        osc.type = "sine";
        gain.gain.setValueAtTime(0.1, audioCtx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.05);
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.start();
        osc.stop(audioCtx.currentTime + 0.05);
      } catch (err) {}
    }
    if (onClick) onClick(e);
  };

  return (
    <motion.button 
      whileTap={{ y: 4 }}
      className={`${baseClasses} ${variants[variant]} ${className}`}
      onClick={handleClick}
      {...(props as any)}
    >
      {children}
    </motion.button>
  );
}
