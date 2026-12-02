'use client';
import { RefreshCw, AlertTriangle } from 'lucide-react';

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div role="alert" className="mx-auto mt-16 flex max-w-sm flex-col items-center gap-3 glass rounded-[2rem] px-6 py-10 text-center">
      <span className="flex h-14 w-14 items-center justify-center rounded-full bg-red-500/15 text-red-300 shadow-[0_0_30px_-6px_rgb(239_68_68/0.6)]">
        <AlertTriangle size={26} aria-hidden="true" />
      </span>
      <h1 className="text-lg font-semibold">Terjadi kesalahan</h1>
      <p className="text-sm text-muted">{error.message || 'Halaman gagal dimuat. Coba lagi.'}</p>
      <button onClick={reset} className="glass-btn-primary mt-2 h-11 px-5 text-sm">
        <RefreshCw size={16} aria-hidden="true" /> Coba lagi
      </button>
    </div>
  );
}
