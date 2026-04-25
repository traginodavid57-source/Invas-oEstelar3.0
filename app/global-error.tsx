'use client';

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="pt-br">
      <body className="bg-black flex items-center justify-center min-h-screen">
        <div className="text-center p-8">
          <h2 className="text-4xl font-black text-red-600 mb-4 tracking-tighter">ERRO GLOBAL DO SISTEMA</h2>
          <p className="text-white/70 mb-8 italic">A matriz de comando colapsou.</p>
          <button
            className="px-8 py-4 bg-red-600 text-white font-bold rounded-2xl hover:bg-red-700 transition-all uppercase tracking-widest shadow-2xl shadow-red-600/20"
            onClick={() => reset()}
          >
            Resetar Matriz
          </button>
        </div>
      </body>
    </html>
  );
}
