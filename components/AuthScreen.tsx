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

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      if (user) {
        console.log("Logado:", user.uid);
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

  // 🔥 LOADING COMPLETO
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
          overflow: "hidden",
          position: "relative",
          color: "white",
        }}
      >
        <div className="stars" />

        <div
          style={{
            fontSize: "60px",
            marginBottom: "20px",
            animation: "spin 3s linear infinite",
            zIndex: 2,
          }}
        >
          🚀
        </div>

        <p style={{ color: "#00d2ff", marginBottom: "20px", zIndex: 2 }}>
          Sincronizando...
        </p>

        <div
          style={{
            width: "200px",
            height: "10px",
            background: "#111",
            borderRadius: "10px",
            overflow: "hidden",
            zIndex: 2,
          }}
        >
          <div className="loading-bar" />
        </div>

        <style>
          {`
            .stars {
              position: absolute;
              width: 200%;
              height: 200%;
              background: radial-gradient(white 1px, transparent 1px);
              background-size: 20px 20px;
              animation: moveStars 20s linear infinite;
              opacity: 0.2;
            }

            @keyframes moveStars {
              from { transform: translate(0, 0); }
              to { transform: translate(-200px, -200px); }
            }

            @keyframes spin {
              from { transform: rotate(0deg); }
              to { transform: rotate(360deg); }
            }

            .loading-bar {
              height: 100%;
              background: linear-gradient(90deg, #00d2ff, #c084fc);
              animation: loading 2s infinite;
            }

            @keyframes loading {
              0% { width: 0%; }
              50% { width: 80%; }
              100% { width: 0%; }
            }
          `}
        </style>
      </div>
    );
  }

  // 🔥 TELA DE LOGIN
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
