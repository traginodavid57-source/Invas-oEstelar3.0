"use client";

import React, { Component, ErrorInfo, ReactNode } from "react";

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  error?: Error;
}

class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error("Uncaught error:", error, errorInfo);
  }

  public render() {
    if (this.state.hasError) {
      return (
        <div className="flex flex-col items-center justify-center min-h-screen bg-[#05020a] p-10 text-center">
          <div className="w-20 h-20 bg-red-500/20 rounded-full flex items-center justify-center mb-6">
            <svg className="w-10 h-10 text-red-500" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"></path>
              <line x1="12" y1="9" x2="12" y2="13"></line>
              <line x1="12" y1="17" x2="12.01" y2="17"></line>
            </svg>
          </div>
          <h1 className="text-2xl font-black text-white uppercase tracking-widest mb-4">Falha no Sistema de Bordo</h1>
          <p className="text-[#9aaec2] mb-8 max-w-md">Ocorreu um erro crítico na interface da nave. Nossos engenheiros galácticos foram notificados.</p>
          <div className="bg-red-500/10 border border-red-500/20 p-4 rounded-xl text-left mb-8 w-full max-w-lg">
             <p className="text-red-400 font-mono text-xs break-all">{this.state.error?.message}</p>
          </div>
          <button
            onClick={() => window.location.reload()}
            className="px-8 py-3 bg-[#00d2ff] hover:bg-[#00d2ff]/80 text-black font-black uppercase tracking-widest rounded-full transition-all shadow-[0_0_20px_rgba(0,210,255,0.3)]"
          >
            Reinicializar Sistemas
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
