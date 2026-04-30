'use client';

import { useGameStore } from '@/lib/store';
import { motion, AnimatePresence } from 'motion/react';
import { WifiOff, AlertCircle, X } from 'lucide-react';
import { useEffect } from 'react';

export default function NetworkNotice() {
  const { networkError, setNetworkError } = useGameStore();

  useEffect(() => {
    // Clear error automatically after some time
    if (networkError) {
      const timer = setTimeout(() => {
        setNetworkError(null);
      }, 5000);
      return () => clearTimeout(timer);
    }
  }, [networkError, setNetworkError]);

  return (
    <AnimatePresence>
      {networkError && (
        <motion.div
          initial={{ y: -50, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: -50, opacity: 0 }}
          className="fixed top-4 left-1/2 -translate-x-1/2 z-[1000] w-[90%] max-w-sm"
        >
          <div className="bg-red-500/10 backdrop-blur-md border border-red-500/30 rounded-2xl p-4 flex items-center gap-4 shadow-2xl">
            <div className="w-10 h-10 rounded-xl bg-red-500/20 flex items-center justify-center shrink-0 border border-red-500/20">
              <WifiOff className="w-5 h-5 text-red-500" />
            </div>
            <div className="flex-1">
              <h4 className="text-[10px] font-black text-red-500 uppercase tracking-widest">Erro de Conexão</h4>
              <p className="text-[11px] text-white/70 font-medium leading-tight mt-1">
                {networkError}
              </p>
            </div>
            <button 
              onClick={() => setNetworkError(null)}
              className="text-white/20 hover:text-white"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
