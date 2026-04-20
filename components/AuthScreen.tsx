import { useState, useEffect } from "react";
import { auth } from "@/lib/firebase";
import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signInAnonymously,
  onAuthStateChanged,
} from "firebase/auth";

export default function AuthScreen() {
  const [isLogin, setIsLogin] = useState(true);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  // 🔥 CORRIGIDO (sem loop infinito)
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      if (user) {
        console.log("Logado:", user.uid);
      }
      setLoading(false); // sempre sai do loading
    });

    return () => unsubscribe();
  }, []);

  const handleSubmit = async (e: any) => {
    e.preventDefault();

    if (!username || !password) {
      setError("Preencha os campos.");
      return;
    }

    setLoading(true);
    setError("");

    const fakeEmail = username + "@game.com";

    try {
      if (isLogin) {
        await signInWithEmailAndPassword(auth, fakeEmail, password);
      } else {
        await createUserWithEmailAndPassword(auth, fakeEmail, password);
      }
    } catch (err: any) {
      setLoading(false);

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

      console.error(err);
    }
  };

  const handleGuest = async () => {
    setLoading(true);
    setError("");

    try {
      await signInAnonymously(auth);
    } catch (err) {
      setLoading(false);
      setError("Erro ao entrar como convidado.");
    }
  };

  // 🔥 LOADING SIMPLES (igual anterior)
  if (loading) {
    return (
      <div
        style={{
          minHeight: "100dvh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          flexDirection: "column",
          background: "#05020a",
          color: "#00d2ff",
        }}
      >
        <div
          style={{
            fontSize: "70px",
            marginBottom: "20px",
            animation: "pulse 1.5s ease-in-out infinite",
          }}
        >
          🚀
        </div>

        <p
          style={{
            fontSize: "18px",
            letterSpacing: "2px",
            opacity: 0.8,
          }}
        >
          Sincronizando...
        </p>

        <style>
          {`
            @keyframes pulse {
              0% { transform: scale(1); opacity: 0.7; }
              50% { transform: scale(1.2); opacity: 1; }
              100% { transform: scale(1); opacity: 0.7; }
            }
          `}
        </style>
      </div>
    );
  }

  // 🔥 LOGIN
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
        }}
      >
        <div style={{ fontSize: "40px", marginBottom: "10px" }}>🚀</div>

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
