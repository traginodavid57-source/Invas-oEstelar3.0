import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-black text-white p-6">
      <h2 className="text-4xl font-black mb-4 uppercase tracking-widest text-[#00d2ff]">404</h2>
      <p className="text-white/60 mb-8 italic">Página perdida no espaço profundo...</p>
      <Link 
        href="/"
        className="px-6 py-3 bg-[#00d2ff]/20 border border-[#00d2ff]/30 rounded-xl text-[#00d2ff] font-bold hover:bg-[#00d2ff]/30 transition-all uppercase tracking-widest text-sm"
      >
        Voltar para a Base
      </Link>
    </div>
  );
}
