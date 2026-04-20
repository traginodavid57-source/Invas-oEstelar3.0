import { useState, useEffect } from "react";
import { auth } from "@/lib/firebase";
import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signInAnonymously,
  onAuthStateChanged,
} from "firebase/auth";
import { useRouter } from "next/navigation";

export default function AuthScreen() {
  const [isLogin, setIsLogin] = useState(true);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  const router = useRouter();

  // 🔥 CONTROLE CORRETO DO LOGIN
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      if (user) {
        console.log("Logado:", user.uid);

        // 🔥 REDIRECIONA PRO JOGO
        router.replace("/"); // ou "/game" se tiver outra página
      } else {
        setLoading(false);
      }
    });

    return () => unsubscribe();
  }, []);

  const handleSubmit = async (e: any) => {
    e.preventDefault();

    if (!username || !password) {
      setError("Preencha os campos.");
      return;
    }

    setError("");

    const fakeEmail = username + "@game.com";

    try {
      if (isLogin) {
        await signInWithEmailAndPassword(auth, fakeEmail, password);
      } else {
        await createUserWithEmailAndPassword(auth, fakeEmail, password);
      }
    } catch (err: any) {
      if (err.code === "auth/email-already-in-use") {
        setError("Usuário já existe.");
      } else if (
        err.code === "auth/user-not-found" ||
        err.code === "auth/wrong-password"
      ) {
        setError("Usuário ou senha inválidos.");
      } else {
        setError("Erro ao conectar com o servidor.");
      }
    }
  };

  const handleGuest = async () => {
    setError("");

    try {
      await signInAnonymously(auth);
    } catch {
      setError("Erro ao entrar como convidado.");
    }
  };

  // 🚀 LOADING ESTILO ANTIGO
  if (loading) {
    return (
      <div
        style={{
          minHeight: "100dvh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          flexDirection: "column",
          background: "radial-gradient(circle, #0a0514, #05020a)",
          color: "#00d2ff",
        }}
      >
        <div
          style={{
            width: "80px",
            height: "80px",
            borderRadius: "20px",
            background: "linear-gradient(135deg, #00d2ff, #c084fc)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontSize: "40px",
            boxShadow: "0 0 25px rgba(0,210,255,0.6)",
            animation: "pulse 1.5s infinite",
            marginBottom: "20px",
          }}
        >
          🚀
        </div>

        <h2 style={{ letterSpacing: "4px", fontSize: "14px", opacity: 0.8 }}>
          SINCRONIZANDO...
        </h2>

        <style>
          {`
            @keyframes pulse {
              0% { transform: scale(1); box-shadow: 0 0 20px rgba(0,210,255,0.4); }
              50% { transform: scale(1.1); box-shadow: 0 0 40px rgba(192,132,252,0.8); }
              100% { transform: scale(1); box-shadow: 0 0 20px rgba(0,210,255,0.4); }
            }
          `}
        </style>
      </div>
    );
  }

  // 🔐 LOGIN ESTILO ANTIGO
  return (
    <div
      style={{
        minHeight: "100dvh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: "linear-gradient(to bottom, #0a0514, #10072b, #0a0514)",
        padding: "20px",
      }}
    >
      <div
        style={{
          width: "100%",
          maxWidth: "380px",
          background: "rgba(0,0,0,0.4)",
          border: "1px solid rgba(255,255,255,0.1)",
          borderRadius: "30px",
          padding: "30px",
          backdropFilter: "blur(10px)",
          textAlign: "center",
          boxShadow: "0 0 40px rgba(192,132,252,0.15)",
        }}
      >
        <div
          style={{
            width: "70px",
            height: "70px",
            margin: "0 auto 20px",
            borderRadius: "20px",
            background: "linear-gradient(135deg, #00d2ff, #c084fc)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontSize: "30px",
            boxShadow: "0 0 20px rgba(0,210,255,0.4)",
          }}
        >
          🚀
        </div>

        <h1 style={{ color: "white", marginBottom: "20px" }}>
          {isLogin ? "Login" : "Cadastro"}
        </h1>

        <form onSubmit={handleSubmit}>
          <input
            type="text"
            placeholder="Digite seu usuário"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            style={{
              width: "100%",
              padding: "15px",
              marginBottom: "15px",
              borderRadius: "15px",
              border: "1px solid rgba(255,255,255,0.1)",
              background: "rgba(0,0,0,0.5)",
              color: "white",
            }}
          />

          <input
            type="password"
            placeholder="Digite sua senha"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            style={{
              width: "100%",
              padding: "15px",
              marginBottom: "15px",
              borderRadius: "15px",
              border: "1px solid rgba(255,255,255,0.1)",
              background: "rgba(0,0,0,0.5)",
              color: "white",
            }}
          />

          {error && (
            <p style={{ color: "red", marginBottom: "10px" }}>{error}</p>
          )}

          <button
            type="submit"
            style={{
              width: "100%",
              padding: "15px",
              borderRadius: "30px",
              border: "none",
              background: "linear-gradient(90deg, #00d2ff, #3a7bd5)",
              color: "white",
              fontWeight: "bold",
              marginBottom: "10px",
            }}
          >
            {isLogin ? "ENTRAR" : "CRIAR CONTA"}
          </button>
        </form>

        <button
          onClick={handleGuest}
          style={{
            width: "100%",
            padding: "12px",
            borderRadius: "20px",
            border: "1px solid #00d2ff",
            background: "transparent",
            color: "#00d2ff",
            marginBottom: "10px",
          }}
        >
          Jogar como convidado
        </button>

        <p
          onClick={() => {
            setIsLogin(!isLogin);
            setError("");
          }}
          style={{ color: "#00d2ff", cursor: "pointer" }}
        >
          {isLogin ? "Criar conta" : "Fazer login"}
        </p>
      </div>
    </div>
  );
}
