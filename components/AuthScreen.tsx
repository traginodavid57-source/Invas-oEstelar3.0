import { useState, useEffect } from 'react';
import { useGameStore } from '@/lib/store';
import { auth } from '@/lib/firebase';
import { 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword, 
  onAuthStateChanged,
  signInAnonymously 
} from 'firebase/auth';
import Button from './ui/Button';
import { Rocket, Mail, Lock, ShieldAlert } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

export default function AuthScreen() {
  const { loadProfileWithId } = useGameStore();
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      if (user) {
        loadProfileWithId(user.uid, user.email || 'Convidado');
      } else {
        setLoading(false);
      }
    });
    return () => unsubscribe();
  }, [loadProfileWithId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) {
      setError('Preencha os campos corretamente.');
      return;
    }
    setLoading(true);
    setError('');
    try {
      if (isLogin) {
        await signInWithEmailAndPassword(auth, email, password);
      } else {
        await createUserWithEmailAndPassword(auth, email, password);
      }
    } catch (err: any) {
      setLoading(false);
      console.error(err);
      if (err.code === 'auth/email-already-in-use') {
        setError('E-mail já está em uso.');
      } else if (err.code === 'auth/wrong-password' || err.code === 'auth/user-not-found' || err.code === 'auth/invalid-credential') {
        setError('Credenciais inválidas.');
      } else if (err.code === 'auth/weak-password') {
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
    } catch (err: any) {
      setLoading(false);
      console.error(err);
      setError('Erro ao acessar como convidado.');
    }
  };

  if (loading) {
    return (
      <div className="w-full min-h-screen flex flex-col items-center justify-center p-6 bg-[#05020a]">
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
    <div className="w-full min-h-screen flex flex-col items-center justify-center p-6 overflow-hidden relative bg-[#0a0514]">
      <div className="absolute inset-0 bg-gradient-to-b from-[#0a0514] via-[#10072b] to-[#0a0514] -z-20" />
      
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
            <Mail className="w-5 h-5 absolute left-4 top-1/2 -translate-y-1/2 text-white/40" />
            <input
              type="email"
              placeholder="Digite seu e-mail"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full bg-black/40 border border-white/10 rounded-2xl py-4 pl-12 pr-4 text-white placeholder-white/30 focus:outline-none focus:border-[#00d2ff]/50 focus:shadow-[0_0_15px_rgba(0,210,255,0.2)] transition-all font-mono text-sm"
              required={!loading}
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
              required={!loading}
            />
          </div>

          <AnimatePresence>
            {error && (
              <motion.div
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
          </AnimatePresence>

          <Button type="submit" variant="primary" className="mt-4">
            {isLogin ? 'Conectar' : 'Alistar-se'}
          </Button>

          {/* Opção de Convidado - Só aparece na tela de Login */}
          {isLogin && (
            <button
              type="button"
              onClick={handleGuestLogin}
              className="text-white/30 text-[10px] uppercase font-bold tracking-[0.2em] mt-2 hover:text-[#00d2ff] transition-all hover:tracking-[0.3em]"
            >
              Entrar como Convidado
            </button>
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
