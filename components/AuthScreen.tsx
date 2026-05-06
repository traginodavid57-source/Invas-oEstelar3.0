'use client';

import { useState } from 'react';
import { useGameStore } from '@/lib/store';
import { auth } from '@/lib/firebase';
import { signInWithEmailAndPassword, createUserWithEmailAndPassword, signInAnonymously } from 'firebase/auth';
import Button from './ui/Button';
import { Rocket, User, Lock, ShieldAlert } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

export default function AuthScreen() {
  const { isAuthReady } = useGameStore();
  const [isLogin, setIsLogin] = useState(true);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [resetSent, setResetSent] = useState(false);
  const [resetSentEmail, setResetSentEmail] = useState('');
  const [showResetForm, setShowResetForm] = useState(false);
  const [recoveryCode, setRecoveryCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [resetSuccess, setResetSuccess] = useState(false);
  const [showVerificationPrompt, setShowVerificationPrompt] = useState(false);
  const [recoveryEmail, setRecoveryEmail] = useState('');
  const [codeVerified, setCodeVerified] = useState(false);

  const [forgotLoading, setForgotLoading] = useState(false);

  const handleForgotPassword = async () => {
    if (!username.trim()) {
      setError("Digite seu nome de piloto para recuperar a senha");
      return;
    }
    setForgotLoading(true);
    setError("");
    try {
      const email = await useGameStore.getState().sendPasswordReset(username);
      
      // Obfuscate e-mail for UI (pattern t...d@gmail.com)
      const parts = email.split('@');
      const name = parts[0];
      const domain = parts[1];
      const obfuscated = name.length > 1
        ? `${name[0]}...${name[name.length - 1]}@${domain}`
        : `${name[0]}...@${domain}`;
        
      setResetSentEmail(obfuscated);
      setResetSent(true);
      setShowResetForm(true);
    } catch (err) {
      console.error(err);
      setError("Não foi possível enviar o reset. Verifique o nome do piloto.");
    } finally {
      setForgotLoading(false);
    }
  };

  const handleVerifyCode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!recoveryCode) {
      setError("Insira o código de 6 dígitos enviado ao seu e-mail.");
      return;
    }
    setLoading(true);
    setError("");
    try {
      await useGameStore.getState().verifyRecoveryCode(username, recoveryCode);
      setCodeVerified(true);
    } catch (err: unknown) {
      const error = err as { message?: string };
      setError(error.message || "Código inválido ou expirado.");
    } finally {
      setLoading(false);
    }
  };

  const handleFinalReset = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPassword) {
      setError("Digite a nova senha.");
      return;
    }
    if (newPassword.length < 6) {
      setError("A nova senha deve ter pelo menos 6 caracteres.");
      return;
    }

    setLoading(true);
    setError("");
    try {
      await useGameStore.getState().resetPassword(newPassword);
      setResetSuccess(true);
      setTimeout(() => {
        setResetSuccess(false);
        setShowResetForm(false);
        setResetSent(false);
        setCodeVerified(false);
        setRecoveryCode('');
        setNewPassword('');
      }, 5000);
    } catch (err: unknown) {
      const error = err as { message?: string };
      setError(error.message || "Erro ao atualizar senha.");
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username || !password) {
      setError('Preencha os campos corretamente.');
      return;
    }

    if (username.length < 3) {
      setError('O usuário deve ter no mínimo 3 caracteres.');
      return;
    }

    if (/\s/.test(username)) {
      setError('O usuário não pode conter espaços.');
      return;
    }
    
    setLoading(true);
    setError('');

    const trimmedUsername = username.trim();
    const fakeEmail = `${trimmedUsername.toLowerCase()}@game.com`;

    console.log("DEBUG AUTH LOGIN:", { username: trimmedUsername, email: fakeEmail });

    // Fallback: If login takes too long, reset loading state
    const loadingTimeout = setTimeout(() => {
      if (loading) {
        setLoading(false);
        setError("O servidor está demorando para responder. Tente novamente.");
      }
    }, 15000);

    try {
      if (isLogin) {
        await signInWithEmailAndPassword(auth, fakeEmail, password);
        // onAuthStateChanged will trigger loadProfileWithId, which will change the screen
        // If it takes too long, we want the user to be able to try again or see an error
        setTimeout(() => setLoading(false), 5000); 
      } else {
        await createUserWithEmailAndPassword(auth, fakeEmail, password);
        setShowVerificationPrompt(true);
        setLoading(false);
      }
      clearTimeout(loadingTimeout);
    } catch (err: unknown) {
      clearTimeout(loadingTimeout);
      setLoading(false);
      // Simplify error messages
      console.error(err);
      const firebaseError = err as { code?: string };
      if (firebaseError.code === 'auth/email-already-in-use') {
        setError('Este usuário já está em uso.');
      } else if (firebaseError.code === 'auth/wrong-password' || firebaseError.code === 'auth/user-not-found' || firebaseError.code === 'auth/invalid-credential') {
        setError('Usuário ou senha inválidos.');
      } else if (firebaseError.code === 'auth/weak-password') {
        setError('A senha deve ter pelo menos 6 caracteres.');
      } else {
        setError('Ocorreu um erro no servidor.');
      }
    }
  };

  const handleGuestLogin = async () => {
    setLoading(true);
    setError('');
    try {
      await signInAnonymously(auth);
    } catch (err) {
      setLoading(false);
      console.error(err);
      setError('Erro ao entrar como convidado.');
    }
  };

  const handleInitialVerification = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!recoveryEmail || !recoveryEmail.includes('@')) {
      setError("Insira um e-mail de recuperação válido.");
      return;
    }
    
    setLoading(true);
    try {
      // First, ensure profile is loaded or at least we have the ID to update
      const store = useGameStore.getState();
      
      // Update profile with recovery email
      await store.updateProfile({ recoveryEmail: recoveryEmail.trim() });
      
      // Send verification email
      await store.sendVerificationEmail(recoveryEmail.trim());
      
      alert("Enviamos um código de verificação para seu e-mail de recuperação!");
      setShowVerificationPrompt(false);
      // Let the natural flow continue to the main menu
    } catch (err) {
      console.error(err);
      setError("Erro ao configurar e-mail de recuperação.");
    } finally {
      setLoading(false);
    }
  };

  if (!isAuthReady || loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen p-6 bg-[#05020a] w-full z-[150]">
         <motion.div
           animate={{ rotate: 360, scale: [1, 1.2, 1] }}
           transition={{ duration: 2, repeat: Infinity, ease: 'linear' }}
         >
           <Rocket className="w-16 h-16 text-[#00d2ff]" />
         </motion.div>
         <h2 className="text-[#00d2ff] font-orbitron mt-6 tracking-widest animate-pulse">Sincronizando...</h2>
      </div>
    );
  }

  return (
    <div className="absolute inset-0 z-50 flex flex-col items-center justify-center p-6 overflow-hidden">
      <div className="absolute inset-0 bg-gradient-to-b from-[#0a0514] via-[#10072b] to-[#0a0514] -z-20" />
      
      {/* Background glow */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-[#c084fc] rounded-full blur-[150px] opacity-20 -z-10 pointer-events-none" />

      <motion.div 
        initial={{ y: 20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        className="glass p-8 rounded-[2rem] border border-white/10 w-full max-w-sm flex flex-col items-center relative shadow-[0_0_40px_rgba(192,132,252,0.15)]"
      >
        <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-[#00d2ff] to-[#c084fc] flex items-center justify-center mb-6 shadow-[0_0_20px_rgba(0,210,255,0.4)]">
          <Rocket className="w-8 h-8 text-white" />
        </div>

        <h1 className="text-3xl font-orbitron font-bold text-transparent bg-clip-text bg-gradient-to-r from-[#00d2ff] to-[#c084fc] mb-2 uppercase tracking-wide">
          {isLogin ? 'Estelar Login' : 'Novo Piloto'}
        </h1>
        <p className="text-white/50 text-sm mb-8 text-center px-4">
          {isLogin ? 'Acesse seu painel na frota galáctica' : 'Registre-se para salvar seu progresso espacial'}
        </p>

        <form onSubmit={handleSubmit} className="w-full flex flex-col gap-4">
          <div className="relative">
            <User className="w-5 h-5 absolute left-4 top-1/2 -translate-y-1/2 text-white/40" />
            <input
              type="text"
              placeholder="Nome de Usuário"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="w-full bg-black/40 border border-white/10 rounded-2xl py-4 pl-12 pr-4 text-white placeholder-white/30 focus:outline-none focus:border-[#00d2ff]/50 focus:shadow-[0_0_15px_rgba(0,210,255,0.2)] transition-all font-mono text-sm"
              required
            />
          </div>

          <div className="relative">
            <Lock className="w-5 h-5 absolute left-4 top-1/2 -translate-y-1/2 text-white/40" />
            <input
              type="password"
              placeholder="Digite sua senha"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full bg-black/40 border border-white/10 rounded-2xl py-4 pl-12 pr-4 text-white placeholder-white/30 focus:outline-none focus:border-[#c084fc]/50 focus:shadow-[0_0_15px_rgba(192,132,252,0.2)] transition-all font-mono text-sm"
              required
            />
          </div>

          <AnimatePresence mode="wait">
            {error && (
              <motion.div
                key="error-message"
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="overflow-hidden"
              >
                <div className="bg-red-500/20 border border-red-500/30 rounded-xl p-3 flex items-center gap-3 text-red-200 text-sm mt-2">
                  <ShieldAlert className="w-4 h-4 shrink-0" />
                  <p>{error}</p>
                </div>
              </motion.div>
            )}
            
            {resetSent && (
              <motion.div
                key="reset-sent-notice"
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="overflow-hidden"
              >
                <div className="bg-[#00ffaa]/20 border border-[#00ffaa]/30 rounded-xl p-3 flex flex-col gap-1 text-[#00ffaa] text-xs mt-2 text-center">
                  <p className="font-bold underline underline-offset-2 uppercase tracking-tighter">Identity Check Required</p>
                  <p className="opacity-80">Verifique sua caixa de entrada em:</p>
                  <p className="font-mono bg-black/20 py-1 rounded select-all mb-1">{resetSentEmail}</p>
                </div>
              </motion.div>
            )}

            {showResetForm && (
              <motion.div
                key="reset-password-form"
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="flex flex-col gap-3 mt-4 border-t border-white/10 pt-4"
              >
                {!codeVerified ? (
                  <div className="flex flex-col gap-1">
                    <label className="text-[10px] text-[#00d2ff] font-bold uppercase tracking-widest ml-1">Código de 6 dígitos</label>
                    <input
                      type="text"
                      placeholder="000000"
                      value={recoveryCode}
                      onChange={(e) => setRecoveryCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                      className="w-full bg-black/40 border border-[#00ffaa]/30 rounded-xl py-3 text-center text-white placeholder-white/20 focus:outline-none focus:border-[#00ffaa] transition-all font-mono text-lg tracking-[0.5em]"
                    />
                    <Button type="button" variant="primary" onClick={handleVerifyCode} className="py-3 mt-2" disabled={loading}>
                      {loading ? "Verificando..." : "Verificar Código"}
                    </Button>
                  </div>
                ) : (
                  <div className="flex flex-col gap-1">
                    <label className="text-[10px] text-[#c084fc] font-bold uppercase tracking-widest ml-1">Nova Senha</label>
                    <input
                      type="password"
                      placeholder="••••••••"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      className="w-full bg-black/40 border border-[#c084fc]/30 rounded-xl py-3 px-4 text-white placeholder-white/20 focus:outline-none focus:border-[#c084fc] transition-all font-mono text-sm"
                    />
                    {resetSuccess ? (
                      <div className="bg-[#00ffaa]/20 border border-[#00ffaa]/30 rounded-xl p-3 mt-2 text-center text-[#00ffaa] text-[10px] font-bold uppercase tracking-widest">
                        ✅ Senha alterada! Faça login agora.
                      </div>
                    ) : (
                      <Button type="button" variant="primary" onClick={handleFinalReset} className="py-3 mt-2" disabled={loading}>
                        {loading ? "Salvando..." : "Confirmar Nova Senha"}
                      </Button>
                    )}
                  </div>
                )}
                
                <button 
                  onClick={() => { setShowResetForm(false); setResetSent(false); setCodeVerified(false); }}
                  className="text-[9px] text-white/30 uppercase font-bold tracking-widest hover:text-white transition-colors"
                >
                   Cancelar
                </button>
              </motion.div>
            )}
          </AnimatePresence>

          {!showResetForm && !showVerificationPrompt && (
            <>
              <Button type="submit" variant="primary" className="mt-4">
                {isLogin ? 'Conectar' : 'Alistar-se'}
              </Button>
              
              {isLogin && (
                <div className="flex flex-col gap-2 mt-2 w-full">
                  <Button type="button" variant="secondary" onClick={handleGuestLogin} className="text-xs opacity-80">
                    Entrar como Convidado
                  </Button>
                  <button
                    type="button"
                    onClick={handleForgotPassword}
                    disabled={forgotLoading}
                    className="text-[10px] text-white/40 uppercase tracking-widest font-bold hover:text-white transition-colors disabled:opacity-50"
                  >
                    {forgotLoading ? "Enviando..." : "Esqueceu a senha?"}
                  </button>
                </div>
              )}
            </>
          )}

          {showVerificationPrompt && (
             <motion.div 
               initial={{ opacity: 0, scale: 0.9 }}
               animate={{ opacity: 1, scale: 1 }}
               className="flex flex-col gap-4 mt-4 border-t border-white/10 pt-6 w-full"
             >
                <div className="flex flex-col items-center text-center gap-2 mb-2">
                   <ShieldAlert className="w-8 h-8 text-[#00ffaa]" />
                   <h3 className="text-sm font-bold text-white uppercase tracking-widest">Verificação de Segurança</h3>
                   <p className="text-[10px] text-white/50 leading-relaxed">
                     Para proteger sua patente, vincule um e-mail de recuperação real.
                   </p>
                </div>
                <div className="flex flex-col gap-1">
                   <label className="text-[10px] text-[#00d2ff] font-bold uppercase tracking-widest ml-1">E-mail Real</label>
                   <input
                     type="email"
                     placeholder="seu@email.com"
                     value={recoveryEmail}
                     onChange={(e) => setRecoveryEmail(e.target.value)}
                     className="w-full bg-black/40 border border-white/10 rounded-xl py-3 px-4 text-white placeholder-white/20 focus:outline-none focus:border-[#00ffaa] transition-all font-mono text-xs"
                     required
                   />
                </div>
                <Button type="button" onClick={handleInitialVerification} variant="primary" className="py-3">
                   VINCULAR E VERIFICAR
                </Button>
                <button 
                  onClick={() => setShowVerificationPrompt(false)}
                  className="text-[9px] text-white/30 uppercase font-bold tracking-widest text-center mt-2 hover:text-white"
                >
                  Pular por enquanto (Acesso Limitado)
                </button>
             </motion.div>
          )}
        </form>

        <div className="mt-8 pt-6 border-t border-white/5 w-full text-center">
          <p className="text-sm text-white/50">
            {isLogin ? 'Não possui uma patente?' : 'Já pertence à frota?'}
          </p>
          <button
            onClick={() => {
              setIsLogin(!isLogin);
              setError('');
            }}
            className="text-[#00d2ff] uppercase text-xs font-bold tracking-widest mt-2 hover:text-white transition-colors underline underline-offset-4"
          >
            {isLogin ? 'Criar Nova Conta' : 'Fazer Login'}
          </button>
        </div>
      </motion.div>
    </div>
  );
}
