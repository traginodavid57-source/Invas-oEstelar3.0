'use client';

import { useEffect } from 'react';
import { useGameStore } from '@/lib/store';
import { EMAILJS_CONFIG } from '@/lib/emailjs-config';

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const { initAuth } = useGameStore();

  useEffect(() => {
    // Initialize EmailJS
    const initEmailJS = async () => {
      const publicKey = EMAILJS_CONFIG.PUBLIC_KEY;
      if (publicKey && typeof window !== 'undefined') {
        try {
          const emailjsModule = await import('@emailjs/browser');
          const emailjs = emailjsModule.default || emailjsModule;
          emailjs.init(publicKey);
          console.log("[EMAILJS] Initialized successfully with direct key");
        } catch (e) {
          console.error("[EMAILJS] Initialization error", e);
        }
      } else {
        console.warn("[EMAILJS] Public Key missing or placeholder in config file.");
      }
    };
    initEmailJS();

    initAuth();
  }, [initAuth]);

  return <>{children}</>;
}
