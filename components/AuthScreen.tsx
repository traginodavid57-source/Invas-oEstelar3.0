import { useState, useEffect } from 'react';
import { useGameStore } from '@/lib/store';
import { auth } from '@/lib/firebase';
import { 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword, 
  onAuthStateChanged 
} from 'firebase/auth';
import Button from './ui/Button';
import { Rocket, User, Lock, ShieldAlert } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

export default function AuthScreen() {
  const { loadProfileWithId } = useGameStore();

  const [isLogin, setIsLogin] = useState(true);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  // Verifica login automático
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      if (user) {
        const usernameFromEmail = user.email?.split("@")[0] || '';
        loadProfileWithId(user.uid, usernameFromEmail);
      } else {
        setLoading(false);
      }
    });

    return () => unsubscribe();
  }, [loadProfileWithId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!username || !password) {
      setError('Preencha os campos corretamente.');
      return;
    }

    setLoading(true);
    setError('');

    const fakeEmail = username + "@game.com";

    try {
      if (isLogin) {
        await signInWithEmailAndPassword(auth, fakeEmail, password);
      } else {
        await createUserWithEmailAndPassword(auth, fakeEmail, password);
      }
    } catch (err: any) {
      setLoading(false);
      console.error(err);

      if (err.code === 'auth/email-already-in-use') {
        setError('Usuário já existe.');
      } else if (
        err.code === 'auth/wrong-password' ||
        err.code === 'auth/user-not-found' ||
        err.code === 'auth/invalid-credential'
      ) {
        setError('Usuário ou senha inválidos.');
      } else if (err.code === 'auth/weak-password') {
        setError('A senha deve ter pelo menos 6 caracteres.');
      } else {
        setError('Erro ao conectar com o servidor.');
      }
    }
  };

  if (loading) {
    return (
      <div className="w-full h-full flex flex-col items-center justify-center p-6 bg-[#05020a]">
        <motion.div
          animate={{ rotate: 360, scale: [1, 1.2, 1] }}
          transition={{ duration: 2, repeat: Infinity, ease: 'linear' }}
        >
          <Rocket className="w-16 h-16 text-[#00d2ff]" />
        </motion.div>
        <h2 className="text-[#00d2ff] font-orbitron mt-6 tracking-widest animate-pulse">
          Sincronizando...
        </h2>
      </div>
    );
  }

  return (
    <div className="w-full h-full flex flex-col items-center justify-center p-6 overflow-hidden relative">
      <div className="absolute inset-0 bg-gradient-to-b from-[#0a0514] via-[#10072b] to-[#0a0514] -z-20" />

      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-[#c084fc] rounded-full blur-[150px] opacity-20 -z-10 pointer-events-none" />

      <motion.div 
        initial={{ y: 20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        className="glass p-8 rounded-[2rem] border border-white/10 w-full max-w-sm flex flex-col items-center relative"
      >
        <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-[#00d2ff] to-[#c084fc] flex items-center justify-center mb-6">
          <Rocket className="w-8 h-8 text-white" />
        </div>

        <h1 className="text-3xl font-bold mb-2 text-white">
          {isLogin ? 'Login' : 'Cadastro'}
        </h1>

        <form onSubmit={handleSubmit} className="w-full flex flex-col gap-4">
          
          <div className="relative">
            <User className="w-5 h-5 absolute left-4 top-1/2 -translate-y-1/2 text-white/40" />
            <input
              type="text"
              placeholder="Digite seu usuário"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="w-full bg-black/40 border border-white/10 rounded-2xl py-4 pl-12 pr-4 text-white"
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
              className="w-full bg-black/40 border border-white/10 rounded-2xl py-4 pl-12 pr-4 text-white"
              required
            />
          </div>

          <AnimatePresence>
            {error && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="bg-red-500/20 border border-red-500/30 rounded-xl p-3 text-red-200 text-sm"
              >
                {error}
              </motion.div>
            )}
          </AnimatePresence>

          <Button type="submit">
            {isLogin ? 'Entrar' : 'Cadastrar'}
          </Button>
        </form>

        <button
          onClick={() => {
            setIsLogin(!isLogin);
            setError('');
          }}
          className="mt-4 text-[#00d2ff]"
        >
          {isLogin ? 'Criar conta' : 'Fazer login'}
        </button>
      </motion.div>
    </div>
  );
}
